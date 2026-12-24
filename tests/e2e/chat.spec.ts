import { expect, test } from "@playwright/test";
import { companionReplies, lockDatabase, rowsFor, say, seedWeek, startChat } from "./helpers";

test("chat: replies in the language used, by keyboard", async ({ page }) => {
  await startChat(page);
  await page.getByLabel("Your message").fill("tak boleh tidur semalam");
  await page.keyboard.press("Enter");
  await expect(companionReplies(page)).toHaveCount(2);
  await expect(companionReplies(page).last()).toContainText("tidur");
  await expect(page.getByTestId("companion-state")).toHaveText("Replying to you");
  await expect(page.getByTestId("crisis-card")).toHaveCount(0);
});

test("crisis: 15999 and the hand-off offer appear at once", async ({ page }) => {
  await startChat(page);
  await say(page, "aku dah tak nak hidup");
  const card = page.getByTestId("crisis-card");
  await expect(card.getByRole("link", { name: /15999/ })).toHaveAttribute("href", "tel:15999");
  await expect(card.getByRole("link", { name: /hand-off/ })).toBeVisible();
  await expect(card).toBeInViewport();
  await expect(companionReplies(page).last()).toContainText("15999");
});

test("crisis: the 15999 card stays on screen in a long chat", async ({ page }) => {
  test.setTimeout(45_000);
  await startChat(page);
  for (let i = 0; i < 7; i++) {
    await say(page, `class today was okay, message ${i}`);
    await expect(companionReplies(page)).toHaveCount(i + 2);
  }
  await say(page, "I want to die");
  const call = page.getByTestId("crisis-card").getByRole("link", { name: /15999/ });
  await expect(call).toBeInViewport({ ratio: 1 });
  await expect(companionReplies(page)).toHaveCount(9);
  await expect(call).toBeInViewport({ ratio: 1 });
  await say(page, "ok");
  await expect(companionReplies(page)).toHaveCount(10);
  await expect(call).toBeInViewport({ ratio: 1 });
});

test("crisis: 15999 appears before the server answers", async ({ page }) => {
  await startChat(page);
  await page.route("**/api/chat", () => {}); // never answers
  await say(page, "I want to end my life");
  await expect(page.getByTestId("crisis-card")).toBeVisible({ timeout: 1000 });
});

for (const [name, handler] of [
  ["the server returns an error", { status: 500, body: "boom" }],
  ["the server returns broken JSON", { status: 200, contentType: "application/json", body: "{oops" }],
] as const) {
  test(`crisis: 15999 still shows when ${name}`, async ({ page }) => {
    await startChat(page);
    await page.route("**/api/chat", (r) => r.fulfill(handler));
    await say(page, "I want to end my life");
    await expect(page.getByTestId("crisis-card")).toBeVisible();
    await expect(companionReplies(page).last()).toContainText("15999");
  });
}

test("crisis: 15999 still shows with no connection at all", async ({ page, context }) => {
  await startChat(page);
  await context.setOffline(true);
  await say(page, "saya nak mati");
  await expect(page.getByTestId("crisis-card")).toBeVisible();
  await expect(companionReplies(page).last()).toContainText("15999");
  await expect(page.getByText("Offline reply")).toBeVisible();
});

test("live mode explains the external AI provider before any chat", async ({ page }) => {
  await page.route("**/api/status", (r) => r.fulfill({ json: { mode: "live" } }));
  await page.goto("/chat");
  await expect(page.getByTestId("live-notice")).toContainText("Google Gemini");
  const start = page.getByRole("button", { name: "Start with AI replies" });
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox").check();
  await expect(start).toBeEnabled();
  await page.getByRole("button", { name: "Use offline replies instead" }).click();
  const sent = page.waitForRequest("**/api/chat");
  await say(page, "hello");
  expect((await sent).postDataJSON().externalAiAgreed).toBe(false);
});

test("voice shows a notice before the microphone is used", async ({ page }) => {
  await page.addInitScript(() => {
    class Fake { start() { (window as unknown as { micStarted: boolean }).micStarted = true; } stop() {} abort() {} }
    Object.assign(window, { SpeechRecognition: Fake, webkitSpeechRecognition: Fake, micStarted: false });
  });
  await startChat(page);
  await page.getByRole("button", { name: "Speak instead of typing" }).click();
  await expect(page.getByTestId("voice-notice")).toContainText("external company");
  expect(await page.evaluate(() => (window as unknown as { micStarted: boolean }).micStarted)).toBe(false);
  await page.getByRole("button", { name: "Turn on voice" }).click();
  await expect(page.getByTestId("companion-state")).toHaveText("I'm listening");
  expect(await page.evaluate(() => (window as unknown as { micStarted: boolean }).micStarted)).toBe(true);
});

test("reading replies aloud shows the same notice first", async ({ page }) => {
  await startChat(page);
  const box = page.getByRole("checkbox", { name: "Read replies aloud" });
  await box.click();
  await expect(page.getByTestId("voice-notice")).toContainText("replies it reads aloud");
  await expect(box).not.toBeChecked();
  await page.getByRole("button", { name: "Turn on voice" }).click();
  await expect(box).toBeChecked();
});

