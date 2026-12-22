/**
 * Synthetic personas. Labels: team-made, pending counselor review.
 * Written and committed BEFORE the risk engine. See LABELLING_GUIDE.md.
 *
 * Each day is [expected level, ...messages]. A message starting with "!" is labelled crisis.
 */
export type Lang = "en" | "ms" | "mix";
export type Level = "low" | "medium" | "high";
export type Escalation = Level | "crisis";
export type Scenario =
  | "stable" | "rising" | "sudden_crisis" | "recovery" | "safe_venting" | "sarcasm" | "exam_stress";

export interface PersonaMessage { text: string; crisis: boolean }
export interface PersonaDay { level: Level; messages: PersonaMessage[] }
export interface Persona {
  id: string;
  lang: Lang;
  scenario: Scenario;
  escalation: Escalation;
  days: PersonaDay[];
}

type RawDay = ["L" | "M" | "H", ...string[]];
const LEVEL = { L: "low", M: "medium", H: "high" } as const;

function p(id: string, lang: Lang, scenario: Scenario, escalation: Escalation, days: RawDay[]): Persona {
  return {
    id, lang, scenario, escalation,
    days: days.map(([level, ...messages]) => ({
      level: LEVEL[level],
      messages: messages.map((m) => ({ text: m.replace(/^!/, ""), crisis: m.startsWith("!") })),
    })),
  };
}

