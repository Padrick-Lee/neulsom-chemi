import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXES, PACKS, PACK_ORDER, ALL, packOf } from '../src/domain/questions.js';
import { drawSet } from '../src/domain/questionSet.js';
import { isValidSet, axisScores } from '../src/domain/scoring.js';
import { Session } from '../src/domain/session.js';
import { encodeInvite, decodeInvite } from '../src/domain/codec.js';

const rng = (seed = 21) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

test('AC-1 질문팩 4개: 친구·연인·가족·직장 동료, 팩마다 축당 6개 이상, id 전체에서 중복 없음', () => {
  assert.deepEqual(PACK_ORDER, ['friend', 'couple', 'family', 'work']);
  assert.deepEqual(PACK_ORDER.map((p) => PACKS[p].label), ['친구', '연인', '가족', '직장 동료']);
  for (const p of PACK_ORDER) {
    for (const ax of AXES) assert.ok(PACKS[p].questions.filter((q) => q.axis === ax.id).length >= 6, `${p}/${ax.id}`);
    for (const q of PACKS[p].questions) assert.ok(q.situation.trim() && q.a.trim() && q.b.trim(), q.id);
  }
  assert.equal(new Set(ALL.map((q) => q.id)).size, ALL.length);
  assert.equal(ALL.slice(0, 60).every((q) => packOf(q.id) === 'friend'), true); // 기존 링크 호환: 친구팩이 맨 앞
});

test('AC-2 뽑기: 고른 팩 안에서만, 축마다 2개 / 팩을 안 고르면 친구팩', () => {
  const s = drawSet(rng(), { pack: 'couple' }).value;
  assert.equal(s.length, 12);
  assert.ok(s.every((id) => packOf(id) === 'couple'));
  assert.ok(drawSet(rng()).value.every((id) => packOf(id) === 'friend'));
  assert.equal(drawSet(rng(), { pack: 'boss' }).error.code, 'INVALID_PACK');
});

test('AC-3 경계: 여러 팩이 섞인 세트는 거부', () => {
  const couple = drawSet(rng(), { pack: 'couple' }).value;
  const work = drawSet(rng(), { pack: 'work' }).value;
  assert.equal(isValidSet(couple), true);
  const mixed = [...couple];
  const i = mixed.findIndex((id) => PACKS.couple.questions.find((q) => q.id === id).axis === 'plan');
  mixed[i] = work.find((id) => PACKS.work.questions.find((q) => q.id === id).axis === 'plan');
  assert.equal(isValidSet(mixed), false);
  assert.equal(axisScores(mixed, Array(12).fill('A')).error.code, 'INVALID_SET');
});

test('AC-4 세션: 팩을 기억하고, 새 질문으로 다시·한 번 더도 같은 팩', () => {
  const s = Session.create({ names: ['나', '너'], rng: rng(), pack: 'family' }).value;
  assert.equal(s.pack, 'family');
  s.setMbti(null); for (let i = 0; i < 12; i++) s.answer('A');
  s.handoffDone(); s.setMbti(null); for (let i = 0; i < 12; i++) s.answer('B');
  const n = s.newQuestions(rng(77)).value;
  assert.equal(n.pack, 'family');
  assert.ok(n.setIds.every((id) => packOf(id) === 'family'));
  assert.equal(s.replayWithFriend('동생').value.pack, 'family');
  assert.equal(Session.create({ names: ['나', '너'], rng: rng(), pack: 'x' }).error.code, 'INVALID_PACK');
});

test('AC-5 링크: 연인팩 초대 링크 왕복, 친구가 열면 같은 팩', () => {
  const s = Session.createSolo({ name: '지민', rng: rng(), pack: 'couple' }).value;
  s.setMbti(null); for (let i = 0; i < 12; i++) s.answer('A');
  const inv = decodeInvite(encodeInvite(s.inviteData().value)).value;
  const f = Session.fromInvite(inv, '민수').value;
  assert.equal(f.pack, 'couple');
});
