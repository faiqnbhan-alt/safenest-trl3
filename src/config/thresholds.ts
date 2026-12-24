/**
 * STATUS: TO BE SET WITH UKM COUNSELORS.
 *
 * Every number that decides a level, a trend or an escalation lives here.
 * These are team guesses for a synthetic-data prototype. They are not clinically validated.
 */
export const THRESHOLDS = {
  status: "TO BE SET WITH UKM COUNSELORS",

  /** Message or day risk (0-100) at which each level starts. Below `medium` is Low. */
  level: { medium: 35, high: 65 },

  /** Risk given to any message where the crisis detector fires. */
  crisisRisk: 95,

  /** Daily risk = maxWeight * worst message + (1 - maxWeight) * mean of all messages that day. */
  daily: { maxWeight: 0.7 },

  /** The word model's probability (0-1) needed to raise a message to Medium or High, or to show 15999. */
  wordModel: { medium: 0.6, high: 0.9, crisis: 0.6 },

  trend: {
    /** Calendar days looked back, including today. */
    windowDays: 7,
    /** Days with data needed before a trend may be called High without a crisis message. */
    minDaysForTrend: 3,
    /** A severe day only counts towards a High trend when it is this recent (in days with data). */
    recentDays: 2,
    /** Medium or High days needed, together with a recent severe day, for a High trend. */
    elevatedDaysForHigh: 3,
    /** Medium or High days needed within the last three days with data for a Medium trend. */
    elevatedDaysForMedium: 2,
    /** This many calm days in a row at the end brings the trend back to Low. */
    calmDaysForRecovery: 3,
  },

  escalation: {
    /** After a student declines the hand-off, do not offer it again for this many hours (crisis excepted). */
    declineCooldownHours: 24,
  },

  /** The campus view never reports a group smaller than this. */
  campusMinGroupSize: 30,
} as const;
