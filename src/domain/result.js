// 결과 만들기 (F-03 + F-05 연결). 같은 입력이면 항상 같은 결과.
import { axisScores, compare, relationType } from './scoring.js';
import { sameLine, diffLine } from './phrases.js';
import { mbtiCheck } from './mbti.js';
import { ALL } from './questions.js';

const BY_ID = new Map(ALL.map((q) => [q.id, q]));
const MAX_OTHERS = 3;

// 기타(직접 쓰기)가 있는 문항: 질문과 두 사람의 답을 나란히
function othersOf(setIds, a, b) {
  const text = (p, i, q) => (p.answers[i] === 'O' ? (p.notes || [])[i] : p.answers[i] === 'A' ? q.a : q.b);
  const out = [];
  setIds.forEach((id, i) => {
    if (a.answers[i] !== 'O' && b.answers[i] !== 'O') return;
    const q = BY_ID.get(id);
    out.push({ situation: q.situation, a: text(a, i, q), b: text(b, i, q) });
  });
  return out.slice(0, MAX_OTHERS);
}

export const NOTE = '재미로 보는 테스트 · 두 사람의 답으로 만든 결과';
const MAX_SAME = 2;
const MAX_DIFF = 3;

function scoresOf(setIds, person, who) {
  const r = axisScores(setIds, person.answers);
  if (!r.ok) return { ok: false, error: { ...r.error, who } };
  return r;
}

function mbtiBlock(a, b, sa, sb) {
  if (!a.mbti && !b.mbti) return null;
  return {
    label: `${a.mbti || '?'} × ${b.mbti || '?'}`,
    a: a.mbti ? mbtiCheck(a.mbti, sa) : null,
    b: b.mbti ? mbtiCheck(b.mbti, sb) : null,
  };
}

export function buildResult({ setIds, a, b }) {
  const ra = scoresOf(setIds, a, 'a');
  if (!ra.ok) return ra;
  const rb = scoresOf(setIds, b, 'b');
  if (!rb.ok) return rb;
  const rows = compare(ra.value, rb.value).value;
  const sames = rows.filter((x) => x.kind === 'same');
  const diffs = rows.filter((x) => x.kind === 'diff');
  const similar = rows.length - sames.length - diffs.length;
  const typeScore = sames.length + Math.floor(similar / 2);
  return {
    ok: true,
    value: {
      type: relationType(typeScore).value,
      sameCount: sames.length,
      similar,
      same: sames.slice(0, MAX_SAME).map((x) => sameLine(x.axis, x.a)),
      diff: diffs.slice(0, MAX_DIFF).map((x) => (x.a > x.b ? diffLine(x.axis, a.name, b.name) : diffLine(x.axis, b.name, a.name))),
      mbti: mbtiBlock(a, b, ra.value, rb.value),
      others: othersOf(setIds, a, b),
      note: NOTE,
    },
  };
}
