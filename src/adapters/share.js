// 공유 어댑터: 휴대폰 공유창 → 안 되면 클립보드 복사 → 그것도 안 되면 'manual' (화면에 링크를 보여 줌)
export async function shareLink(url, text) {
  try {
    if (navigator.share) { await navigator.share({ title: '늘솜케미', text, url }); return 'shared'; }
  } catch (err) {
    if (err && err.name === 'AbortError') return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch (err) {
    console.warn('복사 실패', err);
    return 'manual';
  }
}
