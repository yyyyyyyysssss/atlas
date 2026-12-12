package com.atlas.auth.domain.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record IdentityProviderOidcUpdateDTO(
        @NotBlank @Size(max = 128) String clientName,
        @NotBlank @Size(max = 512) String clientId,
        @NotBlank @Size(max = 512) @Pattern(regexp = "/(?!/)[A-Za-z0-9._~/-]+") String redirectUrl,
        @NotEmpty @Size(max = 64) List<@NotNull @Pattern(regexp = "[\\x21\\x23-\\x5B\\x5D-\\x7E]{1,256}") String> scopes,
        @NotNull JsonNode extraParams,
        @Size(min = 1, max = 4096) String clientSecret
) {
}
