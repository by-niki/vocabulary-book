// Data for each screen, built on the server. Both the pages (first paint, no loading flash)
// and the API routes (later refreshes) use these, so they always agree.
import { DIRS, ensureSet, getProg, getRecords, getSettings, getUploads, getWords, letterGroups, nextStage, prettyDate, splitMeanings, stageOf, type Dir } from "./logic";
import type { BirdKey } from "./birds";

export type DirHome = { state: "caughtup" | "next" | "resume" | "finished"; total?: number; left?: number };
export type HomeView = { state: "empty"; date: string } | { state: "ready"; date: string; enko: DirHome; koen: DirHome };

async function dirHome(d: Dir): Promise<DirHome> {
  const set = await ensureSet(d);
  if (!set) return { state: "caughtup" };
  const left = set.ids.length - set.index;
  if (left <= 0) return { state: "finished" };
  return { state: set.index > 0 ? "resume" : "next", total: set.ids.length, left };
}

export async function homeView(): Promise<HomeView> {
  const words = await getWords();
  const date = prettyDate();
  if (Object.keys(words).length === 0) return { state: "empty", date };
  const [enko, koen] = await Promise.all(DIRS.map(dirHome));
  return { state: "ready", date, enko, koen };
}

export type StudyCard = { id: string; prompt: string; stage: BirdKey; next: BirdKey | null; hint: number[] | null };
export type StudyView =
  | { state: "none" }
  | { state: "finished"; total: number; done: number; review: number }
  | { state: "card"; position: number; total: number; card: StudyCard };

export async function studyView(dir: Dir): Promise<StudyView> {
  const set = await ensureSet(dir);
  if (!set) return { state: "none" };
  const total = set.ids.length;
  if (set.index >= total) {
    const done = Object.values(set.results).filter((r) => r === "done").length;
    return { state: "finished", total, done, review: total - done };
  }
  const id = set.ids[set.index];
  const [words, prog] = await Promise.all([getWords(), getProg(dir)]);
  const w = words[id];
  const stage = stageOf(prog[id]?.pass ?? 0);
  // EN→KO shows the word; KO→EN shows the meanings and offers a letter-count hint.
  const prompt = dir === "koen" ? (w ? splitMeanings(w.meaning).join(", ") : "?") : (w?.word ?? "?");
  return {
    state: "card",
    position: set.index + 1,
    total,
    card: { id, prompt, stage, next: nextStage(stage), hint: dir === "koen" && w ? letterGroups(w.word) : null },
  };
}

export const recordsView = getRecords;
export type RecordsView = Awaited<ReturnType<typeof getRecords>>;

export async function myView() {
  const [uploads, settings, words] = await Promise.all([getUploads(), getSettings(), getWords()]);
  return { uploads, perSet: settings.perSet, total: Object.keys(words ?? {}).length };
}
