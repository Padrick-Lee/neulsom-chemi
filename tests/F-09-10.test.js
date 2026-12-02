import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../src/domain/session.js';

const rng = (seed = 5) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function finished() {
  const s = Session.create({ names: ['지민', '민수'], rng: rng() }).value;
  s.setMbti('ENFP');
  for (let i = 0; i < 12; i++) s.answer(i % 2 ? 'A' : 'B');
  s.handoffDone();
  s.setMbti('ISTJ');
  for (let i = 0; i < 12; i++) s.answer('A');
  return s;
}

test('F-09 AC-1 다른 친구와 한 번 더: 같은 세트, 내 답·MBTI 유지, 새 친구만 답함', () => {
  const s = finished();
  const r = s.replayWithFriend('지수');
  assert.equal(r.ok, true);
  const n = r.value;
  assert.deepEqual(n.setIds, s.setIds);
  assert.deepEqual(n.names, ['지민', '지수']);
  assert.equal(n.state, 'handoff');
  assert.deepEqual(n.answersOf('a'), s.answersOf('a'));
  assert.equal(n.mbtiOf('a'), 'ENFP');
  assert.equal(n.mbtiOf('b'), null);
  assert.ok(n.answersOf('b').every((v) => v === null));
  n.handoffDone(); n.setMbti(null);
  for (let i = 0; i < 12; i++) n.answer('B');
  assert.equal(n.result().ok, true);
});

test('F-09 AC-2 경계·실패: 별명 비우면 "너", 결과 전에는 거부', () => {
  assert.deepEqual(finished().replayWithFriend('').value.names, ['지민', '너']);
  const s = Session.create({ names: ['나', '너'], rng: rng() }).value;
  assert.equal(s.replayWithFriend('지수').error.code, 'WRONG_STATE');
});

test('F-10 AC-1 새 질문으로 다시: 이전 질문 제외, 별명·MBTI 유지, 바로 A 답하기', () => {
  const s = finished();
  const r = s.newQuestions(rng(99));
  assert.equal(r.ok, true);
  const n = r.value;
  assert.equal(n.setIds.filter((id) => s.setIds.includes(id)).length, 0);
  assert.deepEqual(n.names, ['지민', '민수']);
  assert.equal(n.mbtiOf('a'), 'ENFP');
  assert.equal(n.mbtiOf('b'), 'ISTJ');
  assert.equal(n.state, 'answerA');
  assert.equal(n.index, 0);
});

test('F-10 AC-2 실패: 결과 전에는 거부, 잘못된 난수 거부', () => {
  const s = Session.create({ names: ['나', '너'], rng: rng() }).value;
  assert.equal(s.newQuestions(rng()).error.code, 'WRONG_STATE');
  assert.equal(finished().newQuestions(null).error.code, 'INVALID_RNG');
});
