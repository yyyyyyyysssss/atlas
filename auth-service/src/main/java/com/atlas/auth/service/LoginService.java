package com.atlas.auth.service;


import com.atlas.auth.config.security.mfa.*;
import com.atlas.auth.domain.dto.*;
import com.atlas.common.core.utils.JsonUtils;
import com.atlas.common.crypto.random.SecureRandomUtils;
import com.atlas.common.security.enums.AuthAssuranceLevel;
import com.atlas.common.security.enums.ClientType;
import com.atlas.common.security.model.SecurityUser;
import com.atlas.common.security.model.TokenInfo;
import com.atlas.common.security.model.TokenResponse;
import com.atlas.common.security.repository.SecurityContextStore;
import com.atlas.common.security.service.TokenService;
import com.atlas.common.security.token.*;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.ott.OneTimeTokenAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
@RequiredArgsConstructor
@Slf4j
public class LoginService {

    private final AuthenticationManager authenticationManager;

    private final SecurityContextStore securityContextStore;

    private final TokenService tokenService;

    private final SessionControlService sessionControlService;

    private final MfaTicketRepository mfaTicketRepository;

    private final CookieService cookieService;

    private final AuthAssurancePolicyService authAssurancePolicyService;

    private final SessionAssuranceService sessionAssuranceService;

    // 验证码/手机号登录
    public TokenResponse loginCaptcha(CaptchaLoginDTO captchaLoginDTO) {
        CaptchaAuthenticationToken captchaAuthenticationToken = new CaptchaAuthenticationToken(
                captchaLoginDTO.identity(),
                captchaLoginDTO.captcha(),
                captchaLoginDTO.captchaType().name()
        );
        return login(captchaAuthenticationToken, captchaLoginDTO.clientType());
    }

    // 常规账密登录
    public TokenResponse loginPassword(PasswordLoginDTO passwordLoginDTO) {
        UsernamePasswordAuthenticationToken usernamePasswordAuthenticationToken = new UsernamePasswordAuthenticationToken(
                passwordLoginDTO.username(), passwordLoginDTO.password()
        );
        return login(usernamePasswordAuthenticationToken, passwordLoginDTO.clientType());
    }

    // 凭证式一次性 Token 登录 (OTT)
    public TokenResponse loginOtt(OttLoginDTO ottLoginDTO) {
        OneTimeTokenAuthenticationToken oneTimeTokenAuthenticationToken = new OneTimeTokenAuthenticationToken(
                ottLoginDTO.token()
        );
        return login(oneTimeTokenAuthenticationToken, ottLoginDTO.clientType());
    }

    // FIDO2 / WebAuthn 生物特征或硬件密钥登录
    public TokenResponse loginWebauthn(WebauthnLoginDTO webauthnLoginDTO) {
        WebauthnAuthenticationToken webauthnAuthenticationToken = new WebauthnAuthenticationToken(webauthnLoginDTO.webauthnAuthenticationRequest());
        return login(webauthnAuthenticationToken, webauthnLoginDTO.clientType());
    }

    // web3钱包登录
    public TokenResponse loginWeb3(Web3LoginDTO web3LoginDTO) {
        Web3WalletAuthenticationToken web3WalletAuthenticationToken = new Web3WalletAuthenticationToken(web3LoginDTO.web3Id(), web3LoginDTO.signature());
        return login(web3WalletAuthenticationToken, web3LoginDTO.clientType());
    }

    // 证书认证
    public TokenResponse loginCertificate(CertificateLoginDTO certificateLoginDTO) {
        CertificateAuthenticationToken certificateAuthenticationToken =
                CertificateAuthenticationToken.unauthenticated(certificateLoginDTO.challenge(), certificateLoginDTO.codeVerifier());
        return login(certificateAuthenticationToken, certificateLoginDTO.clientType());
    }

    // 第三方 OAuth2 / 外部身份源导入登录
    public TokenResponse loginThirdParty(ThirdPartyLoginDTO thirdPartyLoginDTO) {
        return loginThirdParty(thirdPartyLoginDTO, null);
    }

    public TokenResponse loginThirdParty(ThirdPartyLoginDTO thirdPartyLoginDTO, AuthAssuranceContext verified) {
        ThirdPartyAuthenticationToken thirdPartyAuthenticationToken = new ThirdPartyAuthenticationToken(thirdPartyLoginDTO.userId(), null);
        return login(thirdPartyAuthenticationToken, thirdPartyLoginDTO.clientType(), verified);
    }


    public TokenResponse loginMfa(MfaLoginDTO mfaLoginDTO) {
        JsonNode credential = mfaLoginDTO.credential();
        MfaCredential mfaCredential = switch (mfaLoginDTO.mfaType()) {
            case TOTP -> JsonUtils.convert(credential, TotpMfaCredential.class);
            case BACKUP_CODE -> JsonUtils.convert(credential, BackupCodeMfaCredential.class);
            case GESTURE -> JsonUtils.convert(credential, GestureMfaCredential.class);
        };
        MfaAuthenticationToken mfaAuthenticationToken = new MfaAuthenticationToken(mfaLoginDTO.ticket(), mfaCredential, mfaLoginDTO.mfaType());
        return login(mfaAuthenticationToken, null);
    }

