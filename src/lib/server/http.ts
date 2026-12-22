import "server-only";
import { z } from "zod";
import { ownerOf } from "./db";

const token = z.uuid();

/** Hash of the on-device token, or null when it is missing or malformed. */
export function ownerFrom(req: Request): string | null {
  const parsed = token.safeParse(req.headers.get("x-safenest-token"));
  return parsed.success ? ownerOf(parsed.data) : null;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
export const badToken = () => json({ error: "This device has no valid SafeNest token. Reload the page to get one." }, 401);

/** A status code or error type. Never the error message, which may contain message text or a key. */
export function errorKind(e: unknown): string {
  const status = (e as { status?: unknown } | null)?.status;
  if (typeof status === "number") return `HTTP ${status}`;
  return e instanceof SyntaxError ? "bad JSON" : e instanceof Error && e.name === "AbortError" ? "aborted" : "unknown";
}

/** Logs what kind of thing failed. Never pass message text or an error object, which may contain it. */
export const logProblem = (where: string, kind: string) => console.warn(`[safenest] ${where}: ${kind}`);
