/** Only an exact house key or /join/key link can grant house access. A sticker is never an invitation. */
export function houseKey(text: string): string | null {
  const s = text.trim();
  if (/^[a-f0-9]{36}$/i.test(s)) return s.toLowerCase();
  try { return new URL(s).pathname.match(/^\/join\/([a-f0-9]{36})\/?$/i)?.[1]?.toLowerCase() ?? null; }
  catch { return null; }
}
