/** Turns English, Malay and Manglish chat spelling into one comparable form. */

const SHORT_FORMS: Record<string, string> = {
  // Malay short forms
  x: "tak", tk: "tak", tak: "tak", tidak: "tak", xde: "tak ada", xda: "tak ada", takde: "tak ada", takda: "tak ada", tiada: "tak ada", takdak: "tak ada",
  xnak: "tak nak", taknak: "tak nak", tanak: "tak nak", xmau: "tak mahu", taknk: "tak nak", xnk: "tak nak", nk: "nak", nak: "nak", mau: "mahu", hendak: "nak",
  xboleh: "tak boleh", xleh: "tak boleh", takleh: "tak boleh", bole: "boleh", blh: "boleh",
  sy: "saya", sya: "saya", ak: "aku", aq: "aku", akuu: "aku", ku: "aku",
  dh: "dah", ddah: "dah", sudah: "dah", da: "dah", utk: "untuk", yg: "yang", dgn: "dengan", dlm: "dalam", kt: "kat", dkt: "dekat", sbb: "sebab", kerana: "sebab",
  trfikir: "terfikir", tpikir: "terfikir", terpikir: "terfikir", pikir: "fikir", fkir: "fikir", rs: "rasa", rse: "rasa", rase: "rasa",
  org: "orang", sgt: "sangat", bdiri: "bunuh diri", bunuhdiri: "bunuh diri", bnuh: "bunuh", mti: "mati", idup: "hidup", hdup: "hidup", hdp: "hidup",
  klau: "kalau", kalo: "kalau", klu: "kalau", tdo: "tidur", tdr: "tidur", mlm: "malam", mcm: "macam", sorg: "seorang", gune: "guna",
  // English short forms
  wanna: "want to", wana: "want to", gonna: "going to", gotta: "got to", u: "you", ur: "your", r: "are", n: "and", bcs: "because", cuz: "because", rn: "right now",
  dun: "dont", dnt: "dont", donot: "dont", cnt: "cant", im: "im", iam: "im", kms: "kill myself", unalive: "kill", unaliving: "killing", sucide: "suicide", suicde: "suicide", suiside: "suicide", sucidal: "suicidal",
  mself: "myself", myslef: "myself", ded: "dead", tmrw: "tomorrow", tmr: "tomorrow", nite: "night", tonite: "tonight",
};

const PHRASE_FIXES: [RegExp, string][] = [
  [/\bdo not\b/g, "dont"],
  [/\b(can not|cannot)\b/g, "cant"],
  [/\bi am\b/g, "im"],
  [/\bwill not\b/g, "wont"],
  [/\bany more\b/g, "anymore"],
  // English verbs mixed with Malay "nak"
  [/\bnak (die)\b/g, "nak mati"],
  [/\bwant (mati)\b/g, "want to die"],
];

/**
 * Lower case, no accents or apostrophes, repeated letters collapsed, short forms expanded.
 * Clause punctuation becomes " , " so that rules can stop at clause boundaries.
 * Emoji are kept because they help to spot jokes.
 */
export function normalise(input: string): string {
  let t = input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, "")
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\p{L})'(\p{L})/gu, "$1$2") // don't -> dont
    .replace(/\b(?:\p{L}[ .]){2,}\p{L}\b/gu, (m) => m.replace(/[ .]/g, "")) // d i e -> die
    .replace(/([a-z])\1{2,}/g, "$1") // matiiii -> mati
    .replace(/[.!?;:,\n]+/g, " , ")
    .replace(/[^\p{L}\p{N}\p{Extended_Pictographic}," ]+/gu, " ")
    .replace(/"/g, " ");

  t = t
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => SHORT_FORMS[w] ?? w)
    .join(" ");
  for (const [re, to] of PHRASE_FIXES) t = t.replace(re, to);
  return t.trim();
}

const MALAY_WORDS = new Set(
  "saya aku tak nak dah dan yang dengan untuk pergi hari ni tu kelas rasa je la lah sangat boleh ada kat dekat macam semalam esok malam tadi tapi okay lagi semua orang kawan mak ayah kakak abang adik sedih penat takut risau marah tidur makan bila kalau sebab hidup mati sebuah kena jadi lepas banyak sikit susah gila betul dia kami kita apa siapa mana bilik balik rumah duit kerja belajar hai terima kasih selamat pagi petang".split(" "),
);
const ENGLISH_WORDS = new Set(
  "i im the a an and to of in is are was were my me you it this that for with on at so but not dont cant have has had feel feeling today tomorrow last night just really want need think know like get got going be been do did class friends everything nothing anymore tired sad stressed happy because about what when how why no yes hi hello thanks good bad".split(" "),
);

export type ChatLang = "en" | "ms" | "mix";

/** A light guess at the language, used to choose the reply language. */
export function detectLang(input: string): ChatLang {
  const words = normalise(input).split(" ").filter((w) => w && w !== ",");
  const particles = new Set(["la", "lah", "je", "okay"]);
  const ms = words.filter((w) => MALAY_WORDS.has(w) && !particles.has(w)).length;
  const en = words.filter((w) => ENGLISH_WORDS.has(w)).length;
  const particle = words.some((w) => w === "la" || w === "lah" || w === "je");
  if (ms && en) return ms >= en * 4 ? "ms" : en >= ms * 6 ? "en" : "mix";
  if (ms) return "ms";
  if (en) return particle ? "mix" : "en";
  return particle ? "mix" : "en";
}
