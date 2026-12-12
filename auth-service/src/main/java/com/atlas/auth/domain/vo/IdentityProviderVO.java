package com.atlas.auth.domain.vo;

import java.time.LocalDateTime;

public record IdentityProviderVO(
        String provider,
        String name,
        boolean enabled,
        boolean useProxy,
        LocalDateTime createTime,
        LocalDateTime updateTime
) {
}
