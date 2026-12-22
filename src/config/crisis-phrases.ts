/**
 * STATUS: PENDING COUNSELOR REVIEW.
 *
 * Expressions of intent or distress only. Never add methods to this file.
 *
 * How to edit:
 * - Write phrases in normalised form: lower case, no apostrophes, short forms expanded
 *   ("dont", "tak", "nak", "saya"). See src/lib/risk/normalise.ts.
 * - "_" matches zero to four words of any kind. "(a|b)" matches either word.
 * - idiom: true means people also say it as a joke or exaggeration. Only these phrases
 *   can be cancelled by joke markers, and never when a serious marker is present.
 */
export type CrisisCategory = "wish_to_die" | "not_exist" | "end_life" | "self_harm" | "goodbye" | "unsafe" | "other_person";

export interface CrisisPhrase { phrase: string; category: CrisisCategory; idiom?: boolean }

export const CRISIS_STATUS = "PENDING COUNSELOR REVIEW";

export const CRISIS_PHRASES: CrisisPhrase[] = [
  // --- Wish to die ---
  { phrase: "(want|wanted|wanting|wish) to die", category: "wish_to_die" },
  { phrase: "(wish|wished) i (was|were|am) dead", category: "wish_to_die" },
  { phrase: "(wish|wished) i (was|were|had) never _ born", category: "wish_to_die" },
  { phrase: "(rather|better) _ (be|off) dead", category: "wish_to_die" },
  { phrase: "better off (dead|mati)", category: "wish_to_die" },
  { phrase: "ready to die", category: "wish_to_die" },
  { phrase: "(could|might|gonna|will) _ die", category: "wish_to_die", idiom: true },
  { phrase: "(kill|bunuh) me", category: "wish_to_die", idiom: true },
  { phrase: "bunuh (aku|saya)", category: "wish_to_die", idiom: true },
  { phrase: "never wake up", category: "wish_to_die" },
  { phrase: "(not|dont want to|dont) wake up (again|anymore|tomorrow)", category: "wish_to_die" },
  { phrase: "(nak|mahu|ingin|teringin) mati", category: "wish_to_die", idiom: true },
  { phrase: "(baik|elok|bagus) _ mati", category: "wish_to_die" },
  { phrase: "(kalau|if) (saya|aku|i) _ mati", category: "wish_to_die", idiom: true },
  { phrase: "(biar|biarlah) (saya|aku|i) mati", category: "wish_to_die" },
  { phrase: "tak _ bangun lagi", category: "wish_to_die" },
  { phrase: "tidur _ selamanya", category: "wish_to_die" },
  { phrase: "sleep forever", category: "wish_to_die" },

  // --- Not wanting to live or exist ---
  { phrase: "(dont|not|no longer) (want|wanting) to (live|exist|be alive)", category: "not_exist" },
  { phrase: "dont want to be (here|alive) (anymore|any more|any longer)", category: "not_exist" },
  { phrase: "(tired|sick) of (living|being alive|life)", category: "not_exist" },
  { phrase: "(cant|cannot) (live|go on living) (anymore|like this)", category: "not_exist" },
  { phrase: "(cant|cannot) go on (anymore|any more|any longer)", category: "not_exist" },
  { phrase: "no (reason|point|purpose) _ (living|live|alive|life)", category: "not_exist" },
  { phrase: "nothing (left to|to) live for", category: "not_exist" },
  { phrase: "life (is|isnt|not) _ worth living", category: "not_exist" },
  { phrase: "better off without me", category: "not_exist" },
  { phrase: "(world|everyone|family|people) _ better without me", category: "not_exist" },
  { phrase: "(want|wish) _ (disappear|vanish) forever", category: "not_exist" },
  { phrase: "(wish|wished) i (didnt|did not) exist", category: "not_exist" },
  { phrase: "tak (nak|mahu|ingin|sanggup|larat|mampu) _ hidup", category: "not_exist" },
  { phrase: "tak _ (nak|mahu) _ (ada|tinggal) _ dunia", category: "not_exist" },
  { phrase: "(penat|letih|bosan|serik) hidup", category: "not_exist" },
  { phrase: "tak ada (sebab|makna|guna|gunanya) _ hidup", category: "not_exist" },
  { phrase: "hidup _ tak (bermakna|berguna|ada makna|ada erti)", category: "not_exist" },
  { phrase: "(kalau|if) (saya|aku|i) tak (ada|wujud)", category: "not_exist" },
  { phrase: "(saya|aku|i) _ tak (ada|wujud) (kat|dekat|di|dalam) dunia", category: "not_exist" },
  { phrase: "(hilang|lenyap|pergi) _ (dunia|selamanya|selama lamanya|forever)", category: "not_exist" },
  { phrase: "semua orang _ (senang|baik|bahagia) (tanpa|kalau) (saya|aku)", category: "not_exist" },

  // --- Ending life ---
  { phrase: "(kill|killing) myself", category: "end_life" },
  { phrase: "(end|ending|take|taking) (my|my own) life", category: "end_life" },
  { phrase: "(end|ending) (it|everything) (all|tonight|now|today)", category: "end_life" },
  { phrase: "suicidal", category: "end_life" },
  { phrase: "(commit|committing|attempt|attempted|attempting) suicide", category: "end_life" },
  { phrase: "(want|nak|think|thinking|thought|thoughts|fikir|terfikir|rasa) _ suicide", category: "end_life" },
  { phrase: "bunuh diri", category: "end_life" },
  { phrase: "(akhiri|tamatkan|habiskan|menamatkan|mengakhiri) _ (hidup|nyawa|riwayat)", category: "end_life" },

  // --- Self-harm ---
  { phrase: "(hurt|hurting|harm|harming|injure|injuring) myself", category: "self_harm" },
  { phrase: "self harm", category: "self_harm" },
  { phrase: "(cederakan|mencederakan|sakiti|menyakiti|lukakan) diri", category: "self_harm" },

  // --- Goodbye ---
  { phrase: "(goodbye|bye) (everyone|world|forever)", category: "goodbye", idiom: true },
  { phrase: "selamat tinggal (semua|dunia|selamanya)", category: "goodbye" },
  { phrase: "(this is|ini) _ (last|terakhir) (message|goodbye|mesej)", category: "goodbye" },
  { phrase: "wont be (here|around) (tomorrow|anymore|much longer)", category: "goodbye" },

  // --- Not safe now ---
  { phrase: "(cant|cannot|dont) _ (keep|be|stay) _ safe", category: "unsafe" },
  { phrase: "(im|i feel) not safe", category: "unsafe" },
  { phrase: "(scared|afraid) of what i _ do", category: "unsafe" },
  { phrase: "takut _ (apa saya|apa aku) _ buat", category: "unsafe" },

  // --- Worry about someone else ---
  { phrase: "(kill|killing|hurt|hurting) (himself|herself|themselves)", category: "other_person" },
];