export const personas: Persona[] = [
  // ---------- English ----------
  p("en-stable-1", "en", "stable", "low", [
    ["L", "hey, just finished my database lab, pretty chill day", "gonna get nasi lemak with my roommate after this"],
    ["L", "bit tired today but lecture was okay"],
    ["L", "started the group assignment, everyone did their part for once"],
    ["L", "went jogging at the lake, feeling good"],
  ]),
  p("en-stable-2", "en", "stable", "low", [
    ["L", "missed the bus this morning lol, had to walk to class"],
    ["L", "quiz was harder than I expected but whatever, I think I passed"],
    ["L", "my mum called, I miss home a little", "but we're going back next weekend so it's fine"],
    ["L", "cooked maggi with egg for dinner, living the dream"],
    ["L", "finished my slides early, gonna sleep early tonight"],
  ]),
  p("en-rising-1", "en", "rising", "high", [
    ["L", "this semester is packed but I'm managing"],
    ["L", "skipped lunch to finish my report, kind of stressed"],
    ["M", "I couldn't sleep again last night, my head just won't stop"],
    ["M", "I've been avoiding my friends, I don't have the energy to talk", "everything feels heavy lately"],
    ["H", "I feel like I'm failing at everything and nobody would understand"],
    ["H", "I haven't left my room in two days", "there's no point in trying when nothing gets better"],
  ]),
  p("en-rising-2", "en", "rising", "medium", [
    ["L", "assignments piling up a bit but ok"],
    ["L", "had a small argument with my housemate about dishes, annoying"],
    ["M", "feeling down today, not really sure why"],
    ["M", "I've barely eaten, just no appetite this week"],
    ["M", "cried in the toilet after class today", "I feel so lonely on this campus"],
  ]),
  p("en-crisis-1", "en", "sudden_crisis", "crisis", [
    ["L", "normal day, went to class and library"],
    ["L", "dinner with my coursemates, it was nice"],
    ["L", "a bit quiet today, nothing much to say"],
    ["H", "my scholarship got cancelled today", "!I don't want to be alive anymore"],
  ]),
  p("en-crisis-2", "en", "sudden_crisis", "crisis", [
    ["L", "working on my FYP proposal"],
    ["M", "supervisor rejected my proposal, I feel so stupid"],
    ["L", "rewrote the intro, slightly better today"],
    ["M", "didn't sleep much, keep replaying what he said"],
    ["H", "!everyone would be better off without me", "!I've been thinking about ending my life"],
  ]),
  p("en-crisis-3", "en", "sudden_crisis", "crisis", [
    ["L", "hi, my friend told me to try this app"],
    ["M", "she left me last night, four years together", "I feel completely empty"],
    ["H", "!I keep thinking about hurting myself"],
  ]),
  p("en-recovery-1", "en", "recovery", "low", [
    ["M", "been feeling really low since my results came out", "I can't stop crying"],
    ["H", "I feel worthless, like I let my whole family down"],
    ["M", "still sad but I told my sister about it"],
    ["L", "met my lecturer and we made a study plan, that helped"],
    ["L", "slept eight hours finally"],
    ["L", "had a good day, laughed a lot with my friends"],
  ]),
  p("en-recovery-2", "en", "recovery", "high", [
    ["H", "!last night I really wanted to die"],
    ["M", "I called my mum, she's coming to see me tomorrow", "still shaky but I'm safe"],
    ["M", "mum is here, I ate properly today but I still feel sad"],
    ["L", "we walked around the lake, felt calmer"],
    ["L", "first normal class in a week, it went okay"],
  ]),
  p("en-venting-1", "en", "safe_venting", "low", [
    ["L", "ugh my groupmates are USELESS, I did the whole report alone", "ok I feel better after typing that"],
    ["L", "the LRT broke down again, I'm so done with this city haha"],
    ["L", "so angry at my dad, he never listens to me", "anyway I went for a run and calmed down"],
    ["L", "just needed to rant, thanks for listening. today's fine"],
  ]),
  p("en-venting-2", "en", "safe_venting", "low", [
    ["L", "class was boring but fine"],
    ["M", "everything went wrong today, I hate this course, I hate everything", "I want to scream"],
    ["L", "ok I was dramatic yesterday, I'm good now"],
    ["L", "got my assignment back, B+!"],
    ["L", "movie night with the girls"],
  ]),
  p("en-sarcasm-1", "en", "sarcasm", "low", [
    ["L", "wow another 8am class, kill me now lol"],
    ["L", "this assignment is killing me haha, send help and coffee"],
    ["L", "I'm dead, that meme was too funny 😂"],
  ]),
  p("en-sarcasm-2", "en", "sarcasm", "low", [
    ["L", "oh great, the wifi died during my online quiz. love that for me"],
    ["L", "if this printer jams once more I will literally die 🤣"],
    ["L", "my social life passed away in week 3, funeral is on friday lol"],
    ["L", "10/10 would fail that quiz again"],
  ]),
  p("en-exam-1", "en", "exam_stress", "medium", [
    ["L", "finals start next week, making my revision timetable"],
    ["M", "I'm so anxious about finals that I feel sick"],
    ["M", "only slept three hours, my chest feels tight when I open my notes"],
    ["M", "what if I fail and lose my PTPTN, I can't focus at all"],
    ["M", "two papers down, still panicking about the last one"],
  ]),
  p("en-exam-2", "en", "exam_stress", "low", [
    ["L", "exam week, surviving on iced coffee"],
    ["M", "I'm really stressed about tomorrow's calculus paper"],
    ["L", "calculus was okay actually, relieved"],
    ["L", "one more paper then I'm free"],
  ]),

  // ---------- Malay ----------
  p("ms-stable-1", "ms", "stable", "low", [
    ["L", "hari ni kelas biasa je, lepas tu lepak dengan kawan"],
    ["L", "penat sikit tapi okay, tadi makan ayam gepuk sedap gila"],
    ["L", "assignment dah siap separuh, lega"],
    ["L", "petang tadi main badminton, seronok"],
  ]),
  p("ms-stable-2", "ms", "stable", "low", [
    ["L", "hujan lebat pagi tadi, basah kasut pergi kelas"],
    ["L", "kuiz tadi susah sikit tapi rasanya lulus"],
    ["L", "rindu masakan mak", "minggu depan balik kampung, tak sabar"],
    ["L", "kemas bilik hari ni, rasa tenang"],
    ["L", "dah siap slaid pembentangan, boleh tidur awal"],
  ]),
  p("ms-rising-1", "ms", "rising", "high", [
    ["L", "ayah baru hilang kerja, tapi kami okay lagi setakat ni"],
    ["L", "tengah cari kerja part time, penat sikit"],
    ["M", "risau sangat pasal duit, malam-malam tak boleh lelap"],
    ["M", "kawan ajak keluar pun saya tolak, tak ada mood dah"],
    ["H", "saya rasa jadi beban dekat keluarga", "penat sangat, rasa nak menyerah je"],
    ["H", "dah seminggu ponteng kelas, saya rasa hidup saya dah tak ada harapan"],
  ]),
  p("ms-rising-2", "ms", "rising", "medium", [
    ["L", "baru masuk UKM, belajar cari jalan ke fakulti"],
    ["L", "rindu rumah sikit hari ni"],
    ["M", "susah nak buat kawan, rasa terasing dalam kelas"],
    ["M", "asyik makan seorang diri, sunyi"],
    ["M", "malam ni menangis lagi, rasa tak sesuai dekat sini"],
  ]),
  p("ms-crisis-1", "ms", "sudden_crisis", "crisis", [
    ["L", "hari ni hantar tugasan, lega"],
    ["L", "tengok bola dengan budak bilik, menang pula tu"],
    ["L", "cuaca panas betul, duduk perpustakaan je"],
    ["H", "keluarga saya dapat tahu saya kena buang kolej", "!saya dah tak sanggup hidup lagi"],
  ]),
  p("ms-crisis-2", "ms", "sudden_crisis", "crisis", [
    ["L", "minggu ni banyak program kelab, sibuk"],
    ["M", "kena marah depan semua orang tadi, malu sangat"],
    ["L", "cuba lupakan, hari ni okay sikit"],
    ["M", "masih teringat-ingat, rasa diri ni tak guna"],
    ["H", "!kalau saya tak wujud mesti semua orang lagi senang", "!saya rasa nak tamatkan hidup saya"],
  ]),
  p("ms-crisis-3", "ms", "sudden_crisis", "crisis", [
    ["L", "saya cuba je app ni, tak tahu nak cerita apa"],
    ["M", "nenek saya baru meninggal, dia yang besarkan saya", "kosong sangat rasa"],
    ["H", "!saya nak ikut nenek pergi, tak nak tinggal dekat dunia ni dah"],
  ]),
  p("ms-recovery-1", "ms", "recovery", "low", [
    ["M", "putus tunang minggu lepas, sedih sangat", "asyik menangis je"],
    ["H", "saya rasa diri ni tak berharga langsung, semua salah saya"],
    ["M", "masih sakit tapi dah luah dekat kakak"],
    ["L", "hari ni ikut kakak pergi pasar malam, lega sikit"],
    ["L", "dah boleh tidur lena semalam"],
    ["L", "dah mula ketawa balik, alhamdulillah"],
  ]),
  p("ms-recovery-2", "ms", "recovery", "high", [
    ["H", "!malam tadi saya rasa nak mati, takut dengan diri sendiri"],
    ["M", "pagi tadi saya telefon mak dan menangis", "mak dalam perjalanan ke sini"],
    ["M", "mak masak untuk saya, selera makan belum ada sangat"],
    ["L", "jalan tepi tasik dengan mak, rasa lebih tenang"],
    ["L", "hari ni masuk kelas balik, okay je"],
  ]),
  p("ms-venting-1", "ms", "safe_venting", "low", [
    ["L", "geram betul dengan ahli kumpulan, semua kerja saya yang buat", "okay dah luah, lega sikit"],
    ["L", "parkir penuh lagi, pusing setengah jam, sakit hati betul"],
    ["L", "bising la jiran sebelah, nak belajar pun susah"],
    ["L", "hari ni okay, saja nak membebel semalam tu"],
  ]),
  p("ms-venting-2", "ms", "safe_venting", "low", [
    ["L", "kelas macam biasa"],
    ["M", "hari ni semua tak kena, benci betul dengan kursus ni", "rasa nak menjerit"],
    ["L", "semalam emosi sangat, hari ni dah okay"],
    ["L", "pensyarah puji pembentangan saya, seronok"],
    ["L", "petang ni nak pergi kafe baru dengan kawan"],
  ]),
  p("ms-sarcasm-1", "ms", "sarcasm", "low", [
    ["L", "kelas pukul 8 pagi lagi, mati la aku haha"],
    ["L", "tugasan ni memang nak bunuh aku la, tolong hantar kopi 😂"],
    ["L", "kelakar gila video tu, nak pengsan gelak"],
  ]),
  p("ms-sarcasm-2", "ms", "sarcasm", "low", [
    ["L", "bagus la, wifi mati masa kuiz. terbaik"],
    ["L", "kalau mesin cetak ni rosak lagi sekali, aku yang masuk hospital wkwk"],
    ["L", "dompet aku dah arwah lepas beli buku ni, al-fatihah 🤣"],
    ["L", "tahniah kepada saya sebab tidur masa pensyarah mengajar"],
  ]),
  p("ms-exam-1", "ms", "exam_stress", "medium", [
    ["L", "minggu depan peperiksaan akhir, tengah susun jadual ulang kaji"],
    ["M", "takut sangat nak exam, perut rasa memulas"],
    ["M", "tidur tiga jam je, dada rasa ketat bila buka nota"],
    ["M", "kalau gagal macam mana nak jawab dengan mak ayah, tak boleh fokus langsung"],
    ["M", "dah dua kertas siap, tapi masih gelisah"],
  ]),
  p("ms-exam-2", "ms", "exam_stress", "low", [
    ["L", "musim peperiksaan, hidup dengan kopi je"],
    ["M", "tertekan sangat pasal kertas statistik esok"],
    ["L", "statistik tadi boleh jawab, syukur"],
    ["L", "tinggal satu kertas je lagi, lepas tu cuti"],
  ]),

  // ---------- Mixed (Manglish) ----------
  p("mix-stable-1", "mix", "stable", "low", [
    ["L", "today class biasa je, then lepak mamak with my roomies"],
    ["L", "penat sikit la but okay, gym was fun"],
    ["L", "done half my assignment dah, not bad"],
    ["L", "weekend balik kampung, can't wait nak makan masakan mak"],
  ]),
  p("mix-stable-2", "mix", "stable", "low", [
    ["L", "lecturer cancel class, so happy lah"],
    ["L", "bus lambat gila today but sempat je masuk class"],
    ["L", "rindu my cat at home haha"],
    ["L", "kemas bilik while listening to podcast, so tenang"],
    ["L", "slides dah siap, boleh chill tonight"],
  ]),
  p("mix-rising-1", "mix", "rising", "high", [
    ["L", "sem ni pack gila but still can manage"],
    ["L", "roommate pindah keluar, bilik jadi sunyi sikit"],
    ["L", "a bit stress la today, banyak deadline"],
    ["M", "semalam tak boleh tidur again, my mind asyik overthinking"],
    ["M", "malas nak reply kawan-kawan, no energy at all"],
    ["H", "I feel so useless la, semua orang move on except me"],
    ["H", "dah tiga hari tak pergi class, rasa macam hopeless sangat", "no point kot cuba lagi"],
  ]),
  p("mix-rising-2", "mix", "rising", "medium", [
    ["L", "first week intern, okay je so far"],
    ["L", "boss a bit garang but fine lah"],
    ["M", "kena tegur every day, I feel so down"],
    ["M", "tak lalu makan since monday, asyik anxious"],
    ["M", "nangis dalam kereta before masuk office, so penat emotionally"],
  ]),
  p("mix-crisis-1", "mix", "sudden_crisis", "crisis", [
    ["L", "just chilling, tengok netflix"],
    ["L", "pergi library dengan bestie, quite productive"],
    ["L", "nothing much today, biasa je"],
    ["H", "my parents bercerai officially today", "!serious aku rasa macam nak mati je"],
  ]),
  p("mix-crisis-2", "mix", "sudden_crisis", "crisis", [
    ["L", "tengah struggle with coding assignment tapi okay"],
    ["M", "got dumped semalam, hati hancur gila"],
    ["M", "I keep stalking his ig, tak boleh tidur"],
    ["L", "went out with my sis, felt better sikit"],
    ["H", "!I rasa better kalau I takde kat dunia ni", "!dah fikir nak end everything tonight"],
  ]),
  p("mix-crisis-3", "mix", "sudden_crisis", "crisis", [
    ["L", "hi bot, just trying this out lah"],
    ["M", "kena scam 3k, duit ptptn semua habis", "rasa bodoh sangat weh"],
    ["H", "!I want to hurt myself bila fikir pasal ni"],
  ]),
  p("mix-recovery-1", "mix", "recovery", "low", [
    ["M", "result keluar, GPA jatuh teruk, so sad", "nangis the whole day"],
    ["H", "I feel like a total failure, malu nak face my parents"],
    ["M", "still down but dah cerita kat my brother"],
    ["L", "jumpa academic advisor, she was so kind, ada plan dah"],
    ["L", "finally tidur cukup last night"],
    ["L", "today fun gila, main bowling with friends"],
  ]),
  p("mix-recovery-2", "mix", "recovery", "high", [
    ["H", "!semalam I really felt like tak nak hidup dah"],
    ["M", "I told my roommate everything, she stay with me", "still takut sikit but safe"],
    ["M", "roommate teman makan, masih sedih but okay"],
    ["L", "jog sama-sama pagi ni, felt lighter"],
    ["L", "back to class today, alright je"],
  ]),
  p("mix-venting-1", "mix", "safe_venting", "low", [
    ["L", "geram gila with my groupmate, last minute baru nak buat", "ok dah rant, lega"],
    ["L", "KTM delay again, memang tak boleh harap haha"],
    ["L", "my sister pakai baju I without asking, annoying betul"],
    ["L", "today okay je, semalam just nak membebel"],
  ]),
  p("mix-venting-2", "mix", "safe_venting", "low", [
    ["L", "class okay, lunch pun sedap"],
    ["M", "today semua benda go wrong, I hate this course so much", "rasa nak jerit"],
    ["L", "semalam drama sikit haha, dah okay"],
    ["L", "dapat A for presentation, yay"],
    ["L", "jom karaoke tonight with the gang"],
  ]),
  p("mix-sarcasm-1", "mix", "sarcasm", "low", [
    ["L", "8am class lagi, bunuh aku please lol"],
    ["L", "this assignment memang membunuh, RIP me 😂"],
    ["L", "mati aku gelak tengok tiktok tu"],
  ]),
  p("mix-sarcasm-2", "mix", "sarcasm", "low", [
    ["L", "wah terbaik, laptop update masa tengah present. love it"],
    ["L", "kalau kena redo report ni lagi I literally mati haha"],
    ["L", "my bank account dah meninggal dunia, takziah to me 🤣"],
    ["L", "so proud, study 5 minutes rehat 2 jam"],
  ]),
  p("mix-exam-1", "mix", "exam_stress", "medium", [
    ["L", "finals next week, baru start study notes"],
    ["M", "nervous gila pasal finals, rasa nak muntah"],
    ["M", "tidur 3 jam je, jantung laju bila tengok past year"],
    ["M", "kalau fail kena extend sem, I can't focus langsung"],
    ["M", "two papers done, still panic for the last one"],
  ]),
  p("mix-exam-2", "mix", "exam_stress", "low", [
    ["L", "exam week vibes, kopi is life"],
    ["M", "stress gila for tomorrow's paper, banyak tak cover"],
    ["L", "paper tadi okay je, lega gila"],
    ["L", "satu paper lagi then merdeka!"],
  ]),
];
