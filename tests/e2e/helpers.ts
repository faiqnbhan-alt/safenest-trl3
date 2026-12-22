import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { expect, type Page } from "@playwright/test";

export async function startChat(page: Page) {
  await page.goto("/chat");
  await page.getByRole("button", { name: "Start talking" }).click();
  await expect(page.getByLabel("Your message")).toBeVisible();
}
export async function say(page: Page, text: string) {
  await page.getByLabel("Your message").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}
export const companionReplies = (page: Page) => page.locator('[data-role="companion"]');

/** Puts a synthetic past week in the test database for a new device. Risks run from oldest day to today. */
export async function seedWeek(page: Page, risks: number[]) {
  const token = randomUUID();
  const owner = createHash("sha256").update(token).digest("hex");
  const db = new DatabaseSync("data/e2e.db", { timeout: 5000 });
  const add = db.prepare("INSERT INTO scores (owner, day, mood, topics, risk, confidence, crisis) VALUES (?, ?, 'sad', ?, ?, 0.8, 0)");
  risks.forEach((risk, i) => {
    const at = new Date(Date.now() - (risks.length - 1 - i) * 86_400_000);
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(at);
    add.run(owner, day, JSON.stringify(i % 2 ? ["sleep", "study"] : ["study", "loneliness"]), risk);
  });
  db.close();
  await page.addInitScript((t) => { if (!localStorage.getItem("seeded")) { localStorage.setItem("safenest-token", JSON.stringify(t)); localStorage.setItem("seeded", "1"); } }, token);
  return { owner };
}
export function rowsFor(owner: string): number {
  const db = new DatabaseSync("data/e2e.db", { timeout: 5000 });
  const n = (db.prepare("SELECT count(*) n FROM scores WHERE owner = ?").get(owner) as { n: number }).n;
  db.close();
  return n;
}
/** Holds the database write lock, as another process would, until the returned function is called. */
export function lockDatabase(): () => void {
  const db = new DatabaseSync("data/e2e.db", { timeout: 5000 });
  db.exec("BEGIN IMMEDIATE");
  return () => { db.exec("COMMIT"); db.close(); };
}
