package com.atlas.auth.service;

import com.atlas.auth.config.security.mfa.MfaTicketRepository;
import com.atlas.auth.config.security.provider.ThirdPartyAuthenticationProvider;
import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.auth.domain.dto.ThirdPartyLoginDTO;
import com.atlas.auth.domain.dto.RefreshTokenDTO;
import com.atlas.common.security.token.RefreshAuthenticationToken;
import org.springframework.security.authentication.AuthenticationManager;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.enums.ClientType;
import com.atlas.common.security.model.SecurityUser;
import com.atlas.common.security.model.TokenInfo;
import com.atlas.common.security.repository.SecurityContextStore;
import com.atlas.common.security.service.TokenService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class LoginAssuranceTest {

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void onlyFreshEvidenceForTheSameAccountSatisfiesMfa() {
        var users = mock(UserService.class);
        var user = new SecurityUser();
        user.setId(42L);
        user.setEnabled(true);
        user.setMfaEnabled(true);
        user.setAccountNonExpired(true);
        user.setCredentialsNonExpired(true);
        user.setAccountNonLocked(true);
        user.setAuthorities(List.of());
        when(users.loadUserByUserId(42L)).thenReturn(user);
        var tokens = mock(TokenService.class);
        var sessions = mock(SessionAssuranceService.class);
        var login = new LoginService(new ProviderManager(new ThirdPartyAuthenticationProvider(users)),
                mock(SecurityContextStore.class), tokens, mock(SessionControlService.class),
                mock(MfaTicketRepository.class), mock(CookieService.class),
                new AuthAssurancePolicyService(Duration.ofMinutes(30)), sessions);
        var dto = new ThirdPartyLoginDTO(ClientType.APP, 42L);
        long now = Instant.now().getEpochSecond();
        assertEquals("MFA_REQUIRED", login.loginThirdParty(dto).status().name());
        assertEquals("MFA_REQUIRED", login.loginThirdParty(dto, evidence(43L, now)).status().name());
        assertEquals("MFA_REQUIRED", login.loginThirdParty(dto, evidence(42L, now - 2000)).status().name());
        verifyNoInteractions(tokens);
        var token = new TokenInfo("id", new TokenInfo.Token("access", 1000L), null, null);
        when(tokens.createToken(user, ClientType.APP, true)).thenReturn(token);
        var valid = evidence(42L, now);
        assertEquals("SUCCESS", login.loginThirdParty(dto, valid).status().name());
        verify(sessions).save(token, valid);
    }

    @Test
    void renewalUsesTheOriginalAuthenticationTimeAfterTokenValidation() {
        var auth = mock(AuthenticationManager.class);
        var tokens = mock(TokenService.class);
        var sessions = mock(SessionAssuranceService.class);
        var user = new SecurityUser();
        user.setId(42L);
        when(auth.authenticate(any())).thenReturn(RefreshAuthenticationToken.authenticated(user, null, "old", List.of()));
        var login = new LoginService(auth, mock(SecurityContextStore.class), tokens, mock(SessionControlService.class),
                mock(MfaTicketRepository.class), mock(CookieService.class),
                new AuthAssurancePolicyService(Duration.ofMinutes(30)), sessions);
        var original = evidence(42L, 1234L);
        var renewed = new TokenInfo("new", new TokenInfo.Token("access", 5000L), null, null);
        when(sessions.consumeRefresh("refresh", 42L)).thenReturn(original);
        when(tokens.createToken(user, ClientType.APP, true)).thenReturn(renewed);
        login.refreshToken(new RefreshTokenDTO("refresh", ClientType.APP));
        var sequence = inOrder(auth, sessions);
        sequence.verify(auth).authenticate(any());
        sequence.verify(sessions).consumeRefresh("refresh", 42L);
        sequence.verify(sessions).save(renewed, original);
    }

    private AuthAssuranceContext evidence(long user, long time) {
        return new AuthAssuranceContext(user, AuthAssuranceLevel.MEDIUM, "pwd mfa otp", time, time, "atlas");
    }
}
