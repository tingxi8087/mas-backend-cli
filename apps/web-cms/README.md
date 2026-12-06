# MAS 管理后台

基于新版 mas-cms 的 React、Paper Ink、Less 管理后台，接入本项目真实认证与管理接口。

安装、配置、部署和数据库准备以[根 README](../../README.md)为准；开发遵循 [AGENTS.md](AGENTS.md)，组件用法见[复用指南](docs/reuse-guide.md)。在项目根目录执行 `bun install --frozen-lockfile` 和 `bun run dev`；后台开发地址为 http://127.0.0.1:18102/，构建后由后端提供 `/web-cms/`。

实际页面包括前台用户、管理员账号、前后台角色、数据库、接口调试、运行日志和审计。保留的 UserCurd、图表、编辑器等上游演示仅作为组件用法参考，不注册业务路由，不提供真实登录能力。

验证命令（从项目根目录执行）：

```bash
bun run typecheck
bun run --cwd apps/web-cms lint
bun run --cwd apps/web-cms test
bun run build
```

真实业务浏览器验收使用 `test:e2e:debug` 和独立测试库，见根 README。原始演示测试不适用于本项目路由。
