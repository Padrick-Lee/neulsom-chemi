// 내려받기 어댑터 (F-06).
// Claude 안: claude.use("downloads"). 일반 웹(GitHub Pages): 브라우저 <a download>로 저장.
export async function getDownloads() {
  const c = typeof window !== 'undefined' ? window.claude : undefined;
  if (c && typeof c.use === 'function') {
    try {
      const d = await c.use('downloads');
      if (d) return d;
    } catch (err) {
      console.warn('downloads 사용 불가', err);
    }
  }
  return webDownloads();
}

function webDownloads() {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return null;
  return {
    async save({ filename, data }) {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return { status: 'saved' };
    },
  };
}
