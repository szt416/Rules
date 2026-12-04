# AgentRouter Surge 自动签到

## 文件
- `AgentRouter_Signin_Surge.sgmodule`：每天 09:00 执行，超时 120 秒。
- `AgentRouter_Signin_Surge.js`：登录签到、查询额度、按个人日志核验并发送 Surge 通知。

## 使用
1. 在 Surge 安装并启用 `.sgmodule`。
2. 打开模块参数，分别填写 `email` 和 `password`。密码只填在你自己的 Surge 模块参数中，不要发给别人，也不要把带参数的配置/备份公开分享。
3. 手动运行一次 `AgentRouter签到` 测试；成功后再等待每日 09:00 定时任务。
4. 脚本将登录请求发送到默认 `https://agentrouter.org`，不会做 MITM，也不会把凭据写入脚本日志或通知。登录后按原作者逻辑检查 `/api/log/self/`；若接口不可用，会明确提示日志未核验，不会伪报核验成功。

模块参数为空时，脚本仍兼容原作者的 Surge 持久化键 `AGENTROUTER_ACCOUNTS` / `AGENTROUTER_ACCOUNT`；模块内填写的单账号优先。原版 BoxJS 配置不是该模块的必需依赖。

## 安全与限制
- 邮箱和密码由 AgentRouter 登录接口接收；确保你信任目标服务。
- 账号参数保存在本机 Surge 模块实例中。导出配置、截图或分享模块参数前请先清除凭据。
- 当前模块参数界面适配单账号；需要多账号时可通过原作者支持的 `AGENTROUTER_ACCOUNTS` 持久化 JSON 数组配置。
- 尚未使用真实账号执行签到；发布前只做了 JavaScript 语法检查。真实签到结果以 Surge 通知和站点个人日志为准。
