// 숫자 세기 어댑터 (F-08): GoatCounter. 쿠키 없음, 이벤트 이름만 보낸다 (이름·답은 보내지 않음).
import { GOATCOUNTER_CODE } from '../config.js';

export function setupMetrics() {
  if (!GOATCOUNTER_CODE || typeof document === 'undefined') return () => {};
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
  document.head.append(s);
  return (event) => {
    const gc = window.goatcounter;
    if (gc && typeof gc.count === 'function') gc.count({ path: event, title: event, event: true });
  };
}
