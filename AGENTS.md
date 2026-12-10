# Atlas 仓库协作指南

Atlas 是统一身份认证与授权平台。先阅读本文件，再查看目标服务目录下的 `AGENTS.md`。跨服务改动同时参考涉及的服务指南。

## 仓库导航

- 后端由根 `pom.xml` 聚合。服务指南见 [gateway](gateway/AGENTS.md)、[auth-service](auth-service/AGENTS.md)、[user-service](user-service/AGENTS.md)、[file-service](file-service/AGENTS.md) 和 [notification-service](notification-service/AGENTS.md)。
- `atlas-common/` 存放通用接口、响应、安全、数据访问、Redis 和加密组件。业务逻辑放在对应服务。
- [web-ui](web-ui/AGENTS.md) 是 React/Vite 管理控制台，`atlas-docs/` 是 Docusaurus 接入文档。两个目录各自管理依赖。

## 构建与验证

- 后端使用 JDK 21 和 Maven。在仓库根目录运行 `mvn -pl <模块路径> -am test` 验证单个模块及其依赖，跨模块改动可运行 `mvn verify`。Spring 默认使用 `dev` profile，运行依赖和配置以目标服务为准。
- 在 `web-ui/` 或 `atlas-docs/` 运行 `npm ci` 和 `npm run build`。开发入口分别是 `npm run dev` 和 `npm start`。

## 开发规范

- 使用 UTF-8，保留文件末尾换行，遵循所在模块的格式和命名。改动保持在任务范围内，避免全文件重排。
- 后端业务接口沿用 Controller、Service、Mapper 的分层。Controller 校验请求 DTO，Service 负责业务规则和事务边界，Mapper 负责数据访问。沿用已有 DTO/VO、MapStruct 映射、`Result` 和异常处理。协议端点、文件和 SSE 保持各自的响应格式。
- 修改公共 API、数据库结构、Redis 状态或事件载荷时，检查所有读写方和已有数据。复用现有公共实现，保持调用契约，明确记录有意引入的兼容性变化。
- 凭据通过现有环境变量或密钥配置提供。文档和示例使用占位符，日志避免记录敏感值。交付时说明执行过的验证和未覆盖的场景。
