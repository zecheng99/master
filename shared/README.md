# 云同步配置面板

Spendex、ProFast、跡、日录和这一年使用 `cloud-sync-ui.js`。默认只显示同步密钥。已配置的服务地址和密钥工具在「高级设置」，各应用可选的导入导出在「备份与恢复」。面板在成功同步后关闭，错误、离线和部分完成状态会保留面板。

模块负责显示和操作状态。应用通过 `getConfig` 和 `onSave` 接入各自的存储和同步协议。应用完成实际同步后调用 `setStatus(message, 'success')`。尚有记录待处理时使用 `working` 或 `idle`，失败、离线及部分完成分别使用 `error`、`offline` 和 `partial`。用户取消配置更换时，`onSave` 返回 `false`。后台同步仅在用户已提交表单且本轮成功时关闭面板。

原生 JS 应用加载 `../shared/cloud-sync-ui.js?v=4`，按需传入 `dialog: true`、`ids`、`backup` 和 `onDisconnect`。断开后保留本机和云端记录。已配置密钥时才显示断开按钮。「这一年」在现有 React 弹窗内嵌同一表单，构建时将共享模块打包。

更新共享脚本时同时更新引用和 Service Worker 的静态资源清单及缓存版本。React 应用重新构建即生成新的资源和缓存版本。已安装的 PWA 在线更新后可离线重开，已有本机数据和连接配置继续使用。
