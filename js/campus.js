// 새 기획의 건물·활동: 알바, 스터디, 동아리, 괴담, 박물관, 취업센터 등
import { scene, openCafe, openShelf, openLibrary, openNotebook, openDorm, openMainHall } from './places.js';
import { normalize } from './avatar.js';
import { drawSpr, fillTile } from './furniture.js';
import { ITEMS, PAGES } from './data.js';
import { ACHS, COLLEGES, collegeOf, dayN, today, apNow, progress, yearLabel, semGpa, gradChecks, THESIS_LEN } from './study.js';
import { arcadeMenu } from './arcade.js';
import { openDates, openElection, openStage, openStories, openDuels } from './social.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dn = u => (u && (u.name || u.id)) || '?';
const won = n => (n || 0).toLocaleString();
const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const luckUp = p => 1 + Math.min(30, p.stat?.luck || 0) / 100, netUp = p => 1 + Math.min(30, p.stat?.net || 0) / 100;

/* ---------- 공통 화면 ---------- */
const head = (icon, title, sub = '') => `<div class="act-head"><span class="act-ic">${icon}</span><div><h2>${esc(title)}</h2>${sub ? `<div class="muted">${sub}</div>` : ''}</div></div>`;
const cost = n => `<span class="ap-cost">⚡${n}</span>`;
function result(ctx, icon, title, text, again) {
  const b = ctx.sheet(`<div class="act-result"><span class="act-big">${icon}</span><h2>${esc(title)}</h2><p>${text}</p>
    <div class="row" style="justify-content:center">${again ? '<button class="btn ghost" data-again>한 번 더</button>' : ''}<button class="btn primary" data-ok>확인</button></div></div>`);
  b.querySelector('[data-ok]').onclick = ctx.closeSheet;
  if (again) b.querySelector('[data-again]').onclick = again;
}
// 문제 하나에 보기 여러 개. 고른 번호를 돌려줌
function choices(ctx, icon, title, text, opts, cb, sub = '') {
  const b = ctx.sheet(`${head(icon, title, sub)}<p class="act-text">${text}</p><div class="act-opts">${opts.map((o, i) => `<button class="btn ghost wide" data-o="${i}">${esc(o)}</button>`).join('')}</div>`);
  b.querySelectorAll('[data-o]').forEach(el => el.onclick = () => cb(+el.dataset.o));
}

// 가구 그림으로 꾸민 건물 안
function room(ctx, { title, sub, wall, floor, props = [], spots, bar }) {
  return scene(ctx, {
    title, sub, spots, bar,
    paint(g, W, H) {
      const fy = Math.round(H * .4), k = Math.min(W / 390, 1.4);
      g.fillStyle = '#e9e1d4'; g.fillRect(0, 0, W, H);
      fillTile(g, wall, 0, 0, W, fy, fy / 48); fillTile(g, floor, 0, fy, W, H - fy, 2 * k);
      g.fillStyle = '#00000022'; g.fillRect(0, fy - 1, W, 4);
      props.forEach(([sp, x, y, s = 1]) => drawSpr(g, sp, W * x / 100, H * y / 100, k * s));
    },
    actors: [{ av: normalize(ctx.profile().avatar), x: 50, y: 92, me: true, sc: 1.1 }],
  });
}
const sp = (label, x, y, w, h, go, keep = true) => ({ label, x, y, w, h, go, keep });

/* ---------- 알바 ---------- */
export const isNight = (h = new Date().getHours()) => h >= 22 || h < 6;
const JOBS = {
  library: { icon: '📚', name: '도서관 근로', text: '책을 번호 순서대로 꽂아 주세요. 1번부터 차례로 누르면 돼요.' },
  cafe: { icon: '☕', name: '카페 알바', text: '손님 주문을 외웠다가 그대로 골라 주세요.' },
  store: { icon: '🏪', name: '편의점 알바', text: '손님이 고른 물건 값을 더해 주세요.' },
};
export function partTime(ctx, place, night = false) {
  const J = JOBS[place], b = ctx.sheet(`${head(night ? '🌃' : J.icon, night ? '야간 알바' : J.name, night ? '밤 10시~아침 6시 · 1.5배' : '잘할수록 많이 받아요')}
    <p class="act-text">${J.text}</p><p class="muted">300~900코인 · 인맥이 높으면 조금 더 받아요</p><button class="btn primary wide" data-go>시작하기 ${cost(2)}</button>`);
  b.querySelector('[data-go]').onclick = async () => {
    if (!await ctx.act({ ap: -2 })) return;
    const done = async q => { // q: 0~1 솜씨
      const p = ctx.profile(), pay = Math.round((300 + q * 600) * (night ? 1.5 : 1) * netUp(p) / 10) * 10;
      await ctx.act({ coins: pay, inc: { 'cnt.work': 1, ...(night ? { 'cnt.night': 1 } : {}) }, day: 'work' });
      result(ctx, '💰', `알바비 +${won(pay)}코인`, q > .9 ? '사장님이 엄지를 들어 보였어요!' : q > .4 ? '수고했어요. 무난하게 잘했어요.' : '실수가 조금 있었지만 괜찮아요.', () => partTime(ctx, place, night));
    };
    ({ library: jobBooks, cafe: jobOrder, store: jobSum })[place](ctx, done);
  };
}
function jobBooks(ctx, done) {
  const N = 12, nums = shuffle([...Array(N)].map((_, i) => i + 1)); let next = 1, miss = 0; const t0 = Date.now();
  const b = ctx.sheet(`${head('📚', '책 꽂기', '1번부터 순서대로')}<div class="job-grid">${nums.map(x => `<button data-n="${x}" style="--h:${x * 29}">${x}</button>`).join('')}</div>`);
  b.querySelectorAll('[data-n]').forEach(el => el.onclick = () => {
    if (+el.dataset.n !== next) { miss++; el.classList.add('no'); setTimeout(() => el.classList.remove('no'), 250); return; }
    el.disabled = true; if (++next > N) done(Math.max(0, Math.min(1, 1.5 - (Date.now() - t0) / 20000 - miss * .1)));
  });
}
function jobOrder(ctx, done) {
  const MENU = ['☕ 아메리카노', '🥛 라떼', '🍵 녹차', '🧃 주스', '🍰 케이크', '🥐 크루아상', '🍪 쿠키', '🧋 밀크티'], order = shuffle(MENU).slice(0, 4);
  const b = ctx.sheet(`${head('☕', '주문이요!', '3초 뒤에 사라져요')}<p class="act-text">${order.join('<br>')}</p>`);
  setTimeout(() => {
    if (!b.isConnected || !b.querySelector('.act-text')) return;
    const sel = new Set();
    const b2 = ctx.sheet(`${head('☕', '뭐였더라?', '4개를 골라 주세요')}<div class="job-grid two">${MENU.map((m, i) => `<button data-m="${i}">${m}</button>`).join('')}</div><button class="btn primary wide" data-ok style="margin-top:12px">내드리기</button>`);
    b2.querySelectorAll('[data-m]').forEach(el => el.onclick = () => { const i = +el.dataset.m; sel.has(i) ? sel.delete(i) : sel.size < 4 && sel.add(i); el.classList.toggle('on', sel.has(i)); });
    b2.querySelector('[data-ok]').onclick = () => { if (sel.size < 4) return ctx.toast('4개를 골라 주세요'); done([...sel].filter(i => order.includes(MENU[i])).length / 4); };
  }, 3000);
}
function jobSum(ctx, done) {
  const G = [['🍙 삼각김밥', 1200], ['🍜 컵라면', 1500], ['🥤 콜라', 2000], ['🍫 초콜릿', 1300], ['🍦 아이스크림', 1800], ['🥚 구운 달걀', 2200]];
  let round = 0, ok = 0;
  const next = () => {
    if (round === 3) return done(ok / 3); round++;
    const items = shuffle(G).slice(0, 3), sum = items.reduce((s, x) => s + x[1], 0), opts = shuffle([sum, sum + 200, sum - 300, sum + 500]);
    choices(ctx, '🧾', `계산 ${round} / 3`, items.map(x => `${x[0]} ${won(x[1])}원`).join('<br>'), opts.map(x => `${won(x)}원`), i => { if (opts[i] === sum) ok++; else ctx.toast(`정답은 ${won(sum)}원이었어요`); next(); });
  };
  next();
}
function dice(ctx) {
  choices(ctx, '🎲', '주사위 알바', '주사위를 굴려 상대보다 높으면 이겨요. 운이 높으면 상금이 올라가요.', ['굴리기 (행동력 1)'], async () => {
    if (!await ctx.act({ ap: -1 })) return;
    const a = 1 + (Math.random() * 6 | 0), c = 1 + (Math.random() * 6 | 0), pay = Math.round((a > c ? 500 : a === c ? 250 : 100) * luckUp(ctx.profile()) / 10) * 10;
    await ctx.act({ coins: pay, inc: { 'cnt.work': 1 }, day: 'work' });
    result(ctx, '🎲', a > c ? '이겼어요!' : a === c ? '비겼어요' : '졌어요', `나 <b>${a}</b> : <b>${c}</b> 상대<br>+${won(pay)}코인`, () => dice(ctx));
  });
}
function rps(ctx) {
  const H = ['✌️ 가위', '✊ 바위', '🖐️ 보'];
  choices(ctx, '✊', '가위바위보 알바', '이기면 500코인, 비기면 250코인, 져도 100코인. 한 판에 행동력 1이 들어요.', H, async i => {
    if (!await ctx.act({ ap: -1 })) return;
    const c = Math.random() * 3 | 0, r = (i - c + 3) % 3, pay = Math.round([250, 500, 100][r] * luckUp(ctx.profile()) / 10) * 10;
    await ctx.act({ coins: pay, inc: { 'cnt.work': 1 }, day: 'work' });
    result(ctx, H[c].split(' ')[0], ['비겼어요', '이겼어요!', '졌어요'][r], `나 ${H[i]} : ${H[c]} 상대<br>+${won(pay)}코인`, () => rps(ctx));
  });
}

