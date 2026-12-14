package com.atlas.auth.service.provider;

import com.atlas.common.crypto.digest.DigestUtils;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.properties.SecurityProperties;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

import java.time.Instant;
import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AtlasIdTokenVerifierTest {

    @Test
    void verifiesSignatureIssuerAudienceSubjectNonceAndOriginalTime() throws Exception {
        var key = new RSAKeyGenerator(2048).generate();
        ObjectProvider<JwtDecoder> decoder = mock(ObjectProvider.class);
        when(decoder.getObject()).thenReturn(NimbusJwtDecoder.withPublicKey(key.toRSAPublicKey()).build());
        var settings = mock(SecurityProperties.class);
        when(settings.getIssuerUrl()).thenReturn("https://atlas.example");
        var verifier = new AtlasIdTokenVerifier(decoder, settings);
        Instant now = Instant.now();
        long at = now.minusSeconds(50).getEpochSecond();
        var claims = new JWTClaimsSet.Builder().issuer("https://atlas.example").subject("42")
                .audience("web").issueTime(Date.from(now)).expirationTime(Date.from(now.plusSeconds(90)))
                .claim("nonce", DigestUtils.sha256("state")).claim("acr", "urn:atlas:acr:medium")
                .claim("auth_time", at).claim("amr", List.of("pwd", "mfa", "otp")).build();
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256), claims);
        jwt.sign(new RSASSASigner(key));
        String value = jwt.serialize();
        var result = verifier.verify(value, "web", "state", "42");
        assertEquals(AuthAssuranceLevel.MEDIUM, result.level());
        assertEquals(at, result.mfaVerifiedAt());
        assertThrows(JwtException.class, () -> verifier.verify(value, "other", "state", "42"));
        assertThrows(JwtException.class, () -> verifier.verify(value, "web", "different", "42"));
        assertThrows(JwtException.class, () -> verifier.verify(value, "web", "state", "43"));
        assertThrows(JwtException.class, () -> verifier.verify(value + "abc", "web", "state", "42"));
        when(settings.getIssuerUrl()).thenReturn("https://other.example");
        assertThrows(JwtException.class, () -> verifier.verify(value, "web", "state", "42"));
    }
}
