import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as chat } from "@/app/api/chat/route";
import { DELETE as deleteMe, GET as getMe } from "@/app/api/me/route";
import { POST as handoff } from "@/app/api/handoff/route";
import { GET as campus } from "@/app/api/campus/route";
import { errorKind } from "@/lib/server/http";
import { getDb, openDb, ownerOf } from "@/lib/server/db";
import { campusView } from "@/lib/server/campus";
import { declinedRecently, liveCap, liveCallsUsed, malaysiaDay, saveHandoff, takeLiveCall } from "@/lib/server/store";
import { supportFor } from "@/lib/support";
import { simulatedCaseCode } from "@/lib/handoff";

const A = "3f0c1b9e-6a44-4a53-9b61-0d6f2b1f7a11";
const B = "b7f7c0de-1c3d-4d8a-8f60-5a4b3c2d1e0f";
const req = (method: string, body?: unknown, token: string | null = A) =>
  new Request("http://localhost/api", { method, headers: token ? { "x-safenest-token": token } : {}, ...(body ? { body: JSON.stringify(body) } : {}) });
const say = async (text: string, token = A) => (await chat(req("POST", { text }, token))).json();
const me = async (token = A) => (await getMe(req("GET", undefined, token))).json();

beforeEach(async () => {
  await deleteMe(req("DELETE"));
  await deleteMe(req("DELETE", undefined, B));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe("chat API", () => {
  it("still replies and shows crisis support when nothing can be saved", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(getDb(), "prepare").mockImplementation(() => { throw new Error("database is locked"); });
    expect(await say("I want to die")).toMatchObject({ crisis: true, counted: false, support: { helpline: true, offer: "handoff" } });
    expect(await say("had a normal day")).toMatchObject({ crisis: false, counted: false });
  });

  it("rejects a missing or malformed token, and bad input", async () => {
    expect((await chat(req("POST", { text: "hi" }, null))).status).toBe(401);
    expect((await chat(req("POST", { text: "hi" }, "faiq"))).status).toBe(401);
    expect((await chat(req("POST", { text: "" }))).status).toBe(400);
    expect((await chat(req("POST", { text: "x".repeat(1001) }))).status).toBe(400);
  });
  it("offers 15999 and the hand-off at once in a crisis", async () => {
    expect(await say("saya nak mati")).toMatchObject({ crisis: true, support: { helpline: true, offer: "handoff" } });
  });
  it("still shows 15999 when the database is unavailable", async () => {
    vi.spyOn(getDb(), "prepare").mockImplementation(() => { throw new Error("disk full"); });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await say("saya nak mati");
    expect(r).toMatchObject({ crisis: true, trend: null, support: { helpline: true } });
    expect(r.reply).toContain("15999");
  });
});

describe("when Gemini gives no answer", () => {
  it("says so, so that a missed check is never silent", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await say("long day today")).toMatchObject({ aiMissed: false }); // mock mode never asked
    vi.stubEnv("GEMINI_API_KEY", "not-a-real-key");
    vi.stubEnv("LIVE_CALL_CAP", "0");
    const live = async (text: string) => (await chat(req("POST", { text, externalAiAgreed: true }))).json();
    expect(await live("long day today")).toMatchObject({ aiMissed: true, crisis: false });
    expect(await live("I want to die")).toMatchObject({ aiMissed: false, crisis: true });
  });
});

describe("privacy", () => {
  it("removes scores that are too old to affect a trend", async () => {
    const db = getDb();
    const ago = (n: number) => malaysiaDay(new Date(Date.now() - n * 86_400_000));
    const add = db.prepare("INSERT INTO scores (owner, day, mood, topics, risk, confidence, crisis) VALUES (?, ?, 'sad', '[]', 50, 0.5, 0)");
    for (const n of [6, 7, 30]) add.run(ownerOf(A), ago(n));
    await say("had a normal day");
    const days = db.prepare("SELECT day FROM scores WHERE owner = ? ORDER BY day").all(ownerOf(A)).map((r) => (r as { day: string }).day);
    expect(days).toEqual([ago(6), ago(0)]);
  });

  it("logs only a code for a failed live call, never its message", () => {
    const secret = "saya sedih key=AAAA";
    expect(errorKind(Object.assign(new Error(secret), { status: 503 }))).toBe("HTTP 503");
    for (const e of [new Error(secret), new SyntaxError(secret), Object.assign(new Error(secret), { status: secret }), secret, null]) {
      expect(errorKind(e)).not.toContain("saya");
    }
  });

  const secret = "my very private sentence about zebra";
  it("never stores message text or the raw token", async () => {
    await say(secret);
    const db = getDb();
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
    const dump = JSON.stringify(tables.map((t) => db.prepare(`SELECT * FROM ${t.name}`).all()));
    expect(dump).toContain(ownerOf(A));
    expect(dump).not.toContain("zebra");
    expect(dump).not.toContain(A);
  });
  it("never writes message text to the console, even when live mode fails", async () => {
    vi.stubEnv("GEMINI_API_KEY", "not-a-real-key");
    vi.stubEnv("LIVE_CALL_CAP", "0"); // the cap stops the call before any network access
    const seen: unknown[] = [];
    for (const m of ["log", "warn", "error", "info"] as const) vi.spyOn(console, m).mockImplementation((...a) => { seen.push(...a); });
    const r = await (await chat(req("POST", { text: secret, externalAiAgreed: true }))).json();
    expect(r.source).toBe("rules");
    expect(JSON.stringify(seen)).toContain("live reply");
    expect(JSON.stringify(seen)).not.toContain("zebra");
  });
  it("keeps devices apart, and Delete my data removes one device only", async () => {
    await say("I feel hopeless");
    await say("nice day", B);
    expect((await (await deleteMe(req("DELETE"))).json()).deleted).toBe(1);
    expect((await me()).trend.days).toHaveLength(0);
    expect((await me(B)).trend.days).toHaveLength(1);
  });
});

