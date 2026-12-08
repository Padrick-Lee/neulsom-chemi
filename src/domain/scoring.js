// 채점 규칙 (F-01). 순수 함수 — 화면·저장소·시간을 모른다.
import { AXES, ALL, PER_AXIS, SET_SIZE, packOf } from './questions.js';

const POINT = { A: 1, B: 0, O: 0.5 }; // O = 기타(직접 쓰기) → 반반
const BY_ID = new Map(ALL.map((q) => [q.id, q]));
const fail = (code, extra = {}) => ({ ok: false, error: { code, ...extra } });

export function isValidSet(setIds) {
  if (!Array.isArray(setIds) || setIds.length !== SET_SIZE || new Set(setIds).size !== SET_SIZE) return false;
  if (!setIds.every((id) => BY_ID.has(id))) return false;
  if (new Set(setIds.map(packOf)).size !== 1) return false;
  return AXES.every((ax) => setIds.filter((id) => BY_ID.get(id).axis === ax.id).length === PER_AXIS);
}

export function axisScores(setIds, answers) {
  if (!Array.isArray(answers) || answers.length !== SET_SIZE) return fail('INVALID_LENGTH');
  if (!isValidSet(setIds)) return fail('INVALID_SET');
  const missing = [];
  for (let i = 0; i < answers.length; i++) {
    const v = answers[i];
    if (v === null || v === undefined) missing.push(i + 1);
    else if (!(v in POINT)) return fail('INVALID_ANSWER', { at: i + 1 });
  }
  if (missing.length) return fail('MISSING', { missing });
  const value = Object.fromEntries(AXES.map((ax) => [ax.id, 0]));
  setIds.forEach((id, i) => { value[BY_ID.get(id).axis] += POINT[answers[i]]; });
  return { ok: true, value };
}

const validScores = (s) => s && AXES.every((ax) => Number.isInteger(s[ax.id] * 2) && s[ax.id] >= 0 && s[ax.id] <= 2);
const kindOf = (d) => (d === 0 ? 'same' : d >= 1.5 ? 'diff' : 'similar');

export function compare(scoresA, scoresB) {
  if (!validScores(scoresA) || !validScores(scoresB)) return fail('INVALID_SCORES');
  const value = AXES.map((ax) => {
    const a = scoresA[ax.id];
    const b = scoresB[ax.id];
    return { axis: ax.id, kind: kindOf(Math.abs(a - b)), a, b };
  });
  return { ok: true, value };
}

const TYPES = [
  [6, '거울 쌍둥이'],
  [4, '든든한 짝꿍'],
  [2, '서로 채워 주는 콤비'],
  [0, '정반대 자석'],
];

export function relationType(sameCount) {
  if (!Number.isInteger(sameCount) || sameCount < 0 || sameCount > AXES.length) return fail('INVALID_COUNT');
  return { ok: true, value: TYPES.find(([min]) => sameCount >= min)[1] };
}
