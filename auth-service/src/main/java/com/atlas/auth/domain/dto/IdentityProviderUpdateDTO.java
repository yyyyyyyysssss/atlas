package com.atlas.auth.domain.dto;

import jakarta.validation.constraints.Size;

public record IdentityProviderUpdateDTO(
        @Size(min = 1, max = 64) String name,
        Boolean enabled,
        Boolean useProxy
) {
}
