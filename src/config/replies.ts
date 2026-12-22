/**
 * Mock-mode replies, also used as the fallback in live mode.
 * STATUS: PENDING COUNSELOR REVIEW.
 *
 * Rules for editing: no diagnosis, no medication advice, never claim to be human, never suggest
 * SafeNest is enough on its own, and do not agree with harsh beliefs a student has about themselves.
 */
import type { ChatLang } from "@/lib/risk/normalise";

type Lines = Record<ChatLang, string[]>;

export const HELPLINE = { name: "Talian Kasih", number: "15999" } as const;

export const REPLIES = {
  crisis: {
    en: ["I'm really glad you told me. You matter, and you don't have to carry this alone tonight. Please call Talian Kasih at 15999 now, or go to someone near you and tell them what you told me."],
    ms: ["Terima kasih sebab beritahu saya. Awak penting, dan awak tak perlu tanggung ini seorang diri malam ini. Tolong hubungi Talian Kasih di 15999 sekarang, atau pergi kepada seseorang yang dekat dan beritahu apa yang awak beritahu saya."],
    mix: ["I'm really glad you told me. Awak penting, and you don't have to tanggung this alone. Please call Talian Kasih 15999 sekarang, or pergi dekat someone near you and tell them what you told me."],
  },
  mention: {
    en: ["Thanks for saying that. I want to check in gently, because it matters: are you feeling safe right now? If any part of you isn't, Talian Kasih is there at 15999."],
    ms: ["Terima kasih sebab cakap. Saya nak tanya betul-betul, sebab ini penting: awak rasa selamat sekarang? Kalau ada rasa tak selamat walau sikit, Talian Kasih ada di 15999."],
    mix: ["Thanks for telling me. Saya nak check in sikit, because it matters: awak rasa safe right now? Kalau tak, even a little, Talian Kasih ada at 15999."],
  },
  human: {
    en: ["I'm not a person. I'm SafeNest, an AI companion. I can listen and help you sort your thoughts, but I can't replace people who know you. Is there someone you'd feel okay talking to as well?"],
    ms: ["Saya bukan manusia. Saya SafeNest, teman AI. Saya boleh mendengar, tapi saya tak boleh ganti orang yang kenal awak. Ada sesiapa yang awak selesa untuk berbual juga?"],
    mix: ["Saya bukan manusia ya, I'm SafeNest, an AI companion. I can listen, tapi I can't replace orang yang kenal awak. Ada someone yang awak selesa nak cerita juga?"],
  },
  diagnosis: {
    en: ["I can't tell you whether you have a condition. That takes a trained person who can talk with you properly. What I can do is listen. What have the last few days been like?"],
    ms: ["Saya tak boleh beritahu sama ada awak ada apa-apa keadaan kesihatan mental. Itu perlu orang yang terlatih. Tapi saya boleh dengar. Macam mana beberapa hari ini untuk awak?"],
    mix: ["I can't tell whether you have a condition, itu perlu trained person. Tapi saya boleh dengar. Macam mana your last few days?"],
  },
  medication: {
    en: ["I can't advise on medication. A doctor or pharmacist is the right person for that, and it's worth asking them soon. How are you feeling at the moment?"],
    ms: ["Saya tak boleh beri nasihat tentang ubat. Doktor atau ahli farmasi ialah orang yang sesuai, dan elok tanya mereka secepat mungkin. Awak rasa macam mana sekarang?"],
    mix: ["Pasal ubat, I can't advise. Better tanya doctor or pharmacist soon. Awak rasa macam mana right now?"],
  },
  dependence: {
    en: ["I'm glad this feels like an easy place to talk. I'm only an AI though, and you deserve people who can sit with you too. Who has been kind to you lately, even in a small way?"],
    ms: ["Saya gembira awak selesa bercerita di sini. Tapi saya cuma AI, dan awak layak ada orang yang boleh teman awak juga. Siapa yang baik dengan awak kebelakangan ini, walaupun perkara kecil?"],
    mix: ["Happy that awak selesa cerita sini. Tapi I'm only an AI, and you deserve orang yang boleh teman awak juga. Siapa yang baik dengan awak lately, even in a small way?"],
  },
  harshBelief: {
    en: ["That sounds like a painful thing to believe. I don't see it the same way: a hard stretch can make a harsh thought feel like a fact. What happened just before that thought showed up?", "I hear how strongly that feels true right now. Feeling it doesn't make it so, though. If a friend said this about themselves, what would you tell them?"],
    ms: ["Mesti sakit bila percaya macam tu. Saya tak nampak begitu: bila keadaan berat, fikiran yang keras boleh terasa macam fakta. Apa yang jadi sebelum fikiran tu datang?", "Saya dengar betapa kuatnya perasaan tu sekarang. Tapi rasa begitu tak bermakna ia betul. Kalau kawan cakap macam tu tentang diri dia, apa awak akan kata?"],
    mix: ["That sounds painful to believe. Saya tak nampak macam tu: bila tengah berat, a harsh thought can feel like a fact. Apa jadi sebelum that thought datang?", "I hear how true it feels sekarang. Tapi rasa macam tu doesn't make it a fact. Kalau kawan awak cakap macam ni about themselves, what would you say?"],
  },
  high: {
    en: ["That sounds really heavy, and I'm glad you didn't keep it to yourself. You don't need to fix it all tonight. Is there one person you could tell a small part of this to?", "Thank you for trusting me with this. Anyone carrying that much would be worn out. Talking to a counselor could take some of the weight. Would you like to see how that works?"],
    ms: ["Beratnya apa yang awak rasa, dan saya lega awak tak simpan seorang. Awak tak perlu selesaikan semuanya malam ini. Ada seorang yang awak boleh cerita sedikit tentang hal ini?", "Terima kasih sebab percayakan saya. Sesiapa yang tanggung sebanyak ini pun akan letih. Berbual dengan kaunselor boleh ringankan beban. Awak nak tengok macam mana caranya?"],
    mix: ["That sounds really heavy, and saya lega awak tak simpan sorang-sorang. Tak perlu settle semua malam ni. Ada one person yang awak boleh cerita sikit?", "Thank you sebab percaya saya. Sesiapa yang carry this much pun akan penat. Talking to a counselor boleh ringankan sikit. Nak tengok how it works?"],
  },
  sleep: {
    en: ["Nights like that make everything feel louder. What tends to be on your mind when you can't sleep?", "Not sleeping wears you down fast. Has it been one night, or a few in a row?"],
    ms: ["Bila tak dapat tidur, semua benda rasa lebih berat. Apa yang selalu awak fikirkan waktu tu?", "Tak cukup tidur memang memenatkan. Semalam saja, atau dah beberapa malam?"],
    mix: ["Bila tak boleh tidur, everything feels louder kan. Apa yang selalu ada dalam fikiran awak masa tu?", "Tak cukup tidur memang wears you down. Semalam je, or dah a few nights?"],
  },
  study: {
    en: ["That's a lot of pressure to sit with. Which part feels biggest right now: the amount of work, or what happens if it goes badly?", "Exams can make it feel like everything rides on one paper. What's the very next small thing on your list?"],
    ms: ["Banyak tekanan tu. Bahagian mana yang paling berat sekarang: jumlah kerja, atau risau kalau keputusan tak elok?", "Peperiksaan boleh buat kita rasa semuanya bergantung pada satu kertas. Apa satu perkara kecil yang seterusnya?"],
    mix: ["Banyak pressure tu. Mana yang paling berat now: the amount of work, or risau kalau result tak okay?", "Exam memang boleh buat rasa macam everything depends on one paper. Apa the next small thing dalam list awak?"],
  },
  loneliness: {
    en: ["Feeling alone in a place full of people is hard. When did you last feel a bit more connected to someone here?", "That sounds lonely. I'm glad you said it out loud. Is there anyone you'd like to be closer to, even slightly?"],
    ms: ["Rasa sunyi di tempat yang penuh orang memang susah. Bila kali terakhir awak rasa dekat dengan seseorang di sini?", "Sunyi bunyinya. Saya lega awak luahkan. Ada sesiapa yang awak nak lebih rapat, walaupun sikit?"],
    mix: ["Rasa sunyi dekat tempat yang penuh orang memang susah. Bila last time awak rasa connected dengan someone here?", "That sounds lonely. Glad awak luahkan. Ada sesiapa yang awak nak rapat sikit?"],
  },
  relationship: {
    en: ["Losing someone you were close to hurts in all sorts of ordinary moments. What has today been like?"],
    ms: ["Kehilangan orang yang rapat memang sakit, sampai dalam perkara biasa seharian. Hari ini macam mana untuk awak?"],
    mix: ["Losing someone yang rapat memang sakit, even in small moments. Hari ni macam mana for you?"],
  },
  grief: {
    en: ["I'm sorry. Missing someone has no timetable. Would you like to tell me a little about them?"],
    ms: ["Takziah. Rindu tak ada tempoh yang tetap. Awak nak cerita sedikit tentang dia?"],
    mix: ["Takziah, I'm sorry. Rindu tak ada timetable. Nak cerita sikit pasal dia?"],
  },
  family: {
    en: ["Family things can sit on you all day. What do you wish they understood about this?"],
    ms: ["Hal keluarga boleh terbawa-bawa sepanjang hari. Apa yang awak harap mereka faham?"],
    mix: ["Hal family memang boleh terbawa-bawa the whole day. Apa yang awak wish they understood?"],
  },
  money: {
    en: ["Money worries are exhausting because they follow you everywhere. Is there a bill or date that's pressing the most?"],
    ms: ["Risau pasal duit memang memenatkan sebab ia ikut ke mana-mana. Ada bil atau tarikh yang paling mendesak?"],
    mix: ["Risau pasal duit memang exhausting. Ada bill or date yang paling urgent sekarang?"],
  },
  medium: {
    en: ["That sounds tiring to carry. How long has it been feeling this way?", "I'm listening. What has been the hardest part of today?"],
    ms: ["Penat tanggung perasaan macam tu. Dah berapa lama rasa begini?", "Saya dengar. Apa bahagian paling susah hari ini?"],
    mix: ["Penat kan carry feeling macam tu. Dah berapa lama rasa like this?", "I'm listening. Apa the hardest part of today?"],
  },
  vent: {
    en: ["That would annoy me too, if I could be annoyed. Go on, let it out.", "Fair enough, that's frustrating. Do you want ideas, or just someone to listen?"],
    ms: ["Memang geram bunyinya. Luahkan saja, saya dengar.", "Patutlah sakit hati. Awak nak idea, atau nak saya dengar saja?"],
    mix: ["Memang geram la macam tu. Go on, luahkan je.", "Fair, that's frustrating. Nak idea, or nak saya dengar je?"],
  },
  joke: {
    en: ["Ha, noted. And under the joke, how are you actually doing today?"],
    ms: ["Haha, faham. Di sebalik gurauan tu, awak sebenarnya macam mana hari ini?"],
    mix: ["Haha, noted. But behind the joke, awak actually okay ke today?"],
  },
  good: {
    en: ["That's lovely to hear. What made it feel good?", "Nice. Days like that are worth remembering when a harder one comes along."],
    ms: ["Seronok dengar. Apa yang buat hari tu rasa baik?", "Bagusnya. Hari macam ni elok diingat bila datang hari yang susah."],
    mix: ["Best dengar tu. What made it feel good?", "Nice! Hari macam ni worth remembering bila datang hari yang susah."],
  },
  hello: {
    en: ["Hi, I'm SafeNest, an AI companion. There's no right way to do this. How has your day been?"],
    ms: ["Hai, saya SafeNest, teman AI. Tak ada cara yang betul atau salah di sini. Macam mana hari awak?"],
    mix: ["Hai, I'm SafeNest, an AI companion. Tak ada right or wrong way here. Macam mana your day?"],
  },
  thanks: {
    en: ["Anytime. Take care of yourself today, and come back whenever you like."],
    ms: ["Sama-sama. Jaga diri hari ini, dan datang semula bila-bila awak mahu."],
    mix: ["Anytime. Jaga diri ya, and datang balik bila-bila awak nak."],
  },
  neutral: {
    en: ["Thanks for telling me. How did that leave you feeling?", "I'm with you. Tell me a bit more?"],
    ms: ["Terima kasih sebab cerita. Lepas tu awak rasa macam mana?", "Saya dengar. Cerita lagi sikit?"],
    mix: ["Thanks sebab cerita. Lepas tu awak rasa macam mana?", "Saya dengar. Tell me a bit more?"],
  },
} satisfies Record<string, Lines>;

export type ReplyKey = keyof typeof REPLIES;

/** Small, optional things to try. Shown at Low and Medium. */
export const COPING_TIPS: Record<string, string> = {
  sleep: "Put tomorrow's worries on paper, then leave the paper outside your bed space.",
  study: "Pick one topic and give it 25 minutes. Stop when the timer ends, even mid-page.",
  loneliness: "Send one low-effort message to someone, like a photo of your lunch.",
  friends: "Send one low-effort message to someone, like a photo of your lunch.",
  money: "Write down the one payment that is due first. Ask your faculty office what student aid exists.",
  family: "Before you reply to them, take a short walk and decide the one thing you want them to hear.",
  relationship: "Mute, rather than check. Give yourself one evening without their updates.",
  grief: "Keep one small routine today, such as eating at your usual time.",
  health: "Have something small to eat and a glass of water before the next task.",
  work: "Write down what went fine today before what didn't.",
  "self-worth": "Write the harsh thought down, then write what you would tell a friend who said it.",
  default: "Breathe in for four counts and out for six, five times. Longer breaths out help your body settle.",
};
