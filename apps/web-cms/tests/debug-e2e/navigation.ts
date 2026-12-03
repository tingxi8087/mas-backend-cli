import { expect, type Page } from "@playwright/test";

/** 等待真实后台导航挂载，再按展开状态进入开发工具，避免反向收起菜单。 */
export async function openDeveloperTool(page: Page, label: string) {
  const navigation = page.getByRole("navigation", {
    name: "后台导航",
    exact: true,
  });
  for (const name of ["系统管理", "开发工具"]) {
    const group = navigation.getByRole("button", { name, exact: true });
    await expect(group).toBeVisible();
    if ((await group.getAttribute("aria-expanded")) === "false")
      await group.click();
    await expect(group).toHaveAttribute("aria-expanded", "true");
  }
  await navigation.getByRole("button", { name: label, exact: true }).click();
}
