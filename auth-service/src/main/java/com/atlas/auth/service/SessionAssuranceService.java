package com.atlas.auth.service;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.common.core.utils.JsonUtils;
import com.atlas.common.crypto.digest.DigestUtils;
import com.atlas.common.redis.utils.RedisHelper;
import com.atlas.common.security.model.SecurityUser;
import com.atlas.common.security.model.TokenInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.Instant;

/** 与访问令牌和刷新令牌分别绑定，避免续期依赖已到期的 SecurityContext。 */
@Service
@RequiredArgsConstructor
public class SessionAssuranceService {

    private static final String SESSION = "auth:assurance:session:";
    private static final String REFRESH = "auth:assurance:refresh:";
    private final RedisHelper redis;

    public void save(TokenInfo token, AuthAssuranceContext context) {
        if (context == null) {
            return;
        }
        String json = JsonUtils.toJson(context);
        store(SESSION + token.id(), json, token.access());
        if (token.refresh() != null) {
            store(REFRESH + DigestUtils.sha256(token.refresh().value()), json, token.refresh());
        }
    }

    private void store(String key, String json, TokenInfo.Token token) {
        Duration ttl = Duration.between(Instant.now(), Instant.ofEpochMilli(token.expiresIn()));
        if (ttl.toMillis() > 0) {
            redis.setValue(key, json, ttl);
        }
    }

    public AuthAssuranceContext current(SecurityUser user) {
        return StringUtils.hasText(user.getTokenId())
                ? read(redis.getValue(SESSION + user.getTokenId()), user.getId()) : null;
    }

    // 仅在刷新令牌验证成功后调用，轮换时一次性转移原认证记录。
    public AuthAssuranceContext consumeRefresh(String refreshToken, Long userId) {
        return read(redis.getValueAndDelete(REFRESH + DigestUtils.sha256(refreshToken)), userId);
    }

    private AuthAssuranceContext read(Object value, Long userId) {
        if (!(value instanceof String json)) {
            return null;
        }
        AuthAssuranceContext context = JsonUtils.parseObject(json, AuthAssuranceContext.class);
        return context != null && context.userId().equals(userId) ? context : null;
    }
}
