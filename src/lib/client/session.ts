"use client";
import type { Support } from "@/lib/support";
import type { HandoffSummary } from "@/lib/handoff";
import type { Level } from "@/lib/risk/schema";
import type { Trend } from "@/lib/risk/trend";
import { createStore } from "./store";

export interface ChatTurn { id: number; role: "user" | "companion"; text: string; offline?: boolean; uncounted?: boolean; aiMissed?: boolean }
export interface ChatState { turns: ChatTurn[]; crisis: boolean; support: Support | null }

/** The random on-device token. The only thing that links a browser to its scores. */
export const tokenStore = createStore<string>("safenest-token", "local", "");
/** The conversation lives in this browser tab only and disappears when the tab closes. */
export const chatStore = createStore<ChatState>("safenest-chat", "session", { turns: [], crisis: false, support: null });
export type Agreement = "none" | "mock" | "live";
export const agreementStore = createStore<Agreement>("safenest-agreement", "session", "none");
export const voiceStore = createStore<{ agreed: boolean; readAloud: boolean }>("safenest-voice", "session", { agreed: false, readAloud: false });

function newToken(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16)); // plain-http fallback
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}, timeoutMs = 20_000): Promise<T> {
  if (!tokenStore.get()) tokenStore.set(newToken());
  const res = await fetch(path, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", "x-safenest-token": tokenStore.get() },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

export interface ChatReply { reply: string; crisis: boolean; counted: boolean; aiMissed: boolean; support: Support; trend: { level: Level; early: boolean } | null }
export interface MyWeek { today: string; trend: Pick<Trend, "level" | "early" | "reason" | "days">; summary: HandoffSummary; support: Support }

/** The chat request in flight, if any. Deleting waits for it, so a late score cannot be saved afterwards. */
let pendingChat: Promise<unknown> = Promise.resolve();
let deleting = false;

let lastReply: Promise<void> = Promise.resolve();
/** Answers messages one at a time, in the order they were sent. */
export function inOrder(task: () => Promise<void>): Promise<void> {
  lastReply = lastReply.then(task).catch(() => {});
  return lastReply;
}

export const api = {
  status: () => call<{ mode: "mock" | "live" }>("/api/status"),
  chat: (body: { text: string; turn: number; externalAiAgreed: boolean; history: { role: ChatTurn["role"]; text: string }[] }) => {
    if (deleting) return Promise.reject(new Error("deleting"));
    const request = call<ChatReply>("/api/chat", { method: "POST", body });
    pendingChat = request.catch(() => {});
    return request;
  },
  week: () => call<MyWeek>("/api/me"),
  handoff: (body: { decision: "accepted"; consent: true } | { decision: "declined" }) =>
    call<{ caseCode: string | null }>("/api/handoff", { method: "POST", body }),
  /** Clears the server first, so a failure never leaves data behind with no way to reach it. */
  async deleteEverything() {
    deleting = true; // messages still waiting their turn are not sent
    try {
      await pendingChat;
      if (tokenStore.get()) await call("/api/me", { method: "DELETE" });
      tokenStore.clear();
      chatStore.clear();
      agreementStore.clear();
      voiceStore.clear();
    } finally {
      deleting = false;
    }
  },
};
