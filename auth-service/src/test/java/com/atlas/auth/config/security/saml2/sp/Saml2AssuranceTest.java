package com.atlas.auth.config.security.saml2.sp;

import com.atlas.auth.config.exception.ThirdPartyAuthException;
import com.atlas.auth.config.security.saml2.Saml2IdpRequestContext;
import com.atlas.auth.config.security.saml2.Saml2IdpService;
import com.atlas.auth.config.security.saml2.Saml2SigningCredentialLoader;
import com.atlas.auth.domain.dto.*;
import com.atlas.auth.domain.entity.Saml2RegisteredClient;
import com.atlas.auth.enums.SsoProviderProtocol;
import com.atlas.auth.service.*;
import com.atlas.auth.service.provider.GenericSaml2LoginProvider;
import com.atlas.common.core.utils.JsonUtils;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.enums.ClientType;
import com.atlas.common.security.model.SecurityUser;
import com.atlas.common.security.model.TokenResponse;
import com.atlas.common.security.properties.SecurityProperties;
import com.atlas.common.security.service.TicketService;
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.saml2.core.Saml2X509Credential;
import org.springframework.security.saml2.provider.service.authentication.OpenSaml4AuthenticationProvider;
import org.springframework.security.saml2.provider.service.authentication.Saml2AuthenticationToken;
import org.springframework.security.saml2.provider.service.registration.RelyingPartyRegistration;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigInteger;
import java.security.KeyPairGenerator;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class Saml2AssuranceTest {

    private static final String IDP = "https://atlas.example/idp";
    private static final String SP = "https://atlas.example/sp";
    private static final String ACS = "https://atlas.example/saml2/sso/self";

    @Test
    void signedLocalResponseCarriesOriginalAssuranceThroughCallbackTicket() throws Exception {
        var keys = KeyPairGenerator.getInstance("RSA").generateKeyPair();
        var name = new X500Name("CN=Atlas Test");
        Instant now = Instant.now();
        var certificate = new JcaX509CertificateConverter().getCertificate(
                new JcaX509v3CertificateBuilder(name, BigInteger.ONE, Date.from(now.minusSeconds(60)),
                        Date.from(now.plusSeconds(600)), name, keys.getPublic())
                        .build(new JcaContentSignerBuilder("SHA256withRSA").build(keys.getPrivate())));
        var loader = mock(Saml2SigningCredentialLoader.class);
        when(loader.load(any(), any(), any())).thenReturn(
                new Saml2SigningCredentialLoader.Saml2SigningCredential(keys.getPrivate(), certificate));
        var security = new SecurityProperties();
        security.getSaml2().getIdp().setEntityId(IDP);
        var clients = mock(Saml2RegisteredClientService.class);
        var client = mock(Saml2RegisteredClient.class);
        when(clients.getById("id")).thenReturn(client);
        when(client.getEntityId()).thenReturn(SP);
        when(client.getSignResponse()).thenReturn(true);
        var info = mock(UserInfoService.class);
        when(info.loadByUserId(42L)).thenReturn(new UserInfo("42", "user", null, null, null, null, null, null, Map.of()));
        var sessions = mock(SessionAssuranceService.class);
        var user = new SecurityUser();
        user.setId(42L);
        long at = now.minusSeconds(60).getEpochSecond();
        when(sessions.current(user)).thenReturn(new AuthAssuranceContext(42L, AuthAssuranceLevel.MEDIUM,
                "pwd mfa otp", at, at, "atlas"));
        var idp = new Saml2IdpService(security, loader, clients, info, sessions);
        var request = Saml2IdpRequestContext.builder().registeredClientId("id").spEntityId(SP).acsUrl(ACS).build();
        var response = idp.createResponse(request, UsernamePasswordAuthenticationToken.authenticated(user, null, List.of()));
        var registration = RelyingPartyRegistration.withRegistrationId("self").entityId(SP)
                .assertionConsumerServiceLocation(ACS)
                .assertingPartyMetadata(party -> party.entityId(IDP).singleSignOnServiceLocation(IDP)
                        .verificationX509Credentials(list -> list.add(Saml2X509Credential.verification(certificate))))
                .build();
        var sp = new OpenSaml4AuthenticationProvider();
        sp.setResponseAuthenticationConverter(new AtlasSaml2ResponseConverter(IDP, certificate));
        var authentication = sp.authenticate(new Saml2AuthenticationToken(registration, response));
        var tickets = mock(TicketService.class);
        var handler = new Saml2SuccessHandler(SP, tickets);
        handler.onAuthenticationSuccess(new MockHttpServletRequest(), new MockHttpServletResponse(), authentication);
        var captured = ArgumentCaptor.forClass(Saml2LoginRequest.class);
        verify(tickets).create(captured.capture(), eq(Duration.ofMinutes(5)));
        var ticket = JsonUtils.parseObject(JsonUtils.toJson(captured.getValue()), Saml2LoginRequest.class);
        assertEquals(AuthAssuranceLevel.MEDIUM, ticket.assurance().level());
        assertEquals(at, ticket.assurance().authenticatedAt());
        assertEquals(42L, ticket.assurance().userId());

        var provider = new GenericSaml2LoginProvider("self", security.getSaml2().getSp());
        var settings = mock(SsoProviderService.class);
        var mapping = new Saml2ProviderSettings.Mapping(null, null, null, null, null);
        when(settings.getSettings("self", SsoProviderProtocol.SAML2))
                .thenReturn(new Saml2ProviderSettings(SP, null, "self", null, null, mapping, true));
        var users = mock(UserService.class);
        when(users.ensureUserByProvider(eq("self"), any())).thenReturn(42L);
        var login = mock(LoginService.class);
        when(login.loginThirdParty(any(), any())).thenReturn(TokenResponse.success());
        ReflectionTestUtils.setField(provider, "ssoProviderService", settings);
        ReflectionTestUtils.setField(provider, "userService", users);
        ReflectionTestUtils.setField(provider, "loginService", login);
        provider.authenticate(ticket);
        verify(login).loginThirdParty(new ThirdPartyLoginDTO(ClientType.WEB, 42L), ticket.assurance());
        var other = new GenericSaml2LoginProvider("other", security.getSaml2().getSp());
        assertThrows(ThirdPartyAuthException.class, () -> other.authenticate(ticket));

        // 正常验签通过，但不属于本机 IdP 的响应仍走普通第三方认证。
        sp.setResponseAuthenticationConverter(new AtlasSaml2ResponseConverter(IDP, mock(X509Certificate.class)));
        var external = sp.authenticate(new Saml2AuthenticationToken(registration, response));
        assertFalse(external instanceof AtlasSaml2ResponseConverter.LocalAuthentication);
    }
}
