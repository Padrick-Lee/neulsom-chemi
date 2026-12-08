// 결과 문장 (F-03). same = [점수 0, 1, 2일 때 둘 다], diff = "{X}(높은 쪽) … {Y}(낮은 쪽) …"
export const PHRASES = Object.freeze({
  express: { same: ['둘 다 서운해도 일단 혼자 삭여요', '둘 다 상황 봐서 말할지 정해요', '둘 다 서운하면 바로 말해요'], diff: '{X} 바로 말하고, {Y} 혼자 삭여요' },
  contact: { same: ['둘 다 연락이 뜸해도 서운하지 않아요', '둘 다 연락은 적당히가 좋아요', '둘 다 연락을 자주 해야 편해요'], diff: '{X} 연락이 자주 필요하고, {Y} 뜸해도 괜찮아요' },
  plan: { same: ['둘 다 즉흥이 더 신나요', '둘 다 반은 정하고 반은 즉흥이에요', '둘 다 미리 정해 둬야 마음이 놓여요'], diff: '{X} 미리 정하고 싶고, {Y} 그때그때가 좋아요' },
  comfort: { same: ['둘 다 해결책보다 공감이 먼저예요', '둘 다 공감 반, 조언 반이에요', '둘 다 위로보다 해결책이 먼저예요'], diff: '{X} 해결책을 주고, {Y} 마음을 먼저 들어 줘요' },
  distance: { same: ['둘 다 혼자만의 시간이 꼭 필요해요', '둘 다 함께와 혼자 사이 균형파예요', '둘 다 붙어 있을수록 충전돼요'], diff: '{X} 함께가 좋고, {Y} 혼자 쉴 시간이 필요해요' },
  view: { same: ['둘 다 "만약에" 상상이 더 재밌어요', '둘 다 현실과 상상을 오가요', '둘 다 현실 얘기가 더 재밌어요'], diff: '{X} 현실을 보고, {Y} 상상을 펼쳐요' },
});

// 이름 뒤 은/는: 마지막 글자가 받침 있는 한글이면 '은', 아니면 '는'
export function withTopic(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const hasBatchim = code >= 0 && code <= 11171 && code % 28 !== 0;
  return name + (hasBatchim ? '은' : '는');
}

export const sameLine = (axis, score) => PHRASES[axis].same[score < 0.75 ? 0 : score > 1.25 ? 2 : 1];

export function diffLine(axis, highName, lowName) {
  return PHRASES[axis].diff.replace('{X}', withTopic(highName)).replace('{Y}', withTopic(lowName));
}
