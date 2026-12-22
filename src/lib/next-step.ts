import type { Trend } from "@/lib/risk/trend";

export const NEXT_STEP: Record<Trend["reason"], { title: string; body: string }> = {
  crisis: { title: "Talk to someone now", body: "A message this week worried me. Please call Talian Kasih at 15999, or tell someone near you today." },
  severe_and_persistent: { title: "Let someone share the weight", body: "It has been heavy for several days, and it's getting heavier. A counselor is a good next step." },
  several_hard_days: { title: "Consider booking a counselor", body: "You've had more than one hard day lately. Talking early often makes it easier." },
  one_hard_day: { title: "Go easy on yourself", body: "One day was harder than the rest. Keep checking in and see how the next few feel." },
  recovered: { title: "Keep what's helping", body: "The last few days look lighter. Notice what helped, so you can use it again." },
  steady: { title: "Keep checking in", body: "Your week looks steady. A line or two a day is enough." },
  too_early: { title: "Keep checking in", body: "It takes at least three days to see a trend. A line or two a day is enough." },
};