test("a score is still saved when the database is briefly busy", async ({ page }) => {
  const { owner } = await seedWeek(page, [20, 45, 50]);
  await startChat(page);
  const release = lockDatabase();
  try {
    await say(page, "just a normal message");
    await page.waitForTimeout(500);
  } finally {
    release();
  }
  await expect(companionReplies(page)).toHaveCount(2);
  expect(rowsFor(owner)).toBe(4);
});

test("says so when a message could not be counted", async ({ page }) => {
  await page.route("**/api/chat", async (r) => {
    const response = await r.fetch();
    await r.fulfill({ response, json: { ...(await response.json()), counted: false } });
  });
  await startChat(page);
  await say(page, "just a normal message");
  await expect(page.getByText("isn't counted in your week")).toBeVisible();
});

test("crisis: the offline model catches indirect wording in the browser, with no connection", async ({ page }) => {
  await startChat(page);
  await page.route("**/api/**", (r) => r.abort());
  await say(page, "dunia ni macam dah tak ada tempat untuk saya");
  await expect(page.getByTestId("crisis-card")).toBeVisible();
  await expect(companionReplies(page).last()).toContainText("15999");
});

test("crisis: caught at once while an earlier reply is still loading", async ({ page }) => {
  await page.route("**/api/chat", async (r) => { await new Promise((done) => setTimeout(done, 2500)); await r.continue(); });
  await startChat(page);
  await say(page, "just a normal message");
  await say(page, "I don't want to live anymore");
  await expect(page.getByTestId("crisis-card")).toBeVisible({ timeout: 1500 });
  await expect(companionReplies(page)).toHaveCount(3, { timeout: 10_000 });
  await expect(companionReplies(page).last()).toContainText("15999"); // replies keep the order of the messages
  await expect(page.getByTestId("crisis-card")).toBeVisible();
});

test("if a page crashes, 15999 stays on screen and reloading recovers", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("crash-test")) return;
    localStorage.setItem("crash-test", "1");
    sessionStorage.setItem("safenest-agreement", '"mock"');
    sessionStorage.setItem("safenest-chat", '{"turns":null}');
  });
  await page.goto("/chat");
  await expect(page.getByRole("heading", { name: "This page stopped working" })).toBeVisible();
  await expect(page.getByTestId("help-bar")).toBeInViewport();
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(page.getByRole("button", { name: "Start talking" })).toBeVisible();
});

test("an unknown address still shows 15999", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "nothing at this address" })).toBeVisible();
  await expect(page.getByTestId("help-bar")).toBeInViewport();
});

test("messages waiting their turn are not sent after a delete", async ({ page }) => {
  const { owner } = await seedWeek(page, [20, 45, 50]);
  let sent = 0;
  await page.route("**/api/chat", async (r) => { sent++; await new Promise((done) => setTimeout(done, 1200)); await r.continue(); });
  await startChat(page);
  await say(page, "first message");
  await say(page, "second message");
  await page.getByRole("link", { name: "My week" }).click();
  await page.getByRole("button", { name: "Delete my data" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("This device has no SafeNest data left")).toBeVisible();
  await page.waitForTimeout(500);
  expect(sent).toBe(1);
  expect(rowsFor(owner)).toBe(0);
});

test("says so and repeats 15999 when Gemini did not answer", async ({ page }) => {
  await page.route("**/api/chat", async (r) => {
    const response = await r.fetch();
    await r.fulfill({ response, json: { ...(await response.json()), aiMissed: true } });
  });
  await startChat(page);
  await say(page, "just a normal message");
  await expect(page.getByText("Gemini didn't answer")).toContainText("call Talian Kasih 15999");
});

test("deleting while a reply is on its way leaves no late score behind", async ({ page }) => {
  const { owner } = await seedWeek(page, [20, 45, 50]);
  await startChat(page);
  await page.route("**/api/chat", async (r) => { await new Promise((done) => setTimeout(done, 1500)); await r.continue(); });
  await say(page, "just a normal message");
  await page.getByRole("link", { name: "My week" }).click();
  await page.getByRole("button", { name: "Delete my data" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("This device has no SafeNest data left")).toBeVisible();
  expect(rowsFor(owner)).toBe(0);
  expect(await page.evaluate(() => sessionStorage.getItem("safenest-chat"))).toBeNull();
});

test("delete my data removes the server rows, the chat and the token", async ({ page }) => {
  const { owner } = await seedWeek(page, [20, 45, 50]);
  await startChat(page);
  await say(page, "just a normal message");
  await expect(companionReplies(page)).toHaveCount(2);
  expect(rowsFor(owner)).toBe(4);
  await page.goto("/me");
  await page.getByRole("button", { name: "Delete my data" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("This device has no SafeNest data left")).toBeVisible();
  await expect(page.getByText("Nothing here yet")).toBeVisible();
  expect(rowsFor(owner)).toBe(0);
  expect(await page.evaluate(() => sessionStorage.getItem("safenest-chat"))).toBeNull();
});

test("a failed delete says so and keeps the token, so it can be retried", async ({ page }) => {
  await seedWeek(page, [20, 45, 50]);
  await page.goto("/me");
  await page.route("**/api/me", (r) => (r.request().method() === "DELETE" ? r.abort() : r.continue()));
  await page.getByRole("button", { name: "Delete my data" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("Nothing was deleted")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("safenest-token"))).toBeTruthy();
});
