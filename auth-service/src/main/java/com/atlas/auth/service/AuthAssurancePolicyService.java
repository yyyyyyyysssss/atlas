package com.atlas.auth.service;

import com.atlas.auth.domain.dto.AuthAssuranceContext;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.model.SecurityUser;
import com.atlas.common.security.token.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.ott.OneTimeTokenAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class AuthAssurancePolicyService {

    private final Duration inheritanceMaxAge;

    public AuthAssurancePolicyService(@Value("${security.assurance.inheritance-max-age:PT30M}") Duration inheritanceMaxAge) {
        this.inheritanceMaxAge = inheritanceMaxAge;
    }

    public AuthAssuranceLevel determineRequiredLevel(SecurityUser securityUser) {
        return securityUser.isMfaEnabled() ? AuthAssuranceLevel.MEDIUM : AuthAssuranceLevel.LOW;
    }

    public AuthAssuranceContext local(Authentication authentication, Long userId, String firstMethod) {
        long now = Instant.now().getEpochSecond();
        AuthAssuranceLevel level = authentication instanceof AssuranceLevelAware aware
                && aware.getAssuranceLevel() != null ? aware.getAssuranceLevel() : AuthAssuranceLevel.LOW;
        String methods = switch (authentication) {
            case UsernamePasswordAuthenticationToken ignored -> "pwd";
            case OneTimeTokenAuthenticationToken ignored -> "otp";
            case CaptchaAuthenticationToken ignored -> "otp";
            case CertificateAuthenticationToken ignored -> "x509";
            case WebauthnAuthenticationToken ignored -> "webauthn";
            case Web3WalletAuthenticationToken ignored -> "wallet";
            case ThirdPartyAuthenticationToken ignored -> "federated";
            case MfaAuthenticationToken mfa -> {
                String factor = switch (mfa.getMfaType()) {
                    case TOTP -> "otp";
                    case GESTURE -> "gesture";
                    case BACKUP_CODE -> "recovery";
                };
                yield (firstMethod == null ? "" : firstMethod + " ") + "mfa " + factor;
            }
            default -> "other";
        };
        return new AuthAssuranceContext(userId, level, methods, now,
                authentication instanceof MfaAuthenticationToken ? now : null, "atlas");
    }

    // 跨会话最多继承 MEDIUM，不把原设备的硬件能力迁移到新设备。
    public AuthAssuranceContext inherit(AuthAssuranceContext source, Long userId, Instant now) {
        if (source == null || !source.userId().equals(userId)
                || source.authenticatedAt() > now.getEpochSecond()) {
            return null;
        }
        long verified = source.mfaVerifiedAt() == null ? source.authenticatedAt() : source.mfaVerifiedAt();
        boolean recent = now.getEpochSecond() - verified < inheritanceMaxAge.toSeconds();
        AuthAssuranceLevel level = recent && source.level().getRank() >= AuthAssuranceLevel.MEDIUM.getRank()
                ? AuthAssuranceLevel.MEDIUM : AuthAssuranceLevel.LOW;
        return new AuthAssuranceContext(userId, level, source.methods(), source.authenticatedAt(),
                source.mfaVerifiedAt(), source.identityProvider());
    }
}
