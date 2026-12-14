package com.atlas.auth.config.security.saml2.sp;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import org.opensaml.saml.saml2.core.Response;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.AuthenticatedPrincipal;
import org.springframework.security.saml2.provider.service.authentication.OpenSaml4AuthenticationProvider;
import org.springframework.security.saml2.provider.service.authentication.Saml2Authentication;
import org.springframework.security.saml2.provider.service.registration.AssertingPartyMetadata;

import java.security.cert.X509Certificate;

/** 只读取 Spring Security 完成验签和断言校验后的响应。 */
public final class AtlasSaml2ResponseConverter implements
        Converter<OpenSaml4AuthenticationProvider.ResponseToken, Saml2Authentication> {

    private final Converter<OpenSaml4AuthenticationProvider.ResponseToken, Saml2Authentication> delegate =
            OpenSaml4AuthenticationProvider.createDefaultResponseAuthenticationConverter();
    private final String issuer;
    private final X509Certificate certificate;

    public AtlasSaml2ResponseConverter(String issuer, X509Certificate certificate) {
        this.issuer = issuer;
        this.certificate = certificate;
    }

    @Override
    public Saml2Authentication convert(OpenSaml4AuthenticationProvider.ResponseToken token) {
        Saml2Authentication result = delegate.convert(token);
        var party = token.getToken().getRelyingPartyRegistration().getAssertingPartyMetadata();
        var assurance = resolve(party, token.getResponse(), result.getName());
        return assurance == null ? result : new LocalAuthentication(result, assurance);
    }

    AuthAssuranceContext resolve(AssertingPartyMetadata party, Response response, String name) {
        // 外部 IdP 即使声明同名等级也不能提升本地会话。混合验签密钥无法确定签名来源。
        var keys = party.getVerificationX509Credentials();
        if (!issuer.equals(party.getEntityId()) || keys.isEmpty()
                || keys.stream().anyMatch(key -> !certificate.equals(key.getCertificate()))
                || response.getAssertions().size() != 1) {
            return null;
        }
        var assertion = response.getAssertions().getFirst();
        if (assertion.getIssuer() == null || !issuer.equals(assertion.getIssuer().getValue())
                || assertion.getAuthnStatements().size() != 1
                || assertion.getSubject() == null || assertion.getSubject().getNameID() == null
                || name == null || !name.equals(assertion.getSubject().getNameID().getValue())) {
            return null;
        }
        var statement = assertion.getAuthnStatements().getFirst();
        var context = statement.getAuthnContext();
        if (context == null || context.getAuthnContextClassRef() == null || statement.getAuthnInstant() == null) {
            return null;
        }
        AuthAssuranceLevel level = AuthAssuranceContext.fromAcr(context.getAuthnContextClassRef().getURI());
        long at = statement.getAuthnInstant().getEpochSecond();
        if (level == null || at <= 0) {
            return null;
        }
        try {
            return new AuthAssuranceContext(Long.valueOf(name), level, "saml", at, null, "atlas");
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    // OpenSAML 会在转换后设置请求 details，认证结果应单独保存。
    static final class LocalAuthentication extends Saml2Authentication {
        final AuthAssuranceContext assurance;

        LocalAuthentication(Saml2Authentication source, AuthAssuranceContext assurance) {
            super((AuthenticatedPrincipal) source.getPrincipal(), source.getSaml2Response(), source.getAuthorities());
            this.assurance = assurance;
        }
    }
}
