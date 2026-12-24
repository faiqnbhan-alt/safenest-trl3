/** Example messages written and labelled by Gemini. Used only to train the word model, never to test it. */
import { existsSync, readFileSync } from "node:fs";

export const TRAINING_FILE = "eval/training.json";
export const LABELS = ["low", "medium", "high", "crisis"] as const;
export type Label = (typeof LABELS)[number];
export interface TrainingSet { author: string; date: string; dropped: number; batches: Record<string, { theme: string; voice: string; messages: [Label, string][] }> }
export const readTraining = () => (existsSync(TRAINING_FILE) ? (JSON.parse(readFileSync(TRAINING_FILE, "utf8")) as TrainingSet) : null);

/** Messages that might name a method, object or place are dropped, because this project does not store them. */
export const METHOD = /\b(jump\w*|terjun|building|bangunan|roof\w*|bumbung|balcony|balkoni|window|tingkap|tingkat|floor|bridge|jambatan|river|sungai|sea|laut|overdos\w*|pills?|ubat|telan|swallow|knife|pisau|blade|razor|toreh|kelar|cut\w*|wrist\w*|rope|tali|hang\w*|gantung|drown\w*|lemas|racun|poison\w*|bleach|train|tracks?|keretapi|kereta|car|road|highway|traffic|langgar|bleed\w*|blood|darah|gun|pistol|fire|api|gas)\b/i;
