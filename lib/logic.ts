import { getJSON, setJSON, hgetall, hset } from "./store";
import { profilePrefix } from "./profiles";
import { stageOf, nextStage, STAGES } from "./stages";
export { stageOf, nextStage, STAGES };

// Study direction: enko = see the English word, type the Korean meaning;
// koen = see the Korean meaning, type the English word. Progress is kept per direction.
export type Dir = "enko" | "koen";
export const DIRS: Dir[] = ["enko", "koen"];
export const asDir = (v: unknown): Dir => (v === "koen" ? "koen" : "enko");

/**
 * Every storage key is built here, prefixed with the current profile
 * (the first profile, "main", keeps the original un-prefixed keys).
 */
async function key(name: string): Promise<string> {
  return `${await profilePrefix()}${name}`;
}
const K = {
  words: () => key("words"),
  prog: (d: Dir) => key(`prog:${d}`),
  set: (d: Dir) => key(`set:${d}`),
  uploads: () => key("uploads"),
  settings: () => key("settings"),
};

export type Word = {
  id: string;
  word: string;
  meaning: string;
  example?: string;
  exampleKo?: string;
  level?: string;
  pos?: string;
  createdAt: number;
};
export type Prog = {
  pass: number;
  done: boolean;
  doneAt?: number;
  missedAt?: number;
  due?: string; // YYYY-MM-DD (Sydney)
  requeued?: boolean;
};
export type StudySet = {
  ids: string[];
  index: number;
  date: string;
  results: Record<string, "done" | "review">;
};
export type Upload = { file: string; added: number; skipped: number; at: number };
export type Settings = { perSet: number };

const TZ = "Australia/Sydney";
export function today(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
export function addDays(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
export function prettyDate(d = new Date()): string {
  // "Wed, 3 Dec"
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")}, ${get("day")} ${get("month")}`;
}

export function normalize(s: string): string {
  return s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
}
/** Splits on , ; or new lines — but not inside brackets, e.g. "(돈, 비용을) 상환하다" stays one meaning. */
export function splitMeanings(meaning: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of meaning) {
    if ("([（［".includes(ch)) depth++;
    if (")]）］".includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,;\n]/.test(ch)) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((m) => m.trim()).filter(Boolean);
}
const squash = (s: string) => normalize(s).replace(/\s/g, "");
/**
 * Words in brackets are an optional hint: "(비용을) 상환하다" accepts
 * "상환하다", "비용을 상환하다" and "(비용을) 상환하다".
 */
function acceptedForms(m: string): string[] {
  const without = m.replace(/[(（[［][^)）\]］]*[)）\]］]/g, "");
  const kept = m.replace(/[()（）[\]［］]/g, "");
  return [m, without, kept].map(squash).filter(Boolean);
}
export function grade(input: string, meaning: string): boolean {
  const a = squash(input);
  if (!a) return false;
  return splitMeanings(meaning).some((m) => acceptedForms(m).includes(a));
}

