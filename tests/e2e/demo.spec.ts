import { expect, test } from "@playwright/test";

test("Khyra's week: Low, Medium, High, hand-off, offline, in under 60 seconds", async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.goto("/demo");
  await expect(page.getByTestId("synthetic-label")).toBeVisible();
  await context.setOffline(true);
  const start = Date.now();
  await page.getByRole("button", { name: "Play Khyra's week" }).click();
  const day = page.getByTestId("demo-day");
  const level = page.getByTestId("demo-level");
  for (const [d, l] of [["Day 1", "Low"], ["Day 4", "Medium"], ["Day 7", "High"]] as const) {
    await expect(day).toHaveText(d, { timeout: 20_000 });
    await expect(level).toHaveText(`Trend: ${l}`, { timeout: 5_000 });
  }
  await expect(page.getByTestId("demo-code")).toBeVisible({ timeout: 15_000 });
  expect(Date.now() - start).toBeLessThan(60_000);
  await expect(page.getByTestId("simulation-label")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(day).toHaveText("Press play");
  await expect(page.getByTestId("demo-handoff")).toHaveCount(0);
});
