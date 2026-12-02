# 늘솜케미

같은 질문 12개에 두 사람이 각자 답하면, 닮은 점과 엇갈리는 점을 카드 한 장으로 보여 주는 재미 테스트 (만 19세 이상).

- 서버 없음: 답은 링크(`#i=`, `#r=`) 안에만 담깁니다. 암호화가 아니므로 링크를 받은 사람은 풀어 볼 수 있습니다.
- 숫자 세기: GoatCounter(쿠키 없음) — 링크 생성 · 친구 완료 · 상세 버튼 클릭만. `src/config.js`에서 켭니다.
- 구조: `src/domain`(규칙, 화면 모름) · `src/app`(유스케이스) · `src/adapters`(바깥) · `src/ui`(화면)
- 테스트: `node --test "tests/**/*.test.js"` · 화면 스모크: `scripts/smoke.mjs`
- 기록: `docs/` (OVERVIEW → STATUS → DECISIONS)

아이디어 공장 앱 — 졸업 전 원본은 Claude 아티팩트 "늘솜케미".
