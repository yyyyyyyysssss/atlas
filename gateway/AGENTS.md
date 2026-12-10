# Gateway

Spring Cloud Gateway Server MVC 是 Atlas 的外部 API 入口，负责路由、鉴权、限流和客户端证书转发。启动类为 `com.atlas.gateway.GatewayApplication`，默认端口为 `9090`。

## 开发规范

- 路由匹配和路径变换放在现有路由配置中，鉴权逻辑沿用安全过滤链和授权管理器。修改环境相关的网关配置时，复用已有的配置属性和环境变量。
- 新增或调整路由时同时检查前缀处理、规则顺序和访问权限，保持下游接口契约。资源归属与数据范围校验由对应服务执行。

## 修改与验证

- 路由配置在 `src/main/resources/application*.yaml`。`/api/{user,auth,file,notification}/**` 转发时剥离前两级路径，`/file/**` 单独路由并保留路径。改动时对照各 profile、服务端 Controller、Vite 和 Nginx 代理。
- HTTP 鉴权从 `GatewaySecurityConfig` 和 `RequestPathAuthorizationManager` 入手。改动路由匹配或鉴权时，核对公开路径、需要登录的路径和权限规则的顺序，并验证请求转发前的外部路径与下游实际收到的路径。
- 证书登录经过 `ClientCertificateFilterFunction`。修改证书转发时保留现有可信来源边界，并验证有效证书和缺少证书的请求。涉及 SSE 或文件响应时检查代理的缓冲和超时。
