import { test, expect } from "@playwright/test";
import { openDeveloperTool } from "./navigation";
test("database catalog, structure, query results and SQL errors", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/web-cms/");
  await page
    .getByPlaceholder("用户名")
    .fill(process.env.E2E_ADMIN_ACCOUNT ?? "admin");
  await page
    .getByPlaceholder("密码", { exact: true })
    .fill(process.env.E2E_ADMIN_PASSWORD ?? "123456");
  await page.getByRole("button", { name: "登录" }).click();
  await openDeveloperTool(page, "数据库");
  await page
    .getByRole("navigation", { name: "数据表目录" })
    .getByRole("button", { name: /sys_admins/ })
    .click();
  await expect(
    page.getByText("public.sys_admins", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("[已隐藏]", { exact: true }).first(),
  ).toBeVisible();
  const originalViewport = page.viewportSize()!;
  for (const width of [1505, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    if (width <= 800) {
      await page.getByRole("button", { name: "展开数据表目录" }).click();
      await page.getByRole("navigation", { name: "数据表目录" }).getByRole("button", { name: /sys_admins/ }).click();
      await expect(page.getByRole("navigation", { name: "数据表目录" })).toBeHidden();
    }
    for (const label of ["数据", "结构", "SQL"]) {
      const radio = page.getByRole("radio", { name: label, exact: true });
      await radio.check();
      await expect(radio).toBeChecked();
      const text = radio.locator("..").getByText(label, { exact: true });
      expect(await text.evaluate(span => {
        const range = document.createRange();
        range.selectNodeContents(span);
        return range.getClientRects().length;
      })).toBe(1);
    }
    await info.attach(`数据库分段选择-${width}`, { body: await page.screenshot(), contentType: "image/png" });
  }
  await page.setViewportSize(originalViewport);
  await page.getByRole("radio", { name: "结构", exact: true }).check();
  await expect(
    page.getByRole("columnheader", { name: "可空", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("database-structure.png"),
    fullPage: true,
  });
  await page.getByRole("radio", { name: "SQL", exact: true }).check();
  await page
    .getByRole("textbox", { name: "SQL 编辑器", exact: true })
    .fill("SELECT '你好' AS greeting, 42 AS answer, NULL AS empty;");
  await page.getByRole("button", { name: "执行 SQL", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "你好", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("影响 1 行", { exact: true })).toBeVisible();
  await page.screenshot({
    path: info.outputPath("database-sql.png"),
    fullPage: true,
  });
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1280, height: 768 },
  ]) {
    await page.setViewportSize(size);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(size.width);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBe(size.height);
  }
  await page
    .getByRole("textbox", { name: "SQL 编辑器", exact: true })
    .fill("SELECT missing_column;");
  await page.getByRole("button", { name: "执行 SQL", exact: true }).click();
  await expect(
    page.getByRole("main").getByRole("alert").filter({ hasText: "字段不存在" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
