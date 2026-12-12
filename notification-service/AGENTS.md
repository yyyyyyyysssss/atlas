# Notification Service

负责通知模板、渠道分发、公告、站内消息和 SSE。启动类为 `com.atlas.notification.NotificationServiceApplication`，默认端口为 `9099`。

## 开发规范

- 通知请求沿用 `NotificationRequest` 和现有渠道分发逻辑。新增模板时核对场景名、变量及所支持的渠道。
- 改动事件处理时保持接收者范围，并检查重试、重复投递和多实例消费对站内消息与 SSE 的影响。

## 修改与验证

- 发送和订阅入口见 `NotificationController`，模板在 `src/main/resources/templates`。改动通知契约时沿 `common-core` 的 `NotificationApi`、`NotificationRequest`、模板变量及消费方检查兼容性。
- SSE 会话管理和跨实例广播见 `SseSessionManager`、`SseNotificationBroadcastConsumer`。修改事件名或载荷时同步核对 `../web-ui/src/sse` 中的订阅方。
- 涉及实时投递时，按改动验证用户定向或广播、断线重连和心跳，并检查网关及 Nginx 的流式响应超时和缓冲。涉及模板或渠道时核对对应模板渲染及接收目标。
