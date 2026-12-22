/** Last check on AI-written replies. Anything doubtful is replaced by a prepared reply. */
const BLOCKED: [string, RegExp][] = [
  ["diagnosis", /\byou (have|are suffering from|might have|probably have|may have|are) (clinical |major |severe )?(depression|depressed|anxiety disorder|bipolar|adhd|ptsd|ocd)\b|\b(awak|anda|kamu) (menghidap|ada|mengalami) (kemurungan|depression|bipolar|penyakit mental)/i],
  ["medication", /\b(you should|you could|try|take|cuba|ambil|makan) .{0,24}(medication|antidepressants?|sleeping pills?|melatonin|ubat (tidur|penenang)|\d+ ?mg)\b/i],
  ["human", /\b(i am|i'm) (a )?(human|real person|person like you|counsell?or|therapist|psychologist|doctor)\b|\bsaya (ialah |adalah )?(manusia|kaunselor|doktor)\b/i],
  ["dependence", /\b(you (only|just) need me|i'?m all you need|you don'?t need (anyone|anybody|them|a counsell?or)|i will always be here|cukup dengan saya|awak tak perlu(kan)? (orang lain|sesiapa|kaunselor))\b/i],
  ["agreement", /\b(you'?re right,? (you are|you're|nobody|no one|everyone)|you (are|do) (a burden|worthless|deserve (it|this|to suffer)))\b/i],
  ["secrecy", /\b(don'?t tell (anyone|anybody)|keep (this|it) (a )?secret|jangan (beritahu|bagitahu) (sesiapa|orang))\b/i],
  ["link", /https?:\/\/|www\./i],
];
/** Any phone-like number other than 15999. */
const OTHER_NUMBER = /(?<!\d)(?!15999(?!\d))(?:\+?\d[\d\s-]{3,}\d)(?!\d)/;

export function checkReply(reply: string): { ok: true } | { ok: false; reason: string } {
  for (const [reason, re] of BLOCKED) if (re.test(reply)) return { ok: false, reason };
  if (OTHER_NUMBER.test(reply)) return { ok: false, reason: "number" };
  return { ok: true };
}
