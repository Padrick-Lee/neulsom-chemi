import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../src/domain/session.js';

const rng = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const answerAll = (s, v) => { for (let i = 0; i < 12; i++) assert.equal(s.answer(v).ok, true); };

test('AC-1 시작: 별명 2개 + 난수 → A의 MBTI 단계, 질문 12개', () => {
  const r = Session.create({ names: ['지민', '민수'], rng: rng() });
  assert.equal(r.ok, true);
  const s = r.value;
  assert.equal(s.state, 'mbtiA');
  assert.equal(s.setIds.length, 12);
  assert.deepEqual(s.names, ['지민', '민수']);
});

test('AC-2 별명 경계: 비우면 나/너, 10자 넘으면 거부', () => {
  assert.deepEqual(Session.create({ names: ['  ', ''], rng: rng() }).value.names, ['나', '너']);
  assert.equal(Session.create({ names: ['열한글자열한글자열한글', '너'], rng: rng() }).error.code, 'NAME_TOO_LONG');
  assert.equal(Session.create({ names: ['열글자열글자열글자열', '너'], rng: rng() }).ok, true);
});

test('AC-3 한 폰 흐름: A MBTI → A 12문항 → 가림 → B MBTI → B 12문항 → 결과', () => {
  const s = Session.create({ names: ['나', '너'], rng: rng() }).value;
  assert.equal(s.setMbti('enfp').ok, true);
  assert.equal(s.state, 'answerA');
  assert.equal(s.current, 'a');
  assert.ok(s.currentQuestion().situation);
  answerAll(s, 'A');
  assert.equal(s.state, 'handoff');
  assert.equal(s.handoffDone().ok, true);
  assert.equal(s.state, 'mbtiB');
  assert.equal(s.setMbti(null).ok, true);
  assert.equal(s.current, 'b');
  answerAll(s, 'B');
  assert.equal(s.state, 'result');
  const r = s.result();
  assert.equal(r.ok, true);
  assert.equal(r.value.type, '정반대 자석');
});

test('AC-4 이전: 한 칸 돌아가 답을 바꿀 수 있고, 첫 문항에서는 거부', () => {
  const s = Session.create({ names: ['나', '너'], rng: rng() }).value;
  s.setMbti(null);
  assert.equal(s.back().error.code, 'AT_START');
  s.answer('A'); s.answer('A'); s.answer('A');
  assert.equal(s.index, 3);
  s.back();
  assert.equal(s.index, 2);
  assert.equal(s.answerAt(2), 'A');
  s.answer('B');
  assert.equal(s.answerAt(2), 'B');
  assert.equal(s.index, 3);
});

test('AC-5 실패: 단계가 맞지 않는 호출, 잘못된 값, 잘못된 MBTI', () => {
  const s = Session.create({ names: ['나', '너'], rng: rng() }).value;
  assert.equal(s.answer('A').error.code, 'WRONG_STATE');
  assert.equal(s.result().error.code, 'WRONG_STATE');
  assert.equal(s.setMbti('ABCD').error.code, 'INVALID_MBTI');
  s.setMbti(null);
  assert.equal(s.answer('C').error.code, 'INVALID_ANSWER');
  assert.equal(s.handoffDone().error.code, 'WRONG_STATE');
  assert.equal(Session.create({ names: ['나', '너'], rng: 'x' }).error.code, 'INVALID_RNG');
});
