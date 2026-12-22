import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { companionReplies, say, seedWeek, startChat } from "./helpers";

/** Screenshots go to docs/screenshots when SAVE_SCREENSHOTS=1. */
async function check(page: Page, name: string, project: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
  await expect(page.getByTestId("help-bar")).toBeInViewport();
  await expect(page.getByTestId("help-bar")).toContainText("15999");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`), `${name} accessibility`).toEqual([]);
  if (process.env.SAVE_SCREENSHOTS) await page.screenshot({ path: `docs/screenshots/${name}-${project}.png` });
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("home", async ({ page }, info) => { await page.goto("/"); await check(page, "home", info.project.name); });
test("welcome", async ({ page }, info) => {
  await page.goto("/chat");
  await expect(page.getByRole("button", { name: "Start talking" })).toBeEnabled();
  await check(page, "welcome", info.project.name);
});
test("chat with an offer", async ({ page }, info) => {
  await seedWeek(page, [15, 45, 48]);
  await startChat(page);
  await say(page, "tak boleh tidur lagi, asyik fikir pasal finals");
  await expect(page.getByTestId("offer-card")).toBeVisible();
  await check(page, "chat", info.project.name);
});
test("crisis", async ({ page }, info) => {
  await startChat(page);
  await say(page, "I don't want to be here anymore");
  await expect(companionReplies(page)).toHaveCount(2);
  await check(page, "crisis", info.project.name);
});
test("my week", async ({ page }, info) => {
  await seedWeek(page, [15, 20, 42, 45, 50, 48, 72]);
  await page.goto("/me");
  await expect(page.getByRole("heading", { name: "Trend: High" })).toBeVisible();
  await check(page, "week", info.project.name);
});
test("hand-off summary", async ({ page }, info) => {
  await seedWeek(page, [15, 20, 42, 45, 50, 48, 72]);
  await page.goto("/handoff");
  await page.getByRole("button", { name: "Show me the summary" }).click();
  await expect(page.getByTestId("handoff-summary")).toBeVisible();
  await check(page, "handoff", info.project.name);
});
test("campus", async ({ page }, info) => {
  await page.goto("/campus");
  await expect(page.getByText("Not enough data").first()).toBeVisible();
  await check(page, "campus", info.project.name);
});
test("demo on day 7", async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.goto("/demo");
  await page.getByRole("button", { name: "Play Khyra's week" }).click();
  for (let i = 0; i < 15; i++) await page.clock.runFor(3100);
  await expect(page.getByTestId("demo-code")).toBeVisible();
  await check(page, "demo", info.project.name);
});
