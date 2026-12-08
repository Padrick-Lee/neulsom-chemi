// 링크 안에 답을 담기 (F-07). 서버 없이 동작 — 링크를 가진 사람은 내용을 풀어 볼 수 있다(화면에 안내).
import { ALL } from './questions.js';
import { isValidSet } from './scoring.js';
import { parseMbti } from './mbti.js';
import { cleanNote } from './note.js';

const VERSION = 1;
const MAX_NAME = 10;
const INDEX = new Map(ALL.map((q, i) => [q.id, i]));
const fail = (code) => ({ ok: false, error: { code } });

function toB64url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(code) {
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  } catch (err) {
    return { invalid: String(err && err.name) };
  }
}

const packPerson = (p) => {
  const base = [p.name, p.mbti || '', p.answers.join('')];
  return p.notes && p.notes.some((n) => n !== null) ? [...base, p.notes] : base;
};

// 기타 글: 답이 O인 자리에만, 다른 자리는 null. 예전 링크(글 없음)는 O가 없어야 한다.
function unpackNotes(raw, answers) {
  if (raw === undefined) return answers.includes('O') ? null : Array(answers.length).fill(null);
  if (!Array.isArray(raw) || raw.length !== answers.length) return null;
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (answers[i] !== 'O') { if (raw[i] !== null) return null; out.push(null); continue; }
    const n = cleanNote(raw[i]);
    if (!n.ok || n.value !== raw[i]) return null;
    out.push(n.value);
  }
  return out;
}

function unpackPerson(arr) {
  if (!Array.isArray(arr) || (arr.length !== 3 && arr.length !== 4)) return null;
  const [name, mbti, answers, rawNotes] = arr;
  if (typeof name !== 'string' || !name.trim() || [...name].length > MAX_NAME) return null;
  const m = parseMbti(mbti);
  if (!m.ok || typeof answers !== 'string' || !/^[ABO]{12}$/.test(answers)) return null;
  const notes = unpackNotes(rawNotes, [...answers]);
  return notes ? { name, mbti: m.value, answers: [...answers], notes } : null;
}

function pack(kind, { setIds, a, b }) {
  const body = { v: VERSION, k: kind, s: setIds.map((id) => (INDEX.has(id) ? INDEX.get(id) : -1)), a: packPerson(a) };
  if (b) body.b = packPerson(b);
  return toB64url(JSON.stringify(body));
}

function unpack(kind, code) {
  const body = fromB64url(code);
  if (!body || body.invalid || body.v !== VERSION || body.k !== kind || !Array.isArray(body.s)) return fail('INVALID_LINK');
  const setIds = body.s.map((i) => (Number.isInteger(i) && ALL[i] ? ALL[i].id : null));
  if (!isValidSet(setIds)) return fail('INVALID_LINK');
  const a = unpackPerson(body.a);
  if (!a) return fail('INVALID_LINK');
  if (kind === 'i') return { ok: true, value: { setIds, a } };
  const b = unpackPerson(body.b);
  return b ? { ok: true, value: { setIds, a, b } } : fail('INVALID_LINK');
}

export const encodeInvite = (inv) => pack('i', inv);
export const decodeInvite = (code) => unpack('i', code);
export const encodeResult = (res) => pack('r', res);
export const decodeResult = (code) => unpack('r', code);
