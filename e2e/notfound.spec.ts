import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The themed 404 (L9): a wrong address keeps the app's frame and navigation, answers 404, and passes axe.
test("an unknown address shows the themed page-not-found, with navigation and a way back", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "The board" })).toHaveAttribute("href", "/board");
  expect(await page.title()).toBe("Page not found · Plant Load Radar");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("pages carry their own title, so browser tabs can be told apart", async ({ page }) => {
  await page.goto("/board");
  expect(await page.title()).toBe("Board · Plant Load Radar");
  await page.goto("/");
  expect(await page.title()).toBe("Overview · Plant Load Radar");
});
