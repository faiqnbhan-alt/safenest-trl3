"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useHydrated } from "./store";

interface Recogniser {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; abort(): void; stop(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recogniser; webkitSpeechRecognition?: new () => Recogniser };
const recogniserClass = () => (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;

const ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in your browser settings, or type instead.",
  "no-speech": "I didn't catch anything. Try again, or type instead.",
  network: "Your browser's speech service needs the internet. You can type instead.",
};

/** Speech to text. The words go into the text box so the student can check them before sending. */
export function useDictation(onText: (text: string) => void) {
  const supported = useHydrated() && Boolean(recogniserClass());
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<Recogniser | null>(null);

  const start = useCallback((lang: "en-MY" | "ms-MY") => {
    const Cls = recogniserClass();
    if (!Cls) return;
    const r = new Cls();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0]?.transcript ?? "").join(" ").trim());
    r.onerror = (e) => { if (e.error !== "aborted") setError(ERRORS[e.error] ?? "Voice input stopped. You can type instead."); };
    r.onend = () => { setListening(false); current.current = null; };
    current.current = r;
    setError(null);
    try { r.start(); setListening(true); } catch { setError("Voice input could not start. You can type instead."); }
  }, [onText]);
  const stop = useCallback(() => current.current?.stop(), []);
  /** Ends without a final result, so words already sent do not come back into the text box. */
  const cancel = useCallback(() => current.current?.abort(), []);
  useEffect(() => () => current.current?.abort(), []);
  return { supported, listening, error, start, stop, cancel };
}

/** Reads a reply aloud, if the browser can. */
export function speak(text: string, onDone: () => void): boolean {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-MY";
  u.rate = 0.95;
  u.onend = onDone;
  u.onerror = onDone;
  window.speechSynthesis.speak(u);
  return true;
}
export const stopSpeaking = () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
