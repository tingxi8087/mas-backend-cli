# mas-cms 来源

- 仓库：https://github.com/tingxi8087/mas-cms
- 分支：main
- 提交：515b38cdf61638e2cd665bd2c23b13e2ca68230d
- 重新导入日期：2026-12-03

以此提交升级 Paper Ink 布局、公共组件和演示参考，手动保留真实业务、认证和部署配置；不导入上游演示授权逻辑。独立的本地 mas-cms 项目未修改。

保留上游布局、样式、公共组件和 hooks。开发约定与复用入口已合并到本目录 AGENTS.md，以当前项目为准。适配 Bun workspace 和 /web-cms/ 部署路径。AdminAccounts、RoleManage、RuntimeLogs、AuditLogs 已接入真实后端；上游 UserCurd 和演示代码保留但不注册路由。

列表沿用 SearchTableForm、useBasePageTable、useElementBottomDistance，表单采用 ref.open(config)，角色权限采用右侧 Drawer 和分组选择。登录、菜单及操作按钮接入真实权限。安装遵循本项目 Bun 约定，启动和验收方式见根目录 [README.md](../../README.md)。