/* ---------- 게이지 맞추기 (실험·헬스) ---------- */
function gauge(ctx, icon, title, sub, rounds, cb) {
  let r = 0, total = 0, raf;
  const b = ctx.sheet(`${head(icon, title, sub)}<div class="gauge"><i class="zone"></i><i class="pin2"></i></div><p class="muted" data-info style="text-align:center">1 / ${rounds}</p><button class="btn primary wide" data-stop>지금!</button>`);
  const pin = b.querySelector('.pin2'), zone = b.querySelector('.zone'); let mid = 50, t0 = performance.now(), pos = 0;
  const set = () => { mid = 25 + Math.random() * 50; zone.style.left = mid - 9 + '%'; t0 = performance.now(); };
  const loop = now => { if (!pin.isConnected) return; pos = 50 - 50 * Math.cos((now - t0) / (620 - r * 90)); pin.style.left = pos + '%'; raf = requestAnimationFrame(loop); };
  set(); raf = requestAnimationFrame(loop);
  b.querySelector('[data-stop]').onclick = () => {
    const good = Math.abs(pos - mid) <= 10; total += good ? 1 : 0; ctx.toast(good ? '딱 좋아요!' : '아슬아슬하게 빗나갔어요');
    if (++r >= rounds) { cancelAnimationFrame(raf); cb(total / rounds); return; }
    b.querySelector('[data-info]').textContent = `${r + 1} / ${rounds}`; set();
  };
}

/* ---------- 도서관 · 카페 · 편의점 ---------- */
function study(ctx, icon, title, text, back) {
  const p = ctx.profile(), coffee = (p.inventory?.double || 0) > 0;
  const b = ctx.sheet(`${head(icon, title, `지금 지식 ${p.stat?.know || 0} · 오늘 ${dayN(p, 'study')}번`)}<p class="act-text">${text}</p><p class="muted">지식 5마다 시험 시간이 1초씩 늘어나요 (최대 10초)</p>
    <button class="btn primary wide" data-s="1">공부하기 · 지식 +1 ${cost(1)}</button>${coffee ? `<button class="btn ghost wide" data-s="2" style="margin-top:8px">☕ 음료 한 잔 쓰고 집중하기 · 지식 +3 ${cost(1)}</button>` : ''}`);
  b.querySelectorAll('[data-s]').forEach(el => el.onclick = async () => {
    el.disabled = true; const cup = el.dataset.s === '2', k = cup ? 3 : 1;
    if (!await ctx.act({ ap: -1, inc: { 'stat.know': k, ...(cup ? { 'inventory.double': -1 } : {}) }, day: 'study' })) { el.disabled = false; return; }
    result(ctx, '✏️', `지식 +${k}`, pick(['집중이 잘 됐어요.', '형광펜이 반이나 줄었어요.', '이해될 듯 말 듯한 그 부분을 넘겼어요.', '옆자리 친구가 간식을 나눠 줬어요.']), () => study(ctx, icon, title, text, back));
  });
}
export function openLibraryPlace(ctx) {
  openLibrary(ctx, [
    sp('스터디', 64, 72, 30, 8, () => study(ctx, '📖', '스터디', '조용한 자리에서 한 시간 공부해요.')),
    sp('교내 근로', 70, 58, 26, 8, () => partTime(ctx, 'library')),
  ]);
}
export function cafeSpots(ctx) {
  return [
    sp('카공하기', 4, 62, 34, 10, () => study(ctx, '💻', '카공', '창가 자리에 노트북을 펴고 공부해요.')),
    sp('알바', 58, 34, 32, 10, () => partTime(ctx, 'cafe')),
    sp('과팅', 6, 82, 28, 8, () => openDates(ctx, () => openCafe(ctx)), false),
  ];
}
export function openStore(ctx) {
  room(ctx, {
    title: '편의점', sub: '24시간 열려 있어요', wall: 'wall3', floor: 'floor3',
    props: [['shelf1', 16, 42, 1.1], ['shelf6', 36, 42, 1.1], ['shelf11', 84, 42, 1.1], ['desk3', 60, 58, 1.2], ['prop28', 90, 66, 1], ['table16', 30, 78, 1]],
    spots: [
      sp('음식 사기', 8, 24, 42, 18, () => ctx.shop('store')),
      sp('알바', 46, 48, 30, 12, () => partTime(ctx, 'store')),
      sp(isNight() ? '야간 알바' : '야간 알바 (밤 10시~)', 10, 68, 46, 10, () => isNight() ? partTime(ctx, 'store', true) : ctx.toast('야간 알바는 밤 10시부터 아침 6시까지예요')),
    ],
  });
}

