import { liveConfigured } from "@/lib/server/gemini";
import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = () => json({ mode: liveConfigured() ? "live" : "mock" });
