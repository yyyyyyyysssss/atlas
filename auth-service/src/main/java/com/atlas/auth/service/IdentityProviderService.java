package com.atlas.auth.service;

import com.atlas.auth.config.exception.AuthServiceException;
import com.atlas.auth.domain.dto.CasProviderSettings;
import com.atlas.auth.domain.dto.IdentityProviderOidcUpdateDTO;
import com.atlas.auth.domain.dto.IdentityProviderUpdateDTO;
import com.atlas.auth.domain.dto.LdapProviderSettings;
import com.atlas.auth.domain.dto.OAuth2ProviderSettings;
import com.atlas.auth.domain.dto.OidcProviderSettings;
import com.atlas.auth.domain.dto.Saml2ProviderSettings;
import com.atlas.auth.domain.dto.SsoSettings;
import com.atlas.auth.domain.entity.SsoProvider;
import com.atlas.auth.domain.entity.SsoProviderSettings;
import com.atlas.auth.domain.vo.IdentityProviderVO;
import com.atlas.auth.enums.SsoProviderProtocol;
import com.atlas.auth.event.AuditLogEvent;
import com.atlas.common.core.utils.JsonUtils;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class IdentityProviderService {

    private static final Set<String> MANAGED_PROVIDERS = Set.of("github", "google", "atlas");
    private static final Map<String, Set<String>> OIDC_EXTRA_PARAMS = Map.of(
            "authorize", Set.of("prompt", "access_type", "include_granted_scopes", "login_hint",
                    "hd", "max_age", "ui_locales", "acr_values", "claims", "display", "audience", "resource"),
            "token", Set.of("audience", "resource")
    );

    private final SsoProviderService providers;
    private final SsoProviderSettingsService settings;
    private final Validator validator;
    private final ApplicationEventPublisher events;

    public List<IdentityProviderVO> list() {
        return providers.lambdaQuery()
                .in(SsoProvider::getProvider, MANAGED_PROVIDERS)
                .orderByAsc(SsoProvider::getProvider)
                .list().stream()
                .map(IdentityProviderService::toView)
                .toList();
    }

    static boolean isManaged(String code) {
        return MANAGED_PROVIDERS.contains(code.toLowerCase(Locale.ROOT));
    }

    public SsoSettings getProtocol(String code, String protocolName) {
        SsoProviderProtocol protocol = parseProtocol(protocolName);
        if (!isManaged(code)) {
            throw new AuthServiceException("该身份源不支持页面配置");
        }
        SsoProvider provider = providers.getProvider(code);
        if (provider == null) {
            throw new AuthServiceException("未找到已有的身份源");
        }
        return providers.getSettings(provider.getProvider(), protocol);
    }

    @Transactional
    public SsoSettings saveProtocol(String code, String protocolName, JsonNode body, Long userId) {
        SsoProviderProtocol protocol = parseProtocol(protocolName);
        if (!isManaged(code) || !body.isObject() || body.isEmpty()) {
            throw new AuthServiceException("请提交有效的身份源及协议配置");
        }
        // 锁定身份源，已有协议及首次保存使用同一事务边界。
        SsoProvider provider = providers.lambdaQuery()
                .eq(SsoProvider::getProvider, code)
                .last("FOR UPDATE")
                .one();
        if (provider == null) {
            throw new AuthServiceException("未找到可管理的身份源");
        }
        SsoProviderSettings row = findProtocol(provider.getProvider(), protocol);
        Map<String, Object> current = row == null || row.getSettings() == null ? Map.of() : row.getSettings();
        SsoSettings configuration = assembleProtocol(provider.getProvider(), protocol, body, current);

        providers.saveSettings(provider.getProvider(), protocol, configuration);
        events.publishEvent(new AuditLogEvent(userId, "保存身份源协议配置", provider.getProvider() + ":" + protocol.name()));
        return providers.getSettings(provider.getProvider(), protocol);
    }

    private SsoSettings assembleProtocol(String provider, SsoProviderProtocol protocol, JsonNode body, Map<String, Object> current) {
        ObjectNode existing = JsonUtils.getMapper().valueToTree(current);
        ObjectNode merged = existing.deepCopy();
        mergeSettings(merged, body);
        return switch (protocol) {
            case OIDC -> {
                if (!body.has("clientName") && !StringUtils.hasText(merged.path("clientName").asText())) {
                    merged.put("clientName", provider);
                }
                if (!merged.has("scopes")) {
                    String scope = merged.path("scope").asText("openid profile email");
                    var scopes = merged.putArray("scopes");
                    for (String item : scope.trim().split("\\s+")) {
                        scopes.add(item);
                    }
                }
                if (!body.hasNonNull("clientSecret")) {
                    merged.remove("clientSecret");
                }
                merged.set("extraParams", body.has("extraParams") ? body.get("extraParams")
                        : JsonUtils.getMapper().createObjectNode());
                IdentityProviderOidcUpdateDTO dto = convert(merged, IdentityProviderOidcUpdateDTO.class);
                if (!validator.validate(dto).isEmpty()) {
                    throw new AuthServiceException("OIDC 配置字段格式不正确");
                }
                if (!dto.scopes().contains("openid")) {
                    throw new AuthServiceException("OIDC 的 Scope 必须包含 openid");
                }
                URI redirect = URI.create(dto.redirectUrl());
                if (!redirect.normalize().equals(redirect)) {
                    throw new AuthServiceException("回调路径不能包含相对路径段");
                }
                if (dto.clientSecret() != null && !StringUtils.hasText(dto.clientSecret())) {
                    throw new AuthServiceException("客户端密钥不能为空");
                }
                String issuer = merged.path("issuerUrl").asText("");
                String existingIssuer = text(current, "issuerUrl");
                if (existingIssuer == null) {
                    if (!"{{baseUrl}}".equals(issuer)) {
                        requireHttpsUrl(issuer);
                    }
                } else if (body.has("issuerUrl") && !existingIssuer.equals(body.path("issuerUrl").asText())) {
                    throw new AuthServiceException("已有 OIDC 身份源的 Issuer URL 不可变更");
                }
                Object storedParams = current.get("extraParams");
                Map<String, Map<String, String>> params = body.has("extraParams")
                        ? validateExtraParams(dto.extraParams(), JsonUtils.getMapper().valueToTree(storedParams))
                        : editableExtraParams(storedParams);
                OidcProviderSettings.ExtraParams extraParams = new OidcProviderSettings.ExtraParams(
                        mergeExtraParams(storedParams, params, "authorize"),
                        mergeExtraParams(storedParams, params, "token"));
                String secret = dto.clientSecret();
                if (secret == null && StringUtils.hasText(text(current, "clientSecret"))) {
                    OidcProviderSettings saved = providers.getSettings(provider, protocol);
                    secret = saved.clientSecret();
                }
                yield new OidcProviderSettings(dto.clientName().trim(), dto.clientId().trim(), secret,
                        dto.redirectUrl(), String.join(" ", dto.scopes().stream().distinct().toList()), issuer, extraParams);
            }
            case OAUTH2 -> {
                if (body.path("clientSecret").asText().trim().startsWith("${")) {
                    throw new AuthServiceException("页面不能配置新的环境变量密钥引用");
                }
                if (!body.hasNonNull("clientSecret")) {
                    String stored = text(current, "clientSecret");
                    if (StringUtils.hasText(stored) && !stored.trim().matches("^\\$\\{.+}$")) {
                        OAuth2ProviderSettings saved = providers.getSettings(provider, protocol);
                        merged.put("clientSecret", saved.clientSecret());
                    }
                }
                OAuth2ProviderSettings configuration = convert(merged, OAuth2ProviderSettings.class);
                requireSettings("OAuth2", configuration.clientId(), configuration.redirectUrl());
                yield configuration;
            }
            case SAML2 -> {
                validateSamlReferences(body, existing);
                Saml2ProviderSettings configuration = convert(merged, Saml2ProviderSettings.class);
                requireSettings("SAML2", configuration.entityId());
                if (configuration.acs() == null || configuration.acs().binding() == null
                        || !StringUtils.hasText(configuration.acs().location())) {
                    throw new AuthServiceException("SAML2 必须配置 ACS 地址及绑定方式");
                }
                yield configuration;
            }
            case CAS -> {
                CasProviderSettings configuration = convert(merged, CasProviderSettings.class);
                requireSettings("CAS", configuration.loginUrl(), configuration.serviceUrl(), configuration.serviceValidateUrl());
                yield configuration;
            }
            case LDAP -> {
                if (!body.hasNonNull("bindPassword") && StringUtils.hasText(text(current, "bindPassword"))) {
                    LdapProviderSettings saved = providers.getSettings(provider, protocol);
                    merged.put("bindPassword", saved.bindPassword());
                }
                LdapProviderSettings configuration = convert(merged, LdapProviderSettings.class);
                requireSettings("LDAP", configuration.url());
                yield configuration;
            }
        };
    }

    private static void requireSettings(String protocol, String... values) {
        for (String value : values) {
            if (!StringUtils.hasText(value)) {
                throw new AuthServiceException(protocol + " 缺少必填配置");
            }
        }
    }

    private static void mergeSettings(ObjectNode target, JsonNode submitted) {
        submitted.properties().forEach(field -> {
            JsonNode current = target.get(field.getKey());
            if (current instanceof ObjectNode object && field.getValue().isObject()) {
                mergeSettings(object, field.getValue());
            } else if (!field.getValue().isNull()) {
                target.set(field.getKey(), field.getValue());
            }
        });
    }

    private static void validateSamlReferences(JsonNode body, JsonNode current) {
        JsonNode metadata = body.get("metadataUrl");
        if (metadata != null && !metadata.isNull() && !metadata.equals(current.get("metadataUrl"))) {
            requireHttpsUrl(metadata.asText());
        }
        JsonNode credentials = body.path("assertingparty").path("verification").path("credentials");
        if (!credentials.isMissingNode()
                && !credentials.equals(current.path("assertingparty").path("verification").path("credentials"))) {
            for (JsonNode credential : credentials) {
                if (!credential.path("certificateLocation").asText().startsWith("text:")) {
                    throw new AuthServiceException("新增的 SAML 证书必须使用 text: 格式");
                }
            }
        }
    }

    private static void requireHttpsUrl(String value) {
        try {
            URI uri = URI.create(value);
            if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null && uri.getFragment() == null) {
                return;
            }
        } catch (IllegalArgumentException ignored) {
            // 不把提交的地址返回给调用方。
        }
        throw new AuthServiceException("协议地址必须是有效的 HTTPS URL");
    }

    private static SsoProviderProtocol parseProtocol(String name) {
        try {
            return SsoProviderProtocol.valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new AuthServiceException("不支持的身份源协议");
        }
    }

    private static <T> T convert(JsonNode json, Class<T> type) {
        try {
            return JsonUtils.convert(json, type);
        } catch (IllegalArgumentException ex) {
            throw new AuthServiceException("协议配置字段格式不正确");
        }
    }

    private SsoProviderSettings findProtocol(String code, SsoProviderProtocol protocol) {
        return settings.lambdaQuery()
                .eq(SsoProviderSettings::getProvider, code)
                .eq(SsoProviderSettings::getProtocol, protocol)
                .one();
    }

    @Transactional
    public IdentityProviderVO update(String code, IdentityProviderUpdateDTO dto, Long userId) {
        if (!isManaged(code)) {
            throw new AuthServiceException("该身份源不支持页面配置");
        }
        if (dto.name() == null && dto.enabled() == null && dto.useProxy() == null) {
            throw new AuthServiceException("请至少提交一个身份源字段");
        }
        if (dto.name() != null && !StringUtils.hasText(dto.name())) {
            throw new AuthServiceException("身份源名称不能为空");
        }
        SsoProvider provider = providers.lambdaQuery()
                .eq(SsoProvider::getProvider, code)
                .last("FOR UPDATE")
                .one();
        if (provider == null) {
            throw new AuthServiceException("未找到已有的身份源");
        }
        if (dto.name() != null) {
            provider.setName(dto.name().trim());
        }
        if (dto.enabled() != null) {
            provider.setEnabled(dto.enabled());
        }
        if (dto.useProxy() != null) {
            provider.setUseProxy(dto.useProxy());
        }
        if (!providers.updateById(provider)) {
            throw new AuthServiceException("保存身份源配置失败");
        }
        events.publishEvent(new AuditLogEvent(userId, "编辑身份源配置", provider.getProvider()));
        return toView(provider);
    }

    private static IdentityProviderVO toView(SsoProvider provider) {
        return new IdentityProviderVO(provider.getProvider(), provider.getName(),
                Boolean.TRUE.equals(provider.getEnabled()), Boolean.TRUE.equals(provider.getUseProxy()),
                provider.getCreateTime(), provider.getUpdateTime());
    }

    private static Map<String, Map<String, String>> validateExtraParams(JsonNode json, JsonNode stored) {
        if (!json.isObject()) {
            throw new AuthServiceException("扩展参数必须是 JSON 对象");
        }
        Map<String, Map<String, String>> params = new LinkedHashMap<>();
        json.properties().forEach(group -> {
            Set<String> permitted = OIDC_EXTRA_PARAMS.get(group.getKey());
            if (permitted == null || !group.getValue().isObject()) {
                throw new AuthServiceException("扩展参数只支持 authorize 和 token 对象");
            }
            Map<String, String> values = new LinkedHashMap<>();
            group.getValue().properties().forEach(param -> {
                if (!permitted.contains(param.getKey())) {
                    if (param.getValue().equals(stored.path(group.getKey()).path(param.getKey()))) {
                        return;
                    }
                    throw new AuthServiceException("扩展参数包含不支持的字段");
                }
                if (!param.getValue().isTextual() || param.getValue().asText().length() > 4096) {
                    throw new AuthServiceException("扩展参数值必须为最多 4096 字符的字符串");
                }
                values.put(param.getKey(), param.getValue().asText());
            });
            params.put(group.getKey(), values);
        });
        return params;
    }

    private static Map<String, Map<String, String>> editableExtraParams(Object raw) {
        Map<String, Object> stored = objectMap(raw);
        Map<String, Map<String, String>> result = new LinkedHashMap<>();
        OIDC_EXTRA_PARAMS.forEach((group, permitted) -> {
            Map<String, String> values = new LinkedHashMap<>();
            objectMap(stored.get(group)).forEach((name, value) -> {
                if (permitted.contains(name) && value instanceof String string) {
                    values.put(name, string);
                }
            });
            if (!values.isEmpty()) {
                result.put(group, values);
            }
        });
        return result;
    }

    private static Map<String, String> mergeExtraParams(Object raw, Map<String, Map<String, String>> submitted, String group) {
        Map<String, String> values = new LinkedHashMap<>();
        objectMap(objectMap(raw).get(group)).forEach((name, value) -> {
            if (!OIDC_EXTRA_PARAMS.get(group).contains(name) && value != null) {
                values.put(name, value.toString());
            }
        });
        values.putAll(submitted.getOrDefault(group, Map.of()));
        return values;
    }

    private static Map<String, Object> objectMap(Object raw) {
        Map<String, Object> result = new LinkedHashMap<>();
        if (raw instanceof Map<?, ?> map) {
            map.forEach((key, value) -> {
                if (key instanceof String name) {
                    result.put(name, value);
                }
            });
        }
        return result;
    }

    private static String text(Map<String, Object> config, String key) {
        return config.get(key) instanceof String value ? value : null;
    }
}
