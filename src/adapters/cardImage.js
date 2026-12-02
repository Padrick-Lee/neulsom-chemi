// 결과 카드 이미지 (F-06): 1080×1920 PNG를 canvas로 직접 그린다.
const W = 1080;
const H = 1920;
const C = { bg: '#fff8f3', ink: '#2a1f26', mute: '#7a6870', me: '#ff7a63', you: '#2bb3a3', both: '#f2a93b', bothInk: '#3b2414' };
const TITLE = '"Gowun Dodum", sans-serif';
const BODY = '"Noto Sans KR", sans-serif';

function wrap(ctx, text, maxW) {
  const out = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch.trimStart(); } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

function circles(ctx, overlap) {
  const r = 230;
  const cy = 620;
  const gap = r * 2 * (1 - 0.15 - 0.55 * overlap);
  const ax = W / 2 - gap / 2;
  const bx = W / 2 + gap / 2;
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = C.me; ctx.beginPath(); ctx.arc(ax, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.you; ctx.beginPath(); ctx.arc(bx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = C.both; ctx.beginPath(); ctx.arc(bx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  return { ax, bx, cy, r };
}

function block(ctx, title, lines, y) {
  if (!lines.length) return y;
  ctx.fillStyle = C.mute; ctx.font = `500 40px ${BODY}`; ctx.fillText(title, 120, y);
  y += 70;
  ctx.fillStyle = C.ink; ctx.font = `400 46px ${BODY}`;
  for (const l of lines) {
    for (const part of wrap(ctx, `· ${l}`, W - 240)) { ctx.fillText(part, 120, y); y += 66; }
    y += 10;
  }
  return y + 40;
}

export async function drawCard({ result, names, overlap }) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.ink; ctx.font = `400 64px ${TITLE}`; ctx.textAlign = 'center';
  ctx.fillText('늘솜케미', W / 2, 200);
  const g = circles(ctx, overlap);
  ctx.fillStyle = '#fff'; ctx.font = `500 48px ${BODY}`;
  ctx.fillText(names[0], g.ax - g.r * 0.45, g.cy + 16);
  ctx.fillText(names[1], g.bx + g.r * 0.45, g.cy + 16);
  ctx.fillStyle = C.ink; ctx.font = `400 92px ${TITLE}`;
  ctx.fillText(result.type, W / 2, 1010);
  if (result.mbti) { ctx.fillStyle = C.mute; ctx.font = `500 44px ${BODY}`; ctx.fillText(result.mbti.label, W / 2, 1090); }
  ctx.textAlign = 'left';
  let y = 1210;
  y = block(ctx, '닮은 점', result.same, y);
  block(ctx, '엇갈리는 점', result.diff, y);
  ctx.textAlign = 'center'; ctx.fillStyle = C.mute; ctx.font = `400 34px ${BODY}`;
  ctx.fillText(result.note, W / 2, H - 90);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('이미지를 만들지 못했어요'))), 'image/png'));
}
