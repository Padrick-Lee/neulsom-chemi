import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteLink, finishFriend, openDetail, EVENTS } from '../src/app/play.js';
import { Session } from '../src/domain/session.js';

const rng = (seed = 3) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const fakePorts = () => { const counted = []; return { counted, random: rng(), count: (e) => counted.push(e), baseUrl: 'https://x.test/app/' }; };
function solo() {
  const s = Session.createSolo({ name: '나', rng: rng() }).value;
  s.setMbti(null);
  for (let i = 0; i < 12; i++) s.answer('A');
  return s;
}

test('AC-1 링크를 만들면 "링크 생성" 1번 셈, 링크는 기본 주소 + #i=', () => {
  const p = fakePorts();
  const r = inviteLink(p, solo());
  assert.equal(r.ok, true);
  assert.ok(r.value.startsWith('https://x.test/app/#i='));
  assert.deepEqual(p.counted, [EVENTS.invite]);
});

test('AC-2 친구가 끝내면 "친구 완료" 1번, 결과 링크는 #r=', () => {
  const p = fakePorts();
  const s = solo();
  const f = Session.fromInvite(s.inviteData().value, '친구').value;
  f.setMbti(null);
  for (let i = 0; i < 12; i++) f.answer('B');
  const r = finishFriend(p, f);
  assert.ok(r.value.startsWith('https://x.test/app/#r='));
  assert.deepEqual(p.counted, [EVENTS.friendDone]);
});

test('AC-3 상세 풀이 버튼은 결제 없이 "준비 중" 안내만 하고 클릭 1번 셈', () => {
  const p = fakePorts();
  assert.deepEqual(openDetail(p), { ok: true, value: 'coming_soon' });
  assert.deepEqual(p.counted, [EVENTS.detail]);
});

test('AC-4 실패: 측정 도구가 없거나 오류여도 앱은 계속 동작', () => {
  const p = { ...fakePorts(), count: () => { throw new Error('blocked'); } };
  assert.equal(inviteLink(p, solo()).ok, true);
  assert.equal(openDetail({ random: rng() }).ok, true);
  assert.equal(inviteLink(fakePorts(), Session.create({ names: ['a', 'b'], rng: rng() }).value).error.code, 'WRONG_STATE');
});

test('AC-5 이벤트 이름은 3개뿐이고 개인정보가 없다', () => {
  assert.deepEqual(Object.values(EVENTS).sort(), ['detail-click', 'friend-done', 'invite-created']);
});
