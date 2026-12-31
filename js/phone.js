// 휴대폰 탭: 배경화면(시계, 앱 아이콘)과 앱 여닫기. 한대타임과 e-class가 휴대폰 화면 안에서 열림
const $ = s => document.querySelector(s);
const DAY = ['일', '월', '화', '수', '목', '금', '토'];

// apps: { 이름: { open, close } }. 이름은 index.html의 data-app과 같음
export function createPhone({ apps, toast }) {
  const wrap = $('#phone'), body = $('#phBody'), full = $('#full');
  let app = null;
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
    open() { home(); clock(); wrap.hidden = false; },
    close() { home(); wrap.hidden = true; },
  };
}
