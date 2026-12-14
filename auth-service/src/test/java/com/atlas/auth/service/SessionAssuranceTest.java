package com.atlas.auth.service;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.common.redis.utils.RedisHelper;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.model.MfaType;
import com.atlas.common.security.model.SecurityUser;
import com.atlas.common.security.model.TokenInfo;
import com.atlas.common.security.token.MfaAuthenticationToken;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SessionAssuranceTest {

    private final AuthAssurancePolicyService policy = new AuthAssurancePolicyService(Duration.ofMinutes(30));

    @Test
    void passwordAndSecondFactorProduceDistinctEvidence() {
        var password = UsernamePasswordAuthenticationToken.authenticated("user", null, List.of());
        var first = policy.local(password, 42L, null);
        assertEquals(AuthAssuranceLevel.LOW, first.level());
        assertNull(first.mfaVerifiedAt());
        var mfa = MfaAuthenticationToken.authenticated("user", MfaType.TOTP, AuthAssuranceLevel.MEDIUM, List.of());
        var second = policy.local(mfa, 42L, first.methods());
        assertEquals(List.of("pwd", "mfa", "otp"), second.amr());
        assertEquals(second.authenticatedAt(), second.mfaVerifiedAt());
        assertEquals(AuthAssuranceLevel.MEDIUM, second.level());
    }

    @Test
    void inheritanceIsBoundToSubjectTimeAndLevel() {
        var high = new AuthAssuranceContext(42L, AuthAssuranceLevel.HIGH, "webauthn", 1000, null, "atlas");
        assertNull(policy.inherit(high, 43L, Instant.ofEpochSecond(1000)));
        assertNull(policy.inherit(high, 42L, Instant.ofEpochSecond(999)));
        var inherited = policy.inherit(high, 42L, Instant.ofEpochSecond(2799));
        assertEquals(AuthAssuranceLevel.MEDIUM, inherited.level());
        assertEquals(1000, inherited.authenticatedAt());
        assertEquals(AuthAssuranceLevel.LOW, policy.inherit(inherited, 42L, Instant.ofEpochSecond(2800)).level());
    }

    @Test
    void refreshTransfersOriginalEvidenceOnceWithoutResettingTime() {
        RedisHelper redis = mock(RedisHelper.class);
        Map<String, Object> values = new HashMap<>();
        doAnswer(call -> values.put(call.getArgument(0), call.getArgument(1)))
                .when(redis).setValue(anyString(), any(), any(Duration.class));
        when(redis.getValue(anyString())).thenAnswer(call -> values.get(call.getArgument(0)));
        when(redis.getValueAndDelete(anyString())).thenAnswer(call -> values.remove(call.getArgument(0)));
        var sessions = new SessionAssuranceService(redis);
        SecurityUser user = new SecurityUser();
        user.setId(42L);
        user.setTokenId("id");
        assertNull(sessions.current(user));
        long expiry = System.currentTimeMillis() + 60000;
        var token = new TokenInfo("id", new TokenInfo.Token("access", expiry),
                new TokenInfo.Token("refresh", expiry + 60000), null);
        var original = new AuthAssuranceContext(42L, AuthAssuranceLevel.MEDIUM, "pwd mfa otp", 1000, 1000L, "atlas");
        sessions.save(token, original);
        assertEquals(original, sessions.current(user));
        user.setId(43L);
        assertNull(sessions.current(user));
        assertNull(sessions.consumeRefresh("other", 42L));
        assertEquals(original, sessions.consumeRefresh("refresh", 42L));
        assertNull(sessions.consumeRefresh("refresh", 42L));
    }
}
