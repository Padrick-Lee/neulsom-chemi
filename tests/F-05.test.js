import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMbti, mbtiCheck } from '../src/domain/mbti.js';
import { AXES, POOL } from '../src/domain/questions.js';
import { buildResult } from '../src/domain/result.js';

const sc = (o) => ({ express: 1, contact: 1, plan: 1, comfort: 1, distance: 1, view: 1, ...o });

test('AC-1 입력: 대소문자 무관 16유형, 빈 값은 모름(null), 그 외 거부', () => {
  assert.deepEqual(parseMbti('enfp'), { ok: true, value: 'ENFP' });
  assert.deepEqual(parseMbti(''), { ok: true, value: null });
  assert.deepEqual(parseMbti(null), { ok: true, value: null });
  for (const bad of ['ABCD', 'ENF', 'ENFPX', 'EEFP']) assert.equal(parseMbti(bad).error.code, 'INVALID_MBTI', bad);
});

test('AC-2 네 글자 모두 일치 → 4/4, "MBTI 그대로"', () => {
  const r = mbtiCheck('ENFJ', sc({ distance: 2, view: 0, comfort: 0, plan: 2 }));
  assert.deepEqual(r, { matches: 4, total: 4, line: 'MBTI 그대로 답했어요' });
});

test('AC-3 어긋남: E/I→S/N→T/F→J/P 순서로 첫 번째 한 줄', () => {
  const r = mbtiCheck('ISTJ', sc({ distance: 2, view: 2, comfort: 2, plan: 0 }));
  assert.equal(r.matches, 2);
  assert.equal(r.line, 'MBTI는 I인데, 답은 같이 있는 쪽이었어요');
  const r2 = mbtiCheck('ESFP', sc({ distance: 2, view: 2, comfort: 2, plan: 2 }));
  assert.equal(r2.matches, 2);
  assert.equal(r2.line, 'MBTI는 F인데, 답은 해결책 쪽이었어요');
});

test('AC-4 경계: 점수 1(반반)은 어긋남이 아니다', () => {
  assert.equal(mbtiCheck('INTP', sc({})).matches, 4);
});

test('AC-5 결과 연결: 한 명이라도 MBTI가 있으면 라벨, 각자 있는 사람만 비교', () => {
  const set = AXES.flatMap((ax) => POOL.filter((q) => q.axis === ax.id).slice(0, 2).map((q) => q.id));
  const a = { name: '나', mbti: 'ENFP', answers: Array(12).fill('A') };
  const b = { name: '너', mbti: null, answers: Array(12).fill('A') };
  const r = buildResult({ setIds: set, a, b }).value;
  assert.equal(r.mbti.label, 'ENFP × ?');
  assert.equal(r.mbti.a.total, 4);
  assert.equal(r.mbti.b, null);
  const none = buildResult({ setIds: set, a: { ...a, mbti: null }, b }).value;
  assert.equal(none.mbti, null);
});