    /**
     * 核心多渠道收拢登录方法（模板方法模式）
     *
     * @param authenticationToken 各个渠道组装的、未认证的 Authentication 载体
     * @param clientType          客户端类型 (Web, App, MiniProgram) 用于做多端动态会话隔离
     * @return 统一的 Token 响应体（可能包含最终真 Token，或者 MFA 拦截信号）
     */
    private TokenResponse login(Authentication authenticationToken, ClientType clientType) {
        return login(authenticationToken, clientType, null);
    }

    private TokenResponse login(Authentication authenticationToken, ClientType clientType,
                                AuthAssuranceContext verified) {
        Authentication authenticate = authenticationManager.authenticate(authenticationToken);
        String firstMethod = null;
        if (authenticate instanceof MfaAuthenticationToken mfa && mfa.getDetails() instanceof MfaChallenge challenge) {
            clientType = challenge.getClientType();
            firstMethod = challenge.getFirstMethod();
            mfa.setDetails(clientType);
        }
        if (clientType == null) {
            throw new BadCredentialsException("客户端类型不能为空");
        }
        SecurityUser securityUser = (SecurityUser) authenticate.getPrincipal();
        AuthAssuranceLevel requiredLevel = authAssurancePolicyService.determineRequiredLevel(securityUser);
        AuthAssuranceContext assurance = authAssurancePolicyService.inherit(verified, securityUser.getId(), Instant.now());
        if (assurance == null) {
            assurance = authAssurancePolicyService.local(authenticate, securityUser.getId(), firstMethod);
        }
        AuthAssuranceLevel currentLevel = assurance.level();

        // 如果当前登录方式的等级低于用户期望的等级，触发 MFA 拦截
        if (currentLevel.getRank() < requiredLevel.getRank()) {
            MfaChallenge mfaChallenge = createMfaChallenge(securityUser.getId(), clientType, assurance, requiredLevel);
            return TokenResponse.mfaRequired(mfaChallenge.getChallengeId(), requiredLevel, securityUser.getPreferredMfaType(), securityUser.getActiveMfaStrategies());
        }

        // 会话控制
        sessionControlService.kickOutExcessiveSessions(securityUser.getId(), clientType);

        return issueLoginToken(authenticate, clientType, assurance);
    }

    /**
     * 依托低频高安全的 RefreshToken 延长会话周期的核心刷新方法
     * 采用“滚动刷新(Token Rotation)”机制，每次调用都将物理作废旧凭证
     */
    public TokenResponse refreshToken(RefreshTokenDTO refreshTokenDTO) {
        RefreshAuthenticationToken refreshAuthenticationToken = new RefreshAuthenticationToken(
                refreshTokenDTO.token(),
                refreshTokenDTO.token()
        );
        Authentication authenticate = authenticationManager.authenticate(refreshAuthenticationToken);
        SecurityUser securityUser = (SecurityUser) authenticate.getPrincipal();

        // 移除旧会话
        String oldTokenId = ((RefreshAuthenticationToken) authenticate).getOldTokenId();
        sessionControlService.removeSession(securityUser.getId(), oldTokenId, refreshTokenDTO.clientType());

        AuthAssuranceContext original = sessionAssuranceService.consumeRefresh(refreshTokenDTO.token(), securityUser.getId());
        return issueLoginToken(authenticate, refreshTokenDTO.clientType(), original);
    }

    private TokenResponse issueLoginToken(Authentication authenticate, ClientType clientType, AuthAssuranceContext assurance) {
        if (!authenticate.isAuthenticated()) {
            throw new BadCredentialsException("Unauthenticated");
        }
        if (!(authenticate.getPrincipal() instanceof SecurityUser securityUser)) {
            throw new BadCredentialsException("Unsupported principal");
        }
        securityUser.setClientType(clientType);
        // 发证
        TokenInfo token = tokenService.createToken(securityUser, clientType, true);
        sessionAssuranceService.save(token, assurance);
        String tokenId = token.id();
        securityUser.setTokenId(tokenId);

        // 存储 (Context)
        SecurityContext securityContext = SecurityContextHolder.createEmptyContext();
        securityContext.setAuthentication(authenticate);
        securityContextStore.saveContext(securityContext, tokenId);
        SecurityContextHolder.setContext(securityContext);

        // 注册会话
        sessionControlService.registerSession(securityUser.getId(), tokenId, token.access().expiresIn(), clientType);

        if(ClientType.WEB.equals(clientType)){
            long remainingSeconds = Math.max((token.access().expiresIn() - System.currentTimeMillis()) / 1000, 0);
            cookieService.setAccessToken(token.access().value(), Duration.ofSeconds(remainingSeconds));
            return TokenResponse.success();
        }

        return TokenResponse.success(token);
    }

    private MfaChallenge createMfaChallenge(Long userId,
                                            ClientType clientType,
                                            AuthAssuranceContext assurance,
                                            AuthAssuranceLevel requiredLevel){
        String challengeId = SecureRandomUtils.generate();
        MfaChallenge mfaChallenge = MfaChallenge.builder()
                .challengeId(challengeId)
                .userId(userId)
                .clientType(clientType)
                .currentLevel(assurance.level())
                .firstMethod(assurance.methods())
                .requiredLevel(requiredLevel)
                .build();
        mfaTicketRepository.save(mfaChallenge);
        return mfaChallenge;
    }

}