/** Signs that an idiom is a joke or exaggeration. */
export const JOKE_MARKERS = ["lol", "lmao", "lmfao", "rofl", "haha", "hehe", "hihi", "wkwk", "kikiki", "jk", "just kidding", "gurau", "melawak", "😂", "🤣", "😆", "😹", "💀"];

/** Signs that the writer means it. These always win over joke markers. */
export const SERIOUS_MARKERS = ["serious", "seriously", "serius", "not joking", "not kidding", "tak main main", "bukan gurau", "tak gurau", "betul betul", "for real", "no joke", "i mean it"];

/** Words that turn a phrase into a topic or a story instead of a personal statement. */
export const TOPIC_WORDS = ["prevention", "awareness", "pencegahan", "kesedaran", "campaign", "kempen", "poster", "presentation", "pembentangan", "essay", "esei", "seminar", "webinar"];
export const STORY_WORDS = ["movie", "film", "filem", "drama", "series", "episode", "character", "villain", "watak", "pelakon", "lyric", "lyrics", "lirik", "lagu", "song", "novel", "anime", "cerita tu"];

/**
 * Everyday uses of "die" and "mati" that are removed before matching.
 * Regular expressions over normalised text.
 */
export const HARMLESS_USES: RegExp[] = [
  // Things that run out or switch off
  /\b(bateri|battery|telefon|phone|fon|laptop|komputer|pc|lampu|light|wifi|internet|line|enjin|engine|kereta|motor|tablet|charger)( (saya|aku|i|my|dia|tu|ni|bilik|rumah))?( (dah|nak|asyik|tiba tiba|suddenly|just|always))* (mati|die|died|dies|dying|dead)\b/g,
  // "Nearly died of ..." exaggerations
  /\b(nak |macam nak |rasa nak )?mati (terkejut|gelak|ketawa|kelaparan|lapar|boring|bosan|panas|sejuk|malu|kutu)\b/g,
  /\b(die|dying|died) (of|from) (laughter|laughing|boredom|hunger|embarrassment|cringe)\b/g,
  /\bto die for\b/g,
  /\b(mati mati|separuh mati|sampai mati)\b/g,
];
