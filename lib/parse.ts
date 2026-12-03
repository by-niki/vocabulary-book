"use client";

// Reads .xlsx / .csv in the browser so the server only receives plain rows.
import type { Row } from "./types";

const HEADERS: Record<keyof Row, string[]> = {
  word: ["word", "단어", "english", "영어"],
  meaning: ["meaning", "뜻", "korean", "한국어", "의미"],
  example: ["example", "예문", "sentence"],
  exampleKo: ["example (korean)", "example korean", "예문 해석", "예문 번역", "해석"],
  level: ["level", "레벨", "cefr"],
  pos: ["part of speech", "pos", "품사"],
};
const ORDER: (keyof Row)[] = ["word", "meaning", "example", "level", "pos", "exampleKo"];

export async function parseWordFile(file: File): Promise<Row[]> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", codepage: 65001 });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return [];
  const grid = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: "", raw: false });
  if (!grid.length) return [];

  const head = grid[0].map((h) => String(h).trim().toLowerCase());
  const cols: Partial<Record<keyof Row, number>> = {};
  (Object.keys(HEADERS) as (keyof Row)[]).forEach((k) => {
    const i = head.findIndex((h) => HEADERS[k].includes(h));
    if (i >= 0) cols[k] = i;
  });
  const hasHeader = cols.word !== undefined && cols.meaning !== undefined;
  if (!hasHeader) ORDER.forEach((k, i) => (cols[k] = i)); // fall back to column order

  return grid
    .slice(hasHeader ? 1 : 0)
    .map((r) => {
      const get = (k: keyof Row) => (cols[k] !== undefined ? String(r[cols[k]!] ?? "").trim() : "");
      return { word: get("word"), meaning: get("meaning"), example: get("example"), exampleKo: get("exampleKo"), level: get("level"), pos: get("pos") };
    })
    .filter((r) => r.word && r.meaning);
}

export async function downloadTemplate() {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet([
    ["Word", "Meaning", "Example", "Level", "Part of speech", "Example (Korean)"],
    ["mitigate", "완화하다, 줄이다", "Planting trees can help mitigate the effects of climate change.", "B2", "verb", "나무를 심으면 기후 변화의 영향을 완화하는 데 도움이 된다."],
    ["ubiquitous", "어디에나 있는", "Smartphones have become ubiquitous in modern life.", "C1", "adjective", "스마트폰은 현대 생활에서 어디에나 있게 되었다."],
  ]);
  ws["!cols"] = [{ wch: 18 }, { wch: 22 }, { wch: 60 }, { wch: 8 }, { wch: 16 }, { wch: 50 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Words");
  XLSX.writeFile(wb, "ielts-words-template.xlsx");
}
