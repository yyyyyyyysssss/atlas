# Auth Service

负责登录、凭据、Token 与会话、MFA、应用接入和认证审计。启动类为 `com.atlas.auth.AuthServiceApplication`，默认端口为 `9096`。

## 开发规范

- 新增认证方式时复用现有认证过滤链和 Provider 结构。协议请求解析、认证判定和成功或失败响应沿用对应协议的转换器、Provider 和 Handler。
- 凭据验证、会话签发与撤销沿用现有服务。调整临时状态时同步核对 Redis key、TTL、序列化和消费语义，并检查重试及多实例行为。

## 修改与验证

- 通用认证从 `com.atlas.auth.config.security.SecurityConfig` 和 `config/security/provider` 入手。OAuth2/OIDC 授权服务器见 `OAuth2AuthorizationServerConfig`，SAML 2.0 和 CAS 实现在各自的协议包。
- 修改登录、续期、退出、回调或 MFA 时，核对相应的过滤链、前端登录状态及网关路由。涉及 JWT 或 Redis 状态时，核对 `common-security` 中的 `JwtUtils`、安全上下文存储以及相关调用方。
- 保留协议端点现有的重定向、响应格式和错误语义，以及签名、过期、回调与一次性凭据消费规则。按改动验证正常流程，以及适用的无效回调、过期、重复提交或项目范围外访问。
- 调整面向接入方的 OAuth2/OIDC 行为时，同步核对 `../atlas-docs/docs/oauth2` 下的接入文档。
