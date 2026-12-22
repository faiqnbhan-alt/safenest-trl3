import type { Level, Topic } from "@/lib/risk/schema";

export const LEVEL_LABEL: Record<Level, string> = { low: "Low", medium: "Medium", high: "High" };
export const LEVEL_COLOR: Record<Level, string> = { low: "#b39ddf", medium: "#c23a6e", high: "#3a1131" };
export const TOPIC_LABEL: Record<Topic, string> = {
  study: "Studies", sleep: "Sleep", money: "Money", family: "Family", friends: "Friends", relationship: "Relationship",
  loneliness: "Loneliness", health: "Health", work: "Work", grief: "Loss", "self-worth": "Self-worth",
};
export const dayLabel = (day: string, style: "short" | "long" = "short") =>
  new Intl.DateTimeFormat("en-MY", { weekday: style, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
