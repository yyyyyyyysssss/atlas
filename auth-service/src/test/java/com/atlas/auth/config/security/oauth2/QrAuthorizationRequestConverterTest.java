package com.atlas.auth.config.security.oauth2;

import com.atlas.auth.service.QrAuthService;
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
