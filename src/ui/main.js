// 화면 (F-02 답하기, F-04 한 폰, F-03 결과, F-05 MBTI, F-06 저장, F-09·F-10 다시 하기). 조립은 여기 한 곳.
import { random } from '../adapters/random.js';
import { getDownloads } from '../adapters/downloads.js';
import { drawCard } from '../adapters/cardImage.js';
import { setupMetrics } from '../adapters/metrics.js';
import { shareLink } from '../adapters/share.js';
import { saveCard, overlapOf, inviteLink, finishFriend } from '../app/play.js';
import { Session } from '../domain/session.js';
import { decodeInvite, decodeResult } from '../domain/codec.js';
import { buildResult } from '../domain/result.js';
import { SET_SIZE, PACKS, PACK_ORDER, packOf } from '../domain/questions.js';
import { MAX_NOTE } from '../domain/note.js';

const ports = { random, drawCard, downloads: null, count: setupMetrics(), baseUrl: location.href.split('#')[0] };
const app = document.getElementById('app');
const band = document.getElementById('band');
const TYPES = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
let session = null;
let lastName = '';
let pack = 'friend';
const packLabel = (setIds) => PACKS[packOf(setIds[0])].label;
let friendLink = null;
const PRIVACY = '답은 서버에 저장하지 않고 링크 안에만 담겨요. 링크를 받은 사람은 그 안의 답을 볼 수 있어요.';

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c !== null && c !== false) el.append(c);
  return el;
}

