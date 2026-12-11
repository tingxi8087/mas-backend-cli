import { test, expect, type Page } from "@playwright/test";

async function signIn(page: Page, account: string, password: string) {
  await page.goto("/web-cms/");
  await page.getByPlaceholder("用户名").fill(account);
  await page.getByPlaceholder("密码", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^登\s*录$/ }).click();
  await expect(page.getByText("前台用户管理", { exact: true }).first()).toBeVisible();
}

test("管理员 CRUD、分组授权、受限身份与超级管理员保护", async ({ page, request, browser, baseURL }, info) => {
  const suffix = Date.now();
  const account = `a${suffix}`;
  const password = "Admin-browser-123!";
  const newPassword = "Reset-admin-browser-123!";
  const roleCode = `reader_${suffix}`;
  const roleName = `只读验收${suffix}`;
  const adminAccount = process.env.E2E_ADMIN_ACCOUNT ?? "admin";
  const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "123456";
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await signIn(page, adminAccount, adminPassword);

  await page.goto("/web-cms/#/admin/roles");
  await page.getByRole("button", { name: "添加角色", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "添加后台角色", exact: true });
  await dialog.getByRole("textbox", { name: "角色标识", exact: true }).fill(roleCode);
  await dialog.getByRole("textbox", { name: "角色名称", exact: true }).fill(roleName);
  const group = dialog.getByRole("region", { name: "管理员账号", exact: true });
  // 先验证分组全选，再取消写权限，只保留读取权限。
  await group.getByRole("checkbox", { name: "管理员账号", exact: true }).check();
  await expect(group.getByRole("checkbox", { name: "查看账号", exact: true })).toBeChecked();
  for (const permission of ["创建账号", "编辑账号", "启停账号", "重置密码"]) {
    await group.getByRole("checkbox", { name: new RegExp(permission) }).uncheck();
  }
  await dialog.getByRole("checkbox", { name: "查看角色", exact: true }).check();
  await dialog.getByRole("checkbox", { name: "查看用户", exact: true }).check();
  await page.screenshot({ path: info.outputPath("admin-permission-groups.png"), fullPage: true });
  await dialog.getByRole("button", { name: /^保\s*存$/ }).click();
  await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
  await page.getByRole("form", { name: "查询条件" }).getByRole("textbox", { name: "角色名称", exact: true }).fill(roleName);
  await page.getByRole("button", { name: /^查\s*询$/ }).click();
  const roleRow = page.getByRole("row").filter({ has: page.getByRole("cell", { name: roleName, exact: true }) });
  await expect(roleRow).toBeVisible();
  await roleRow.getByRole("button", { name: /^编\s*辑$/ }).click();
  dialog = page.getByRole("dialog", { name: "编辑后台角色", exact: true });
  await expect(dialog.getByRole("checkbox", { name: "查看账号", exact: true })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: /创建账号/ })).not.toBeChecked();
  await dialog.getByRole("button", { name: /^取\s*消$/ }).click();
  await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);

  await page.goto("/web-cms/#/admin/users");
  await page.getByRole("form", { name: "查询条件" }).getByRole("textbox", { name: "账号", exact: true }).fill(adminAccount);
  await page.getByRole("button", { name: /^查\s*询$/ }).click();
  const superRow = page.getByRole("row").filter({ has: page.getByRole("cell", { name: adminAccount, exact: true }) });
  const accountsTable = page.getByRole("table").filter({ has: superRow });
  const originalViewport = page.viewportSize()!;
  for (const width of [1505, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await accountsTable.evaluate(table => ({
      table: table.getBoundingClientRect().width,
      viewport: table.parentElement!.clientWidth,
    }));
    expect(Math.abs(sizes.table - Math.max(sizes.viewport, 1100))).toBeLessThanOrEqual(1);
    expect(sizes.viewport < 1100).toBe(width < 1505);
    const more = superRow.getByRole("button", { name: "更多", exact: true });
    const offset = await more.evaluate(button => {
      const range = document.createRange();
      range.selectNodeContents(button.querySelector(".pi-button__content")!);
      const text = range.getBoundingClientRect();
      const icon = button.querySelector("svg")!.getBoundingClientRect();
      return text.y + text.height / 2 - icon.y - icon.height / 2;
    });
    expect(Math.abs(offset)).toBeLessThanOrEqual(1);
    await info.attach(`账号表格-${width}`, { body: await page.screenshot(), contentType: "image/png" });
    await info.attach(`表格尺寸-${width}`, { body: JSON.stringify(sizes), contentType: "application/json" });
  }
  await page.setViewportSize(originalViewport);
  await expect(superRow.getByRole("checkbox")).toBeDisabled();
  await expect(superRow.getByRole("button", { name: /^编\s*辑$/ })).toHaveCount(0);
  await superRow.getByRole("button", { name: "超级管理员", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "管理员账号详情", exact: true });
  await expect(dialog.getByText("拥有全部系统权限，无需分配角色")).toBeVisible();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await dialog.getByRole("button", { name: /关闭/ }).click();
  await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
  await page.getByRole("button", { name: /^重\s*置$/ }).click();

  await page.getByRole("button", { name: "添加管理员账号", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "添加管理员账号", exact: true });
  await dialog.getByRole("textbox", { name: "账号", exact: true }).fill(account);
  await dialog.getByRole("textbox", { name: "显示名称", exact: true }).fill("只读验收账号");
  await dialog.getByRole("combobox", { name: "角色", exact: true }).click();
  await page.getByRole("option", { name: roleName, exact: true }).click();
  await dialog.getByRole("textbox", { name: "显示名称", exact: true }).click();
  await dialog.getByLabel("初始密码").fill(password);
  await dialog.getByRole("button", { name: /^添\s*加$/ }).click();
  await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
  await page.getByRole("form", { name: "查询条件" }).getByRole("textbox", { name: "账号", exact: true }).fill(account);
  await page.getByRole("button", { name: /^查\s*询$/ }).click();
  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name: account, exact: true }) });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: /^编\s*辑$/ }).click();
  dialog = page.getByRole("dialog", { name: "编辑管理员账号", exact: true });
  await dialog.getByRole("textbox", { name: "显示名称", exact: true }).fill("只读账号已编辑");
  await dialog.getByRole("button", { name: /^保\s*存$/ }).click();
  await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
  await expect(row.getByRole("button", { name: "只读账号已编辑", exact: true })).toBeVisible();

  const limitedContext = await browser.newContext({ baseURL });
  try {
    const limited = await limitedContext.newPage();
    limited.on("pageerror", error => errors.push(error.message));
    await signIn(limited, account, password);
    await expect(limited.getByRole("button", { name: "新建用户", exact: true })).toHaveCount(0);
    await limited.goto("/web-cms/#/admin/users");
    await expect(limited.getByRole("button", { name: /^查\s*询$/ })).toBeVisible();
    await expect(limited.getByRole("button", { name: "添加管理员账号", exact: true })).toHaveCount(0);
    await expect(limited.getByRole("button", { name: /^编\s*辑$/ })).toHaveCount(0);
    await expect(limited.getByText("开发工具", { exact: true })).toHaveCount(0);
    await limited.goto("/web-cms/#/admin/roles");
    await expect(limited.getByRole("tab", { name: "后台角色", exact: true })).toBeVisible();
    await expect(limited.getByRole("button", { name: "添加角色", exact: true })).toHaveCount(0);
    await expect(limited.getByRole("button", { name: /^编\s*辑$/ })).toHaveCount(0);
    await limited.goto("/web-cms/#/database");
    await expect(limited.getByText("对不起，您没有权限访问该页面", { exact: false })).toBeVisible();
    await limited.screenshot({ path: info.outputPath("restricted-admin.png"), fullPage: true });
  } finally { await limitedContext.close(); }

  const chooseAccountAction = async (name: string) => {
    const item = page.getByRole("menuitem", { name, exact: true });
    if (!(await item.isVisible())) await row.getByRole("button", { name: /更多/ }).click();
    await item.click();
  };
  const login = async (pass: string) => {
    const response = await request.post("/api/auth/login", { data: { account, password: pass } });
    expect(response.status()).toBe(200);
    return (await response.json()).token as string;
  };
  let token = await login(password);
  const me = await request.get("/api/auth/me", { headers: { authorization: `Bearer ${token}` } });
  expect(me.status()).toBe(200);
  const forbidden = await request.post("/api/admin/accounts", {
    headers: { authorization: `Bearer ${token}` },
    data: { account: `forbidden_${suffix}`, displayName: "越权", password, roles: [] },
  });
  expect(forbidden.status()).toBe(403);
  await chooseAccountAction("重置密码");
  dialog = page.getByRole("dialog", { name: `重置密码 · ${account}`, exact: true });
  await dialog.getByLabel("新密码").fill(newPassword);
  await dialog.getByLabel("确认密码").fill("mismatch-password");
  await dialog.getByRole("button", { name: /^保\s*存$/ }).click();
  await expect(dialog.getByText("两次密码不一致", { exact: true })).toBeVisible();
  await dialog.getByLabel("确认密码").fill(newPassword);
  await dialog.getByRole("button", { name: /^保\s*存$/ }).click();
  await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
  expect((await request.get("/api/auth/me", { headers: { authorization: `Bearer ${token}` } })).status()).toBe(401);
  token = await login(newPassword);
  await chooseAccountAction("停用管理员账号");
  await page.locator('[role="dialog"][aria-modal="true"]').getByRole("button", { name: /^确\s*定$/ }).click();
  await expect(row.getByText("停用", { exact: true })).toBeVisible();
  expect((await request.get("/api/auth/me", { headers: { authorization: `Bearer ${token}` } })).status()).toBe(401);
  expect((await request.post("/api/auth/login", { data: { account, password: newPassword } })).status()).toBe(401);
  await chooseAccountAction("启用管理员账号");
  await page.locator('[role="dialog"][aria-modal="true"]').getByRole("button", { name: /^确\s*定$/ }).click();
  await expect(row.getByText("启用", { exact: true })).toBeVisible();
  await login(newPassword);
  expect(errors).toEqual([]);
});
