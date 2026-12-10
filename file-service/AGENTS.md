# File Service

负责文件上传、下载、文件记录和临时访问。启动类为 `com.atlas.file.FileServiceApplication`，默认端口为 `9097`。

## 开发规范

- Controller 复用文件服务层处理上传和访问。两种存储后端共用的行为放在 `AbstractFileService` 或现有公共服务中，存储差异由对应实现处理。
- 调整分片上传或删除流程时，检查文件记录与存储对象的一致性，并覆盖重试或部分失败后的状态。

## 修改与验证

- 上传从 `FileUploadController` 入手，下载和临时访问分别见 `FileAccessController`、`FileTemporaryAccessController`。网关对 `/api/file/**` 和 `/file/**` 的路径处理不同，修改接口时同时核对调用方与代理。
- 存储共用逻辑见 `AbstractFileService`，具体实现见 `LocalFileServiceImpl` 和 `MinioFileServiceImpl`。改动共用契约时检查两个实现及相关配置。改动 `FileInternalController` 时同步核对 `common-core` 中的 `FileApi`。
- 按改动验证简单上传或分片初始化、上传、合并和重试，以及下载授权、临时链接有效期和已有下载响应语义。
