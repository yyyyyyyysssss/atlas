package com.atlas.auth.domain.dto;

import jakarta.validation.constraints.NotBlank;

public record CertificateVerifyDTO(
        @NotBlank(message = "证书挑战码不能为空")
        String challenge
) {
}
