import type { BirdKey } from "./birds";

export const STAGES: BirdKey[] = ["egg", "ibis", "cockatoo", "gull", "magpie", "kookaburra"];
export function stageOf(pass: number): BirdKey {
  if (pass <= 0) return "egg";
  if (pass <= 2) return "ibis";
  if (pass <= 4) return "cockatoo";
  if (pass <= 6) return "gull";
  if (pass <= 8) return "magpie";
  return "kookaburra";
}
export function nextStage(b: BirdKey): BirdKey | null {
  const i = STAGES.indexOf(b);
  return i < STAGES.length - 1 ? STAGES[i + 1] : null;
}

