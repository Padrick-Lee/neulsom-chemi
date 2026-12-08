import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXES, POOL } from '../src/domain/questions.js';
import { axisScores, compare } from '../src/domain/scoring.js';
import { buildResult } from '../src/domain/result.js';
import { Session } from '../src/domain/session.js';
import { encodeInvite, decodeInvite } from '../src/domain/codec.js';

const set = AXES.flatMap((ax) => POOL.filter((q) => q.axis === ax.id).slice(0, 2).map((q) => q.id));
const rng = (seed = 9) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const notes = (pairs) => { const n = Array(12).fill(null); for (const [i, t] of pairs) n[i] = t; return n; };

test('AC-1 점수: 기타(O)는 0.5점 — 축 점수에 반쯤 반영', () => {
  const ans = Array(12).fill('A');
  ans[0] = 'O';
  assert.equal(axisScores(set, ans).value.express, 1.5);
});

test('AC-2 비교: 차이 0 닮음, 1.5 이상 다름, 그 사이 비슷', () => {
  const s = (o) => ({ express: 1, contact: 1, plan: 1, comfort: 1, distance: 1, view: 1, ...o });
  const by = Object.fromEntries(compare(s({ express: 0.5, contact: 2, plan: 0.5 }), s({ express: 0.5, contact: 0.5, plan: 1.5 })).value.map((x) => [x.axis, x.kind]));
  assert.deepEqual([by.express, by.contact, by.plan], ['same', 'diff', 'similar']);
  assert.equal(compare(s({ plan: 0.25 }), s({})).error.code, 'INVALID_SCORES');
});

test('AC-3 결과: "직접 쓴 답"에 질문과 두 사람의 답이 나란히 (최대 3개)', () => {
  const aAns = Array(12).fill('A'); aAns[0] = 'O'; aAns[3] = 'O';
  const bAns = Array(12).fill('B'); bAns[3] = 'O';
  const r = buildResult({
    setIds: set,
    a: { name: '지민', mbti: null, answers: aAns, notes: notes([[0, '상황 봐서 말해요'], [3, '스티커 하나 보내요']]) },
    b: { name: '민수', mbti: null, answers: bAns, notes: notes([[3, '저장만 해 둬요']]) },
  }).value;
  assert.equal(r.others.length, 2);
  assert.deepEqual(r.others[0], { situation: POOL.find((q) => q.id === set[0]).situation, a: '상황 봐서 말해요', b: POOL.find((q) => q.id === set[0]).b });
  assert.deepEqual([r.others[1].a, r.others[1].b], ['스티커 하나 보내요', '저장만 해 둬요']);
  const none = buildResult({ setIds: set, a: { name: '나', mbti: null, answers: Array(12).fill('A') }, b: { name: '너', mbti: null, answers: Array(12).fill('B') } }).value;
  assert.deepEqual(none.others, []);
});

test('AC-4 세션: 기타는 1~40자 한 줄 글이 있어야 받고, 이전으로 가면 글이 남아 있다', () => {
  const s = Session.create({ names: ['나', '너'], rng: rng() }).value;
  s.setMbti(null);
  assert.equal(s.answer('O').error.code, 'INVALID_NOTE');
  assert.equal(s.answer('O', '   ').error.code, 'INVALID_NOTE');
  assert.equal(s.answer('O', 'x'.repeat(41)).error.code, 'INVALID_NOTE');
  assert.equal(s.answer('O', '줄\n바꿈').error.code, 'INVALID_NOTE');
  assert.equal(s.answer('O', '  '.concat('x'.repeat(40), ' ')).ok, true);
  s.back();
  assert.equal(s.answerAt(0), 'O');
  assert.equal(s.noteAt(0), 'x'.repeat(40));
  s.answer('A');
  assert.equal(s.noteAt(0), null);
});

test('AC-5 링크: 기타 답이 링크로 왕복, 예전 링크(글 없음)도 그대로 열림, 조작은 거부', () => {
  const s = Session.createSolo({ name: '지민', rng: rng() }).value;
  s.setMbti(null);
  s.answer('O', '그때그때 달라요 ㅎㅎ');
  for (let i = 1; i < 12; i++) s.answer('A');
  const inv = s.inviteData().value;
  assert.equal(inv.a.notes[0], '그때그때 달라요 ㅎㅎ');
  const back = decodeInvite(encodeInvite(inv));
  assert.deepEqual(back, { ok: true, value: inv });
  const plain = { ...inv, a: { ...inv.a, answers: Array(12).fill('A'), notes: Array(12).fill(null) } };
  assert.deepEqual(decodeInvite(encodeInvite(plain)).value.a.notes, Array(12).fill(null));
  const bad = { ...inv, a: { ...inv.a, notes: notes([[1, '답은 A인데 글이 있음']]) } };
  assert.equal(decodeInvite(encodeInvite(bad)).ok, false);
  const long = { ...inv, a: { ...inv.a, notes: notes([[0, 'x'.repeat(41)]]) } };
  assert.equal(decodeInvite(encodeInvite(long)).ok, false);
});