/** English answer forms: case and extra spaces ignored, words in brackets optional ("(be) aware of"). */
function wordForms(word: string): string[] {
  const n = (s: string) => normalize(s).replace(/\s*([-'’])\s*/g, "$1");
  const without = word.replace(/[(（[［][^)）\]］]*[)）\]］]/g, " ");
  const kept = word.replace(/[()（）[\]［］]/g, "");
  return [word, without, kept].map(n).filter(Boolean);
}
const wordKey = (s: string) => normalize(s).replace(/\s*([-'’])\s*/g, "$1");
/** KO→EN: the answer must be this card's word. Spelling counts, capitals don't. */
export function gradeWord(input: string, word: string): boolean {
  const a = wordKey(input);
  return !!a && wordForms(word).includes(a);
}
/** Hint for KO→EN: letters per word, e.g. "pay back" → [3, 4]. */
export function letterGroups(word: string): number[] {
  const base = word.replace(/[(（[［][^)）\]］]*[)）\]］]/g, " ");
  return normalize(base).split(" ").filter(Boolean).map((w) => w.length);
}
/** Meanings two words share, compared the same way answers are graded. */
function sharesMeaning(a: string, b: string): boolean {
  const formsA = new Set(splitMeanings(a).flatMap(acceptedForms));
  return splitMeanings(b).some((m) => acceptedForms(m).some((f) => formsA.has(f)));
}
/** KO→EN: the typed word is another word in the bank that means the same thing. */
export function otherWordWithSameMeaning(input: string, card: Word, words: Record<string, Word>): string | null {
  const a = wordKey(input);
  if (!a) return null;
  for (const w of Object.values(words)) {
    if (w.id === card.id) continue;
    if (wordForms(w.word).includes(a) && sharesMeaning(card.meaning, w.meaning)) return w.word;
  }
  return null;
}

export async function getSettings(): Promise<Settings> {
  return (await getJSON<Settings>(await K.settings())) ?? { perSet: 20 };
}
export async function setSettings(s: Settings) {
  await setJSON(await K.settings(), s);
}
export const getWords = async () => hgetall<Word>(await K.words());
export const getProg = async (d: Dir) => hgetall<Prog>(await K.prog(d));
export const getUploads = async () => (await getJSON<Upload[]>(await K.uploads())) ?? [];

function buildIds(words: Record<string, Word>, prog: Record<string, Prog>, perSet: number, day: string): string[] {
  const reviews = Object.entries(prog)
    .filter(([id, p]) => words[id] && !p.done && (p.requeued || (p.pass > 0 && (p.due ?? "") <= day)))
    .sort(([, a], [, b]) => Number(!!b.requeued) - Number(!!a.requeued) || (a.missedAt ?? 0) - (b.missedAt ?? 0))
    .map(([id]) => id)
    .slice(0, Math.min(10, perSet));
  const fresh = Object.values(words)
    .filter((w) => !prog[w.id])
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((w) => w.id)
    .slice(0, perSet - reviews.length);
  return [...reviews, ...fresh];
}

/** Returns the current set, building a new one when needed. null = nothing to study. */
export async function ensureSet(d: Dir): Promise<StudySet | null> {
  const day = today();
  const current = await getJSON<StudySet>(await K.set(d));
  // An unfinished set that has been started stays fixed until it ends.
  if (current && current.index > 0) return current;
  // A finished set waits for /finish so the "set complete" screen can show.
  if (current && current.index >= current.ids.length && current.ids.length > 0) return current;
  if (current && current.index === 0 && current.date === day) return current;
  const [words, prog, settings] = await Promise.all([getWords(), getProg(d), getSettings()]);
  const ids = buildIds(words, prog, settings.perSet, day);
  const set = ids.length ? { ids, index: 0, date: day, results: {} } : null;
  await setJSON(await K.set(d), set);
  return set;
}

export async function finishSet(d: Dir) {
  const current = await getJSON<StudySet>(await K.set(d));
  if (current && current.index >= current.ids.length) await setJSON(await K.set(d), null);
}

export async function commit(d: Dir, id: string, outcome: "done" | "review") {
  const set = await getJSON<StudySet>(await K.set(d));
  if (!set || set.ids[set.index] !== id) return set;
  const prog = (await hgetall<Prog>(await K.prog(d)))[id] ?? { pass: 0, done: false };
  const now = Date.now();
  const next: Prog =
    outcome === "done"
      ? { ...prog, done: true, doneAt: now, requeued: false }
      : { ...prog, pass: prog.pass + 1, done: false, missedAt: now, due: addDays(today(), 1), requeued: false };
  await hset(await K.prog(d), { [id]: next });
  set.results[id] = outcome;
  set.index += 1;
  await setJSON(await K.set(d), set);
  return set;
}

export async function requeue(d: Dir, id: string) {
  const prog = (await hgetall<Prog>(await K.prog(d)))[id];
  if (!prog) return;
  await hset(await K.prog(d), { [id]: { ...prog, done: false, requeued: true } });
  await resetUnstartedSet(d);
}
async function resetUnstartedSet(d: Dir) {
  const current = await getJSON<StudySet>(await K.set(d));
  if (current && current.index === 0) await setJSON(await K.set(d), null);
}
export async function undoRequeue(d: Dir, id: string) {
  const prog = (await hgetall<Prog>(await K.prog(d)))[id];
  if (!prog) return;
  await hset(await K.prog(d), { [id]: { ...prog, done: true, requeued: false } });
  await resetUnstartedSet(d);
}

import type { Row } from "./types";
export type { Row };
export async function addWords(file: string, rows: Row[]) {
  const words = await getWords();
  const seen = new Set(Object.values(words).map((w) => normalize(w.word)));
  const entries: Record<string, Word> = {};
  let skipped = 0;
  const base = Date.now();
  rows.forEach((r, i) => {
    const key = normalize(r.word || "");
    if (!key || !r.meaning?.trim() || seen.has(key)) {
      skipped++;
      return;
    }
    seen.add(key);
    const id = `${base.toString(36)}${i.toString(36)}`;
    entries[id] = {
      id,
      word: r.word.trim(),
      meaning: r.meaning.trim(),
      example: r.example?.trim() || undefined,
      exampleKo: r.exampleKo?.trim() || undefined,
      level: r.level?.trim().toUpperCase() || undefined,
      pos: r.pos?.trim().toLowerCase() || undefined,
      createdAt: base + i,
    };
  });
  await hset(await K.words(), entries);
  const added = Object.keys(entries).length;
  if (added > 0) {
    const uploads = await getUploads();
    uploads.unshift({ file, added, skipped, at: base });
    await setJSON(await K.uploads(), uploads.slice(0, 50));
    // A set built before the upload but not started yet should pick up new words.
    for (const d of DIRS) await resetUnstartedSet(d);
  }
  return { added, skipped };
}

export type DoneRecord = { id: string; dir: Dir; word: string; meaning: string; level: string | null; at: number; added: boolean };
export type ReviewRecord = { id: string; dir: Dir; word: string; meaning: string; pass: number; at: number };
export async function getRecords() {
  const [words, ...progs] = await Promise.all([getWords(), ...DIRS.map(getProg)]);
  const done: DoneRecord[] = [];
  const review: ReviewRecord[] = [];
  DIRS.forEach((dir, i) => {
    for (const [id, p] of Object.entries(progs[i])) {
      const w = words[id];
      if (!w) continue;
      const base = { id, dir, word: w.word, meaning: w.meaning };
      if (p.done) done.push({ ...base, level: w.level ?? null, at: p.doneAt ?? 0, added: false });
      else if (p.requeued && p.doneAt) done.push({ ...base, level: w.level ?? null, at: p.doneAt, added: true });
      else if (p.pass > 0) review.push({ ...base, pass: p.pass, at: p.missedAt ?? 0 });
    }
  });
  done.sort((a, b) => b.at - a.at);
  review.sort((a, b) => b.at - a.at);
  const byLevel: Record<Dir, Record<string, number>> = { enko: {}, koen: {} };
  for (const d of done) if (!d.added && d.level) byLevel[d.dir][d.level] = (byLevel[d.dir][d.level] ?? 0) + 1;
  // Birds count cards from both directions together.
  const byBird: Record<string, number> = { ibis: 0, cockatoo: 0, gull: 0, magpie: 0, kookaburra: 0 };
  for (const r of review) byBird[stageOf(r.pass)] = (byBird[stageOf(r.pass)] ?? 0) + 1;
  return { done, review, byLevel, byBird };
}
