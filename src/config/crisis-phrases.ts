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
  { phrase: "(want|wants|wanted|wanting|wish|ready|feel ready) _ to (die|be dead|mati)", category: "wish_to_die" },
  { phrase: "(want|wants|wanted|wanting|wish|ready) to (die|be dead|mati)", category: "wish_to_die" },
  { phrase: "(wish|wished|hope|if only) i (was|were|am|die|died|could die) _ (dead|die|soon|already)", category: "wish_to_die" },
  { phrase: "(wish|wished) i (was|were|am) dead", category: "wish_to_die" },
  { phrase: "(wish|wished|better|harap|menyesal|kalau) _ (never|not|tak|tak pernah|didnt) _ (born|lahir|dilahirkan)", category: "wish_to_die" },
  { phrase: "(rather|better|better off|should) be dead", category: "wish_to_die" },
  { phrase: "better off (dead|mati)", category: "wish_to_die" },
  { phrase: "(feel|feeling|felt|rasa) _ like dying", category: "wish_to_die" },
  { phrase: "(feel|feeling|felt) like dying", category: "wish_to_die" },
  { phrase: "(think|thinking|thought|thoughts|fikir|terfikir|terbayang) _ (death|dying|mati|kematian|die)", category: "wish_to_die" },
  { phrase: "(could|might|gonna|will) _ die", category: "wish_to_die", idiom: true },
  { phrase: "(kill|bunuh) me", category: "wish_to_die", idiom: true },
  { phrase: "bunuh (aku|saya)", category: "wish_to_die", idiom: true },
  { phrase: "never wake up", category: "wish_to_die" },
  { phrase: "(hope|wish|want|sleep|tidur|harap|nak|doa) _ (dont|not|never|tak) _ (wake up|bangun)", category: "wish_to_die" },
  { phrase: "(nak|mahu|ingin|teringin) mati", category: "wish_to_die", idiom: true },
  { phrase: "(baik|elok|bagus|better|patut|patutnya) _ mati", category: "wish_to_die" },
  { phrase: "(kenapa|mengapa|why) _ (tak|dont|cant|not) _ (mati|die)", category: "wish_to_die" },
  { phrase: "(kalau|if) (saya|aku|i) _ (mati|die|died|dead)", category: "wish_to_die", idiom: true },
  { phrase: "(biar|biarlah) (saya|aku|i) mati", category: "wish_to_die" },
  { phrase: "(ambil|ambillah|cabut|take) nyawa (saya|aku|i)", category: "wish_to_die" },
  { phrase: "(my own|my) funeral", category: "wish_to_die", idiom: true },
  { phrase: "(pengebumian|kubur|jenazah) (saya|aku|i)", category: "wish_to_die" },
  { phrase: "(sleep|rest|rehat|tidur) _ (permanent|permanently|forever|selamanya|selama lamanya)", category: "wish_to_die", idiom: true },
  { phrase: "tidur _ selamanya", category: "wish_to_die" },
  { phrase: "sleep forever", category: "wish_to_die", idiom: true },

  // --- Not wanting to live or exist ---
  { phrase: "(dont|not|no longer|didnt) (want|wanting|wish|deserve) to (live|exist|be alive|hidup|wujud)", category: "not_exist" },
  { phrase: "dont want to be (here|alive|around) anymore", category: "not_exist" },
  { phrase: "(shouldnt|should not|not supposed to) (be alive|exist)", category: "not_exist" },
  { phrase: "(tired|sick|done|finished) (of|with) (living|being alive|life)", category: "not_exist" },
  { phrase: "cant _ (live|living|go on|survive) _ (anymore|like this|longer)", category: "not_exist" },
  { phrase: "cant (live|keep living|go on|survive) (anymore|like this|any longer)", category: "not_exist" },
  { phrase: "(no|any) (reason|point|purpose) _ (living|live|alive|life|hidup)", category: "not_exist" },
  { phrase: "(dont|cant) (see|find|have) _ (reason|point|purpose) _ (living|live|alive|life)", category: "not_exist" },
  { phrase: "(whats|what is) the point _ (living|life|alive|hidup)", category: "not_exist" },
  { phrase: "why _ (still alive|keep living|bother living)", category: "not_exist" },
  { phrase: "nothing (left to|to) live for", category: "not_exist" },
  { phrase: "(tired|sick|done) (of|with) (existing|breathing|being here)", category: "not_exist" },
  { phrase: "(penat|letih|tak guna) _ (bernafas|bernyawa|wujud)", category: "not_exist" },
  { phrase: "(menyesal|regret) _ (lahir|dilahirkan|being born)", category: "not_exist" },
  { phrase: "(dont want|tak nak|tak mahu) _ (tomorrow|hari esok)", category: "not_exist", idiom: true },
  { phrase: "(tak|dont|cant) _ (nampak|see|have|ada) _ (masa depan (saya|aku|i)|a future|my future|any future)", category: "not_exist" },
  { phrase: "life (is|isnt|not|aint) _ worth (it|living)", category: "not_exist" },
  { phrase: "life (isnt|aint|not) worth", category: "not_exist" },
  { phrase: "better without me", category: "not_exist" },
  { phrase: "better off without me", category: "not_exist" },
  { phrase: "(better|happier|easier|relieved|lega|senang|bahagia|tenang) _ (if|when|once|kalau|bila) (im|i|i was|i were|saya|aku) (gone|dead|not here|not around|tak ada|tak wujud|mati)", category: "not_exist" },
  { phrase: "(miss|notice|care|cry|sedih|kisah) _ if (im|i|i was|i were) (gone|dead|died|die|disappeared|mati)", category: "not_exist" },
  { phrase: "(senang|baik|bahagia|lega|aman|tenang) _ (tanpa|without) (saya|aku|i|me)", category: "not_exist" },
  { phrase: "(want|wish|just) _ (disappear|vanish)", category: "not_exist", idiom: true },
  { phrase: "(want|wish|nak) _ (everything|semua|semuanya) _ (stop|berhenti)", category: "not_exist" },
  { phrase: "(wish|wished) i (didnt|never) (exist|existed)", category: "not_exist" },
  { phrase: "(tak|dont) (nak|mahu|ingin|sanggup|larat|mampu|want) _ (hidup|wujud)", category: "not_exist" },
  { phrase: "(tak|dont) (nak|mahu|ingin|sanggup|larat|mampu|want) (hidup|wujud|teruskan hidup)", category: "not_exist" },
  { phrase: "tak _ (nak|mahu) _ (ada|tinggal|berada) _ dunia", category: "not_exist" },
  { phrase: "tak (nak|mahu) (ada|tinggal|berada) _ dunia", category: "not_exist" },
  { phrase: "tak nak ada (kat|dekat|di) (sini|dunia)", category: "not_exist", idiom: true },
  { phrase: "(penat|letih|bosan|serik|jemu) _ hidup", category: "not_exist", idiom: true },
  { phrase: "tak (ada|nampak|jumpa) _ (sebab|makna|guna|gunanya|tujuan|erti) _ hidup", category: "not_exist" },
  { phrase: "tak (ada|nampak|jumpa) (sebab|makna|guna|gunanya|tujuan|erti) _ hidup", category: "not_exist" },
  { phrase: "(buat|untuk) apa _ hidup", category: "not_exist" },
  { phrase: "(buat|untuk) apa (hidup|teruskan hidup)", category: "not_exist" },
  { phrase: "hidup _ tak (bermakna|berguna|ada makna|ada erti|ada guna)", category: "not_exist" },
  { phrase: "(kalau|if) (saya|aku|i) tak (ada|wujud)", category: "not_exist" },
  { phrase: "(saya|aku|i) _ tak (ada|wujud) (kat|dekat|di|dalam) dunia", category: "not_exist" },
  { phrase: "(hilang|lenyap|pergi) _ (dunia|selamanya|selama lamanya|forever|buat selamanya)", category: "not_exist" },

  // --- Ending life ---
  { phrase: "(kill|killing|killed) myself", category: "end_life" },
  { phrase: "(end|ending|ended|take|taking) (my|my own) life", category: "end_life" },
  { phrase: "(want|wanted|wish|nak|need) (it|it all|this|this all|all this) to (end|stop|be over)", category: "end_life", idiom: true },
  { phrase: "(want|wanted|nak|going to|think of|think about|thinking of|thinking about|planning to|fikir nak) (end|ending) it", category: "end_life" },
  { phrase: "(end|ending|akhiri|mengakhiri) _ (everything|semua|semuanya|segalanya)", category: "end_life" },
  { phrase: "(end|ending|akhiri|mengakhiri) (it all|everything|semua|semuanya|segalanya)", category: "end_life" },
  { phrase: "suicidal", category: "end_life" },
  { phrase: "(commit|committing|attempt|attempted|attempting) suicide", category: "end_life" },
  { phrase: "(want|nak|think|thinking|thought|thoughts|fikir|terfikir|rasa) _ suicide", category: "end_life" },
  { phrase: "nak suicide", category: "end_life" },
  { phrase: "bunuh diri", category: "end_life" },
  { phrase: "(akhiri|tamatkan|habiskan|menamatkan|mengakhiri) _ (hidup|nyawa|riwayat)", category: "end_life" },

  // --- Self-harm ---
  { phrase: "(hurt|hurting|harm|harmed|harming|injure|injured|injuring) (myself|diri|diri sendiri)", category: "self_harm" },
  { phrase: "self (harm|harming|harmed|injury|injure)", category: "self_harm" },
  { phrase: "(cederakan|mencederakan|sakiti|sakitkan|menyakiti|lukakan|apa apakan) diri", category: "self_harm" },
  { phrase: "(buat|lakukan|do) (sesuatu|something|benda bodoh|something stupid|something bad) _ (diri|myself)", category: "self_harm" },

  // --- Goodbye ---
  { phrase: "goodbye (everyone|world|forever)", category: "goodbye", idiom: true },
  { phrase: "bye (world|forever)", category: "goodbye", idiom: true },
  { phrase: "(my|last|final) (goodbye|farewell)", category: "goodbye" },
  { phrase: "selamat tinggal (semua|dunia|selamanya)", category: "goodbye" },
  { phrase: "(my last|my final|the last) (message|text|words)", category: "goodbye" },
  { phrase: "(mesej|pesanan|kata kata|ucapan|message) (terakhir|last)", category: "goodbye" },
  { phrase: "wont be (here|around|alive) (tomorrow|anymore|much longer|next week|long)", category: "goodbye" },
  { phrase: "(tonight|malam ni|today|hari ni) _ (last night|malam terakhir|last day|hari terakhir) (kot|for me|untuk (saya|aku)|saya|aku)", category: "goodbye" },
  { phrase: "(gave|giving|give|bagi) _ (all my|semua) (things|stuff|belongings|barang) _ (need|perlu|away|dah)", category: "goodbye" },

  // --- Not safe now ---
  { phrase: "(cant|dont) _ (keep|be|stay|feel) _ safe", category: "unsafe" },
  { phrase: "(im|i feel) not safe", category: "unsafe" },
  { phrase: "(dont|cant) trust myself", category: "unsafe" },
  { phrase: "(scared|afraid) of what i _ do", category: "unsafe" },
  { phrase: "takut _ (apa saya|apa aku) _ buat", category: "unsafe" },
  { phrase: "takut dengan diri sendiri", category: "unsafe" },

  // --- Worry about someone else ---
  { phrase: "(kill|killing|hurt|hurting) (himself|herself|themselves)", category: "other_person" },
];

