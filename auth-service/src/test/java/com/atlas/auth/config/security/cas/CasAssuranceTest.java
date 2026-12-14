package com.atlas.auth.config.security.cas;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.auth.domain.dto.UserInfo;
import com.atlas.auth.domain.entity.CasRegisteredClient;
import com.atlas.auth.service.CasRegisteredClientService;
import com.atlas.auth.service.SessionAssuranceService;
import com.atlas.auth.service.UserInfoService;
import com.atlas.common.redis.utils.RedisHelper;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.model.SecurityUser;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CasAssuranceTest {

    @Test
    void onlyCas3ReturnsAssuranceAttributesFromTicket() {
        String service = "https://app.example";
        var redis = mock(RedisHelper.class);
        var users = mock(UserInfoService.class);
        var clients = mock(CasRegisteredClientService.class);
        var sessions = mock(SessionAssuranceService.class);
        var cas = new CasService(redis, users, clients, null, sessions, null);
        var user = new SecurityUser();
        user.setId(42L);
        var context = new AuthAssuranceContext(42L, AuthAssuranceLevel.MEDIUM, "pwd mfa otp", 1234, 1234L, "atlas");
        when(sessions.current(user)).thenReturn(context);
        when(users.loadByUserId(42L)).thenReturn(new UserInfo("42", "user", null, null, null, null, null, null, Map.of()));
        when(clients.getEnabledByService(service)).thenReturn(mock(CasRegisteredClient.class));
        when(redis.setIfAbsent(anyString(), any(), any())).thenReturn(true);
        String ticket = cas.issueServiceTicket(service, user);
        var captured = ArgumentCaptor.forClass(CasTicketContext.class);
        verify(redis).setIfAbsent(anyString(), captured.capture(), any());
        assertEquals(context, captured.getValue().assurance());
        when(redis.getValueAndDelete(anyString(), eq(CasTicketContext.class))).thenReturn(captured.getValue());
        String xml = cas.validateServiceTicket(CasTicketValidationRequest.service(ticket, service, null, CasProtocolVersion.CAS_3));
        assertTrue(xml.contains("<cas:acr>urn:atlas:acr:medium</cas:acr>"));
        assertTrue(xml.contains("<cas:amr>pwd mfa otp</cas:amr>"));
        assertTrue(xml.contains("<cas:auth_time>1234</cas:auth_time>"));
        String legacy = cas.validateServiceTicket(CasTicketValidationRequest.service(ticket, service, null, CasProtocolVersion.CAS_2));
        assertFalse(legacy.contains("cas:attributes"));
    }
}
