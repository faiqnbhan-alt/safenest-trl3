import { z } from "zod";
import { simulatedCaseCode } from "@/lib/handoff";
import { getDb } from "@/lib/server/db";
import { badToken, json, ownerFrom } from "@/lib/server/http";
import { saveHandoff } from "@/lib/server/store";

const bodySchema = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("accepted"), consent: z.literal(true) }),
  z.object({ decision: z.literal("declined") }),
]);

/** Records the student's choice. SIMULATION: no counselor or service is contacted. */
export async function POST(req: Request) {
  const owner = ownerFrom(req);
  if (!owner) return badToken();
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "Please agree to the summary before continuing, or choose Not now." }, 400);
  const caseCode = body.data.decision === "accepted" ? simulatedCaseCode() : null;
  saveHandoff(getDb(), owner, body.data.decision, caseCode);
  return json({ simulated: true, decision: body.data.decision, caseCode });
}