/* ---------- 단과대: 강의실 · 과제실 (공대는 실험실 · 코딩실 · 캡스톤도) ---------- */
const COLLEGE_ROOM = { // 벽, 바닥
  hum: ['wall3', 'floor3'], eng: ['wall12', 'floor5'], pe: ['wall5', 'floor5'], art: ['wall8', 'floor3'], mus: ['wall10', 'floor3'],
};
// 자기 단과대 건물에만 들어갈 수 있음
export const collegeLocked = (p, id) => COLLEGES.some(c => c.id === id) && p?.major !== id;
export function openCollege(ctx, id) {
  const col = COLLEGES.find(c => c.id === id), back = () => openCollege(ctx, id), [wall, floor] = COLLEGE_ROOM[id];
  if (collegeLocked(ctx.profile(), id)) return ctx.toast(`${col.name} 학생만 들어갈 수 있어요.`);
  room(ctx, {
    title: col.name, sub: '우리 단과대예요', wall, floor,
    props: [['shelf12', 14, 42, 1.1], ['shelf13', 34, 42, 1.1], ['desk1', 66, 46, 1.3], ['desk2', 86, 46, 1.3], ['table17', 32, 68, 1.1], ['desk11', 76, 74, 1.1], ['prop28', 92, 88, .9]],
    spots: [
      sp('강의실', 6, 24, 38, 12, () => ctx.openClassroom(), false), sp('과제실', 56, 24, 38, 12, () => ctx.openHomework(), false),
      ...(id === 'eng' ? [
        sp('실험실', 8, 56, 42, 13, () => lab(ctx)),
        sp('코딩실', 54, 46, 42, 13, () => { ctx.quiz2({ subject: 'code', title: '코딩 연습', back }); }, false),
        sp('캡스톤', 58, 66, 36, 13, () => capstone(ctx)),
      ] : []),
    ],
  });
}
function lab(ctx) {
  choices(ctx, '🧪', '실험실', '바늘이 초록 구간에 왔을 때 불을 꺼요. 세 번 모두 맞히면 가끔 특이한 것이 나와요.', ['실험 시작 (행동력 1)'], async () => {
    if (!await ctx.act({ ap: -1 })) return;
    gauge(ctx, '🧪', '온도 맞추기', '초록 구간에서 멈추기', 3, async q => {
      const relic = q === 1 && Math.random() < .25 * luckUp(ctx.profile()) ? newRelic(ctx) : null, pay = Math.round(q * 3) * 100;
      await ctx.act({ coins: pay, inc: { 'stat.know': 1, 'cnt.lab': 1 }, set: relic ? { [`relics.${relic.id}`]: true } : {}, day: 'study' });
      result(ctx, relic ? relic.icon : q > .5 ? '⚗️' : '💨', relic ? `유물 발견! ${relic.name}` : q > .5 ? '실험 성공!' : '펑! 실험 실패', `지식 +1 · +${pay}코인${relic ? '<br>박물관에 기증할 수 있어요.' : ''}`, () => lab(ctx));
    });
  });
}
const CAP = ['주제 정하기', '자료 조사', '설계', '제작', '발표'];
function capstone(ctx) {
  const p = ctx.profile(), n = p.cnt?.cap || 0, did = dayN(p, 'cap');
  const b = ctx.sheet(`${head('🤖', '캡스톤 디자인', '하루에 한 단계씩, 5단계를 끝내면 3,000코인')}
    <ol class="steps">${CAP.map((c, i) => `<li class="${i < n ? 'done' : i === n ? 'now' : ''}">${c}</li>`).join('')}</ol>
    ${n >= 5 ? '<p class="act-text">완성했어요! 발표장에 박수가 가득했어요.</p>' : `<button class="btn primary wide" data-go ${did ? 'disabled' : ''}>${did ? '오늘은 여기까지. 내일 이어서 해요' : `${CAP[n]} ${cost(3)}`}</button>`}`);
  const go = b.querySelector('[data-go]');
  if (go) go.onclick = async () => {
    go.disabled = true;
    if (!await ctx.act({ ap: -3, coins: n === 4 ? 3000 : 0, inc: { 'cnt.cap': 1, 'stat.know': 1 }, day: 'cap' })) { go.disabled = false; return; }
    result(ctx, n === 4 ? '🏆' : '🔧', n === 4 ? '캡스톤 완성! +3,000코인' : `${CAP[n]} 끝!`, n === 4 ? '밤을 새운 보람이 있어요.' : `다음 단계는 ${CAP[n + 1]}이에요.`);
  };
}

/* ---------- 학생회관 ---------- */
const CLUBS = [['밴드부', '🎸'], ['농구부', '🏀'], ['사진부', '📷'], ['연극부', '🎭'], ['요리부', '🍳'], ['게임부', '🎮']];
const unionBar = (ctx, cur) => [['1층', openUnion], ['2층 취업센터', openCareer]].map(([label, go], i) => ({ label, on: cur === i, go: () => go(ctx) }));
export function openUnion(ctx) {
  room(ctx, {
    title: '학생회관 1층', sub: '동아리방과 오락실', bar: unionBar(ctx, 0), wall: 'wall20', floor: 'floor8',
    props: [['shelf14', 14, 42, 1.1], ['frame5', 50, 20, 1.2], ['shelf15', 86, 42, 1.1], ['sofa1', 26, 62, 1.1], ['table18', 26, 70, 1.1], ['prop8', 74, 60, 1.2], ['prop17', 90, 60, 1.2]],
    spots: [
      sp('동아리방', 6, 50, 42, 14, () => club(ctx)),
      sp('오락실', 56, 48, 40, 13, () => arcadeMenu(ctx, () => openUnion(ctx)), false),
      sp('창고', 72, 26, 26, 12, () => storage(ctx)),
      sp('총학 선거', 30, 12, 40, 10, () => openElection(ctx, () => openUnion(ctx)), false),
      sp('주사위·가위바위보', 28, 74, 48, 8, () => choices(ctx, '🎲', '한 판 알바', '행동력 1로 한 판 겨뤄요. 져도 조금은 받아요.', ['🎲 주사위', '✊ 가위바위보'], i => i ? rps(ctx) : dice(ctx))),
    ],
  });
}
function club(ctx) {
  const p = ctx.profile(), mine = CLUBS.find(c => c[0] === p.club);
  if (!mine) return choices(ctx, '🎪', '동아리 고르기', '하나를 골라 들어가요. 나중에 바꿀 수 있어요.', CLUBS.map(c => `${c[1]} ${c[0]}`), async i => { if (await ctx.act({ set: { club: CLUBS[i][0] } })) club(ctx); });
  const mates = ctx.users().filter(u => u.club === mine[0] && u.uid !== ctx.me().uid).map(dn), did = dayN(p, 'club') >= 3;
  choices(ctx, mine[1], mine[0], mates.length ? `같은 동아리: ${esc(mates.join(', '))}` : '아직 나 혼자예요. 친구를 데려와 보세요!', [did ? '오늘 활동을 다 했어요' : '활동하기 · 인맥 +1 (행동력 1)', '동아리 바꾸기'], async i => {
    if (i === 1) { if (await ctx.act({ set: { club: '' } })) club(ctx); return; }
    if (did) return ctx.toast('동아리 활동은 하루 3번까지예요');
    if (await ctx.act({ ap: -1, inc: { 'stat.net': 1, 'cnt.club': 1 }, day: 'club' })) result(ctx, mine[1], '인맥 +1', pick(['뒤풀이에서 새 친구를 사귀었어요.', '다 같이 연습하고 떡볶이를 먹었어요.', '선배가 족보를 살짝 보여 줬어요.', '단체 사진을 찍었어요.']), () => club(ctx));
  }, `인맥 ${p.stat?.net || 0}`);
}
// 창고(가방): 음식 먹기, 유물·트로피 보기
export function storage(ctx) {
  const p = ctx.profile(), foods = ITEMS.filter(i => i.ap && !i.same && p.inventory?.[i.id] > 0), haves = myTreasures(p), ate = dayN(p, 'eat');
  const b = ctx.sheet(`${head('🎒', '창고', `음식은 하루 5번까지 먹어요 (오늘 ${ate}번)`)}
    ${foods.length ? `<ul class="list">${foods.map(i => `<li><span>${i.icon} ${i.name} ${p.inventory[i.id]}개</span><span class="row" style="gap:6px;flex-wrap:nowrap">${i.id === 'hint' ? `<button class="btn ghost small" data-bite>한 입만${p.bite ? ` (${p.bite}/5)` : ''}</button>` : ''}<button class="btn primary small" data-eat="${i.id}">먹기 ⚡+${i.ap}</button></span></li>`).join('')}</ul>` : '<p class="muted">음식이 없어요. 편의점에서 살 수 있어요.</p>'}
    <h3 class="sheet-h">유물·트로피</h3>${haves.length ? `<div class="treasures">${haves.map(t => `<span>${t.icon}<small>${esc(t.name)}</small></span>`).join('')}</div>` : '<p class="muted">발전과제를 달성하면 트로피가 생겨요.</p>'}`);
  b.querySelectorAll('[data-eat]').forEach(el => el.onclick = async () => {
    const it = ITEMS.find(i => i.id === el.dataset.eat);
    if (ate >= 5) return ctx.toast('배가 너무 불러요. 내일 또 먹어요');
    el.disabled = true;
    if (await ctx.act({ ap: it.ap, inc: { [`inventory.${it.id}`]: -1 }, day: 'eat' })) ctx.toast(`${it.name}을(를) 먹었어요. 행동력 +${it.ap}`);
    storage(ctx);
  });
  const bite = b.querySelector('[data-bite]');
  if (bite) bite.onclick = async () => {
    bite.disabled = true; const n = (p.bite || 0) + 1;
    if (n < 5) { await ctx.act({ set: { bite: n } }); ctx.toast(['', '한 입… 아껴 먹어야지', '두 입… 김이 바삭해요', '세 입… 아직 남았어요', '네 입… 마지막 한 입!'][n]); }
    else {
      if (ate >= 5) return ctx.toast('배가 너무 불러요. 내일 또 먹어요');
      await ctx.act({ ap: 2, set: { bite: 0 }, inc: { 'inventory.hint': -1 }, day: 'eat' });
      if (await ctx.giveTitle('t_bite')) return;
    }
    storage(ctx);
  };
}