function circles(overlap = 0.35) {
  const ns = 'http://www.w3.org/2000/svg';
  const gap = 180 * (1 - 0.15 - 0.55 * overlap);
  const ax = 200 - gap / 2;
  const bx = 200 + gap / 2;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 400 200');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><clipPath id="cl"><circle cx="${ax}" cy="100" r="90"/></clipPath></defs>
    <circle cx="${ax}" cy="100" r="90" fill="var(--me)" opacity=".95"/>
    <circle cx="${bx}" cy="100" r="90" fill="var(--you)" opacity=".95"/>
    <circle cx="${bx}" cy="100" r="90" fill="var(--both)" clip-path="url(#cl)"/>`;
  return h('div', { class: 'fig' }, svg);
}

function show(...nodes) {
  app.replaceChildren(...nodes.flat(Infinity).filter((n) => n !== null && n !== false));
  app.firstElementChild?.classList.add('pop');
  window.scrollTo(0, 0);
}
const setWho = (who) => document.documentElement.style.setProperty('--who', who === 'b' ? 'var(--you)' : 'var(--me)');

function startScreen(err = '') {
  setWho('a');
  const a = h('input', { id: 'na', maxlength: '10', placeholder: '나', autocomplete: 'off' });
  a.value = lastName;
  const chips = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': '관계' },
    PACK_ORDER.map((p) => h('button', { class: `chip${p === pack ? ' on' : ''}`, role: 'radio', 'aria-checked': String(p === pack),
      onclick: () => { lastName = a.value; pack = p; startScreen(); } }, PACKS[p].label)));
  const goLink = () => {
    lastName = a.value;
    const r = Session.createSolo({ name: a.value, rng: ports.random, pack });
    if (!r.ok) return startScreen('별명은 10자까지예요');
    session = r.value; render();
  };
  show(
    h('h1', {}, '늘솜케미'),
    h('p', { class: 'sub' }, '같은 질문, 각자의 답. 겹치는 곳과 엇갈리는 곳을 카드 한 장으로.'),
    circles(),
    h('label', {}, '누구와 할까요?'), chips,
    h('label', { for: 'na' }, '내 별명'), a,
    h('p', { class: 'msg err', role: 'alert' }, err),
    h('button', { class: 'primary', onclick: goLink }, '내가 먼저 답하고 친구에게 링크 보내기'),
    h('p', { class: 'notice' }, '만 19세 이상을 위한 재미 테스트예요. 관계별 질문 중 12개가 무작위로 나오고, 두 사람의 답만으로 결과를 만들어요.'),
  );
}

function mbtiScreen() {
  const who = session.current;
  setWho(who);
  const name = session.names[who === 'a' ? 0 : 1];
  const pick = (v) => { session.setMbti(v); render(); };
  show(
    h('span', { class: 'who' }, name),
    h('h2', {}, 'MBTI를 알면 골라 주세요'),
    h('p', { class: 'sub' }, '선택이에요. 결과에서 MBTI와 실제 답이 어디서 어긋나는지 재미로 비교해 드려요.'),
    h('div', { class: 'mbti' }, TYPES.map((t) => h('button', { onclick: () => pick(t) }, t))),
    h('button', { class: 'primary', onclick: () => pick(null) }, '모르겠어요 · 건너뛰기'),
  );
}

function questionScreen() {
  const who = session.current;
  setWho(who);
  const i = session.index;
  const q = session.currentQuestion();
  const prev = session.answerAt(i);
  const choose = (v) => { session.answer(v); render(); };
  const field = h('input', { id: 'other', maxlength: String(MAX_NOTE), placeholder: '내 답을 직접 써 주세요 (40자까지)', autocomplete: 'off', 'aria-label': '기타 답' });
  field.value = prev === 'O' ? session.noteAt(i) : '';
  const err = h('p', { class: 'msg err', role: 'alert' });
  const submit = () => { const x = session.answer('O', field.value); if (!x.ok) { err.textContent = '한 글자 이상, 40자까지 써 주세요'; return; } render(); };
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  const otherBox = h('div', { class: `other${prev === 'O' ? '' : ' hidden'}` }, field, h('button', { class: 'alt', onclick: submit }, '이 답으로'), err);
  const openOther = h('button', { class: `choice${prev === 'O' ? ' on' : ''}`, onclick: () => { otherBox.classList.remove('hidden'); field.focus(); } }, h('b', {}, 'C'), '기타 — 직접 쓰기');
  show(
    h('div', { class: 'prog' }, h('span', { class: 'who' }, session.names[who === 'a' ? 0 : 1]),
      h('div', { class: 'bar' }, h('i', { style: `width:${(i / SET_SIZE) * 100}%` })), `${i + 1}/${SET_SIZE}`),
    h('h2', {}, q.situation),
    ['A', 'B'].map((k) => h('button', { class: `choice${prev === k ? ' on' : ''}`, onclick: () => choose(k) }, h('b', {}, k), k === 'A' ? q.a : q.b)),
    openOther, otherBox,
    i > 0 ? h('button', { class: 'ghost', onclick: () => { session.back(); render(); } }, '← 이전 질문') : null,
  );
}

function inviteScreen() {
  document.documentElement.style.setProperty('--who', 'var(--me)');
  const link = inviteLink(ports, session).value;
  const msg = h('p', { class: 'msg', role: 'status' });
  const box = h('input', { readonly: 'readonly', 'aria-label': '초대 링크' });
  box.value = link;
  const send = async () => {
    const how = await shareLink(link, `${session.names[0]}의 늘솜케미 — 같은 질문 12개에 답하면 우리 결과가 열려요`);
    msg.textContent = how === 'shared' ? '보냈어요' : how === 'copied' ? '링크를 복사했어요. 카톡에 붙여 넣어 주세요' : how === 'cancelled' ? '' : '아래 링크를 길게 눌러 복사해 주세요';
  };
  show(h('div', { class: 'hand' },
    circles(0.1),
    h('h2', {}, '이제 상대 차례예요'),
    h('p', { class: 'sub' }, '상대가 같은 질문 12개에 답하면 둘의 결과가 열려요. 상대가 결과 링크를 다시 보내 줄 거예요.'),
    h('button', { class: 'primary', onclick: send }, '링크 보내기')),
    msg, box,
    h('p', { class: 'notice' }, PRIVACY),
    h('button', { class: 'ghost', onclick: () => { session = null; render(); } }, '처음으로'));
}

function landingScreen(inv, err = '') {
  setWho('b');
  const n = h('input', { id: 'nf', maxlength: '10', placeholder: '너', autocomplete: 'off' });
  const go = () => {
    const r = Session.fromInvite(inv, n.value);
    if (!r.ok) return landingScreen(inv, '별명은 10자까지예요');
    session = r.value; friendLink = null; history.replaceState(null, '', ports.baseUrl); render();
  };
  show(h('h1', {}, '늘솜케미'),
    h('p', { class: 'sub' }, `${inv.a.name}님이 보낸 ${packLabel(inv.setIds)} 케미 테스트예요. 같은 질문 12개에 답하면 둘의 결과가 열려요.`),
    circles(0.35),
    h('label', { for: 'nf' }, '내 별명'), n,
    h('p', { class: 'msg err', role: 'alert' }, err),
    h('button', { class: 'primary', onclick: go }, '답하러 가기 · 2분'),
    h('p', { class: 'notice' }, `만 19세 이상을 위한 재미 테스트예요. ${PRIVACY}`));
}

function sharedResultScreen(data) {
  document.documentElement.style.setProperty('--who', 'var(--both)');
  const r = buildResult(data).value;
  const msg = h('p', { class: 'msg', role: 'status' });
  show(resultCard(r, [data.a.name, data.b.name], packLabel(data.setIds)),
    h('div', { class: 'actions' }, saveButton(r, [data.a.name, data.b.name], msg), msg,
      h('button', { class: 'primary', onclick: () => { history.replaceState(null, '', ports.baseUrl); session = null; render(); } }, '나도 다른 친구와 해 보기')));
}

function resultCard(r, names = session.names, setLabel = packLabel(session.setIds)) {
  const [a, b] = names;
  const mb = r.mbti && h('div', { class: 'mb' },
    r.mbti.a && h('p', {}, `${a} · MBTI대로 ${r.mbti.a.matches}/4 — ${r.mbti.a.line}`),
    r.mbti.b && h('p', {}, `${b} · MBTI대로 ${r.mbti.b.matches}/4 — ${r.mbti.b.line}`));
  return h('section', { class: 'card', 'aria-label': '결과 카드' },
    circles(overlapOf(r)),
    h('p', { class: 'type' }, r.type),
    h('p', { class: 'label' }, `${setLabel} 케미 · ${a} × ${b}${r.mbti ? ` · ${r.mbti.label}` : ''}`),
    r.same.length ? [h('h3', {}, '닮은 점'), h('ul', {}, r.same.map((t) => h('li', {}, t)))] : null,
    r.diff.length ? [h('h3', {}, '엇갈리는 점'), h('ul', {}, r.diff.map((t) => h('li', {}, t)))] : null,
    r.others.length ? [h('h3', {}, '직접 쓴 답'), h('div', { class: 'others' }, r.others.map((o) => h('div', { class: 'oq' },
      h('p', { class: 'oqs' }, o.situation),
      h('p', {}, h('b', { class: 'me' }, a), ' ', o.a),
      h('p', {}, h('b', { class: 'you' }, b), ' ', o.b))))] : null,
    !r.same.length && !r.diff.length ? h('p', { class: 'sub' }, '모든 축에서 "비슷한 편"이에요. 크게 부딪힐 데가 없는 사이예요.') : null,
    mb,
    h('p', { class: 'note' }, r.note));
}

function saveButton(r, names, msg) {
  if (!ports.downloads) return h('p', { class: 'small' }, '화면을 캡처해서 공유해 보세요');
  const save = async () => {
    msg.textContent = '이미지를 만드는 중…';
    const x = await saveCard(ports, r, names);
    msg.textContent = x.ok ? (x.value === 'shown' ? '이미지를 길게 눌러 저장해 주세요' : '저장했어요') : x.error.code === 'declined' ? '저장을 취소했어요' : '여기서는 저장이 안 돼요. 화면을 캡처해 주세요';
  };
  return h('button', { class: 'alt', onclick: save }, '이미지로 저장 (9:16)');
}

function resultScreen() {
  setWho('a');
  document.documentElement.style.setProperty('--who', 'var(--both)');
  const r = session.result().value;
  const msg = h('p', { class: 'msg', role: 'status' });
  const back = (friendLink ||= finishFriend(ports, session).value);
  const a = session.names[0];
  const nudge = h('p', { class: 'nudge', role: 'status' }, `${a}님은 아직 결과를 못 봤어요. 결과 링크를 보내 줘야 같이 볼 수 있어요.`);
  const sendBack = async () => {
    const how = await shareLink(back, `우리 늘솜케미 결과: ${r.type}`);
    if (how === 'shared' || how === 'copied') nudge.textContent = how === 'shared' ? `보냈어요! 이제 ${a}님도 같은 결과를 볼 수 있어요.` : `결과 링크를 복사했어요. ${a}님에게 카톡으로 붙여 넣어 주세요.`;
    else if (how === 'manual') msg.textContent = '링크 복사가 안 돼요. 화면을 캡처해 보내 주세요';
  };
  show(
    h('div', { class: 'sendback' }, nudge, h('button', { class: 'primary', onclick: sendBack }, `결과 링크 ${a}에게 보내기`)),
    resultCard(r),
    h('div', { class: 'actions' },
      saveButton(r, session.names, msg),
      msg,
      h('button', { class: 'ghost', onclick: () => { session = null; render(); } }, '나도 친구 초대하기')));
}

function render() {
  if (!session) return startScreen();
  const s = session.state;
  if (s === 'mbtiA' || s === 'mbtiB') return mbtiScreen();
  if (s === 'answerA' || s === 'answerB') return questionScreen();
  if (s === 'invite') return inviteScreen();
  return resultScreen();
}

function boot() {
  const m = location.hash.match(/^#([ir])=([A-Za-z0-9_-]+)$/);
  if (m) {
    const d = m[1] === 'i' ? decodeInvite(m[2]) : decodeResult(m[2]);
    if (d.ok) return m[1] === 'i' ? landingScreen(d.value) : sharedResultScreen(d.value);
    history.replaceState(null, '', ports.baseUrl);
    return startScreen('링크가 깨졌어요. 새로 시작해 주세요');
  }
  return render();
}

boot();
getDownloads().then((d) => { ports.downloads = d; if (session && session.state === 'result') render(); else if (/^#r=/.test(location.hash)) boot(); });
