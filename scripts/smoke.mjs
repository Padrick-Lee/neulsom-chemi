// 화면 흐름 스모크 (K6 §9): jsdom으로 실제 버튼을 눌러 본다.
// 준비: mkdir -p /tmp/smoke && cd /tmp/smoke && npm i jsdom@24
// 실행: node scripts/smoke.mjs <앱 폴더>
import { JSDOM } from '/tmp/smoke/node_modules/jsdom/lib/api.js';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
const html = readFileSync(root + '/index.html', 'utf8').replace(/<script type="module"[^>]*><\/script>/, '');
let run = 0;

async function open(url) {
  const dom = new JSDOM(html, { url });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, location: dom.window.location, history: dom.window.history });
  Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async (t) => { globalThis.copied = t; } } }, configurable: true });
  window.scrollTo = () => {};
  await import(pathToFileURL(root + '/src/ui/main.js').href + `?run=${run++}`);
}
const $ = (s) => document.querySelector(s);
const btn = (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.includes(t));
const h2 = () => $('h2')?.textContent;
const answer = (k) => { for (let i = 0; i < 12; i++) document.querySelectorAll('.choice')[k === 'A' ? 0 : i % 2].click(); };
const tick = () => new Promise((r) => setTimeout(r, 0));

// 1) 시작 화면에 '폰 하나로 같이' 없음
await open('https://x.test/app/');
console.log('one-phone gone:', !document.body.textContent.includes('폰 하나로'), '| no nb input:', !$('#nb'));

// 2) 링크 초대 (연인팩): A 혼자 답 → 링크
await open('https://x.test/app/');
btn('연인').click();
console.log('pack chip:', $('.chip.on')?.textContent);
$('#na').value = '지민';
btn('링크 보내기').click(); btn('INTJ').click();
btn('기타').click(); $('#other').value = '  '; btn('이 답으로').click();
console.log('other empty err:', $('.err')?.textContent);
$('#other').value = '그때그때 달라요'; btn('이 답으로').click();
console.log('after other ->', $('.prog')?.textContent);
for (let i = 1; i < 12; i++) document.querySelectorAll('.choice')[0].click();
console.log('invite screen:', h2());
btn('링크 보내기').click(); await tick();
const link = globalThis.copied;
console.log('invite link:', link.slice(0, 40) + '…', '| msg:', $('.msg')?.textContent);

// 3) 친구가 링크를 연다
await open(link);
console.log('landing:', $('.sub')?.textContent.slice(0, 40));
$('#nf').value = '민수';
btn('답하러 가기').click(); btn('건너뛰기').click(); answer('B');
console.log('friend result:', $('.type')?.textContent, '|', $('.label')?.textContent);
console.log('others:', [...document.querySelectorAll('.oq')].map((x) => x.textContent).join(' / '));
console.log('nudge before:', $('.nudge')?.textContent);
btn('결과 링크').click(); await tick();
console.log('nudge after:', $('.nudge')?.textContent);
const resultLink = globalThis.copied;
await tick();
console.log('friend save button:', !!btn('이미지로 저장'), '| no replay:', !btn('한 번 더'));

// 4) 결과 링크를 A가 연다
await open(resultLink);
console.log('shared result:', $('.type')?.textContent, '|', $('.label')?.textContent);
await tick(); await tick();
console.log('save button on shared result:', !!btn('이미지로 저장'));

// 5) 깨진 링크
await open('https://x.test/app/#i=broken');
console.log('broken link:', $('.err')?.textContent);
