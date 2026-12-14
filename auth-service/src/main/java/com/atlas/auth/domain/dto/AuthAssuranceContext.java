package com.atlas.auth.domain.dto;

import com.atlas.common.security.enums.AuthAssuranceLevel;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

/** 服务端认证结果。时间为 Unix 秒，令牌续期不更新认证时间。 */
public record AuthAssuranceContext(Long userId, AuthAssuranceLevel level, String methods,
                                   long authenticatedAt, Long mfaVerifiedAt, String identityProvider) {

    public AuthAssuranceContext {
        Objects.requireNonNull(userId);
        Objects.requireNonNull(level);
        if (methods == null || methods.isBlank() || authenticatedAt <= 0
                || (mfaVerifiedAt != null && (mfaVerifiedAt <= 0 || mfaVerifiedAt > authenticatedAt))) {
            throw new IllegalArgumentException("Invalid authentication context");
        }
    }

    public String acr() {
        return "urn:atlas:acr:" + level.name().toLowerCase(Locale.ROOT);
    }

    public static AuthAssuranceLevel fromAcr(String acr) {
        return switch (acr) {
            case "urn:atlas:acr:high" -> AuthAssuranceLevel.HIGH;
            case "urn:atlas:acr:medium" -> AuthAssuranceLevel.MEDIUM;
            case "urn:atlas:acr:low" -> AuthAssuranceLevel.LOW;
            case null, default -> null;
        };
    }

    public List<String> amr() {
        return List.of(methods.split(" "));
    }
}