/* ---------- 대강당 ---------- */
export function openAud(ctx) {
  room(ctx, {
    title: '대강당', sub: '특강과 캠퍼스 이야기', wall: 'wall30', floor: 'floor12',
    props: [['lamp3', 50, 12, 1.6], ['frame9', 24, 24, 1.3], ['frame10', 76, 24, 1.3], ['desk3', 50, 46, 1.2], ['rug7', 50, 60, 1], ['chair1', 24, 72, 1.3], ['chair1', 40, 72, 1.3], ['chair1', 60, 72, 1.3], ['chair1', 76, 72, 1.3]],
    spots: [
      sp('특강 듣기', 28, 32, 44, 14, () => special(ctx)),
      sp('캠퍼스 이야기', 24, 60, 52, 12, () => openStories(ctx, () => openAud(ctx)), false),
    ],
  });
}
const TALKS = [['실패해도 괜찮은 이유', '무대에서 넘어졌던 이야기로 모두를 웃겼어요.'], ['돈 관리의 기초', '커피 한 잔을 아끼면 한 달에 얼마인지 계산했어요.'], ['잠의 과학', '강연 도중 세 명이 잠들었고, 강사는 흐뭇해했어요.'], ['말 잘하는 법', '옆자리 사람과 1분 자기소개를 했어요.'], ['고양이는 왜 상자를 좋아할까', '질문이 40분이나 이어졌어요.'], ['우주에서 보낸 하루', '우주 식량 시식이 있었어요. 맛은 비밀이에요.'], ['망한 발표 살리기', '정적을 견디는 방법을 배웠어요.']];
function special(ctx) {
  const t = TALKS[hash(today()) % TALKS.length], did = dayN(ctx.profile(), 'talk');
  choices(ctx, '🎤', '오늘의 특강', `<b>「${t[0]}」</b>`, [did ? '오늘은 이미 들었어요' : '듣기 · 지식 +2 (행동력 1)'], async () => {
    if (did) return ctx.toast('특강은 매일 바뀌어요. 내일 또 오세요');
    if (await ctx.act({ ap: -1, inc: { 'stat.know': 2 }, day: 'talk' })) result(ctx, '👏', '지식 +2', t[1]);
  });
}

/* ---------- 체육관 · 보건실 ---------- */
export function openGym(ctx) {
  room(ctx, {
    title: '체육관', sub: '헬스 5번마다 최대 행동력 +1', wall: 'wall8', floor: 'floor2',
    props: [['window3', 26, 26, 1.3], ['window3', 74, 26, 1.3], ['rug5', 50, 64, 2], ['shelf8', 18, 44, 1], ['prop12', 88, 44, 1.2]],
    spots: [sp('헬스하기', 28, 48, 44, 18, () => workout(ctx))],
  });
}
function workout(ctx) {
  const n = ctx.profile().cnt?.gym || 0;
  choices(ctx, '🏋️', '헬스', `지금까지 ${n}번 했어요. ${n >= 25 ? '더 늘어날 행동력이 없을 만큼 튼튼해요.' : `${5 - n % 5}번 더 하면 최대 행동력이 1 늘어요.`}`, ['운동하기 (행동력 1)'], async () => {
    if (!await ctx.act({ ap: -1 })) return;
    gauge(ctx, '🏋️', '하나, 둘!', '초록 구간에서 들어 올리기', 3, async q => {
      if (q === 0) return result(ctx, '😵', '자세가 무너졌어요', '한 번은 성공해야 운동한 걸로 쳐요.', () => workout(ctx));
      await ctx.act({ inc: { 'cnt.gym': 1 }, day: 'gym' });
      result(ctx, '💪', '운동 완료!', (n + 1) % 5 === 0 && n < 25 ? '<b>최대 행동력이 1 늘었어요!</b>' : '조금 더 튼튼해졌어요.', () => workout(ctx));
    });
  });
}
// 쉬기: key마다 쉬는 시간(시간)과 회복량
const left = ms => { const m = Math.ceil(ms / 60e3); return m >= 60 ? `${m / 60 | 0}시간 ${m % 60}분` : `${m}분`; };
function restAct(ctx, key, hours, ap, icon, title, text) {
  const wait = (ctx.profile()[key] || 0) + hours * 36e5 - Date.now();
  choices(ctx, icon, title, text, [wait > 0 ? `${left(wait)} 뒤에 다시 할 수 있어요` : `행동력 +${ap}`], async () => {
    if (wait > 0) return ctx.toast('아직 쌩쌩해요. 조금 있다가 다시 와요');
    if (await ctx.act({ ap, set: { [key]: Date.now() } })) result(ctx, icon, `행동력 +${ap}`, '몸이 가벼워졌어요.');
  });
}
export const nap = ctx => restAct(ctx, 'napAt', 4, 4, '😴', '낮잠', '내 침대에서 잠깐 눈을 붙여요. 4시간마다 한 번 잘 수 있어요.');
export function openClinic(ctx) {
  room(ctx, {
    title: '보건실', sub: '아프면 쉬어 가요', wall: 'wall1', floor: 'floor1',
    props: [['window2', 50, 26, 1.3], ['shelf6', 88, 42, 1], ['bed9', 24, 66, 1.2], ['bed9', 60, 66, 1.2], ['prop28', 90, 72, 1]],
    spots: [sp('침대에 눕기', 10, 48, 66, 16, () => restAct(ctx, 'clinicAt', 3, 3, '🩹', '보건실 침대', '하얀 커튼을 치고 누워요. 3시간마다 한 번 누울 수 있어요.'))],
  });
}
export function laundry(ctx) {
  const at = ctx.profile().washAt || 0, end = at + 30 * 60e3 - Date.now();
  if (!at) return choices(ctx, '🧺', '빨래방', '세탁기를 돌리면 30분 뒤에 찾을 수 있어요. 깨끗한 옷은 운을 불러와요.', ['빨래 돌리기 (행동력 1)'], async () => { if (await ctx.act({ ap: -1, set: { washAt: Date.now() } })) result(ctx, '🌀', '윙윙 돌아가는 중', '30분 뒤에 찾으러 오세요.'); });
  choices(ctx, '🧺', '빨래방', end > 0 ? '아직 돌아가고 있어요.' : '다 됐어요! 뽀송뽀송해요.', [end > 0 ? `${left(end)} 남았어요` : '빨래 찾기 · 운 +1'], async () => {
    if (end > 0) return ctx.toast('조금만 더 기다려 주세요');
    const coin = Math.random() < .3 ? 300 : 0;
    if (await ctx.act({ coins: coin, set: { washAt: 0 }, inc: { 'stat.luck': 1 } })) result(ctx, '👕', '운 +1', coin ? '주머니에서 300코인이 나왔어요!' : '섬유 유연제 향이 나요.');
  });
}

