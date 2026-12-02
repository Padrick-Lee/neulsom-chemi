// MBTI 비교 (F-05). 사용자가 입력한 유형을 답과 "재미로" 비교만 한다.
const PAIRS = [
  { pos: 0, hi: 'E', lo: 'I', axis: 'distance' },
  { pos: 1, hi: 'S', lo: 'N', axis: 'view' },
  { pos: 2, hi: 'T', lo: 'F', axis: 'comfort' },
  { pos: 3, hi: 'J', lo: 'P', axis: 'plan' },
];
const SIDE = { E: '혼자 쉬는', I: '같이 있는', S: '상상', N: '현실', T: '공감', F: '해결책', J: '즉흥', P: '계획' };
const PATTERN = /^[EI][SN][TF][JP]$/;

export function parseMbti(input) {
  if (input === null || input === undefined || String(input).trim() === '') return { ok: true, value: null };
  const v = String(input).trim().toUpperCase();
  return PATTERN.test(v) ? { ok: true, value: v } : { ok: false, error: { code: 'INVALID_MBTI' } };
}

export function mbtiCheck(mbti, scores) {
  const misses = PAIRS.filter(({ pos, hi, axis }) => {
    const expectHigh = mbti[pos] === hi;
    return expectHigh ? scores[axis] === 0 : scores[axis] === 2;
  });
  const first = misses[0];
  const line = first
    ? `MBTI는 ${mbti[first.pos]}인데, 답은 ${SIDE[mbti[first.pos]]} 쪽이었어요`
    : 'MBTI 그대로 답했어요';
  return { matches: 4 - misses.length, total: 4, line };
}
