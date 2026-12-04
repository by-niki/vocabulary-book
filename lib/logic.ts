import { getJSON, setJSON, hgetall, hset } from "./store";
import { stageOf, nextStage, STAGES } from "./stages";
export { stageOf, nextStage, STAGES };

// Study direction. V1 only uses en→ko, but progress is stored per direction.
export const DIR = "enko";
const K = {
  words: "words",
  prog: `prog:${DIR}`,
  set: `set:${DIR}`,
  uploads: "uploads",
  settings: "settings",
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

export async function getSettings(): Promise<Settings> {
  return (await getJSON<Settings>(K.settings)) ?? { perSet: 20 };
}
export async function setSettings(s: Settings) {
  await setJSON(K.settings, s);
}
export const getWords = () => hgetall<Word>(K.words);
export const getProg = () => hgetall<Prog>(K.prog);
export const getUploads = async () => (await getJSON<Upload[]>(K.uploads)) ?? [];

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
export async function ensureSet(): Promise<StudySet | null> {
  const day = today();
  const current = await getJSON<StudySet>(K.set);
  // An unfinished set that has been started stays fixed until it ends.
  if (current && current.index > 0) return current;
  // A finished set waits for /finish so the "set complete" screen can show.
  if (current && current.index >= current.ids.length && current.ids.length > 0) return current;
  if (current && current.index === 0 && current.date === day) return current;
  const [words, prog, settings] = await Promise.all([getWords(), getProg(), getSettings()]);
  const ids = buildIds(words, prog, settings.perSet, day);
  const set = ids.length ? { ids, index: 0, date: day, results: {} } : null;
  await setJSON(K.set, set);
  return set;
}

export async function finishSet() {
  const current = await getJSON<StudySet>(K.set);
  if (current && current.index >= current.ids.length) await setJSON(K.set, null);
}

export async function commit(id: string, outcome: "done" | "review") {
  const set = await getJSON<StudySet>(K.set);
  if (!set || set.ids[set.index] !== id) return set;
  const prog = (await hgetall<Prog>(K.prog))[id] ?? { pass: 0, done: false };
  const now = Date.now();
  const next: Prog =
    outcome === "done"
      ? { ...prog, done: true, doneAt: now, requeued: false }
      : { ...prog, pass: prog.pass + 1, done: false, missedAt: now, due: addDays(today(), 1), requeued: false };
  await hset(K.prog, { [id]: next });
  set.results[id] = outcome;
  set.index += 1;
  await setJSON(K.set, set);
  return set;
}

export async function requeue(id: string) {
  const prog = (await hgetall<Prog>(K.prog))[id];
  if (!prog) return;
  await hset(K.prog, { [id]: { ...prog, done: false, requeued: true } });
  await resetUnstartedSet();
}
async function resetUnstartedSet() {
  const current = await getJSON<StudySet>(K.set);
  if (current && current.index === 0) await setJSON(K.set, null);
}
export async function undoRequeue(id: string) {
  const prog = (await hgetall<Prog>(K.prog))[id];
  if (!prog) return;
  await hset(K.prog, { [id]: { ...prog, done: true, requeued: false } });
  await resetUnstartedSet();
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
  await hset(K.words, entries);
  const added = Object.keys(entries).length;
  if (added > 0) {
    const uploads = await getUploads();
    uploads.unshift({ file, added, skipped, at: base });
    await setJSON(K.uploads, uploads.slice(0, 50));
    // A set built before the upload but not started yet should pick up new words.
    const current = await getJSON<StudySet>(K.set);
    if (current && current.index === 0) await setJSON(K.set, null);
  }
  return { added, skipped };
}

export async function getRecords() {
  const [words, prog] = await Promise.all([getWords(), getProg()]);
  const done: { id: string; word: string; meaning: string; level: string | null; at: number; added: boolean }[] = [];
  const review: { id: string; word: string; meaning: string; pass: number; at: number }[] = [];
  for (const [id, p] of Object.entries(prog)) {
    const w = words[id];
    if (!w) continue;
    if (p.done) done.push({ id, word: w.word, meaning: w.meaning, level: w.level ?? null, at: p.doneAt ?? 0, added: false });
    else if (p.requeued && p.doneAt) done.push({ id, word: w.word, meaning: w.meaning, level: w.level ?? null, at: p.doneAt, added: true });
    else if (p.pass > 0) review.push({ id, word: w.word, meaning: w.meaning, pass: p.pass, at: p.missedAt ?? 0 });
  }
  done.sort((a, b) => b.at - a.at);
  review.sort((a, b) => b.at - a.at);
  const byLevel: Record<string, number> = {};
  for (const d of done) if (!d.added && d.level) byLevel[d.level] = (byLevel[d.level] ?? 0) + 1;
  const byBird: Record<string, number> = { ibis: 0, cockatoo: 0, gull: 0, magpie: 0, kookaburra: 0 };
  for (const r of review) byBird[stageOf(r.pass)] = (byBird[stageOf(r.pass)] ?? 0) + 1;
  return { done, review, byLevel, byBird };
}
