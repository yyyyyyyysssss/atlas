package com.atlas.auth.domain.vo;

import com.fasterxml.jackson.annotation.JsonInclude;

public record CertificateChallengeVO(
        String challenge,
        long expiresInSeconds,
        @JsonInclude(JsonInclude.Include.NON_NULL) CertificateIdentifier certificate
) {

    public record CertificateIdentifier(String fingerprintSuffix) {
    }
}
