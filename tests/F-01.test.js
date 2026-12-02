import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXES, POOL, SET_SIZE } from '../src/domain/questions.js';
import { drawSet } from '../src/domain/questionSet.js';
import { axisScores, compare, relationType } from '../src/domain/scoring.js';

// 테스트용 고정 난수 (mulberry32)
const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const byId = Object.fromEntries(POOL.map((q) => [q.id, q]));
const axisCount = (ids) => ids.reduce((m, id) => ({ ...m, [byId[id].axis]: (m[byId[id].axis] || 0) + 1 }), {});
const scores = (o) => ({ express: 0, contact: 0, plan: 0, comfort: 0, distance: 0, view: 0, ...o });
const fixedSet = AXES.flatMap((ax) => POOL.filter((q) => q.axis === ax.id).slice(0, 2).map((q) => q.id));

test('AC-1 질문 풀: 60개, 축마다 10개, id 중복 없음, 문구 있음', () => {
  assert.equal(POOL.length, 60);
  assert.equal(new Set(POOL.map((q) => q.id)).size, 60);
  assert.equal(AXES.length, 6);
  assert.equal(SET_SIZE, 12);
  for (const ax of AXES) assert.equal(POOL.filter((q) => q.axis === ax.id).length, 10, ax.id);
  for (const q of POOL) assert.ok(q.situation.trim() && q.a.trim() && q.b.trim(), q.id);
});

test('AC-2 뽑기: 12개, 축마다 2개, 중복 없음, 풀 안의 질문', () => {
  const r = drawSet(seeded(1));
  assert.equal(r.ok, true);
  assert.equal(r.value.length, 12);
  assert.equal(new Set(r.value).size, 12);
  for (const id of r.value) assert.ok(byId[id], id);
  assert.deepEqual(Object.values(axisCount(r.value)).sort(), [2, 2, 2, 2, 2, 2]);
});

test('AC-3 새 질문으로 다시: 이전 세트를 빼고 뽑음', () => {
  const first = drawSet(seeded(7)).value;
  const second = drawSet(seeded(8), { exclude: first }).value;
  assert.equal(second.filter((id) => first.includes(id)).length, 0);
  assert.deepEqual(Object.values(axisCount(second)).sort(), [2, 2, 2, 2, 2, 2]);
});

test('AC-4 경계: 한 축에 남은 질문이 2개 미만이면 뺀 질문으로 채움', () => {
  const ex = POOL.filter((q) => q.axis === 'view').slice(0, 9).map((q) => q.id);
  const r = drawSet(seeded(3), { exclude: ex });
  assert.equal(r.ok, true);
  assert.ok(r.value.includes('VW10'));
  assert.equal(axisCount(r.value).view, 2);
});

test('AC-5 결정성: 같은 난수면 같은 세트, 다른 난수면 다른 세트', () => {
  assert.deepEqual(drawSet(seeded(42)), drawSet(seeded(42)));
  assert.notDeepEqual(drawSet(seeded(42)).value, drawSet(seeded(43)).value);
});

test('AC-6 축 점수: 세트의 질문 축 기준, A=1 B=0', () => {
  const ans = fixedSet.map((_, i) => (i % 2 === 0 ? 'A' : 'B'));
  assert.deepEqual(axisScores(fixedSet, ans), { ok: true, value: scores({ express: 1, contact: 1, plan: 1, comfort: 1, distance: 1, view: 1 }) });
  assert.deepEqual(axisScores(fixedSet, Array(12).fill('A')).value, scores({ express: 2, contact: 2, plan: 2, comfort: 2, distance: 2, view: 2 }));
});

test('AC-7 실패: 빠진 답·잘못된 값·길이·잘못된 세트·잘못된 난수', () => {
  const a = Array(12).fill('A');
  a[3] = null; a[7] = undefined;
  assert.deepEqual(axisScores(fixedSet, a), { ok: false, error: { code: 'MISSING', missing: [4, 8] } });
  const c = Array(12).fill('A'); c[0] = 'C';
  assert.equal(axisScores(fixedSet, c).error.code, 'INVALID_ANSWER');
  assert.equal(axisScores(fixedSet, Array(11).fill('A')).error.code, 'INVALID_LENGTH');
  assert.equal(axisScores(['XX99', ...fixedSet.slice(1)], Array(12).fill('A')).error.code, 'INVALID_SET');
  assert.equal(axisScores([fixedSet[0], ...fixedSet.slice(0, 11)], Array(12).fill('A')).error.code, 'INVALID_SET');
  assert.equal(drawSet('nope').error.code, 'INVALID_RNG');
  assert.equal(drawSet(() => 1.5).error.code, 'INVALID_RNG');
});

test('AC-8 비교·유형명 (경계 포함)', () => {
  const r = compare(scores({ express: 2, contact: 1, plan: 0 }), scores({ express: 2, contact: 2, plan: 2 }));
  const by = Object.fromEntries(r.value.map((x) => [x.axis, x.kind]));
  assert.deepEqual([by.express, by.contact, by.plan], ['same', 'similar', 'diff']);
  const cases = [[6, '거울 쌍둥이'], [5, '든든한 짝꿍'], [4, '든든한 짝꿍'], [3, '서로 채워 주는 콤비'], [2, '서로 채워 주는 콤비'], [1, '정반대 자석'], [0, '정반대 자석']];
  for (const [n, name] of cases) assert.deepEqual(relationType(n), { ok: true, value: name }, String(n));
  for (const n of [7, -1, 2.5]) assert.equal(relationType(n).error.code, 'INVALID_COUNT');
  assert.equal(compare(scores({ plan: 3 }), scores({})).error.code, 'INVALID_SCORES');
});