/* ---------- 취업센터 (학생회관 2층) ---------- */
const INTERVIEW = [
  ['자기소개를 해 주세요.', ['맡았던 일과 배운 점을 1분으로 말한다', '태어난 날부터 차례로 말한다', '이력서에 다 있다고 말한다'], 0],
  ['가장 힘들었던 경험은?', ['힘든 적이 없다고 한다', '어떻게 풀었는지까지 함께 말한다', '남 탓을 한다'], 1],
  ['모르는 질문이 나왔다.', ['아는 척 길게 말한다', '모른다고 말하고, 아는 부분까지 답한다', '조용히 웃는다'], 1],
  ['우리 회사에 지원한 이유는?', ['집에서 가까워서', '회사가 하는 일과 내 경험을 이어 말한다', '아무 데나 넣어서'], 1],
  ['팀원과 의견이 다르면?', ['무조건 따른다', '끝까지 우긴다', '이유를 듣고 함께 기준을 정한다'], 2],
  ['단점을 말해 보세요.', ['완벽해서 없다고 한다', '고치려고 하고 있는 노력까지 말한다', '단점 열 개를 나열한다'], 1],
  ['마지막으로 하고 싶은 말은?', ['준비한 질문을 하나 한다', '언제 끝나는지 묻는다', '바로 일어난다'], 0],
];
function openCareer(ctx) {
  room(ctx, {
    title: '학생회관 2층', sub: '취업센터', bar: unionBar(ctx, 1), wall: 'wall25', floor: 'floor10',
    props: [['shelf16', 14, 42, 1.1], ['shelf17', 86, 42, 1.1], ['desk3', 50, 50, 1.3], ['chair11', 28, 70, 1.2], ['chair12', 72, 70, 1.2], ['prop28', 92, 84, 1]],
    spots: [sp('모의·실전 면접', 26, 36, 48, 14, () => interview(ctx)), sp('인턴', 8, 60, 34, 12, () => intern(ctx)), sp('논문 상담', 58, 60, 34, 12, () => consult(ctx))],
  });
}
function interview(ctx) {
  const p = ctx.profile(), pr = progress(p, 4), real = pr.sem >= 7 || pr.finished;
  if (p.interview) return result(ctx, '🤝', '이미 면접에 합격했어요', '졸업 요건 하나를 채웠어요.');
  choices(ctx, '👔', real ? '실전 면접' : '모의 면접', real ? '5문제 중 4개 이상 잘 답하면 합격이에요. 졸업 요건이에요.' : '4학년이 되면 실전 면접을 봐요. 지금은 연습이에요.', ['들어가기 (행동력 2)'], async () => {
    if (!await ctx.act({ ap: -2 })) return;
    const qs = shuffle(INTERVIEW).slice(0, 5); let i = 0, ok = 0;
    const next = () => {
      if (i === 5) return end();
      const [q, opts, a] = qs[i++], order = shuffle(opts.map((_, k) => k));
      choices(ctx, '👔', `질문 ${i} / 5`, esc(q), order.map(k => opts[k]), k => { if (order[k] === a) ok++; next(); });
    };
    const end = async () => {
      const pass = ok >= 4;
      await ctx.act({ coins: pass ? 1000 : 0, inc: { 'stat.net': 1 }, set: pass && real ? { interview: true } : {} });
      result(ctx, pass ? '🎉' : '😅', pass ? (real ? '합격!' : '연습 만점에 가까워요!') : `${ok}개 맞았어요`, pass ? '+1,000코인 · 인맥 +1' : '4개 이상이면 통과예요. 인맥 +1', pass ? null : () => interview(ctx));
    };
    next();
  });
}
function intern(ctx) {
  const p = ctx.profile(), pr = progress(p, 4), did = dayN(p, 'intern');
  if (pr.year < 3) return result(ctx, '💼', '3학년부터 할 수 있어요', '학년을 올리고 다시 오세요.');
  choices(ctx, '💼', '인턴', '하루에 한 번 출근해요.', [did ? '오늘은 이미 다녀왔어요' : '출근하기 · +2,500코인 (행동력 4)'], async () => {
    if (did) return ctx.toast('내일 또 출근해요');
    if (await ctx.act({ ap: -4, coins: 2500, inc: { 'cnt.intern': 1, 'stat.net': 1 }, day: 'intern' })) result(ctx, '💼', '+2,500코인 · 인맥 +1', pick(['복사기와 친해졌어요.', '회의록을 완벽하게 썼어요.', '팀장님이 점심을 사 주셨어요.']));
  });
}
const TOPICS = ['내가 가장 좋아하는 것이 사람들에게 주는 영향', '한국대학교 학생들의 하루', '기숙사 룸메이트와 잘 지내는 법', '삼각김밥으로 본 편의점의 역사', '캠퍼스 괴담은 왜 생기는가', '내 캐릭터의 인생 이야기'];
function consult(ctx) {
  const did = dayN(ctx.profile(), 'consult');
  choices(ctx, '📝', '논문 상담', '논문은 본관에서 쓰고 저장해요. 공백 포함 5,000자를 넘기면 7학기부터 제출할 수 있어요.', [did ? '오늘 상담은 끝났어요' : '주제 추천받기 · 지식 +1 (행동력 1)'], async () => {
    if (did) return ctx.toast('상담은 하루 한 번이에요');
    if (await ctx.act({ ap: -1, inc: { 'stat.know': 1 }, day: 'consult' })) result(ctx, '💡', '이런 주제는 어때요?', `<b>「${pick(TOPICS)}」</b><br>서론 1,000자, 본론 3,000자, 결론 1,000자로 나누면 쉬워요.`);
  });
}

