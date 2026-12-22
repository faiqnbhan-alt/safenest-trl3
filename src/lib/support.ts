/** Turns an escalation level into what the screen should offer. */
import { COPING_TIPS } from "@/config/replies";
import type { Escalation, Topic } from "@/lib/risk/schema";

export interface Support {
  escalation: Escalation;
  /** Show the large 15999 card. The small 15999 bar is on every screen regardless. */
  helpline: boolean;
  offer: "none" | "booking" | "handoff";
  checkIns: boolean;
  tip: string | null;
}

export function supportFor(escalation: Escalation, opts: { topics?: Topic[]; declinedRecently?: boolean } = {}): Support {
  const topic = opts.topics?.find((t) => t in COPING_TIPS);
  const tip = COPING_TIPS[topic ?? "default"]!;
  const quiet = opts.declinedRecently ?? false;
  switch (escalation) {
    case "crisis":
      // A past "no" does not hide support during a crisis.
      return { escalation, helpline: true, offer: "handoff", checkIns: true, tip: null };
    case "high":
      return { escalation, helpline: true, offer: quiet ? "none" : "handoff", checkIns: true, tip: null };
    case "medium":
      return { escalation, helpline: false, offer: quiet ? "none" : "booking", checkIns: true, tip };
    case "low":
      return { escalation, helpline: false, offer: "none", checkIns: false, tip };
  }
}
