# Web UI

Atlas 管理控制台使用 React、Vite 和 Ant Design 5。浅色、深色和用户选择的主色由 `src/App.jsx` 中的 `ConfigProvider` 统一管理。

## 开发规范

- 延续当前目录的 JSX 或 TSX 写法。页面和专属组件放在 `src/pages` 下对应功能目录。跨页面复用的组件放在 `src/components`，表格和上传优先查看 `smart-table` 和 `smart-upload`。
- 路由与登录状态使用 `src/router` 的现有机制。接口调用放在 `src/services` 并复用请求封装，沿用已有的鉴权、错误处理和响应解析。页面按场景处理加载、空数据和失败状态。
- 新增可见文案沿用现有 i18n 用法，翻译键同步更新 `src/locale/zh.json` 和 `src/locale/en.json`。自定义交互提供清晰的可访问名称和键盘操作。

## 组件与主题

- 优先复用现有的 Ant Design 封装。按钮、表单、表格、弹窗、标签页和常规布局优先使用 Ant Design 组件。通过组件公开的 props、`classNames`、`styles` 或主题配置调整样式。消息、通知和确认框优先通过 `App.useApp()` 获取实例，继承当前主题。
- 自定义 DOM、组件和第三方控件的主题样式必须从当前 Ant Design 主题取值。在组件内使用 `const { token } = theme.useToken();`，按语义选用 token，例如用 `colorBgContainer` 设置容器背景、`colorTextSecondary` 设置次要文字、`colorBorderSecondary` 设置分隔线、`colorPrimary` 设置主色。
- 独立 CSS 中的悬停、焦点、选中和禁用状态，可在主题变量作用域内引用现有的 `--ant-*` 变量，例如 `var(--ant-control-item-bg-hover)`。也可将 `theme.useToken()` 的值通过组件根元素的 CSS 自定义属性传给样式表。
- 主题相关的背景、文字、边框、阴影和状态色使用 token，避免硬编码色值或用 Tailwind 的固定配色、`dark:` 规则另行维护一套主题。Tailwind 或普通 CSS 可继续用于布局、响应式断点和其他与主题无关的样式。

可参考 `src/pages/account-settings/index.jsx` 中 `Tabs`、`Flex` 和主题 token 的用法。

## 本地验证

- 在 `web-ui/` 使用 `npm run dev` 开发，使用 `npm run build` 验证构建。界面改动应在浅色、深色和至少一种非默认主色下检查，覆盖改动涉及的交互状态及弹层。
