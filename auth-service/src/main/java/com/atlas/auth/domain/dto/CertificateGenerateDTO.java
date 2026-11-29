package com.atlas.auth.domain.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;

public record CertificateGenerateDTO(

        String label,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @NotBlank(message = "密码不能为空")
        String password,

        @NotBlank(message = "ticket不能为空")
        String ticket


) {
}
