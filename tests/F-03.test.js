import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXES, POOL } from '../src/domain/questions.js';
import { buildResult, NOTE } from '../src/domain/result.js';
import { PHRASES, withTopic } from '../src/domain/phrases.js';

const fixedSet = AXES.flatMap((ax) => POOL.filter((q) => q.axis === ax.id).slice(0, 2).map((q) => q.id));
const person = (name, v, mbti = null) => ({ name, mbti, answers: Array(12).fill(v) });

test('AC-1 정반대: 닮은 축 0 → 정반대 자석, 다른 점 3줄, 닮은 점 0줄', () => {
  const r = buildResult({ setIds: fixedSet, a: person('지민', 'A'), b: person('민수', 'B') });
  assert.equal(r.ok, true);
  assert.equal(r.value.sameCount, 0);
  assert.equal(r.value.type, '정반대 자석');
  assert.equal(r.value.same.length, 0);
  assert.equal(r.value.diff.length, 3);
  assert.ok(r.value.diff[0].startsWith('지민은 '), r.value.diff[0]);
  assert.ok(r.value.diff[0].includes('민수는 '), r.value.diff[0]);
  assert.equal(r.value.note, NOTE);
});

test('AC-2 똑같음: 닮은 축 6 → 거울 쌍둥이, 닮은 점 2줄, 다른 점 0줄', () => {
  const r = buildResult({ setIds: fixedSet, a: person('나', 'A'), b: person('너', 'A') });
  assert.equal(r.value.sameCount, 6);
  assert.equal(r.value.type, '거울 쌍둥이');
  assert.equal(r.value.same.length, 2);
  assert.ok(r.value.same[0].startsWith('둘 다 '));
  assert.equal(r.value.diff.length, 0);
});

test('AC-3 경계: 모든 문장은 이름을 빼고 40자 이하, 축마다 문장이 있다', () => {
  for (const ax of AXES) {
    const p = PHRASES[ax.id];
    assert.ok(p, ax.id);
    for (const s of [p.same[0], p.same[1], p.same[2], p.diff]) assert.ok(s.replace(/\{[XY]\}/g, '').length <= 40, s);
  }
});

test('AC-4 실패: 한 사람의 답이 빠지면 누구의 몇 번인지 알려 줌', () => {
  const b = person('너', 'A');
  b.answers[5] = null;
  const r = buildResult({ setIds: fixedSet, a: person('나', 'A'), b });
  assert.deepEqual(r, { ok: false, error: { code: 'MISSING', who: 'b', missing: [6] } });
});

test('AC-5 조사: 받침 있으면 은, 없으면 는, 한글 아니면 는', () => {
  assert.equal(withTopic('지민'), '지민은');
  assert.equal(withTopic('민수'), '민수는');
  assert.equal(withTopic('나'), '나는');
  assert.equal(withTopic('Tom'), 'Tom는');
});

test('AC-6 비슷한 축은 문장으로 쓰지 않고 개수만 센다', () => {
  const a = person('나', 'A');
  const b = person('너', 'A');
  b.answers = fixedSet.map((_, i) => (i % 2 === 0 ? 'A' : 'B')); // 모든 축 점수 1 vs 2
  const r = buildResult({ setIds: fixedSet, a, b });
  assert.equal(r.value.similar, 6);
  assert.equal(r.value.same.length + r.value.diff.length, 0);
  // 유형 판정 = 닮은 축 + 비슷한 축 ÷ 2 (내림) → 0 + 6/2 = 3 → 콤비 ("다 비슷한데 정반대"가 되지 않게)
  assert.equal(r.value.type, '서로 채워 주는 콤비');
});
