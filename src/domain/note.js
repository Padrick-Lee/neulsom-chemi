// "기타 — 직접 쓰기" 답 (F-12): 앞뒤 공백 제거 후 1~40자, 한 줄.
export const MAX_NOTE = 40;
const LINE_BREAK = /[\r\n\u2028\u2029]/;

export function cleanNote(raw) {
  if (typeof raw !== 'string' || LINE_BREAK.test(raw)) return { ok: false, error: { code: 'INVALID_NOTE' } };
  const v = raw.trim();
  const len = [...v].length;
  return len >= 1 && len <= MAX_NOTE ? { ok: true, value: v } : { ok: false, error: { code: 'INVALID_NOTE' } };
}
