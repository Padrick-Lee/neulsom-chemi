// 내려받기 어댑터 (F-06). claude.use("downloads")가 없으면 null — 화면은 저장 버튼을 숨긴다.
export async function getDownloads() {
  const c = typeof window !== 'undefined' ? window.claude : undefined;
  if (!c || typeof c.use !== 'function') return null;
  try {
    return await c.use('downloads');
  } catch (err) {
    console.warn('downloads 사용 불가', err);
    return null;
  }
}
