// 휴대폰 탭: 배경화면(시계, 앱 아이콘), 앱 여닫기, 설정 앱. 한대타임과 e-class가 휴대폰 화면 안에서 열림
const $ = s => document.querySelector(s);
const DAY = ['일', '월', '화', '수', '목', '금', '토'];

// 기본 배경화면 (더하려면 한 줄). 작은 무늬는 pat(크기, svg 속 그림)
const pat = (w, h, s) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`)}")`;
const heart = (x, y, k, o) => `<path transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${o}" d="M12 21C3 14 1 10 2.500 6.500 4 3 9 3 12 7c3-4 8-4 9.500-.5C23 10 21 14 12 21z"/>`;
const dot = (x, y, r, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`;
const petal = (x, y, a) => `<path transform="translate(${x} ${y}) rotate(${a})" fill="#fff" opacity=".6" d="M0 0c7-7 15-4 17 2-5 6-13 6-17-2z"/>`;
const WALLS = [
  ['hill', '남색 언덕', 'var(--paper)'],
  ['sunset', '노을', 'radial-gradient(circle at 50% 78%,#ffe3a3 0 11%,transparent 11.500%),linear-gradient(#54428e,#c9608b 52%,#f7a56c 82%)'],
  ['night', '밤하늘', `${pat(120, 150, dot(18, 22, 1.4, .9) + dot(74, 12, 1, .6) + dot(102, 58, 1.6, .8) + dot(44, 74, 1, .5) + dot(12, 112, 1.2, .7) + dot(84, 124, 1, .9))},linear-gradient(#070d2b,#1c2b66 60%,#46549c)`],
  ['blossom', '벚꽃', `${pat(130, 140, petal(18, 24, 20) + petal(88, 56, -35) + petal(36, 104, 70))},linear-gradient(#d9739b,#f3a9c2 55%,#fbdbe5)`],
  ['heart', '하트', `${pat(110, 110, heart(10, 10, 1.1, .5) + heart(66, 60, 1.4, .3))},linear-gradient(#7a5cc7,#b69bec)`],
  ['forest', '초록 숲', 'radial-gradient(80% 30% at 10% 102%,#1c5744 98%,transparent),radial-gradient(100% 40% at 95% 105%,#2f8063 98%,transparent),linear-gradient(#1f6b5c,#6fbf9c 60%,#cdeedd)'],
];
const PHOTO = url => `linear-gradient(rgba(0,0,0,.3),transparent 45%),url("${url}") center/cover`;
// 사진을 휴대폰 화면 크기로 줄여서 글자(data URL)로. 서버에는 보내지 않음
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .82);
  } finally { URL.revokeObjectURL(url); }
}

// apps: { 이름: { open, close } }. 이름은 index.html의 data-app과 같음
export function createPhone({ apps, toast, uid }) {
  const wrap = $('#phone'), body = $('#phBody'), full = $('#full');
  let app = null;
  /* 배경화면: 이 기기에만 저장 (계정마다 따로). wall = 고른 이름, photo = 내 사진 */
  const key = k => `hanguk-${k}-${uid()}`;
  const load = k => { try { return localStorage.getItem(key(k)) || ''; } catch { return ''; } };
  function save(k, v) { try { v ? localStorage.setItem(key(k), v) : localStorage.removeItem(key(k)); return true; } catch { return false; } }
  function paint() {
    const id = load('wall'), photo = id === 'photo' && load('photo');
    body.style.setProperty('--wall', photo ? PHOTO(photo) : (WALLS.find(w => w[0] === id) || WALLS[0])[2]);
  }
  function settings() {
    const box = $('#phSet'), photo = load('photo'), list = [...(photo ? [['photo', '내 사진', PHOTO(photo)]] : []), ...WALLS], now = list.some(w => w[0] === load('wall')) ? load('wall') : 'hill';
    box.innerHTML = `<header><h2>설정</h2><button class="icon-btn" data-x aria-label="설정 닫기">✕</button></header>
      <section class="card"><h3>배경화면</h3>
        <label class="btn primary wide">내 앨범에서 고르기<input type="file" accept="image/*" aria-label="내 앨범에서 고르기"></label>
        <p>사진은 서버에 올라가지 않고 이 휴대폰에만 저장돼요.</p>
        <div class="walls">${list.map(([id, name]) => `<button data-w="${id}" class="${id === now ? 'on' : ''}" aria-pressed="${id === now}"><i></i>${name}</button>`).join('')}</div>
        ${photo ? '<button class="btn ghost wide" data-del>내 사진 지우기</button>' : ''}</section>`;
    box.querySelectorAll('[data-w] i').forEach((el, i) => { el.style.background = list[i][2]; });
    box.querySelector('[data-x]').onclick = home;
    box.querySelectorAll('[data-w]').forEach(el => el.onclick = () => { if (!save('wall', el.dataset.w)) return toast('이 브라우저에서는 저장할 수 없어요'); paint(); settings(); toast('배경화면을 바꿨어요'); });
    const del = box.querySelector('[data-del]'); if (del) del.onclick = () => { save('photo', ''); if (now === 'photo') save('wall', ''); paint(); settings(); };
    box.querySelector('input').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      let url; try { url = await shrink(file); } catch { return toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요'); }
      if (!save('photo', url) || !save('wall', 'photo')) return toast('사진을 저장할 자리가 모자라요');
      paint(); if (app === 'set') settings(); toast('배경화면을 바꿨어요');
    };
  }
  apps.set = { open: () => { settings(); $('#phSet').hidden = false; $('#phSet').scrollTop = 0; }, close: () => { $('#phSet').hidden = true; $('#phSet').innerHTML = ''; } };
  function clock() {
    const d = new Date(), t = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    $('#phTime').textContent = $('#phClock').textContent = t;
    $('#phDate').textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일`;
  }
  // 시험은 중간에 나갈 수 없음 (시간이 계속 가고 성적이 남음)
  function busy() { const on = app === 'eclass' && !!full.querySelector('.timer'); if (on) toast('시험 중에는 나갈 수 없어요'); return on; }
  function show(id) { app = id; body.dataset.app = id || 'home'; $('#phHome').inert = !!id; }
  function home() { if (app) { const old = apps[app]; show(null); old.close(); } }
  function launch(id) { home(); show(id); apps[id].open(); }
  body.querySelectorAll('[data-app]').forEach(el => el.onclick = () => launch(el.dataset.app));
  $('#phBar').onclick = () => { if (!busy()) home(); };
  setInterval(clock, 5000);
  return {
    busy, home, launch, app: () => app,
    open() { home(); clock(); paint(); wrap.hidden = false; },
    close() { home(); wrap.hidden = true; },
  };
}