describe("hand-off", () => {
  it("previews trend and topics only", async () => {
    await say("I can't sleep, exam stress sangat");
    const { summary } = await me();
    expect(Object.keys(summary).sort()).toEqual(["crisisThisWeek", "days", "overall", "simulated", "topics"]);
    expect(Object.keys(summary.days[0]).sort()).toEqual(["day", "level"]);
  });
  it("needs explicit consent and returns a code marked as simulated", async () => {
    expect((await handoff(req("POST", { decision: "accepted" }))).status).toBe(400);
    const r = await (await handoff(req("POST", { decision: "accepted", consent: true }))).json();
    expect(r).toMatchObject({ simulated: true, decision: "accepted" });
    expect(r.caseCode).toMatch(/^SIM-[A-Z2-9]{6}$/);
    expect(simulatedCaseCode()).not.toBe(simulatedCaseCode());
  });
  it("makes no network request", async () => {
    const f = vi.spyOn(globalThis, "fetch");
    await handoff(req("POST", { decision: "accepted", consent: true }));
    expect(f).not.toHaveBeenCalled();
  });
  it("respects a decline: no repeat offer, but 15999 stays", async () => {
    await handoff(req("POST", { decision: "declined" }));
    expect(supportFor("high", { declinedRecently: true })).toMatchObject({ offer: "none", helpline: true });
    expect(supportFor("medium", { declinedRecently: true }).offer).toBe("none");
    expect(await say("I want to die")).toMatchObject({ support: { offer: "handoff", helpline: true } });
  });
  it("offers again after the cooldown", () => {
    const db = openDb(":memory:");
    const now = 1_800_000_000_000;
    saveHandoff(db, "o", "declined", null, now);
    expect(declinedRecently(db, "o", now + 23 * 3_600_000)).toBe(true);
    expect(declinedRecently(db, "o", now + 25 * 3_600_000)).toBe(false);
  });
});

describe("escalation offers", () => {
  it("Low gives a tip only", () => expect(supportFor("low")).toMatchObject({ offer: "none", helpline: false, checkIns: false, tip: expect.any(String) }));
  it("Medium adds check-ins and a booking offer", () => expect(supportFor("medium")).toMatchObject({ offer: "booking", checkIns: true }));
  it("High offers a hand-off with 15999", () => expect(supportFor("high")).toMatchObject({ offer: "handoff", helpline: true }));
});

describe("campus view: groups under 30", () => {
  const row = (n: number) => ({ faculty: `F${n}`, low: n - 2, medium: 1, high: 1, topTopic: "study" as const });
  it("hides 29 and shows 30", () => {
    expect(campusView([row(29)])[0]).toEqual({ faculty: "F29", enoughData: false });
    expect(campusView([row(30)])[0]).toMatchObject({ enoughData: true });
  });
  it("sends no numbers for small groups, and no total they could be worked out from", async () => {
    const body = await campus().json();
    const hidden = body.groups.filter((g: { enoughData: boolean }) => !g.enoughData);
    expect(hidden.length).toBeGreaterThan(0);
    for (const g of hidden) expect(Object.keys(g).sort()).toEqual(["enoughData", "faculty"]);
    expect(Object.keys(body).sort()).toEqual(["groups", "minGroupSize", "synthetic"]);
  });
  it("shares add up to 100", () => {
    for (const g of campusView()) if (g.enoughData) expect(g.percent.low + g.percent.medium + g.percent.high).toBe(100);
  });
});

describe("live call cap", () => {
  it("stops exactly at the cap", () => {
    const db = openDb(":memory:");
    expect([1, 2, 3, 4].map(() => takeLiveCall(db, 3))).toEqual([true, true, true, false]);
    expect(liveCallsUsed(db)).toBe(3);
  });
  it("falls back to 300 when the setting is not a number", () => {
    vi.stubEnv("LIVE_CALL_CAP", "lots");
    expect(liveCap()).toBe(300);
  });
});

it("uses the Malaysian calendar day", () => expect(malaysiaDay(new Date("2026-03-01T17:00:00Z"))).toBe("2026-03-02"));
