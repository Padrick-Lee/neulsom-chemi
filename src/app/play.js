// 유스케이스: 포트(random · image · downloads)를 받아 domain을 조립한다.
import { Session } from '../domain/session.js';
import { encodeInvite, encodeResult } from '../domain/codec.js';

export const startGame = (ports, names) => Session.create({ names, rng: ports.random });
export const newRound = (ports, session) => session.newQuestions(ports.random);
export const replay = (session, friendName) => session.replayWithFriend(friendName);

// 겹침 정도 0~1: 닮은 축 + 비슷한 축의 절반
export const overlapOf = (result) => (result.sameCount + result.similar / 2) / 6;

export async function saveCard(ports, result, names) {
  if (!ports.downloads) return { ok: false, error: { code: 'unavailable' } };
  try {
    const blob = await ports.drawCard({ result, names, overlap: overlapOf(result) });
    await ports.downloads.save({ filename: `늘솜케미-${names[0]}-${names[1]}.png`, data: blob });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: { code: err && err.code ? err.code : 'failed', message: String(err && err.message) } };
  }
}

// F-07·F-08: 링크 만들기와 숫자 세기. 측정 도구가 없거나 막혀도 앱은 계속 동작한다.

export const EVENTS = Object.freeze({ invite: 'invite-created', friendDone: 'friend-done', detail: 'detail-click' });

function count(ports, event) {
  if (typeof ports.count !== 'function') return;
  try { ports.count(event); } catch (err) { console.warn('측정 실패', event, err); }
}

export function inviteLink(ports, session) {
  const d = session.inviteData();
  if (!d.ok) return d;
  count(ports, EVENTS.invite);
  return { ok: true, value: `${ports.baseUrl}#i=${encodeInvite(d.value)}` };
}

export function finishFriend(ports, session) {
  const d = session.resultData();
  if (!d.ok) return d;
  count(ports, EVENTS.friendDone);
  return { ok: true, value: `${ports.baseUrl}#r=${encodeResult(d.value)}` };
}

export function openDetail(ports) {
  count(ports, EVENTS.detail);
  return { ok: true, value: 'coming_soon' };
}
