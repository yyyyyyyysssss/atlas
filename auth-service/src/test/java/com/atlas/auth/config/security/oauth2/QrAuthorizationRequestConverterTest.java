package com.atlas.auth.config.security.oauth2;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.auth.service.QrAuthService;
import com.atlas.common.core.utils.JsonUtils;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.model.SecurityUser;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.server.authorization.OAuth2Authorization;
import org.springframework.security.oauth2.server.authorization.OAuth2TokenType;
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext;
import org.springframework.test.util.ReflectionTestUtils;

import java.security.Principal;
import java.util.List;
import java.util.Set;
import com.atlas.auth.service.UserService;
import com.atlas.common.redis.utils.RedisHelper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.server.authorization.InMemoryOAuth2AuthorizationConsentService;
import org.springframework.security.oauth2.server.authorization.InMemoryOAuth2AuthorizationService;
import org.springframework.security.oauth2.server.authorization.authentication.OAuth2AuthorizationCodeRequestAuthenticationProvider;
import org.springframework.security.oauth2.server.authorization.authentication.OAuth2AuthorizationCodeRequestAuthenticationToken;
import org.springframework.security.oauth2.server.authorization.client.InMemoryRegisteredClientRepository;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient;
import org.springframework.security.oauth2.server.authorization.context.AuthorizationServerContext;
import org.springframework.security.oauth2.server.authorization.context.AuthorizationServerContextHolder;
import org.springframework.security.oauth2.server.authorization.settings.AuthorizationServerSettings;
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class QrAuthorizationRequestConverterTest {

    private static final String KEY = "auth:qr:scene:scene";
    private static final String CALLBACK = "https://client.example/callback";
    private static final String CHALLENGE = "a".repeat(43);
    private final RedisHelper redis = mock(RedisHelper.class);
    private final UserService users = mock(UserService.class);
    private final QrAuthorizationRequestConverter converter = new QrAuthorizationRequestConverter(
            new QrAuthService(redis, null, null, null), users);

    @BeforeEach
    void setUp() {
        var context = mock(AuthorizationServerContext.class);
        when(context.getAuthorizationServerSettings()).thenReturn(AuthorizationServerSettings.builder().build());
        AuthorizationServerContextHolder.setContext(context);
    }

    @AfterEach
    void tearDown() {
        AuthorizationServerContextHolder.resetContext();
    }

    private MockHttpServletRequest request() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/oauth2/authorize");
        request.setQueryString("response_type=code&client_id=client&redirect_uri=" + CALLBACK
                + "&scope=openid%20profile&state=state&prompt=none&code_challenge=" + CHALLENGE
                + "&code_challenge_method=S256&scene_id=scene");
        UriComponentsBuilder.fromUriString("/oauth2/authorize?" + request.getQueryString()).build()
                .getQueryParams().forEach((key, values) -> request.addParameter(key, values.getFirst().replace("%20", " ")));
        return request;
    }

    private void confirmed() {
        when(redis.getHashAll(KEY)).thenReturn(Map.of("status", "CONFIRMED", "userId", 42L,
                "clientId", "client", "redirectUri", CALLBACK, "scope", "profile openid", "state", "state",
                "code_challenge", CHALLENGE, "code_challenge_method", "S256"));
    }

    @Test
    void firstRequestIssuesCodeForScannerAndConcurrentReplayFails() {
        confirmed();
        when(redis.delete(KEY)).thenReturn(true, false);
        when(users.loadUserByUserId(42L)).thenReturn(User.withUsername("scanner").password("unused").roles("USER").build());
        RegisteredClient client = RegisteredClient.withId("id").clientId("client")
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE).redirectUri(CALLBACK)
                .scope("openid").scope("profile")
                .clientSettings(ClientSettings.builder().requireProofKey(true).requireAuthorizationConsent(false).build())
                .build();
        var provider = new OAuth2AuthorizationCodeRequestAuthenticationProvider(
                new InMemoryRegisteredClientRepository(client), new InMemoryOAuth2AuthorizationService(),
                new InMemoryOAuth2AuthorizationConsentService());

        var token = (OAuth2AuthorizationCodeRequestAuthenticationToken) converter.convert(request());
        assertFalse(token.getAdditionalParameters().containsKey("scene_id"));
        assertEquals(CHALLENGE, token.getAdditionalParameters().get("code_challenge"));
        var result = (OAuth2AuthorizationCodeRequestAuthenticationToken) provider.authenticate(token);
        assertNotNull(result.getAuthorizationCode());
        assertEquals("scanner", ((Authentication) result.getPrincipal()).getName());
        assertEquals("state", result.getState());
        assertEquals(CALLBACK, result.getRedirectUri());
        assertThrows(OAuth2AuthenticationException.class, () -> converter.convert(request()));
        verify(users).loadUserByUserId(42L);
    }

    @Test
    void confirmedAssuranceSurvivesCodeExchangeAndDoesNotLeakScene() {
        var evidence = new AuthAssuranceContext(42L, AuthAssuranceLevel.MEDIUM, "pwd mfa otp", 1000, 1000L, "atlas");
        when(redis.getHashAll(KEY)).thenReturn(Map.of("status", "CONFIRMED", "userId", 42L,
                "clientId", "client", "redirectUri", CALLBACK, "scope", "profile openid", "state", "state",
                "code_challenge", CHALLENGE, "code_challenge_method", "S256", "assurance", JsonUtils.toJson(evidence)));
        when(redis.delete(KEY)).thenReturn(true);
        var scanner = new SecurityUser();
        scanner.setId(42L);
        scanner.setEnabled(true);
        scanner.setCredentialsNonExpired(true);
        scanner.setAccountNonExpired(true);
        scanner.setAccountNonLocked(true);
        scanner.setUsername("scanner");
        scanner.setAuthorities(List.of());
        when(users.loadUserByUserId(42L)).thenReturn(scanner);
        var client = RegisteredClient.withId("id").clientId("client")
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE).redirectUri(CALLBACK)
                .scope("openid").scope("profile").build();
        var store = new InMemoryOAuth2AuthorizationService();
        var provider = new OAuth2AuthorizationCodeRequestAuthenticationProvider(
                new InMemoryRegisteredClientRepository(client), store, new InMemoryOAuth2AuthorizationConsentService());
        var result = (OAuth2AuthorizationCodeRequestAuthenticationToken) provider.authenticate(converter.convert(request()));
        var config = new OAuth2AuthorizationServerConfig();
        OAuth2Authorization saved = config.snapshotAssurance(
                store.findByToken(result.getAuthorizationCode().getTokenValue(), new OAuth2TokenType("code")));
        Authentication principal = saved.getAttribute(Principal.class.getName());
        assertNull(principal.getDetails());
        assertSame(saved, config.snapshotAssurance(saved));
        OidcUserInfoService info = mock(OidcUserInfoService.class);
        when(info.loadUserByUsername(eq("scanner"), any())).thenReturn(OidcUserInfo.builder().subject("42").build());
        ReflectionTestUtils.setField(config, "oidcUserInfoService", info);
        var encoding = mock(JwtEncodingContext.class);
        var claims = JwtClaimsSet.builder();
        when(encoding.getPrincipal()).thenReturn(principal);
        when(encoding.getAuthorizedScopes()).thenReturn(Set.of("openid"));
        when(encoding.getAuthorization()).thenReturn(saved);
        when(encoding.getClaims()).thenReturn(claims);
        when(encoding.getTokenType()).thenReturn(new OAuth2TokenType("id_token"));
        config.oAuth2TokenCustomizer().customize(encoding);
        var issued = claims.build();
        assertEquals(evidence.acr(), issued.getClaimAsString("acr"));
        assertEquals(evidence.amr(), issued.getClaimAsStringList("amr"));
        assertEquals(1000L, issued.getClaimAsInstant("auth_time").getEpochSecond());
    }

    @Test
    void expiredOrUnconfirmedSceneFailsBeforeLoadingUser() {
        when(redis.getHashAll(KEY)).thenReturn(Map.of(), Map.of("status", "SCANNED"));
        assertThrows(OAuth2AuthenticationException.class, () -> converter.convert(request()));
        assertThrows(OAuth2AuthenticationException.class, () -> converter.convert(request()));
        verifyNoInteractions(users);
    }

    @Test
    void mismatchedChallengeDoesNotConsumeScene() {
        confirmed();
        var request = request();
        request.setQueryString(request.getQueryString().replace(CHALLENGE, "b".repeat(43)));
        request.setParameter("code_challenge", "b".repeat(43));
        assertThrows(OAuth2AuthenticationException.class, () -> converter.convert(request));
        verify(redis, never()).delete(KEY);
        verifyNoInteractions(users);
    }

    @Test
    void regularAuthorizationIsLeftToDefaultConverter() {
        assertNull(converter.convert(new MockHttpServletRequest("GET", "/oauth2/authorize")));
        verifyNoInteractions(redis, users);
    }
}
