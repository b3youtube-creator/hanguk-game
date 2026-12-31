// 화면 전환: 지금 화면을 그대로 베껴 맨 위에 얹어 두고, 밑에서 다음 화면으로 바꾼 뒤 얹은 것을 서서히 지움 (디졸브)
// 새 브라우저에만 있는 기능(View Transitions)을 쓰지 않아서 예전 아이폰에서도 똑같이 보임. 서버는 안 씀
const FADE = 400, WAIT = 700; // 겹치는 시간, 새 그림을 기다려 주는 최대 시간 (1000분의 1초)
let css = '', old = null, holds = [];

// 캔버스에 그릴 배경처럼 화면에 <img>로 없는 그림은 이걸로 알려 두면 다 받은 뒤에 겹치기 시작함
export function hold(img) { holds.push(img); }

function copyScreen() {
  const root = document.getElementById('root'), copy = root.cloneNode(true);
  css ||= [...document.styleSheets].filter(s => s.href?.startsWith(location.origin)).flatMap(s => [...s.cssRules]).map(r => r.cssText).join('\n').replaceAll('../assets/', 'assets/')
    + '\n*,*::before,*::after{animation:none!important;transition:none!important}';
  const host = document.createElement('div'), style = document.createElement('style');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;inset:0;z-index:999;pointer-events:none';
  style.textContent = css;
  host.attachShadow({ mode: 'closed' }).append(style, copy); // 따로 떼어 둔 자리라 게임 코드가 베낀 버튼을 잘못 집지 않음
  document.body.append(host);
  // 베끼기만 해서는 안 따라오는 것: 캔버스 그림, 스크롤 위치
  const to = copy.querySelectorAll('*'), cvs = [];
  root.querySelectorAll('*').forEach((el, i) => {
    if (el.tagName === 'CANVAS' && el.width && el.height && el.getClientRects().length) { to[i].getContext('2d').drawImage(el, 0, 0); cvs.push(to[i]); }
    if (el.tagName === 'IMG') to[i].decoding = 'sync';
    if (el.scrollTop) to[i].scrollTop = el.scrollTop;
    if (el.scrollLeft) to[i].scrollLeft = el.scrollLeft;
  });
  return { host, drop() { host.remove(); cvs.forEach(c => c.width = c.height = 0); } };
}

export async function dissolve(change) {
  old?.drop(); old = null; holds = [];
  let top = null;
  try { top = old = copyScreen(); } catch (e) { console.warn(e); } // 못 베끼면 효과 없이 바뀜
  try { change(); } catch (e) { top?.drop(); throw e; }
  if (!top) return;
  const imgs = [...holds, ...[...document.querySelectorAll('#root img')].filter(i => !i.complete && i.getClientRects().length)];
  await Promise.race([Promise.all(imgs.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, WAIT))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const a = top.host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: 'ease-in-out', fill: 'forwards' });
  a.onfinish = () => { top.drop(); if (old === top) old = null; };
}
