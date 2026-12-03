// Works in both the Edge middleware and Node route handlers (Web Crypto).
export const COOKIE = "iw_auth";
export function pin(): string {
  return process.env.APP_PIN || "0000";
}
export async function expectedToken(): Promise<string> {
  const data = new TextEncoder().encode(`${pin()}:${process.env.AUTH_SECRET || "ielts-words"}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
