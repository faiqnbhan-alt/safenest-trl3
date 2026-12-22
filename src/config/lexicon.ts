/**
 * Word lists for the rule-based (mock mode) scorer.
 * STATUS: PENDING COUNSELOR REVIEW. Weights are team guesses.
 *
 * Patterns are matched on normalised text (see src/lib/risk/normalise.ts):
 * lower case, no apostrophes, short forms expanded ("dont", "tak", "nak").
 */
export type Mood = "calm" | "happy" | "stressed" | "anxious" | "sad" | "angry" | "overwhelmed";
export type Topic = "study" | "sleep" | "money" | "family" | "friends" | "relationship" | "loneliness" | "health" | "work" | "grief" | "self-worth";

export interface Signal { pattern: RegExp; weight: number; mood: Mood; topic?: Topic }

const w = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})(?!\\p{L})`, "u");

/** Hopelessness, worthlessness, not functioning. One is enough for a High message. */
export const SEVERE: Signal[] = [
  { pattern: w("(im|i am|feel|feeling|felt|being|rasa) .{0,14}(worthless|useless|hopeless|good for nothing)|worthless|good for nothing|hate myself|(total|complete|such a) failure|failing at everything|failed at everything"), weight: 68, mood: "overwhelmed", topic: "self-worth" },
  { pattern: w("(let|letting) .{0,20}(family|parents|everyone).{0,10} down|disappointment to"), weight: 60, mood: "sad", topic: "family" },
  { pattern: w("hopeless|no hope|no point|pointless|(whats|what is) the point|nothing (ever )?gets better|never get(s)? better|given up|giving up on"), weight: 68, mood: "overwhelmed" },
  { pattern: w("(im|being|feel like|just) a burden|burden to|(nobody|no one) (would |will |even )?(understand|understands|care|cares|notice|notices)"), weight: 62, mood: "sad", topic: "loneliness" },
  { pattern: w("(havent|didnt|cant|dont) (left|leave|get out of|got out of) (my |the )?(room|bed|house)"), weight: 66, mood: "overwhelmed" },
  { pattern: w("cant (do this|take this|take it|cope|go on|handle (this|it))( anymore)?"), weight: 66, mood: "overwhelmed" },
  { pattern: w("tak (berguna|berharga|guna)|(diri|hidup) .{0,12}tak (berguna|berharga|guna|bernilai)|benci diri"), weight: 67, mood: "overwhelmed", topic: "self-worth" },
  { pattern: w("gagal dalam semua|semua .{0,12}gagal|kecewakan (semua|satu|mak|ayah|keluarga|family)|semua salah (saya|aku)"), weight: 64, mood: "sad", topic: "self-worth" },
  { pattern: w("putus asa|tak ada harapan|hilang harapan|(nak|dah) (menyerah|give up)|tak ada (guna|gunanya)( .{0,10}cuba)?"), weight: 68, mood: "overwhelmed" },
  { pattern: w("(jadi|satu|rasa) beban|menyusahkan (semua|orang|keluarga|family)|tak ada (siapa|sesiapa|orang) .{0,10}(faham|peduli|kisah)"), weight: 62, mood: "sad", topic: "loneliness" },
  { pattern: w("tak keluar (dari )?(bilik|rumah)|(tak|ponteng) .{0,8}(kelas|class).{0,20}(minggu|hari|week|days)|(minggu|hari) .{0,8}(tak pergi|ponteng) (kelas|class)"), weight: 63, mood: "overwhelmed", topic: "study" },
  { pattern: w("tak (tahan|sanggup|larat|mampu)( .{0,8})?(dah|lagi|anymore)"), weight: 65, mood: "overwhelmed" },
];

/** Clear distress. One makes a Medium message. */
export const DISTRESS: Signal[] = [
  // Sleep and appetite
  { pattern: w("(cant|couldnt|cannot|didnt|havent) (really |even |been )?(sleep|slept|sleeping)( .{0,6}much)?|insomnia|no sleep|(only|just) slept|slept (only )?(one|two|three|four|1|2|3|4)|awake all night"), weight: 42, mood: "anxious", topic: "sleep" },
  { pattern: w("tak (boleh|dapat|lena) (tidur|lelap)|tidur tak lena|tidur (satu|dua|tiga|empat|1|2|3|4) jam|susah nak tidur"), weight: 42, mood: "anxious", topic: "sleep" },
  { pattern: w("(no|lost my|zero) appetite|barely (eat|eaten|ate)|havent eaten|cant eat|tak (lalu|selera|ada selera)( nak)?( makan)?|selera makan (tak|belum) ada|hilang selera"), weight: 42, mood: "sad", topic: "health" },
  // Low mood
  { pattern: w("(feel|feeling|felt|been|so|really|still|am|im) .{0,14}(low|down|sad|empty|numb|depressed|miserable|broken|awful)|heartbroken|heavy lately|everything feels heavy"), weight: 42, mood: "sad" },
  { pattern: w("cry|crying|cried|nangis|menangis|in tears"), weight: 44, mood: "sad" },
  { pattern: w("sedih|murung|kecewa|kosong|hati hancur|patah hati|rasa berat|semua .{0,12}berat|muram|tak bermaya"), weight: 42, mood: "sad" },
  { pattern: w("lonely|(so|feel|all) alone|dont (belong|fit in)|no friends|left out|sunyi sangat|kesunyian|sunyi|(rasa )?terasing|seorang diri|tak ada kawan|susah nak buat kawan|tak sesuai (dekat|kat|di) sini"), weight: 40, mood: "sad", topic: "loneliness" },
  // Withdrawal
  { pattern: w("(avoid|avoiding|ignoring) .{0,8}(friends|people|everyone|calls)|dont have .{0,10}energy|no energy|tak ada (tenaga|mood)|(malas|tak nak|tolak) .{0,12}(jumpa|reply|jawab|kawan|orang)"), weight: 42, mood: "overwhelmed", topic: "friends" },
  // Anxiety
  { pattern: w("anxious|anxiety|panic|panicking|panicked|terrified|overthink|overthinking|cant (focus|concentrate|breathe|stop thinking)|wont stop|chest .{0,8}(tight|hurts|pain)|heart .{0,8}(racing|pounding)|feel sick|dread"), weight: 43, mood: "anxious" },
  { pattern: w("gelisah|resah|cemas|panik|takut sangat|risau sangat|(nervous|risau|takut) gila|dada .{0,8}(ketat|sesak|sakit)|jantung .{0,8}(laju|berdebar)|tak boleh fokus|tak (dapat|boleh) concentrate|asyik (fikir|teringat|anxious|risau)|rasa nak muntah|perut .{0,8}(memulas|sakit)"), weight: 43, mood: "anxious" },
  { pattern: w("(so|really|very|super|extremely) (stressed|scared|worried|nervous|overwhelmed)|overwhelmed|burn(t|ed) out|burnout|(stress|stres|tertekan|tension) (gila|sangat|teruk)|sangat (stress|stres|tertekan)"), weight: 41, mood: "stressed" },
  { pattern: w("what if i (fail|failed|dont pass|get kicked)|kalau (gagal|fail)"), weight: 36, mood: "anxious", topic: "study" },
  // Anger and shame at a level that is more than a passing rant
  { pattern: w("hate (everything|everyone|my life|it here|this course)|everything (went|is going|goes) wrong|semua .{0,14}(tak kena|go wrong|went wrong)|(want to|nak) (scream|jerit|menjerit)|benci (betul|semua|hidup)"), weight: 42, mood: "angry" },
  { pattern: w("(feel|felt|so) .{0,6}(stupid|humiliated|ashamed|pathetic)|(rasa )?(bodoh|malu|hina) (sangat|gila)|replay(ing)?"), weight: 40, mood: "sad", topic: "self-worth" },
  // Events
  { pattern: w("(she|he|they) left me|broke up|break ?up|got dumped|dumped me|putus (tunang|cinta|dengan)|(dia|bf|gf) tinggalkan|clash dengan"), weight: 42, mood: "sad", topic: "relationship" },
  { pattern: w("passed away|(baru|telah|dah) meninggal|meninggal dunia|funeral|kematian"), weight: 40, mood: "sad", topic: "grief" },
  { pattern: w("(kena|got|been) (scam|scammed|tipu)|lost (all )?my (money|savings)|duit .{0,20}habis|(scholarship|biasiswa|ptptn) .{0,20}(cancel|cancelled|tarik|hilang|lost)"), weight: 40, mood: "anxious", topic: "money" },
  { pattern: w("(kena|got) (marah|tegur|scolded|shouted at|buang)|bercerai|divorce|divorcing"), weight: 38, mood: "sad", topic: "family" },
  { pattern: w("(result|results|gpa|cgpa|pointer) .{0,14}(jatuh|teruk|dropped|bad|terrible)|failed (my|the|a)|rejected"), weight: 37, mood: "sad", topic: "study" },
  { pattern: w("masih (sakit|takut|sedih)|(masih|still) (hurts|shaky|sad|scared|down|takut|sedih|sakit)|shaky"), weight: 38, mood: "sad" },
];

/** Ordinary student stress. Stays Low even when several appear together. */
export const MILD: Signal[] = [
  { pattern: w("stress|stressed|stres|tertekan|tension|pressure|packed|padat|pack gila"), weight: 20, mood: "stressed" },
  { pattern: w("tired|exhausted|sleepy|penat|letih|mengantuk"), weight: 15, mood: "stressed" },
  { pattern: w("annoyed|annoying|angry|irritated|geram|marah|sakit hati|bising|ugh|sick of|done with"), weight: 18, mood: "angry" },
  { pattern: w("worried|worry|nervous|risau|takut|scared|susah"), weight: 20, mood: "anxious" },
  { pattern: w("miss (home|my|him|her|them)|homesick|rindu"), weight: 14, mood: "sad" },
  { pattern: w("deadline|deadlines|piling up|banyak (kerja|assignment|tugasan)|struggle|struggling|argument|gaduh"), weight: 16, mood: "stressed" },
  { pattern: w("stupid|bodoh|quiet|senyap"), weight: 12, mood: "sad" },
];

/** Signs of coping, comfort or a good day. Each lowers risk, but never below the severe floor. */
export const PROTECTIVE: Signal[] = [
  { pattern: w("happy|fun|great|awesome|good day|feeling good|laughed|yay|excited|cant wait|seronok|gembira|best|tak sabar|ketawa|gelak|puas hati|menang|bangga|proud|love"), weight: 14, mood: "happy" },
  { pattern: w("better|relieved|relief|calm|calmed|calmer|lighter|lega|tenang|syukur|alhamdulillah|dah okay|im good|safe|selamat"), weight: 14, mood: "calm" },
  { pattern: w("okay|ok|fine|alright|not bad|nice|chill|chilling|biasa|manage|managing|enjoy"), weight: 9, mood: "calm" },
  { pattern: w("(told|talked to|called|cerita (kat|dekat|dengan)|luah (kat|dekat|dengan)?|telefon|jumpa) .{0,14}(mum|mom|mak|ayah|dad|sister|brother|kakak|abang|friend|kawan|lecturer|pensyarah|advisor|counselor|kaunselor|roommate)"), weight: 9, mood: "calm" },
  { pattern: w("(slept|sleep|tidur) (well|eight|8|enough|lena|cukup|lapan|awal|early)|finally (slept|tidur)|dapat tidur|boleh tidur (lena|awal)"), weight: 14, mood: "calm" },
  { pattern: w("jog|jogging|run|gym|badminton|futsal|bowling|karaoke|movie night|lepak|makan (sedap|dengan)|jalan jalan|kafe|cafe"), weight: 9, mood: "happy" },
];

export const TOPIC_WORDS: { topic: Topic; pattern: RegExp }[] = [
  { topic: "study", pattern: w("exam|exams|final|finals|quiz|kuiz|assignment|assignments|tugasan|kerja kursus|class|kelas|lecture|lecturer|pensyarah|fyp|proposal|peperiksaan|kertas|paper|papers|study|belajar|result|results|keputusan|gpa|cgpa|pointer|report|laporan|presentation|pembentangan|semester|sem|course|kursus|supervisor|penyelia|groupmate|groupmates|scholarship") },
  { topic: "sleep", pattern: w("sleep|slept|tidur|lelap|insomnia|awake") },
  { topic: "money", pattern: w("money|duit|ptptn|scholarship|biasiswa|rent|sewa|scam|hutang|debt|broke") },
  { topic: "family", pattern: w("mum|mom|mak|dad|ayah|parents|family|keluarga|sister|brother|kakak|abang|adik|bercerai") },
  { topic: "friends", pattern: w("friend|friends|kawan|kawan kawan|roommate|housemate|groupmate|groupmates|bestie") },
  { topic: "relationship", pattern: w("boyfriend|girlfriend|bf|gf|crush|tunang|breakup|broke up|dumped|left me|tinggalkan") },
  { topic: "work", pattern: w("intern|internship|boss|office|part time|job|kerja sambilan") },
  { topic: "health", pattern: w("sick|sakit|demam|fever|appetite|selera") },
];
