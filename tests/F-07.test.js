import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeInvite, decodeInvite, encodeResult, decodeResult } from '../src/domain/codec.js';
import { Session } from '../src/domain/session.js';
import { buildResult } from '../src/domain/result.js';

const rng = (seed = 11) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function soloDone(name = '지민', mbti = 'ENFP') {
  const s = Session.createSolo({ name, rng: rng() }).value;
  s.setMbti(mbti);
  for (let i = 0; i < 12; i++) s.answer(i % 3 ? 'A' : 'B');
  return s;
}

test('AC-1 혼자 시작: A만 답하면 "invite" 단계, 초대 데이터가 나옴', () => {
  const s = soloDone();
  assert.equal(s.state, 'invite');
  const inv = s.inviteData();
  assert.equal(inv.ok, true);
  assert.equal(inv.value.a.name, '지민');
  assert.equal(inv.value.setIds.length, 12);
});

test('AC-2 초대 링크 왕복: encode → decode 하면 같은 내용, 링크 문자열은 URL에 안전', () => {
  const inv = soloDone().inviteData().value;
  const code = encodeInvite(inv);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeInvite(code), { ok: true, value: inv });
});

test('AC-3 친구가 초대로 시작: B MBTI부터, 같은 세트, 끝나면 결과와 결과 링크', () => {
  const inv = decodeInvite(encodeInvite(soloDone().inviteData().value)).value;
  const r = Session.fromInvite(inv, '민수');
  assert.equal(r.ok, true);
  const s = r.value;
  assert.equal(s.state, 'mbtiB');
  assert.deepEqual(s.setIds, inv.setIds);
  assert.deepEqual(s.names, ['지민', '민수']);
  s.setMbti(null);
  for (let i = 0; i < 12; i++) s.answer('A');
  assert.equal(s.state, 'result');
  const res = s.resultData().value;
  const back = decodeResult(encodeResult(res));
  assert.equal(back.ok, true);
  assert.deepEqual(buildResult(back.value), s.result());
});

test('AC-4 경계: 별명 10자, 빈 별명은 기본값', () => {
  assert.equal(Session.createSolo({ name: '', rng: rng() }).value.names[0], '나');
  const inv = soloDone('열글자열글자열글자열').inviteData().value;
  assert.equal(decodeInvite(encodeInvite(inv)).value.a.name, '열글자열글자열글자열');
  assert.equal(Session.fromInvite(inv, '').value.names[1], '너');
});

test('AC-5 실패: 깨지거나 조작된 링크는 거부', () => {
  const inv = soloDone().inviteData().value;
  for (const bad of ['', '!!!', 'abc', encodeInvite({ ...inv, setIds: inv.setIds.slice(0, 11) })]) {
    assert.equal(decodeInvite(bad).ok, false, bad);
  }
  assert.equal(decodeInvite(encodeInvite({ ...inv, a: { ...inv.a, answers: [...inv.a.answers.slice(0, 11), 'C'] } })).ok, false);
  assert.equal(decodeInvite(encodeInvite({ ...inv, a: { ...inv.a, name: 'x'.repeat(11) } })).ok, false);
  assert.equal(decodeInvite(encodeInvite({ ...inv, a: { ...inv.a, mbti: 'ABCD' } })).ok, false);
  assert.equal(decodeResult(encodeInvite(inv)).ok, false);
  assert.equal(soloDone().resultData().error.code, 'WRONG_STATE');
});
