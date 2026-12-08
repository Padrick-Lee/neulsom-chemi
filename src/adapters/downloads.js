// 내려받기 어댑터 (F-06).
// Claude 안: claude.use("downloads").
// 일반 웹: ① 폰 공유창(파일 공유 지원 시) → ② 폰인데 공유 불가(카톡 안 브라우저 등): 이미지를 띄워 "길게 눌러 저장" → ③ PC: <a download>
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

const isTouch = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

function showImage(url) {
  const box = document.createElement('div');
  box.className = 'imgsheet';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '결과 이미지');
  const tip = document.createElement('p');
  tip.textContent = '이미지를 길게 눌러 "사진에 저장"을 고르세요';
  const img = document.createElement('img');
  img.src = url;
  img.alt = '늘솜케미 결과 카드';
  const close = document.createElement('button');
  close.textContent = '닫기';
  close.addEventListener('click', () => { box.remove(); URL.revokeObjectURL(url); });
  box.append(tip, img, close);
  document.body.append(box);
}

function webDownloads() {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return null;
  return {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: 'image/png' });
      const file = typeof File === 'function' ? new File([blob], filename, { type: 'image/png' }) : null;
      if (file && isTouch() && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: '늘솜케미' });
          return { status: 'saved' };
        } catch (err) {
          if (err && err.name === 'AbortError') throw { code: 'declined', message: 'share cancelled' };
          console.warn('파일 공유 실패, 이미지 보기로 전환', err);
        }
      }
      const url = URL.createObjectURL(blob);
      if (isTouch()) {
        showImage(url);
        return { status: 'shown' };
      }
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return { status: 'saved' };
    },
  };
}