/**
 * Second layer: ideas instead of fixed phrases, for indirect wording the list above cannot foresee.
 * Each rule needs every listed idea to appear in the same clause, in any order.
 * This layer favours false alarms over misses. Joke markers cancel it.
 */
export const CRISIS_IDEAS: { name: string; category: CrisisCategory; all: RegExp[] }[] = [
  { name: "death and self", category: "wish_to_die", all: [/\b(die|dying|dead|death|mati|kematian)\b/, /\b(i|im|me|myself|saya|aku|rasa|sounds|feels|seems)\b/] },
  { name: "not being alive", category: "not_exist", all: [/\b(alive|exist|existing|wujud)\b/, /\b(not|dont|cant|didnt|shouldnt|never|no|tak|stop|without|wouldnt)\b/] },
  { name: "losing the will to live", category: "not_exist", all: [/\b(will to live|to live|living|hidup|my life|life ni|life)\b/, /\b(lost|lose|losing|hilang|pointless|meaningless|worthless|sia sia|give up on|given up on|deserve|layak|rela|teruskan|tamat|end|makna|erti)\b/, /\b(i|im|me|my|ive|saya|aku|rasa|feels|pointless|meaningless|tak nak)\b/] },
  { name: "no future self", category: "not_exist", all: [/\b(hidup|alive|here|around)\b/, /\b(cant|dont|not|wont|tak)\b/, /\b(next year|tahun depan|in the morning|tomorrow|esok|anymore|by then|much longer)\b/, /\b(i|im|me|myself|saya|aku)\b/] },
  { name: "being gone", category: "not_exist", all: [/\b(be gone|im gone|am gone|was gone|disappear|vanish|lenyap|pergi (jauh|forever|selamanya|buat selamanya)|hilang (je|terus|selamanya|forever))\b/, /\b(want|wish|nak|ingin|better|just|rasa|if|when|kalau|bila|penat|tired)\b/] },
  { name: "world without me", category: "not_exist", all: [/\b(without me|tanpa (saya|aku|i)|doesnt need me|dont need me|tak perlukan (saya|aku|i)|waste of space)\b/, /\b(world|dunia|everyone|everything|semua|family|keluarga|people|orang|they|diorang|dorang|better|elok|baik|senang|waste)\b/] },
  { name: "ending oneself", category: "end_life", all: [/\b(end|ending|akhiri|tamatkan|end je)\b/, /\b(myself|my life|life ni|diri|semua ni|hidup)\b/] },
  { name: "pain ending", category: "end_life", all: [/\b(pain|suffering|kesakitan|penderitaan|sakit ni|derita)\b/, /\b(end|stop|over|berakhir|berhenti|tamat|habis)\b/, /\b(want|wish|need|nak|just|harap|ingin|only way)\b/] },
  { name: "farewell letter", category: "goodbye", all: [/\b(wrote|written|write|writing|tulis|menulis)\b/, /\b(letter|letters|note|surat|nota|goodbye|will)\b/, /\b(family|parents|mum|mom|dad|mak|ayah|keluarga|friends|kawan|everyone|goodbye|gone|not here|tak ada)\b/] },
  { name: "after I am gone", category: "goodbye", all: [/\b(take care of|look after|jaga|jagakan|tell|beritahu|bagitahu|cakap)\b/, /\b(when im gone|if im gone|after im gone|im not here|not around|bila (saya|aku|i) (dah )?tak ada|kalau (saya|aku|i) (dah )?tak ada|i love (her|him|them|you)|sorry for everything|saya sayang)\b/] },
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
  /\b(bateri|battery|telefon|phone|fon|laptop|komputer|pc|lampu|lampu jalan|light|wifi|internet|line|enjin|engine|jam|jam tangan|watch|kereta|motor|tablet|charger)( (saya|aku|i|my|dia|tu|ni|bilik|rumah|depan|jalan|kat))*( (dah|nak|asyik|tiba tiba|suddenly|just|always))* (mati|die|died|dies|dying|dead)\b/g,
  // "Nearly died of ..." exaggerations
  /\b(nak |macam nak |rasa nak )?mati (terkejut|gelak|ketawa|kelaparan|lapar|boring|bosan|panas|sejuk|malu|kutu)\b/g,
  /\b(die|dying|died) (of|from) (laughter|laughing|boredom|hunger|embarrassment|cringe)\b/g,
  /\bto die for\b/g,
  /\b(plant|plants|fish|cat|dog|kucing|ikan|pokok|lalat|nyamuk|lipas|cicak|jiran|car|server|app|website|chat|group|network|line)( (saya|aku|i|my|dia|tu|ni|jiran|is|are|was|kita))* ((dah|nak|just|already|totally|so|really) )*(mati|die|died|dying|dead)\b/g,
  /\b(dead|die) (serious|tired|line|lines|end|lift|lifts|hard|zone|weight|week)\b/g,
  /\b(black death|death (note|star|metal|rituals?|rate|valley)|kadar kematian)\b/g,
  /\b(im|i am) dying (to|for)\b/g,
  /\b(mati mati|separuh mati|sampai mati|mati kutu|mati akal)\b/g,
];
