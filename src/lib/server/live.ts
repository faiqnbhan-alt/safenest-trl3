import "server-only";
import type { AiCall } from "@/lib/chat/handle-message";
import { getDb } from "./db";
import { geminiCall } from "./gemini";
import { errorKind, logProblem } from "./http";
import { takeLiveCall } from "./store";

/** Worth one more try: Google was busy, the connection dropped, or the answer was cut off. */
const isTemporary = (kind: string) => /^(HTTP 5\d\d|bad JSON|unknown)$/.test(kind);
const RETRY_DELAY_MS = 700;

/**
 * The AI call used by the chat and by the live evaluation.
 * Every attempt counts towards the cap before it is made. Only a safe error code is ever reported.
 */
export function liveAi(options: { onError?: (kind: string) => void; call?: AiCall } = {}): AiCall {
  const report = options.onError ?? ((kind: string) => logProblem("live call", kind));
  const call: AiCall = options.call ?? ((input) => geminiCall()(input));
  return async (input) => {
    for (let attempt = 1; ; attempt++) {
      if (!takeLiveCall(getDb())) {
        report("call cap reached");
        throw new Error("cap");
      }
      try {
        return await call(input);
      } catch (e) {
        const kind = errorKind(e);
        report(kind);
        if (attempt === 2 || !isTemporary(kind)) throw e;
        await new Promise((done) => setTimeout(done, RETRY_DELAY_MS));
        if (input.signal.aborted) throw e; // the reply has already fallen back to the rules
      }
    }
  };
}
