package com.atlas.auth.service.provider;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.common.crypto.digest.DigestUtils;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.properties.SecurityProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** 只接受本机授权服务器签发的 ID Token，外部身份源不能自行声明 Atlas 等级。 */
@Component
@RequiredArgsConstructor
public class AtlasIdTokenVerifier {

    private final ObjectProvider<JwtDecoder> decoder;
    private final SecurityProperties security;

    public AuthAssuranceContext verify(String value, String clientId, String state, String subject) {
        Jwt token = decoder.getObject().decode(value);
        Instant now = Instant.now();
        if (!Objects.equals(security.getIssuerUrl(), token.getClaimAsString("iss"))
                || !List.of(clientId).equals(token.getAudience())
                || (token.hasClaim("azp") && !clientId.equals(token.getClaimAsString("azp")))
                || subject == null || !subject.equals(token.getSubject())
                || !DigestUtils.sha256(state).equals(token.getClaimAsString("nonce"))
                || token.getExpiresAt() == null || !now.isBefore(token.getExpiresAt())
                || token.getIssuedAt() == null || token.getIssuedAt().isAfter(now.plusSeconds(60))) {
            throw new JwtException("Atlas ID Token 与登录请求不匹配");
        }
        AuthAssuranceLevel level = AuthAssuranceContext.fromAcr(token.getClaimAsString("acr"));
        if (level == null || !token.hasClaim("auth_time") || !token.hasClaim("amr")) {
            return null;
        }
        Instant time = token.getClaimAsInstant("auth_time");
        List<String> methods = token.getClaimAsStringList("amr");
        if (time == null || time.isAfter(token.getIssuedAt()) || methods == null || methods.isEmpty()) {
            return null;
        }
        long at = time.getEpochSecond();
        return new AuthAssuranceContext(Long.valueOf(subject), level, String.join(" ", methods),
                at, methods.contains("mfa") ? at : null, "atlas");
    }
}
