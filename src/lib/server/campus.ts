import "server-only";
import { THRESHOLDS } from "@/config/thresholds";
import type { Level, Topic } from "@/lib/risk/schema";

/** Invented numbers for the prototype. Not based on UKM data and never mixed with app users. */
interface FacultyRow { faculty: string; low: number; medium: number; high: number; topTopic: Topic }
export const SYNTHETIC_FACULTIES: FacultyRow[] = [
  { faculty: "Information Science and Technology", low: 78, medium: 33, high: 13, topTopic: "study" },
  { faculty: "Science and Technology", low: 96, medium: 36, high: 11, topTopic: "sleep" },
  { faculty: "Engineering and Built Environment", low: 58, medium: 28, high: 11, topTopic: "study" },
  { faculty: "Economics and Management", low: 60, medium: 21, high: 7, topTopic: "money" },
  { faculty: "Social Sciences and Humanities", low: 40, medium: 16, high: 5, topTopic: "loneliness" },
  { faculty: "Education", low: 33, medium: 11, high: 3, topTopic: "family" },
  { faculty: "Law", low: 14, medium: 7, high: 3, topTopic: "study" },
  { faculty: "Islamic Studies", low: 21, medium: 6, high: 2, topTopic: "family" },
];

export type CampusGroup =
  | { faculty: string; enoughData: true; students: number; percent: Record<Level, number>; topTopic: Topic }
  | { faculty: string; enoughData: false };

/** Rounds shares to the nearest 5 so that one student joining or leaving cannot be spotted. */
const round5 = (n: number) => Math.round(n / 5) * 5;

/**
 * Small groups lose every number, including their size, before anything leaves the server.
 * No campus total is returned: subtracting the visible groups from it would reveal the hidden ones.
 */
export function campusView(rows: FacultyRow[] = SYNTHETIC_FACULTIES, min: number = THRESHOLDS.campusMinGroupSize): CampusGroup[] {
  return rows.map((r) => {
    const n = r.low + r.medium + r.high;
    if (n < min) return { faculty: r.faculty, enoughData: false };
    const high = round5((r.high / n) * 100);
    const medium = round5((r.medium / n) * 100);
    return { faculty: r.faculty, enoughData: true, students: Math.floor(n / 10) * 10, percent: { low: 100 - high - medium, medium, high }, topTopic: r.topTopic };
  });
}