/* ---------- 운동장 ---------- */
export function openGround(ctx) {
  const back = () => openGround(ctx);
  let laps = 0, busy = false;
  const me = { av: normalize(ctx.profile().avatar), x: 50, y: 62, me: true, frame: 0, sc: 1.1 };
  const sc = scene(ctx, {
    title: '운동장', sub: '마음껏 뛰어 보세요',
    paint(g, W, H) {
      g.fillStyle = '#9fd0f2'; g.fillRect(0, 0, W, H * .2); g.fillStyle = '#5f9a4c'; g.fillRect(0, H * .17, W, H * .83);
      const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(W / 2, H * .55, W * .47 * r, H * .27 * r, 0, 0, 7); g.fill(); };
      ring(1, '#c8694a'); ring(.93, '#d67c5c'); ring(.86, '#c8694a'); ring(.76, '#7cba5e');
      g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; g.beginPath(); g.ellipse(W / 2, H * .55, W * .47 * .93, H * .27 * .93, 0, 0, 7); g.stroke();
      g.beginPath(); g.arc(W / 2, H * .55, W * .1, 0, 7); g.stroke();
    },
    tick(dt) {
      if (!busy) return;
      me.a += dt * 4.2; me.ft = (me.ft || 0) + dt; if (me.ft > .12) { me.ft = 0; me.frame ^= 1; }
      me.x = 50 + 42 * Math.sin(me.a); me.y = 55 + 24.5 * Math.cos(me.a); me.flip = Math.cos(me.a) < 0;
      if (me.a >= Math.PI * 2) { busy = false; me.x = 50; me.y = 62; me.frame = 0; laps++; lap(); }
    },
    spots: [
      sp('한 바퀴 돌기', 28, 46, 44, 9, () => { if (!busy) { busy = true; me.a = 0; } }),
      sp('친구 대전', 6, 32, 38, 8, () => openDuels(ctx, back), false),
      sp('게임하기', 6, 22, 38, 8, () => arcadeMenu(ctx, back), false),
      sp('잔디밭 가기', 56, 22, 38, 8, () => ctx.field(), false),
      sp('공연', 32, 86, 36, 7, () => openStage(ctx, back), false),
    ],
    actors: [me],
  });
  async function lap() { ctx.toast(laps < 10 ? `${laps}바퀴째!` : `${laps}바퀴… 어지러워요`); if (laps === 10) await ctx.giveTitle('t_sushi'); }
  return sc;
}

/* ---------- 박물관 ---------- */
const RELICS = [['r1', '금이 간 옛 교표', '🎖️'], ['r2', '첫 졸업생의 만년필', '🖋️'], ['r3', '멈춘 회중시계', '⏱️'], ['r4', '이름 없는 열쇠', '🗝️'], ['r5', '빛바랜 입학 사진', '🖼️'], ['r6', '1-3반 출석부', '📕'], ['r7', '깨지지 않는 구슬', '🔮'], ['r8', '개교 기념 종', '🔔']].map(([id, name, icon]) => ({ id, name, icon }));
const treasure = id => RELICS.find(r => r.id === id) || (a => a && { id, name: `${a.name} 트로피`, icon: a.icon })(ACHS.find(a => a.id === id));
export const myTreasures = p => [...Object.keys(p.relics || {}), ...Object.keys(p.ach || {})].filter(id => !p.gave?.[id]).map(treasure).filter(Boolean);
const gaveN = u => Object.keys(u?.gave || {}).length;
export const giveCount = gaveN;
export const topGiver = users => users.reduce((b, u) => gaveN(u) > gaveN(b) ? u : b, null)?.uid || null;
function newRelic(ctx) { const p = ctx.profile(), rest = RELICS.filter(r => !p.relics?.[r.id]); return rest.length ? pick(rest) : null; }
export const fundTotal = users => users.reduce((s, u) => s + (u.fund || 0), 0);
export const museumGoal = s => s.museumGoal || 100000;
// 박물관 모금함: 목표를 채우면 박물관이 열림
function fundSheet(ctx) {
  const open = fundTotal(ctx.users()) >= museumGoal(ctx.settings());
  const b = ctx.sheet(`${head('🏺', '박물관 모금함', open ? '박물관 살림에 보태져요' : '아직 문을 열지 않았어요')}<div data-fbox>${fundHTML(ctx)}</div>`);
  bindFund(ctx, b, () => { if (!b.querySelector('[data-fbox]')) return; if (!open && fundTotal(ctx.users()) >= museumGoal(ctx.settings())) { ctx.closeSheet(); openMuseum(ctx); } else fundSheet(ctx); });
}
export function openMuseum(ctx) {
  if (fundTotal(ctx.users()) < museumGoal(ctx.settings())) return fundSheet(ctx);
  room(ctx, {
    title: '박물관', sub: `기증품 ${ctx.users().reduce((s, u) => s + gaveN(u), 0)}점`, wall: 'wall40', floor: 'floor20',
    props: [['frame4', 22, 24, 1.4], ['frame5', 50, 22, 1.4], ['frame7', 78, 24, 1.4], ['lamp3', 50, 10, 1.4], ['shelf8', 24, 60, 1.2], ['shelf8', 76, 60, 1.2], ['rug8', 50, 82, 1]],
    spots: [
      sp('전시 보기', 12, 48, 34, 13, () => {
        const list = ctx.users().filter(gaveN).sort((a, b) => gaveN(b) - gaveN(a));
        ctx.sheet(`${head('🖼️', '전시실', '친구들이 기증한 물건이에요')}${list.length ? list.map(u => `<h3 class="sheet-h">${u.uid === list[0].uid ? '🏛️ ' : ''}${esc(dn(u))} <small class="muted">${gaveN(u)}점</small></h3><div class="treasures">${Object.keys(u.gave).map(treasure).filter(Boolean).map(t => `<span>${t.icon}<small>${esc(t.name)}</small></span>`).join('')}</div>`).join('') : '<p class="muted">아직 기증품이 없어요. 첫 기증자가 되어 보세요!</p>'}`);
      }),
      sp('기증하기', 56, 48, 34, 13, () => donate(ctx)),
      sp('모금함', 34, 70, 32, 10, () => fundSheet(ctx)),
    ],
  });
}
function donate(ctx) {
  const list = myTreasures(ctx.profile());
  const b = ctx.sheet(`${head('🏺', '기증하기', '기증하면 돌려받을 수 없어요. 1위에게는 이름 옆에 🏛️가 붙어요')}${list.length ? `<ul class="list">${list.map(t => `<li><span>${t.icon} ${esc(t.name)}</span><button class="btn primary small" data-t="${t.id}">기증</button></li>`).join('')}</ul>` : '<p class="muted">지금은 기증할 물건이 없어요.</p>'}`);
  b.querySelectorAll('[data-t]').forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ set: { [`gave.${el.dataset.t}`]: true } })) ctx.toast('기증했어요. 고마워요!'); donate(ctx); });
}

/* ---------- 오늘의 미션, 모금함 ---------- */
const MISSIONS = [['work', '알바 1번 하기', 1], ['quiz', '퀴즈 1번 풀기', 1], ['lec', '강의 1번 듣기', 1], ['gym', '헬스 1번 하기', 1], ['study', '공부 2번 하기', 2], ['eat', '음식 1번 먹기', 1], ['game', '게임 2판 하기', 2], ['club', '동아리 활동 1번', 1], ['talk', '특강 듣기', 1]];
export const missionsToday = () => { const h = hash(today() + 'm'); return [0, 1, 2].map(i => MISSIONS[(h + i * 3 + (h >> 5) % 3) % 9]); };
export function missionHTML(p) {
  return `<ul class="list">${missionsToday().map(([k, t, n]) => { const c = Math.min(n, dayN(p, k)), got = dayN(p, 'm_' + k);
    return `<li><span>${t} <small class="muted">${c}/${n}</small></span>${got ? '<span class="tag">받음</span>' : `<button class="btn ${c >= n ? 'primary' : ''} small" data-ms="${k}" ${c >= n ? '' : 'disabled'}>500코인</button>`}</li>`; }).join('')}</ul>`;
}
function fundHTML(ctx) {
  const us = ctx.users(), total = fundTotal(us), goal = museumGoal(ctx.settings()), p = ctx.profile();
  return `<div class="bar"><i style="width:${Math.min(100, total / goal * 100)}%"></i></div><p class="muted" style="margin:6px 0 12px">${won(total)} / ${won(goal)}코인 ${total >= goal ? '· 박물관이 열렸어요!' : '모이면 박물관이 열려요'} · 내가 낸 돈 ${won(p.fund)}</p>
    <form class="row" data-fund style="flex-wrap:nowrap"><input class="input" type="number" inputmode="numeric" min="100" step="100" placeholder="낼 코인 (100부터)" style="flex:1"><button class="btn primary small">모금하기</button></form>
    ${p.role === 'admin' ? `<form class="row" data-goal style="flex-wrap:nowrap;margin-top:8px"><input class="input" type="number" min="1000" step="1000" value="${goal}" style="flex:1" aria-label="박물관 목표 금액"><button class="btn ghost small">목표 금액 바꾸기 (관리자)</button></form>` : ''}`;
}
export function bindMission(ctx, b, rerender) {
  b.querySelectorAll('[data-ms]').forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ coins: 500, day: 'm_' + el.dataset.ms })) ctx.toast('미션 보상 +500코인'); rerender(); });
}
function bindFund(ctx, b, rerender) {
  const f = b.querySelector('[data-fund]'), gl = b.querySelector('[data-goal]');
  if (f) f.onsubmit = async e => { e.preventDefault(); const n = Math.floor(+f.querySelector('input').value); if (!(n >= 100)) return ctx.toast('100코인부터 낼 수 있어요'); if (n > (ctx.profile().coins || 0)) return ctx.toast('코인이 모자라요'); if (await ctx.act({ coins: -n, inc: { fund: n } })) ctx.toast(`${won(n)}코인을 냈어요. 고마워요!`); setTimeout(rerender, 200); };
  if (gl) gl.onsubmit = async e => { e.preventDefault(); const n = Math.floor(+gl.querySelector('input').value); if (!(n >= 1000)) return ctx.toast('1,000코인 이상으로 정해 주세요'); try { await ctx.api.setSettings({ museumGoal: n }); ctx.toast('목표 금액을 바꿨어요'); } catch (x) { ctx.toast(x.message); } setTimeout(rerender, 200); };
}

