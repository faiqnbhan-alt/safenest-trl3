import { THRESHOLDS } from "@/config/thresholds";
import { campusView } from "@/lib/server/campus";
import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = () => json({ synthetic: true, minGroupSize: THRESHOLDS.campusMinGroupSize, groups: campusView() });
