package com.atlas.auth.domain.dto;

import com.fasterxml.jackson.annotation.JsonTypeInfo;

@JsonTypeInfo(
        use = JsonTypeInfo.Id.CLASS,
        property = "@class"
)
public record CertificateAuthenticationContext(
        Long userId,
        String fingerprint
) {
}