/* ---------- 나폴리탄 괴담 ---------- */
// [이야기, [보기, 보기], 살아남는 번호, 뒷이야기]
const GHOSTS = [
  ['우리 학교에는 1-3반이 없습니다. 복도 끝에서 내 친구가 걸어와 1-3 앞에서 손짓합니다.', ['친구에게 다가간다', '도망간다'], 1, '진짜 친구에게서 메시지가 왔어요. "나 오늘 결석했는데?"'],
  ['도서관은 밤 10시에 문을 닫습니다. 10시 5분, 안내 방송이 나옵니다. "남아 계신 한 분은 창가로 와 주세요."', ['창가로 간다', '방송을 못 들은 척 정문으로 나간다'], 1, '이 도서관에는 방송 장비가 없대요.'],
  ['기숙사 엘리베이터에 탔습니다. 버튼은 4층까지인데 5층에 불이 들어와 있습니다.', ['바로 내려 계단으로 간다', '5층에 가 본다'], 0, '계단을 다 올라가니 엘리베이터 문이 5층에서 열리는 소리가 났어요. 4층 위에서요.'],
  ['자판기에 처음 보는 음료가 있습니다. 이름표에는 "너의 것"이라고 적혀 있습니다.', ['뽑지 않고 지나간다', '하나 뽑아 마신다'], 0, '돌아보니 자판기가 있던 자리는 그냥 벽이었어요.'],
  ['셀카를 찍었습니다. 나 혼자였는데 사진 속 나는 뒤를 보고 있습니다.', ['뒤를 돌아본다', '앞만 보고 걸어서 밝은 곳으로 간다'], 1, '밝은 곳에서 다시 보니 평범한 사진이었어요. 아마도요.'],
  ['강의실 의자는 서른 개, 출석한 사람은 서른 명. 그런데 교수님이 서 있던 학생에게 앉으라고 합니다.', ['"서 있는 사람은 없는데요"라고 말한다', '아무 말 없이 필기를 한다'], 1, '쉬는 시간에 세어 보니 의자가 서른한 개였어요.'],
  ['새벽에 룸메이트가 문을 두드립니다. "나야, 열어 줘." 룸메이트는 지금 옆 침대에서 자고 있습니다.', ['열지 않고 기다린다', '문을 열어 준다'], 0, '한참 뒤 목소리가 말했어요. "똑똑하네."'],
  ['연못가 안내문: "오리에게 먹이를 주지 마세요. 이 연못에는 오리가 없습니다." 오리 한 마리가 다가옵니다.', ['먹이를 준다', '못 본 척 지나간다'], 1, '등 뒤에서 꽥 소리 대신 혀 차는 소리가 들렸어요.'],
  ['화장실 거울 속 내가 나보다 조금 늦게 웃습니다.', ['다시 한번 웃어 본다', '눈을 마주치지 않고 나온다'], 1, '나오는 길에 거울이 없는 화장실이라는 걸 떠올렸어요.'],
  ['운동장 방송: "지금부터 이름이 불린 학생은 대답하지 마십시오." 곧 내 이름이 불립니다.', ['대답하지 않는다', '"네!" 하고 대답한다'], 0, '다른 목소리가 내 대신 "네"라고 대답했어요.'],
  ['낯선 번호로 문자가 왔습니다. "방금 네가 지나친 사람, 나 아니야."', ['지나친 사람을 찾아 돌아간다', '답장하지 않고 사람 많은 곳으로 간다'], 1, '친구가 멀리서 손을 흔들며 뛰어왔어요. 이번엔 진짜였어요.'],
  ['계단은 열두 칸입니다. 오늘은 열세 칸이었습니다.', ['다시 세어 본다', '세지 않고 계속 간다'], 1, '다음 날은 다시 열두 칸이었어요. 한 칸은 어디로 갔을까요?'],
];
export const GHOST_GAP = 6 * 36e5;
const ghostSpots = PAGES.flatMap(g => g.places).filter(id => id !== 'museum') /* 지도에 있는 곳만 */;
export function ghostNow(uid, p) {
  const g = p.ghost || {}, seen = g.seen || 0;
  if (Date.now() < (g.next || 0) || (g.d === today() && g.n >= 4)) return null;
  const spots = ghostSpots.filter(id => !collegeLocked(p, id)); // 못 들어가는 단과대에는 안 나타남
  return { place: spots[hash(`${uid}:${seen}`) % spots.length], story: GHOSTS[(hash(uid) + seen) % GHOSTS.length], seen };
}
export function ghostSheet(ctx, gh, then) {
  const [text, opts, good, after] = gh.story;
  const b = ctx.sheet(`<div class="ghost-box"><small>…이상한 기척이 느껴진다</small><p>${esc(text)}</p><div class="act-opts">${opts.map((o, i) => `<button class="btn wide" data-o="${i}">${esc(o)}</button>`).join('')}</div></div>`);
  b.querySelectorAll('[data-o]').forEach(el => el.onclick = async () => {
    b.querySelectorAll('[data-o]').forEach(x => x.disabled = true);
    const p = ctx.profile(), g = p.ghost || {}, win = +el.dataset.o === good;
    const set = { ghost: { seen: gh.seen + 1, next: Date.now() + GHOST_GAP, d: today(), n: (g.d === today() ? g.n : 0) + 1 } };
    let icon = '🪙', title, msg, ok;
    if (win) {
      const pay = Math.round((500 + Math.random() * 1000) * luckUp(p) / 10) * 10, relic = Math.random() < .25 ? newRelic(ctx) : null;
      if (relic) set[`relics.${relic.id}`] = true;
      ok = await ctx.act({ coins: pay, set, inc: { 'cnt.ghostWin': 1 } });
      title = '바닥에서 돈을 주웠다!'; msg = `+${won(pay)}코인${relic ? `<br>그리고… <b>${relic.icon} ${relic.name}</b>` : ''}<br><br>${esc(after)}`;
    } else {
      const lose = pick([['행동력', apNow(p)], ['인맥', p.stat?.net || 0, 'net'], ['운', p.stat?.luck || 0, 'luck'], ['지식', p.stat?.know || 0, 'know']].filter(x => x[1] > 0).concat([['행동력', 0]]).slice(0, 4));
      ok = await ctx.act({ ap: lose[0] === '행동력' && lose[1] > 0 ? -1 : 0, set, inc: lose[2] ? { [`stat.${lose[2]}`]: -1 } : {} });
      icon = '🕯️'; title = '등골이 서늘하다…'; msg = lose[1] > 0 ? `${lose[0]} -1` : '다행히 잃을 것이 없었어요.';
    }
    if (!ok) return ctx.closeSheet();
    result(ctx, icon, title, `${msg}<br><small class="muted">다음 기척은 6시간 뒤, 다른 곳에서</small>`);
    ctx.onSheetClose(then);
  });
}

