import { test, expect } from "@playwright/test";
import { openDeveloperTool } from "./navigation";

test("failed login can retry; runtime and audit filters, pagination and details", async ({
  page,
  request,
}, info) => {
  test.setTimeout(120000);
  const account = process.env.E2E_ADMIN_ACCOUNT ?? "admin";
  const password = process.env.E2E_ADMIN_PASSWORD ?? "123456";
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/web-cms/");
  await page
    .getByRole("textbox", { name: "用户名", exact: true })
    .fill(account);
  await page
    .getByPlaceholder("密码", { exact: true })
    .fill("incorrect-browser-password");
  const rejected = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/api/auth/login",
  );
  await page.getByRole("button", { name: "登录", exact: true }).click();
  expect((await rejected).status()).toBe(401);
  await expect(page.getByText("账号或密码错误", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "用户名", exact: true }),
  ).toHaveValue(account);
  await expect(page.getByPlaceholder("密码", { exact: true })).toHaveValue(
    "incorrect-browser-password",
  );
  await expect(
    page.getByRole("button", { name: "登录", exact: true }),
  ).toBeEnabled();
  await page.getByPlaceholder("密码", { exact: true }).fill(password);
  const submitValidLogin = async () => {
    const response = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname === "/api/auth/login",
    );
    await page.getByRole("button", { name: "登录", exact: true }).click();
    return response;
  };
  let accepted = await submitValidLogin();
  if (accepted.status() === 429) {
    // 串行套件共享来源 IP，遵循真实服务端限流窗口后仅重试正确密码。
    const retryAfter = Number(accepted.headers()["retry-after"]);
    expect(Number.isFinite(retryAfter)).toBe(true);
    expect(retryAfter).toBeGreaterThanOrEqual(0);
    expect(retryAfter).toBeLessThanOrEqual(60);
    await page.waitForTimeout(retryAfter * 1000 + 100);
    accepted = await submitValidLogin();
  }
  expect(accepted.status()).toBe(200);
  await expect(
    page.getByText("前台用户管理", { exact: true }).first(),
  ).toBeVisible();

  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  const requestId = health.headers()["x-request-id"];
  expect(requestId).toBeTruthy();
  await openDeveloperTool(page, "运行日志");
  const search = page.getByRole("form", { name: "查询条件" });
  await search
    .getByRole("textbox", { name: "请求 ID", exact: true })
    .fill(requestId);
  const filtered = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/api/admin/logs" &&
      url.searchParams.get("requestId") === requestId
    );
  });
  await search.getByRole("button", { name: "查询", exact: true }).click();
  expect((await filtered).status()).toBe(200);
  // 运行日志按秒异步落库，刷新直到该真实请求可见。
  await expect(async () => {
    await page.getByRole("button", { name: "刷新", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: requestId, exact: true }),
    ).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15000 });
  await page.getByRole("button", { name: "详情", exact: true }).click();
  const runtimeDetail = page.getByRole("dialog", {
    name: "运行日志详情",
    exact: true,
  });
  await expect(runtimeDetail).toContainText(requestId);
  await expect(runtimeDetail).toContainText("GET /api/health");
  await page.screenshot({
    path: info.outputPath("runtime-log-detail.png"),
    fullPage: true,
  });
  await runtimeDetail
    .getByRole("button", { name: "关闭", exact: true })
    .click();
  await expect(runtimeDetail).toBeHidden();
  const reset = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/api/admin/logs" && !url.searchParams.has("requestId")
    );
  });
  await search.getByRole("button", { name: "重置", exact: true }).click();
  expect((await reset).status()).toBe(200);
  await expect(
    search.getByRole("textbox", { name: "请求 ID", exact: true }),
  ).toHaveValue("");
  await page.getByRole("combobox", { name: "每页条数", exact: true }).click();
  const resized = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/api/admin/logs" &&
      url.searchParams.get("pageSize") === "20"
    );
  });
  await page.getByRole("option", { name: "20 条/页", exact: true }).click();
  expect((await resized).status()).toBe(200);
  await expect(
    page.getByRole("button", { name: "第 1 页", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  await openDeveloperTool(page, "操作审计");
  await search
    .getByRole("textbox", { name: "操作人", exact: true })
    .fill(account);
  await search
    .getByRole("textbox", { name: "操作", exact: true })
    .fill("auth.login");
  await search.getByRole("combobox", { name: "结果", exact: true }).click();
  await page.getByRole("option", { name: "成功", exact: true }).click();
  const auditResponse = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/api/admin/audit" &&
      url.searchParams.get("actor") === account &&
      url.searchParams.get("action") === "auth.login" &&
      url.searchParams.get("result") === "success"
    );
  });
  await search.getByRole("button", { name: "查询", exact: true }).click();
  expect((await auditResponse).status()).toBe(200);
  const row = page
    .getByRole("row")
    .filter({
      has: page.getByRole("cell", { name: "auth.login", exact: true }),
    })
    .first();
  await expect(
    row.getByRole("cell", { name: account, exact: true }),
  ).toBeVisible();
  await expect(
    row.getByRole("cell", { name: "成功", exact: true }),
  ).toBeVisible();
  await row.getByRole("button", { name: "查看变更", exact: true }).click();
  const auditDetail = page.getByRole("dialog", {
    name: "操作审计详情",
    exact: true,
  });
  await expect(auditDetail).toContainText("auth.login");
  await expect(auditDetail).toContainText("变更前");
  await expect(auditDetail).toContainText("变更后");
  await page.screenshot({
    path: info.outputPath("audit-detail.png"),
    fullPage: true,
  });
  await auditDetail.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(auditDetail).toBeHidden();
  expect(errors).toEqual([]);
});
