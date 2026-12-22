import { expect, test } from "@playwright/test";
import { say, seedWeek, startChat } from "./helpers";

test("High: offer, summary, consent, simulated code", async ({ page }) => {
  await seedWeek(page, [15, 20, 42, 45, 48]);
  await startChat(page);
  await say(page, "I feel like a failure, no point anymore");
  await expect(page.getByTestId("offer-card")).toContainText("carry this alone");
  await page.getByRole("link", { name: "Show me how it works" }).click();
  await expect(page.getByTestId("simulation-label")).toBeVisible();
  await page.getByRole("button", { name: "Show me the summary" }).click();
  await expect(page.getByTestId("handoff-summary")).toContainText("High");
  await expect(page.getByTestId("handoff-summary")).not.toContainText("failure");
  const share = page.getByRole("button", { name: "Share the summary" });
  await expect(share).toBeDisabled();
  await page.getByRole("checkbox").check();
  await share.click();
  await expect(page.getByTestId("case-code")).toHaveText(/^SIM-[A-Z2-9]{6}$/);
  await expect(page.getByText("No counselor has been contacted")).toBeVisible();
  await expect(page.getByTestId("simulation-label")).toBeVisible();
});

test("Medium: declining is respected and 15999 stays", async ({ page }) => {
  await seedWeek(page, [15, 45, 48]);
  await startChat(page);
  await say(page, "I couldn't sleep again");
  await expect(page.getByTestId("offer-card")).toContainText("book a time");
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("That's completely okay")).toBeVisible();
  await say(page, "still can't sleep");
  await expect(page.locator('[data-role="companion"]')).toHaveCount(4);
  await expect(page.getByTestId("offer-card")).toHaveCount(0);
  await expect(page.getByTestId("help-bar")).toBeVisible();
});

test("declining works even when the server is down", async ({ page }) => {
  await page.goto("/handoff");
  await page.route("**/api/handoff", (r) => r.abort());
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByRole("heading", { name: "That's completely okay" })).toBeFocused();
  await expect(page.getByRole("link", { name: "15999", exact: true })).toBeVisible();
});
