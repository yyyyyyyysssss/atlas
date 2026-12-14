package com.atlas.auth.service;

import com.atlas.auth.domain.dto.AuthAssuranceContext;

import com.atlas.auth.config.security.oauth2.CustomClientSettings;
import com.atlas.auth.domain.dto.SsoProviderAuthorizeUrlResponse;
import com.atlas.auth.domain.dto.ThirdPartyAuthRequestContext;
import com.atlas.auth.domain.vo.QrAuthStatusVO;
import com.atlas.auth.domain.vo.QrAuthTicketVO;
import com.atlas.auth.enums.SsoProviderProtocol;
import com.atlas.auth.enums.ThirdPartyAuthAction;
import com.atlas.common.core.exception.BusinessException;
import com.atlas.common.core.utils.JsonUtils;
import com.atlas.common.crypto.digest.DigestUtils;
import com.atlas.common.redis.utils.RedisHelper;
import com.atlas.common.security.properties.SecurityProperties;
import com.atlas.common.crypto.random.SecureRandomUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.server.authorization.authentication.OAuth2AuthorizationCodeRequestAuthenticationToken;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository;
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class QrAuthService {

    private final RedisHelper redisHelper;

    private final SecurityProperties securityProperties;

    private final RegisteredClientRepository registeredClientRepository;

    private final ObjectProvider<ThirdPartyLoginProviderFactory> thirdPartyLoginProviderFactoryProvider;

    /**
     * 二维码有效期（秒）
     */
    private static final long EXPIRE_SECONDS = 300;

    private static final String PENDING = "PENDING";
    private static final String SCANNED = "SCANNED";
    private static final String CONFIRMED = "CONFIRMED";
    private static final String EXPIRED = "EXPIRED";

    private static final String QR_SCENE_KEY = "auth:qr:scene:";

    private static final String SELF_PROVIDER = "atlas";

    public QrAuthTicketVO ticket(String clientId, String redirectUri, String scope, String state, String codeChallenge,String codeChallengeMethod) {
        RegisteredClient registeredClient = registeredClientRepository.findByClientId(clientId);
        if(registeredClient == null){
            throw new BusinessException("客户端不存在");
        }
        // 检查传入的 redirectUri 是否在注册的允许列表中
        if (!registeredClient.getRedirectUris().contains(redirectUri)) {
            throw new BusinessException("非法重定向地址");
        }
        // 检查传入的 scope 是否属于该客户端允许的范围
        Set<String> authorizedScopes = registeredClient.getScopes();
        for (String s : scope.split(" ")) {
            if (!authorizedScopes.contains(s)) {
                throw new BusinessException("包含未授权的 Scope: " + s);
            }
        }

        String sceneId = SecureRandomUtils.generate(32);

        String redisKey = QR_SCENE_KEY + sceneId;
        Map<String, Object> context = new HashMap<>();
        context.put("status", PENDING);
        context.put("clientId", clientId);
        context.put("redirectUri", redirectUri);
        context.put("scope", scope);
        context.put("state", state);
        if (StringUtils.hasText(codeChallenge)) {
            context.put("code_challenge", codeChallenge);
            // 如果客户端没传 method，按照 OAuth2 规范默认使用 S256
            context.put("code_challenge_method", StringUtils.hasText(codeChallengeMethod) ? codeChallengeMethod : "S256");
        }
        redisHelper.addHash(redisKey,context,Duration.ofSeconds(EXPIRE_SECONDS));

        ClientSettings clientSettings = registeredClient.getClientSettings();
        String logoUri = clientSettings.getSetting(CustomClientSettings.LOGO_URI);
        log.info("生成二维码登录凭证: {}", sceneId);
        String url = UriComponentsBuilder.fromPath("/oauth2/qr/scan")
                .queryParam("scene_id", sceneId)
                .queryParam("client_name", registeredClient.getClientName())
                .queryParam("logo_uri", logoUri)
                .queryParam("scope", scope)
                .queryParam("redirect_uri", redirectUri)
                .build()
                .toUriString();
        String qrUrl = securityProperties.getUiUrl() + url;
        return QrAuthTicketVO
                .builder()
                .sceneId(sceneId)
                .qrUrl(qrUrl)
                .expireSeconds(EXPIRE_SECONDS)
                .build();
    }

    public void scan(String sceneId){
        String redisKey = QR_SCENE_KEY + sceneId;
        Map<String, Object> context = redisHelper.getHashAll(redisKey);
        if (context == null || context.isEmpty()) {
            throw new BusinessException("二维码已过期，请刷新");
        }
        String currentStatus = (String) context.get("status");
        if (PENDING.equals(currentStatus)) {
            redisHelper.addHash(redisKey, "status", SCANNED);
        }
    }

    public void confirm(String sceneId, Long userId, AuthAssuranceContext assurance){
        String redisKey = QR_SCENE_KEY + sceneId;
        Map<String, Object> context = redisHelper.getHashAll(redisKey);
        if (context == null || context.isEmpty()) {
            throw new BusinessException("二维码不存在或已过期");
        }
        String currentStatus = (String)context.get("status");

        if(EXPIRED.equals(currentStatus)){
            throw new BusinessException("二维码已过期");
        }

        if (CONFIRMED.equals(currentStatus)) {
            throw new BusinessException("请勿重复确认");
        }

        String clientId = context.get("clientId").toString();
        String redirectUri = context.get("redirectUri").toString();
        String scope = context.get("scope").toString();
        String state = context.get("state").toString();

        Map<String, String> extraParams = new HashMap<>();
        extraParams.put("prompt", "none");
        extraParams.put("nonce", DigestUtils.sha256(state));
        extraParams.put("client_id", clientId);
        extraParams.put("redirect_uri", redirectUri);
        extraParams.put("scope", scope);

        if (context.containsKey("code_challenge")) {
            extraParams.put("code_challenge", context.get("code_challenge").toString());
            extraParams.put("code_challenge_method", context.get("code_challenge_method").toString());
        }
        ThirdPartyLoginProviderFactory thirdPartyLoginProviderFactory = thirdPartyLoginProviderFactoryProvider.getIfAvailable();

        SsoProviderAuthorizeUrlResponse response = thirdPartyLoginProviderFactory.getProvider(SELF_PROVIDER, SsoProviderProtocol.OIDC)
                .getAuthorizeUrl(ThirdPartyAuthRequestContext.of(ThirdPartyAuthAction.LOGIN,state, null), extraParams);

        String authorizeUrlWithSceneId = UriComponentsBuilder.fromUriString(response.url())
                .queryParam("scene_id", sceneId)
                .build()
                .toUriString();

        Map<String, Object> updates = new HashMap<>();
        updates.put("status", CONFIRMED);
        updates.put("userId", userId);
        if (assurance != null && assurance.userId().equals(userId)) {
            updates.put("assurance", JsonUtils.toJson(assurance));
        }
        updates.put("authorizeUrl", authorizeUrlWithSceneId);
        redisHelper.addHash(redisKey, updates, Duration.ofMinutes(1));
        log.info("qr confirm, sceneId: {}",sceneId);
    }

    public QrAuthStatusVO status(String sceneId) {
        String redisKey = QR_SCENE_KEY + sceneId;
        Map<String, Object> map = redisHelper.getHashAll(redisKey);
        if (map == null || map.isEmpty()) {
            return QrAuthStatusVO
                    .builder()
                    .status(EXPIRED)
                    .build();
        }
        String status = (String) map.get("status");
        String authorizeUrl = (String) map.get("authorizeUrl");
        log.debug("检查二维码状态 sceneId: {}, 状态: {}", sceneId, status);
        return QrAuthStatusVO
                .builder()
                .status(status)
                .authorizeUrl(authorizeUrl)
                .build();
    }

    public record ConfirmedScene(Long userId, AuthAssuranceContext assurance) {}

    /**
     * 核验并消费扫码场景凭证（阅后即焚）
     * * @param sceneId 场景ID
     * @return 绑定并确认登录的用户ID
     * @throws OAuth2AuthenticationException 当二维码未确认、过期或不存在时抛出
     */
    public ConfirmedScene verifyAndConsumeScene(String sceneId, OAuth2AuthorizationCodeRequestAuthenticationToken request) {
        String redisKey = QR_SCENE_KEY + sceneId;
        Map<String, Object> context = redisHelper.getHashAll(redisKey);
        Map<String, Object> parameters = request.getAdditionalParameters();
        if (CollectionUtils.isEmpty(context) || !CONFIRMED.equals(context.get("status"))
                || !Objects.equals(context.get("clientId"), request.getClientId())
                || !Objects.equals(context.get("redirectUri"), request.getRedirectUri())
                || !Objects.equals(context.get("state"), request.getState())
                || !request.getScopes().equals(Set.copyOf(List.of(context.get("scope").toString().split(" "))))
                || !Objects.equals(context.get("code_challenge"), parameters.get("code_challenge"))
                || !Objects.equals(context.get("code_challenge_method"), parameters.get("code_challenge_method"))
                || !"none".equals(parameters.get("prompt"))) {
            throw new OAuth2AuthenticationException("invalid_scene_id");
        }

        // 并发请求即使读到同一份已确认数据，也只有成功删除凭证的请求可以继续。
        if (!Boolean.TRUE.equals(redisHelper.delete(redisKey))) {
            throw new OAuth2AuthenticationException("invalid_scene_id");
        }
        Long userId = Long.valueOf(context.get("userId").toString());
        AuthAssuranceContext assurance = context.get("assurance") instanceof String json
                ? JsonUtils.parseObject(json, AuthAssuranceContext.class) : null;
        return new ConfirmedScene(userId, assurance);
    }

}
