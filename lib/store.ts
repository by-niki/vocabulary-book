import { Redis } from "@upstash/redis";
import fs from "fs";
import path from "path";

// Upstash Redis in production; a JSON file in .data/ for local development.
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

type Mem = Record<string, unknown>;
const FILE = path.join(process.cwd(), ".data", "db.json");
function loadMem(): Mem {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}
function saveMem(m: Mem) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(m));
}

export async function getJSON<T>(key: string): Promise<T | null> {
  if (redis) return ((await redis.get<T>(key)) ?? null) as T | null;
  return (loadMem()[key] as T) ?? null;
}

export async function setJSON(key: string, value: unknown): Promise<void> {
  if (redis) {
    if (value === null) await redis.del(key);
    else await redis.set(key, value);
    return;
  }
  const m = loadMem();
  if (value === null) delete m[key];
  else m[key] = value;
  saveMem(m);
}

export async function hgetall<T>(key: string): Promise<Record<string, T>> {
  if (redis) return ((await redis.hgetall<Record<string, T>>(key)) ?? {}) as Record<string, T>;
  return ((loadMem()[key] as Record<string, T>) ?? {}) as Record<string, T>;
}

export async function hset(key: string, entries: Record<string, unknown>): Promise<void> {
  if (Object.keys(entries).length === 0) return;
  if (redis) {
    // Upstash has a request size limit, so write big uploads in chunks.
    const keys = Object.keys(entries);
    for (let i = 0; i < keys.length; i += 200) {
      const chunk: Record<string, unknown> = {};
      for (const k of keys.slice(i, i + 200)) chunk[k] = entries[k];
      await redis.hset(key, chunk);
    }
    return;
  }
  const m = loadMem();
  m[key] = { ...((m[key] as object) ?? {}), ...entries };
  saveMem(m);
}
