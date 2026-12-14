package com.atlas.auth.service.provider;

import com.atlas.auth.config.exception.AuthErrorCode;
import com.atlas.auth.config.exception.ThirdPartyAuthException;
import com.atlas.auth.domain.dto.*;
import com.atlas.auth.domain.vo.ThirdPartyCallbackVO;
import com.atlas.auth.enums.SsoProviderProtocol;
import com.atlas.common.core.utils.JsonUtils;
import com.atlas.common.crypto.digest.DigestUtils;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.util.StringUtils;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import jakarta.annotation.Resource;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

/**
 * @Description
 * @Author ys
 * @Date 2026/5/8 14:58
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AtlasLoginProvider extends AbstractThirdPartyLoginProvider {

    @Resource
    protected OAuth2ProviderEngine oAuth2ProviderEngine;

    @Resource
    private AtlasIdTokenVerifier idTokenVerifier;

    @Override
    public String getProviderName() {
        return "atlas";
    }

    @Override
    public SsoProviderProtocol protocol() {
        return SsoProviderProtocol.OAUTH2;
    }

    @Override
    public SsoProviderAuthorizeUrlResponse getAuthorizeUrl(ThirdPartyAuthRequestContext requestContext, Map<String, String> extraParams) {
        OAuth2ProviderSettings auth2ProviderSettings = ssoProviderService.getSettings(getProviderName(), SsoProviderProtocol.OAUTH2);
        if (auth2ProviderSettings == null) {
            throw new ThirdPartyAuthException(AuthErrorCode.THIRD_PARTY_PROVIDER_NOT_FOUND, getProviderName(), SsoProviderProtocol.OAUTH2);
        }
        String state = generateState(requestContext);
        extraParams = extraParams == null ? new HashMap<>() : new HashMap<>(extraParams);
        extraParams.put("state", state);
        extraParams.put("nonce", DigestUtils.sha256(state));
        return oAuth2ProviderEngine.buildAuthorizeUrl(auth2ProviderSettings, extraParams);
    }

    @Override
    public SsoProviderAuthorizeUrlResponse getQrScanUrl(ThirdPartyAuthRequestContext requestContext) {
        String state = generateState(requestContext);
        Map<String, String> extraParams = Map.of("state", state);
        OAuth2ProviderSettings auth2ProviderSettings = ssoProviderService.getSettings(getProviderName(), SsoProviderProtocol.OAUTH2);
        if (auth2ProviderSettings == null) {
            throw new ThirdPartyAuthException(AuthErrorCode.THIRD_PARTY_PROVIDER_NOT_FOUND, getProviderName(), SsoProviderProtocol.OAUTH2);
        }
        return oAuth2ProviderEngine.buildQrScanUrl(auth2ProviderSettings,extraParams);
    }

    @Override
    public ThirdPartyCallbackVO authenticate(ThirdPartyLoginRequest request) {
        OAuth2LoginRequest oauth2 = (OAuth2LoginRequest)request;
        return processCallback(oauth2.code(),oauth2.state(),oauth2.codeVerifier());
    }

    public ThirdPartyCallbackVO processCallback(String code,String state,String codeVerifier) {
        String providerName = getProviderName();

        // 校验state
        ThirdPartyStateContext stateContext = validateState(state);

        // 获取配置
        OAuth2ProviderSettings auth2ProviderSettings = ssoProviderService.getSettings(providerName, SsoProviderProtocol.OAUTH2);
        if (auth2ProviderSettings == null) {
            throw new ThirdPartyAuthException(AuthErrorCode.THIRD_PARTY_PROVIDER_NOT_FOUND, providerName, SsoProviderProtocol.OAUTH2);
        }
        OAuth2UserInfo oAuth2UserInfo;
        AuthAssuranceContext assurance = null;
        try {
            // 获取token
            AtlasTokenResponse atlasTokenResponse = oAuth2ProviderEngine.fetchToken(providerName, auth2ProviderSettings, code, codeVerifier, AtlasTokenResponse.class);

            // 根据token获取用户信息
            OAuth2ProviderToken oAuth2ProviderToken = new OAuth2ProviderToken(atlasTokenResponse.accessToken, atlasTokenResponse.tokenType);
            AtlasUserInfoResponse atlasUserInfoResponse = oAuth2ProviderEngine.fetchUserInfo(providerName, auth2ProviderSettings, oAuth2ProviderToken, AtlasUserInfoResponse.class);

            if (StringUtils.hasText(atlasTokenResponse.idToken())) {
                assurance = idTokenVerifier.verify(atlasTokenResponse.idToken(), auth2ProviderSettings.clientId(),
                        state, atlasUserInfoResponse.sub());
            }
            Map<String, Object> extraInfo = JsonUtils.convert(atlasUserInfoResponse, new TypeReference<>() {});
            oAuth2UserInfo = OAuth2UserInfo
                    .builder()
                    .provider(providerName)
                    .sub(atlasUserInfoResponse.sub)
                    .fullName(atlasUserInfoResponse.name)
                    .avatar(atlasUserInfoResponse.picture)
                    .email(atlasUserInfoResponse.email)
                    .emailVerified(atlasUserInfoResponse.emailVerified)
                    .phone(atlasUserInfoResponse.phoneNumber)
                    .extraInfo(extraInfo)
                    .build();
        } catch (OAuth2ProviderEngine.OAuth2ProviderException | JwtException e){
            log.warn("[{}] OAUTH2 认证失败", getProviderName(), e);
            throw new ThirdPartyAuthException(AuthErrorCode.THIRD_PARTY_AUTH_FAILED, getProviderName(), SsoProviderProtocol.OAUTH2);
        }

        return dispatchFederatedIdentity(oAuth2UserInfo, stateContext, assurance);
    }

    private record AtlasTokenResponse(
            @JsonProperty("access_token") String accessToken,
            @JsonProperty("refresh_token") String refreshToken,
            @JsonProperty("id_token") String idToken,
            @JsonProperty("token_type") String tokenType,
            @JsonProperty("expires_in") Integer expiresIn,
            String scope
    ) {}

    private record AtlasUserInfoResponse(
            String sub,

            String name,

            @JsonProperty("preferred_username")
            String preferredUsername,

            @JsonProperty("phone_number")
            String phoneNumber,

            String picture,

            String email,

            @JsonProperty("email_verified")
            Boolean emailVerified
    ) {}
}