/* ---------- 본관: 교수 면담 · 장학금 · 논문 · 졸업 ---------- */
const PROF = [
  ['"요즘 수업은 따라올 만한가요?"', ['어려운 부분을 콕 집어 여쭤본다', '"네" 하고 끝낸다'], 0], ['"과제가 늦었던데요."', ['핑계를 세 개 댄다', '사정을 말하고 다음 계획을 말씀드린다'], 1],
  ['"진로는 생각해 봤나요?"', ['관심 있는 것부터 솔직하게 말한다', '교수님이 정해 달라고 한다'], 0], ['"이 책 읽어 봤나요?"', ['읽은 척한다', '못 읽었다고 하고 빌려 간다'], 1], ['교수님이 농담을 하셨다.', ['자연스럽게 웃는다', '농담의 뜻을 분석한다'], 0],
];
export function professor(ctx) {
  const p = ctx.profile(), c = collegeOf(p), did = dayN(p, 'prof');
  if (did) return result(ctx, '👨‍🏫', '오늘 면담은 끝났어요', '교수님도 쉬셔야죠. 내일 또 오세요.');
  choices(ctx, c?.icon || '🎓', c?.prof || '교수님', '하루에 한 번 면담할 수 있어요. 잘 대답하면 지식과 인맥이 올라요.', ['면담하기 (행동력 1)'], async () => {
    if (!await ctx.act({ ap: -1, day: 'prof' })) return;
    const [q, opts, a] = pick(PROF);
    choices(ctx, c?.icon || '🎓', c?.prof || '교수님', esc(q), opts, async i => {
      const ok = i === a; await ctx.act({ inc: ok ? { 'stat.know': 1, 'stat.net': 1 } : { 'stat.know': 1 } });
      result(ctx, ok ? '😊' : '😐', ok ? '지식 +1 · 인맥 +1' : '지식 +1', ok ? '교수님이 고개를 끄덕이셨어요.' : '잠시 정적이 흘렀어요…');
    });
  });
}
const scholar = g => g >= 4 ? 5000 : g >= 3.5 ? 2000 : 0;
export function scholarship(ctx) {
  const p = ctx.profile(), done = p.semDone || 0;
  const rows = [...Array(done)].map((_, i) => ({ s: i + 1, g: semGpa(p, i + 1) }));
  const b = ctx.sheet(`${head('🏅', '장학금 신청', '마친 학기 평점이 4.0 이상이면 5,000, 3.5 이상이면 2,000코인')}${rows.length ? `<ul class="list">${rows.map(({ s, g }) => { const m = scholar(g); return `<li><span>${Math.ceil(s / 2)}학년 ${s % 2 ? 1 : 2}학기 <small class="muted">평점 ${g.toFixed(2)}</small></span>${p.schol?.[s] ? '<span class="tag">받음</span>' : m ? `<button class="btn primary small" data-s="${s}">${won(m)} 받기</button>` : '<small class="muted">3.5부터</small>'}</li>`; }).join('')}</ul>` : '<p class="muted">한 학기를 마치면 신청할 수 있어요.</p>'}`);
  b.querySelectorAll('[data-s]').forEach(el => el.onclick = async () => { el.disabled = true; const m = scholar(semGpa(p, +el.dataset.s)); if (await ctx.act({ coins: m, set: { [`schol.${el.dataset.s}`]: true } })) ctx.toast(`장학금 +${won(m)}코인!`); scholarship(ctx); });
}
export async function thesis(ctx) {
  const p = ctx.profile(), pr = progress(p, 4), b = ctx.openFull();
  b.innerHTML = '<p class="muted-w">불러오는 중…</p>';
  let t; try { t = await ctx.api.getThesis(ctx.me().uid); } catch (e) { ctx.toast(e.message); return openMainHall(ctx); }
  const can = pr.finished || pr.sem >= 7;
  b.innerHTML = `<div class="ghead"><span class="gtitle">졸업 논문</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p class="muted-w">공백 포함 ${THESIS_LEN.toLocaleString()}자를 넘기면 제출할 수 있어요. 여러 날에 나눠 쓰고 저장해도 돼요.${can ? '' : ' 제출은 7학기부터예요.'}</p>
    <input class="input" id="thT" maxlength="80" placeholder="논문 제목" value="${esc(t.title)}"><textarea id="thB" maxlength="30000" style="min-height:44vh;margin-top:10px" placeholder="여기에 써 주세요">${esc(t.body)}</textarea>
    <div class="bar" style="margin-top:10px"><i></i></div><p class="muted-w" id="thN" style="margin-top:6px"></p>
    <div class="row ed-actions"><button class="btn" data-save>저장하기</button><button class="btn primary" data-send>${p.thesis ? '고쳐서 다시 내기' : '제출하기'}</button></div>`;
  const T = b.querySelector('#thT'), B = b.querySelector('#thB'), send = b.querySelector('[data-send]'); let dirty = false;
  const count = () => { const n = [...B.value].length; b.querySelector('#thN').textContent = `${n.toLocaleString()} / ${THESIS_LEN.toLocaleString()}자${p.thesis ? ' · 제출한 논문이에요' : ''}`; b.querySelector('.bar i').style.width = Math.min(100, n / THESIS_LEN * 100) + '%'; send.disabled = !can || n < THESIS_LEN || !T.value.trim(); };
  T.oninput = B.oninput = () => { dirty = true; count(); }; count();
  const save = async () => { try { await ctx.api.saveThesis({ title: T.value.trim(), body: B.value }); dirty = false; return true; } catch (e) { ctx.toast(e.message); return false; } };
  b.querySelector('[data-save]').onclick = async () => { if (await save()) ctx.toast('저장했어요'); };
  b.querySelector('[data-x]').onclick = async () => { if (dirty && !await save()) return; openMainHall(ctx); };
  send.onclick = async () => { if (await save() && await ctx.act({ set: { thesis: true } })) { ctx.toast('논문을 제출했어요!'); openMainHall(ctx); } };
}
export function graduation(ctx) {
  const p = ctx.profile(), cs = gradChecks(p), all = cs.every(c => c.ok);
  const b = ctx.sheet(`${head('🎓', '졸업 심사', p.graduated ? '졸업을 축하해요!' : '다섯 가지를 모두 채우면 졸업이에요')}<ul class="list">${cs.map(c => `<li><span>${c.ok ? '✅' : '⬜'} ${c.t}</span><small class="muted">${c.now}</small></li>`).join('')}</ul>
    ${p.graduated ? '' : `<button class="btn primary wide" data-g style="margin-top:14px" ${all ? '' : 'disabled'}>졸업하기</button>`}`);
  const g = b.querySelector('[data-g]');
  if (g) g.onclick = async () => { g.disabled = true; if (await ctx.act({ coins: 20000, set: { graduated: true } })) result(ctx, '🎓', '졸업을 축하해요!', `${esc(dn(p))} 학생은 8학기를 마치고<br>한국대학교를 졸업했습니다.<br><br>축하금 +20,000코인`); };
}
