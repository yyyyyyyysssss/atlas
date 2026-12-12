# User Service

负责用户资料、组织、岗位、角色、菜单、权限和数据范围。启动类为 `com.atlas.user.UserServiceApplication`，默认端口为 `9091`。

## 开发规范

- 管理接口使用请求 DTO 和返回 VO，沿用 `mapping` 中的 MapStruct 映射。组织、角色等跨表写入在 Service 层维护事务边界。
- 查询沿用已有数据权限机制。新增查询或批量操作时，核对调用者的数据范围与目标记录归属。

## 修改与验证

- 管理接口见 `controller/system`。修改 `UserInternalController` 时同步核对 `common-core` 中的 `UserApi` 和跨服务调用方，尤其是用户认证资料、个人资料和用户查询接口。
- 权限改动沿角色、权限 URL 和数据范围配置检查。查询变更核对 `@DataPermission`、`common-mybatis` 中的 `DataScopeHandler` 和 `DataPermissionContext`，以及对应 Mapper/XML。写操作同时检查调用者对目标资源的权限。
- 字段或持久化改动同步核对 DTO/VO、MapStruct 映射、实体、`src/main/resources/mapper` 和 `sharding.yaml`。权限相关的现有 SQL 位于 `src/main/resources/scripts/sql`。验证覆盖允许访问和超出数据范围的场景。
