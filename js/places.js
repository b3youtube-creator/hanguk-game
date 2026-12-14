// 장소 내부: 본관, 도서관, 카페, 기숙사
import { draw as drawAvatar, normalize, H as AH } from './avatar.js';
import { COURSES, QUIZ, BOOKS, SUBJECT_NAMES, DORM, WALLS, ITEMS, DAYS } from './data.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dn = u => (u && (u.name || u.id)) || '?';
const itemById = id => ITEMS.find(i => i.id === id);

/* ---------- 학년 진행 ---------- */
export function progress(profile, maxYear = 1) {
  const st = profile?.courses || {};
  let year = 1;
  while (year <= 4 && COURSES.filter(c => c.year === year).every(c => st[c.id] === 'passed')) year++;
  const graduated = year > 4;
  const locked = !graduated && year > maxYear; // 관리자가 다음 학년을 아직 안 열었음
  const credits = COURSES.filter(c => st[c.id] === 'passed').reduce((s, c) => s + c.credit, 0);
  return { year: Math.min(year, 4), graduated, locked, credits, total: COURSES.reduce((s, c) => s + c.credit, 0) };
}
export const yearLabel = pr => pr.graduated ? '졸업' : `${pr.year}학년`;

/* ---------- 장면 공통 ---------- */
function scene(ctx, { title, sub, paint, spots, actors = [], back, bg, bar }) {
  // bar: 아래 한 줄 버튼 [{label, on, go}]
  // bg: 배경 그림 {src, w, h}. 화면을 꽉 채우고, 이때 spots·actors 좌표는 그림 기준 %
  const b = ctx.openFull();
  b.classList.add('scene-wrap');
  b.innerHTML = `
    <div class="scene-top"><button class="icon-btn" data-back aria-label="뒤로">←</button><div>${title ? `<b>${esc(title)}</b>` : ''}${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>
    <canvas class="scene-cv"></canvas>
    <div class="scene-spots">${spots.map((s, i) => `<button class="spot scene-spot" data-i="${i}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%"><span class="pin">${esc(s.label)}</span></button>`).join('')}</div>
    ${bar ? `<div class="scene-bar">${bar.map((x, i) => `<button data-bar="${i}" class="${x.on ? 'on' : ''}" ${x.on ? 'disabled' : ''}>${esc(x.label)}</button>`).join('')}</div>` : ''}`;
  const cv = b.querySelector('canvas'), g = cv.getContext('2d');
  let W = 0, H = 0, raf = 0, t0 = performance.now(), blinkT = 3;
  let bgImg = null, box = null; // box: 그림이 그려지는 위치 {x, y, w, h}
  if (bg) { bgImg = new Image(); bgImg.src = bg.src; }
  const layout = () => {
    if (!bg) return;
    const s = Math.max(W / bg.w, H / bg.h);
    box = { w: bg.w * s, h: bg.h * s }; box.x = (W - box.w) / 2; box.y = (H - box.h) / 2;
    b.querySelectorAll('.scene-spot').forEach(el => {
      const sp = spots[+el.dataset.i];
      Object.assign(el.style, { left: box.x + sp.x / 100 * box.w + 'px', top: box.y + sp.y / 100 * box.h + 'px', width: sp.w / 100 * box.w + 'px', height: sp.h / 100 * box.h + 'px' });
    });
  };
  if (bg) paint = (g2, W2, H2, t) => { g2.fillStyle = '#e9e4dc'; g2.fillRect(0, 0, W2, H2); if (bgImg.complete && bgImg.naturalWidth) { g2.imageSmoothingEnabled = true; g2.drawImage(bgImg, box.x, box.y, box.w, box.h); } };
  const ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); layout(); });
  ro.observe(cv);
  const loop = now => {
    if (W) {
      g.imageSmoothingEnabled = false;
      paint(g, W, H, (now - t0) / 1000);
      blinkT -= 1 / 60; if (blinkT < -.15) blinkT = 2 + Math.random() * 3;
      for (const a of actors) {
        const x = box ? box.x + a.x / 100 * box.w : a.x * W / 100, y = box ? box.y + a.y / 100 * box.h : a.y * H / 100, sc = a.sc || (W < 520 ? 1.5 : 2);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y, 7 * sc, 2.2 * sc, 0, 0, 7); g.fill();
        drawAvatar(g, a.av, x, y + 2, sc, { pose: a.pose, blink: blinkT < 0, flip: a.flip });
        if (a.label) {
          g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
          const tw = g.measureText(a.label).width + 12, ty = y - (AH - 12) * sc;
          g.fillStyle = a.me ? '#3a6ee8' : 'rgba(20,25,43,.72)'; g.beginPath(); g.roundRect(x - tw / 2, ty - 15, tw, 19, 9); g.fill();
          g.fillStyle = '#fff'; g.fillText(a.label, x, ty - 1);
        }
      }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const close = () => { cancelAnimationFrame(raf); ro.disconnect(); b.classList.remove('scene-wrap'); };
  b.querySelector('[data-back]').onclick = () => { close(); back ? back() : ctx.closeFull(); };
  b.querySelectorAll('[data-bar]').forEach(el => el.onclick = () => { close(); bar[+el.dataset.bar].go(); });
  b.querySelectorAll('.scene-spot').forEach(el => el.onclick = () => { const s = spots[+el.dataset.i]; if (s.keep) s.go(); else { close(); s.go(); } });
  return { close };
}

// 그리기 도구
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function wallFloor(g, W, H, wall, wallD, floorA, floorB, split = .5, tile = 'check') {
  const fy = H * split;
  R(g, 0, 0, W, fy, wall);
  for (let x = 0; x < W; x += 28) R(g, x, 0, 14, fy, wallD);
  R(g, 0, fy - 10, W, 10, '#00000022');
  R(g, 0, fy - 6, W, 6, '#ffffff55');
  R(g, 0, fy, W, H - fy, floorA);
  const s = 32;
  for (let y = fy; y < H; y += s / 2) for (let x = 0; x < W; x += s) {
    if (tile === 'check') R(g, x + ((y - fy) / (s / 2) % 2 ? s / 2 : 0), y, s / 2, s / 2, floorB);
    else R(g, x + ((y - fy) / (s / 2) % 2 ? 0 : s / 2), y + s / 2 - 2, s, 2, floorB);
  }
  if (tile === 'check') R(g, 0, fy, W, H - fy, '#00000000');
  return fy;
}
function door(g, x, y, w, h, color, label) {
  R(g, x - 4, y - 4, w + 8, h + 4, '#6b4a2e');
  R(g, x, y, w, h, color); R(g, x + w / 2 - 1, y, 2, h, '#00000033');
  R(g, x + w - 10, y + h / 2, 4, 4, '#f2d06b');
  if (label && false) {
    g.fillStyle = '#14192b'; R(g, x + w / 2 - 34, y - 26, 68, 18, '#fff');
    g.font = '700 11px Pretendard Variable, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#14192b'; g.fillText(label, x + w / 2, y - 13);
  }
}
function plant(g, x, y, s = 1) {
  R(g, x - 8 * s, y - 14 * s, 16 * s, 14 * s, '#c2703d'); R(g, x - 9 * s, y - 16 * s, 18 * s, 4 * s, '#d98652');
  g.fillStyle = '#4f9a54'; for (const [dx, dy, r] of [[0, -28, 10], [-8, -22, 8], [8, -22, 8], [0, -36, 7]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); }
}
function windowPane(g, x, y, w, h, t) {
  R(g, x - 4, y - 4, w + 8, h + 8, '#fff');
  const grd = g.createLinearGradient(0, y, 0, y + h); grd.addColorStop(0, '#8ec9f5'); grd.addColorStop(1, '#d8eefc');
  g.fillStyle = grd; g.fillRect(x, y, w, h);
  R(g, x + ((t * 8) % (w + 40)) - 30, y + h * .3, 26, 8, '#ffffffcc');
  R(g, x + w / 2 - 2, y, 4, h, '#fff'); R(g, x, y + h / 2 - 2, w, 4, '#fff');
}

/* ---------- 본관 ---------- */
export function openMainHall(ctx) {
  const pf = ctx.profile();
  const pr = progress(pf, ctx.settings().maxYear);
  scene(ctx, {
    title: '본관', sub: `${dn(pf)} · ${yearLabel(pr)}`,
    bg: { src: 'assets/hall.jpg', w: 852, h: 1846 },
    spots: [
      { label: '강의실', x: 18, y: 30, w: 17, h: 17, go: () => ctx.openClassroom() },
      { label: '과제실', x: 42, y: 30, w: 17, h: 17, go: () => ctx.openHomework() },
      { label: '학사 사무실', x: 67, y: 30, w: 17, h: 17, go: () => ctx.openOffice() },
    ],
    actors: [{ av: normalize(pf.avatar), x: 50, y: 72, me: true }],
  });
}

/* ---------- 도서관 ---------- */
export function openLibrary(ctx) {
  const pf = ctx.profile();
  scene(ctx, {
    title: '도서관', sub: '책을 읽고 과제를 준비해요',
    bg: { src: 'assets/library.jpg', w: 941, h: 1672 },
    spots: [
      { label: '서가 (책 읽기)', x: 14, y: 20, w: 32, h: 30, go: () => ctx.openShelf() },
      { label: '자습실 퀴즈', x: 3, y: 64, w: 30, h: 14, go: () => ctx.quiz() },
      { label: '낙서 노트', x: 58, y: 24, w: 32, h: 26, go: () => ctx.openNotebook() },
    ],
    actors: [{ av: normalize(pf.avatar), x: 55, y: 80, me: true }],
  });
}

// 서가: 수강 중인 과목의 책
export function openShelf(ctx) {
  const pf = ctx.profile(), st = pf.courses || {}, rd = pf.read || {};
  const mine = COURSES.filter(c => st[c.id] === 'enrolled' || st[c.id] === 'passed');
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">서가</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p style="margin:0 0 12px;opacity:.85">수강 중인 과목의 책을 읽으면 본관 과제실에서 과제를 낼 수 있어요.</p>
    <div class="books">${mine.length ? mine.map(c => { const bk = BOOKS[c.subject]; return `<button class="book" data-c="${c.id}" style="--bc:${bk.color}"><span class="spine"></span><b>${esc(bk.title)}</b><small>${esc(c.name)} · ${rd[c.id] ? '읽음' : '안 읽음'}</small></button>`; }).join('')
      : '<p class="muted-w">수강 중인 과목이 없어요. 본관 강의실이나 시간표에서 수강 신청부터 해 주세요.</p>'}</div>`;
  b.querySelector('[data-x]').onclick = () => openLibrary(ctx);
  b.querySelectorAll('[data-c]').forEach(el => el.onclick = () => readBook(ctx, COURSES.find(c => c.id === el.dataset.c)));
}
function readBook(ctx, c) {
  const bk = BOOKS[c.subject];
  // 과목마다 다른 페이지가 나오도록 강의 아이디로 섞음
  const seed = [...c.id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7);
  const facts = QUIZ[c.subject].map((q, i) => ({ q, k: (seed * (i + 3)) % 97 })).sort((a, b) => a.k - b.k).map(x => x.q).slice(0, 6);
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">${esc(bk.title)}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <div class="page"><small>${esc(c.name)} · ${SUBJECT_NAMES[c.subject]}</small>
      ${facts.map(([q, o, a], i) => `<p><b>${i + 1}.</b> ${esc(q.replace(/\?$/, ''))} → <b>${esc(o[a])}</b></p>`).join('')}
      <p class="muted">시험에는 이런 내용이 나와요. 잘 기억해 두세요!</p></div>
    <button class="btn primary wide" data-done style="margin-top:14px">다 읽었어요</button>`;
  b.querySelector('[data-x]').onclick = () => openShelf(ctx);
  b.querySelector('[data-done]').onclick = async () => {
    try { await ctx.api.updateProfile(ctx.me().uid, { [`read.${c.id}`]: true }); ctx.toast('책을 다 읽었어요. 과제실에 가 보세요!'); } catch (e) { ctx.toast(e.message); }
    openShelf(ctx);
  };
}

/* ---------- 카페 ---------- */
export function openCafe(ctx) {
  const pf = ctx.profile();
  let sitting = false;
  const actors = [{ av: normalize(pf.avatar), x: 50, y: 90, me: true }];
  const sc = scene(ctx, {
    title: '카페', sub: '따뜻한 음료 한 잔',
    paint(g, W, H, t) {
      const fy = wallFloor(g, W, H, '#f1dcc2', '#ead2b4', '#9a6a45', '#8a5d3c', .5, 'wood');
      // 메뉴판
      R(g, W * .08, fy * .14, W * .34, fy * .42, '#2d3b33'); R(g, W * .08, fy * .14, W * .34, 4, '#8a5a35');
      g.fillStyle = '#f4efe6'; g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'left';
      ['MENU', '아메리카노 50', '라떼 ·', '케이크 ·'].forEach((s, i) => g.fillText(s, W * .1, fy * .14 + 20 + i * 16));
      windowPane(g, W * .58, fy * .12, W * .34, fy * .45, t);
      // 조명
      for (const x of [W * .25, W * .5, W * .75]) { R(g, x, 0, 2, fy * .1, '#3a3a3a'); g.fillStyle = '#f2c84b'; g.beginPath(); g.arc(x + 1, fy * .12, 9, Math.PI, 0); g.fill(); }
      // 카운터
      R(g, 0, fy - 4, W * .5, fy * .28, '#6b4a2e'); R(g, 0, fy - 8, W * .5, 8, '#c9a27a');
      R(g, W * .3, fy - 30, 30, 22, '#c0c4cc'); R(g, W * .3 + 6, fy - 36, 18, 6, '#8a8f99');
      // 테이블
      for (const [x, y] of [[W * .25, H * .74], [W * .75, H * .7]]) { g.fillStyle = '#e9d8bf'; g.beginPath(); g.ellipse(x, y, W * .1, 10, 0, 0, 7); g.fill(); R(g, x - 3, y, 6, 28, '#6b4a2e'); R(g, x - 8, y - 12, 8, 10, '#fff'); R(g, x - 6, y - 10, 4, 4, '#7a4a2a'); }
      plant(g, W * .95, H * .62, 1);
    },
    spots: [
      { label: '주문하기', x: 4, y: 30, w: 44, h: 24, go: () => ctx.shop('cafe', () => openCafe(ctx)) },
      { label: '자리에 앉기', x: 60, y: 58, w: 32, h: 22, keep: true, go: () => { sitting = !sitting; Object.assign(actors[0], sitting ? { x: 75, y: 72, pose: 'sit' } : { x: 50, y: 90, pose: 'stand' }); } },
    ],
    actors,
  });
  return sc;
}

/* ---------- 기숙사 ---------- */
export function openDorm(ctx, floor = null) {
  const pf = ctx.profile();
  const myFloor = pf.dorm?.floor || 1;
  floor = floor || myFloor;
  const users = ctx.users();
  const inRoom = (f, r) => users.filter(u => u.dorm && u.dorm.floor === f && u.dorm.room === r);
  const admin = pf.role === 'admin';
  const spots = [];
  // 문 위치 (복도 그림 기준 %): 왼쪽 앞, 왼쪽 안, 오른쪽 안, 오른쪽 앞
  const DOORS = [[15, 20, 10, 43], [27, 28, 6, 26], [67, 28, 6, 26], [75, 20, 10, 43]];
  DOORS.forEach(([x, y, w, h], i) => { const r = i + 1; spots.push({ label: `${floor}0${r}호 ${inRoom(floor, r).length}/${DORM.beds}`, x, y, w, h, go: () => openRoom(ctx, floor, r) }); });
  if (admin) spots.push({ label: '방 배정 (관리자)', x: 30, y: 78, w: 40, h: 6, go: () => assignRooms(ctx, floor) });
  scene(ctx, {
    bar: [1, 2, 3, 4].map(f => ({ label: `${f}층`, on: f === floor, go: () => openDorm(ctx, f) })),
    title: '', sub: pf.dorm ? `내 방: ${pf.dorm.floor}0${pf.dorm.room}호` : '아직 방이 배정되지 않았어요',
    bg: { src: `assets/dorm${floor}.jpg`, w: 941, h: 1672 },
    spots,
    actors: [{ av: normalize(pf.avatar), x: 50, y: 70, me: true }],
  });
}

function wallOf(u) { return WALLS.find(w => w.id === u?.deco?.wall) || WALLS[0]; }
function openRoom(ctx, floor, room) {
  const pf = ctx.profile();
  const users = ctx.users().filter(u => u.dorm && u.dorm.floor === floor && u.dorm.room === room);
  const byBed = Array.from({ length: DORM.beds }, (_, i) => users.find(u => u.dorm.bed === i));
  const mine = pf.dorm && pf.dorm.floor === floor && pf.dorm.room === room;
  // 침대 4개: 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래
  const pos = [[25, 40], [75, 40], [25, 78], [75, 78]];
  const actors = byBed.map((u, i) => u && { av: normalize(u.avatar), x: pos[i][0], y: pos[i][1] - 2, pose: 'sit', label: dn(u), me: u.uid === ctx.me().uid }).filter(Boolean);
  scene(ctx, {
    title: `${floor}0${room}호`, sub: `4인실 · ${users.length}명`,
    paint(g, W, H) {
      R(g, 0, 0, W, H, '#cdb89a');
      for (let y = 0; y < H; y += 20) R(g, 0, y + 18, W, 2, '#b9a283');
      byBed.forEach((u, i) => {
        const [px, py] = pos[i], cx = px * W / 100, cy = py * H / 100;
        const zw = W * .46, zh = H * .32, zx = cx - zw / 2, zy = cy - zh * .78;
        // 개인 벽지 구역
        const wl = wallOf(u);
        R(g, zx, zy, zw, zh * .45, wl.a);
        for (let x = zx; x < zx + zw; x += 12) R(g, x, zy, 6, zh * .45, wl.b);
        if (wl.id === 'w4') for (let k = 0; k < 8; k++) R(g, zx + (k * 37 % zw), zy + (k * 13 % (zh * .4)), 2, 2, '#fff');
        R(g, zx, zy + zh * .45 - 4, zw, 4, '#00000022');
        // 침대
        const blanket = u ? ['#6c8fbf', '#c96a6a', '#7aa57a', '#c9a24a', '#9a84c4'][(u.uid.charCodeAt(0) + i) % 5] : '#b8bcc6';
        R(g, cx - zw * .36, cy - 22, zw * .72, 34, '#8a5a35');
        R(g, cx - zw * .34, cy - 20, zw * .68, 26, blanket);
        R(g, cx - zw * .34, cy - 20, zw * .2, 26, '#f4f4f4');
        R(g, cx - zw * .36, cy + 12, 6, 8, '#6b4a2e'); R(g, cx + zw * .36 - 6, cy + 12, 6, 8, '#6b4a2e');
        // 꾸미기 아이템
        const deco = (u?.deco?.items || (u?.owned || []).filter(id => itemById(id)?.type === 'decor')).slice(0, 4);
        g.font = '22px sans-serif'; g.textAlign = 'center';
        const dp = [[zx + 16, zy + zh * .4], [zx + zw - 16, zy + zh * .4], [zx + zw * .5, zy + 18], [zx + zw - 18, cy + 14]];
        deco.forEach((id, k) => { const it = itemById(id); if (it) g.fillText(it.icon, dp[k][0], dp[k][1]); });
        if (!u) { g.fillStyle = '#6b7386'; g.font = '600 12px Pretendard Variable, sans-serif'; g.fillText('빈 침대', cx, cy + 34); }
      });
      R(g, W / 2 - 2, 0, 4, H, '#a88d6c'); R(g, 0, H * .58, W, 4, '#a88d6c');
    },
    spots: mine ? [{ label: '내 자리 꾸미기', x: 30, y: 88, w: 40, h: 9, go: () => decorate(ctx, floor, room) }] : [],
    actors,
    back: () => openDorm(ctx, floor),
  });
}

function decorate(ctx, floor, room) {
  const pf = ctx.profile();
  const owned = pf.owned || [];
  const walls = WALLS.filter(w => !w.price || owned.includes(w.id));
  const decor = owned.filter(id => itemById(id)?.type === 'decor');
  let wall = pf.deco?.wall || 'w0', items = pf.deco?.items || decor.slice(0, 4);
  const b = ctx.openFull();
  const render = () => {
    b.innerHTML = `
      <div class="ghead"><span class="gtitle">내 자리 꾸미기</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
      <h3 class="ed-h">벽지</h3>
      <div class="ed-choices">${walls.map(w => `<button class="opt-chip ${wall === w.id ? 'on' : ''}" data-w="${w.id}"><span class="wsw" style="background:linear-gradient(90deg,${w.a} 50%,${w.b} 50%)"></span>${esc(w.name)}</button>`).join('')}</div>
      <p class="muted-w">새 벽지는 편의점에서 살 수 있어요.</p>
      <h3 class="ed-h">침대 주변 물건 (최대 4개)</h3>
      <div class="ed-choices">${decor.length ? decor.map(id => `<button class="opt-chip ${items.includes(id) ? 'on' : ''}" data-d="${id}">${itemById(id).icon} ${esc(itemById(id).name)}</button>`).join('') : '<p class="muted-w">아직 물건이 없어요. 편의점·카페에서 사 보세요.</p>'}</div>
      <div class="row ed-actions"><button class="btn primary" data-save>저장하기</button></div>`;
    b.querySelector('[data-x]').onclick = () => openRoom(ctx, floor, room);
    b.querySelectorAll('[data-w]').forEach(el => el.onclick = () => { wall = el.dataset.w; render(); });
    b.querySelectorAll('[data-d]').forEach(el => el.onclick = () => {
      const id = el.dataset.d;
      items = items.includes(id) ? items.filter(x => x !== id) : items.length < 4 ? [...items, id] : items;
      render();
    });
    b.querySelector('[data-save]').onclick = async () => {
      try { await ctx.api.updateProfile(ctx.me().uid, { deco: { wall, items } }); ctx.toast('저장했어요'); openRoom(ctx, floor, room); } catch (e) { ctx.toast(e.message); }
    };
  };
  render();
}

// 관리자: 방 배정
function assignRooms(ctx, floor) {
  const users = ctx.users().slice().sort((a, b) => dn(a).localeCompare(dn(b)));
  const b = ctx.openFull();
  const opts = [];
  for (let f = 1; f <= DORM.floors; f++) for (let r = 1; r <= DORM.roomsPerFloor; r++) for (let bd = 0; bd < DORM.beds; bd++) opts.push({ v: `${f}-${r}-${bd}`, l: `${f}0${r}호 ${bd + 1}번 침대` });
  const taken = u => users.find(x => x.uid !== u.uid && x.dorm && `${x.dorm.floor}-${x.dorm.room}-${x.dorm.bed}`);
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">방 배정</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p style="margin:0 0 12px;opacity:.85">친구마다 방과 침대를 골라 주세요. 바로 저장돼요.</p>
    <div class="assign">${users.map(u => {
      const cur = u.dorm ? `${u.dorm.floor}-${u.dorm.room}-${u.dorm.bed}` : '';
      const used = new Set(users.filter(x => x.uid !== u.uid && x.dorm).map(x => `${x.dorm.floor}-${x.dorm.room}-${x.dorm.bed}`));
      return `<label class="assign-row"><span>${esc(dn(u))}</span><select data-u="${esc(u.uid)}"><option value="">배정 안 함</option>${opts.map(o => `<option value="${o.v}" ${o.v === cur ? 'selected' : ''} ${used.has(o.v) ? 'disabled' : ''}>${o.l}${used.has(o.v) ? ' (사용 중)' : ''}</option>`).join('')}</select></label>`;
    }).join('')}</div>`;
  b.querySelector('[data-x]').onclick = () => openDorm(ctx, floor);
  b.querySelectorAll('select[data-u]').forEach(sel => sel.onchange = async () => {
    const v = sel.value;
    const dorm = v ? (([f, r, bd]) => ({ floor: +f, room: +r, bed: +bd }))(v.split('-')) : null;
    try { await ctx.api.assignDorm(sel.dataset.u, dorm); ctx.toast('배정했어요'); } catch (e) { ctx.toast(e.message); }
  });
  void taken;
}

/* ---------- 본관: 강의실 · 과제실 · 학사 사무실 ---------- */
function listPage(ctx, title, back, html) {
  const b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${esc(title)}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>${html}`;
  b.querySelector('[data-x]').onclick = back;
  return b;
}
const courseLine = (c, right, note = '') => `<div class="course"><span class="sw" style="background:${c.color}"></span><div class="ci"><b>${esc(c.name)}</b><span>${DAYS[c.day]} ${c.start}:00~${c.start + c.len}:00 · ${c.credit}학점 · ${SUBJECT_NAMES[c.subject]}${note ? ` · ${note}` : ''}</span></div><div class="row" style="gap:6px">${right}</div></div>`;

function yearGate(pr, maxYear) {
  if (pr.graduated) return '<div class="card-w">🎓 4학년까지 모두 마쳤어요. 졸업을 축하해요!</div>';
  if (pr.locked) return `<div class="card-w">${pr.year - 1}학년 과목을 다 이수했어요. 관리자가 ${pr.year}학년을 열면 다음 학기가 시작돼요. (지금 열린 학년: ${maxYear}학년까지)</div>`;
  return '';
}

export function openClassroom(ctx) {
  const pf = ctx.profile(), st = pf.courses || {}, hw = pf.hw || {}, rd = pf.read || {};
  const maxYear = ctx.settings().maxYear;
  const pr = progress(pf, maxYear);
  const list = COURSES.filter(c => c.year === pr.year);
  const gate = yearGate(pr, maxYear);
  const b = listPage(ctx, `강의실 · ${yearLabel(pr)}`, () => openMainHall(ctx), `
    <p class="muted-w">수강 신청 → 도서관에서 책 읽기 → 과제실에서 과제 내기 → 여기서 시험(5문제 중 4개)을 보면 학점을 이수해요.</p>
    ${gate || `<div class="list" style="display:grid;gap:8px">${list.map(c => {
      const s = st[c.id];
      let btn, note = '';
      if (s === 'passed') btn = '<span class="tag">이수</span>';
      else if (s !== 'enrolled') btn = `<button class="btn ghost small" data-enroll="${c.id}">수강 신청</button>`;
      else if (hw[c.id]) btn = `<button class="btn primary small" data-exam="${c.id}">시험 보기</button>`;
      else { btn = '<span class="tag gray">과제 먼저</span>'; note = rd[c.id] ? '과제실로' : '도서관에서 책 읽기'; }
      return courseLine(c, btn, note);
    }).join('')}</div>`}`);
  b.querySelectorAll('[data-enroll]').forEach(el => el.onclick = async () => {
    try { await ctx.api.updateProfile(ctx.me().uid, { [`courses.${el.dataset.enroll}`]: 'enrolled' }); ctx.toast('수강 신청 완료'); openClassroom(ctx); } catch (e) { ctx.toast(e.message); }
  });
  b.querySelectorAll('[data-exam]').forEach(el => el.onclick = () => ctx.exam(COURSES.find(c => c.id === el.dataset.exam)));
}

export function openHomework(ctx) {
  const pf = ctx.profile(), st = pf.courses || {}, hw = pf.hw || {}, rd = pf.read || {};
  const mine = COURSES.filter(c => st[c.id] === 'enrolled');
  const b = listPage(ctx, '과제실', () => openMainHall(ctx), `
    <p class="muted-w">도서관에서 그 과목 책을 읽었으면 과제를 낼 수 있어요. 과제를 내면 <b>20코인</b>을 받고 시험을 볼 수 있어요.</p>
    ${mine.length ? `<div class="list" style="display:grid;gap:8px">${mine.map(c => courseLine(c,
      hw[c.id] ? '<span class="tag">제출함</span>' : rd[c.id] ? `<button class="btn primary small" data-hw="${c.id}">과제 쓰기</button>` : '<span class="tag gray">책 먼저</span>')).join('')}</div>`
      : '<p class="muted-w">수강 중인 과목이 없어요. 강의실에서 수강 신청부터 해 주세요.</p>'}`);
  b.querySelectorAll('[data-hw]').forEach(el => el.onclick = () => writeHomework(ctx, COURSES.find(c => c.id === el.dataset.hw)));
}
function writeHomework(ctx, c) {
  const bk = BOOKS[c.subject];
  const b = listPage(ctx, `${c.name} 과제`, () => openHomework(ctx), `
    <div class="page"><small>과제 주제</small><p><b>『${esc(bk.title)}』</b>을 읽고 기억에 남는 내용을 한두 문장으로 써 주세요.</p></div>
    <textarea id="hwText" maxlength="300" placeholder="예) 세종대왕이 한글을 만든 이유가 인상 깊었다." style="min-height:110px;margin-top:12px"></textarea>
    <button class="btn primary wide" data-send style="margin-top:12px">제출하기</button>`);
  b.querySelector('[data-send]').onclick = async () => {
    const t = b.querySelector('#hwText').value.trim();
    if (t.length < 10) return ctx.toast('10자 이상 써 주세요');
    try {
      await ctx.api.updateProfile(ctx.me().uid, { [`hw.${c.id}`]: true });
      await ctx.earn(20);
      ctx.toast('과제 제출! +20코인. 이제 강의실에서 시험을 볼 수 있어요');
      openHomework(ctx);
    } catch (e) { ctx.toast(e.message); }
  };
}

export function openOffice(ctx) {
  const pf = ctx.profile(), st = pf.courses || {};
  const maxYear = ctx.settings().maxYear;
  const pr = progress(pf, maxYear);
  const admin = pf.role === 'admin';
  const users = ctx.users();
  const b = listPage(ctx, '학사 사무실', () => openMainHall(ctx), `
    <div class="card-w"><b>${esc(dn(pf))}</b> · ${yearLabel(pr)} · 이수 ${pr.credits} / ${pr.total}학점
      <div class="bar" style="margin-top:8px"><i style="width:${pr.credits / pr.total * 100}%"></i></div></div>
    ${[1, 2, 3, 4].map(y => { const cs = COURSES.filter(c => c.year === y); const n = cs.filter(c => st[c.id] === 'passed').length;
      return `<div class="row yr-row"><span>${y}학년${y > maxYear ? ' 🔒' : ''}</span><span class="muted-w">${n} / ${cs.length}과목 이수</span></div>`; }).join('')}
    ${yearGate(pr, maxYear)}
    ${admin ? `<h3 class="ed-h">관리자 · 학년 열기</h3>
      <p class="muted-w">게임 기간(약 한 달)에 맞춰 다음 학년을 열어 주세요. 열린 학년까지만 진행할 수 있어요.</p>
      <div class="ed-choices">${[1, 2, 3, 4].map(y => `<button class="opt-chip ${maxYear === y ? 'on' : ''}" data-y="${y}">${y}학년까지</button>`).join('')}</div>
      <h3 class="ed-h">친구들 학년</h3>
      <div class="assign">${users.map(u => { const p = progress(u, maxYear); return `<div class="assign-row"><span>${esc(dn(u))}</span><span class="muted-w">${yearLabel(p)} · ${p.credits}학점</span></div>`; }).join('')}</div>` : ''}`);
  b.querySelectorAll('[data-y]').forEach(el => el.onclick = async () => {
    try { await ctx.api.setSettings({ maxYear: +el.dataset.y }); ctx.toast(`${el.dataset.y}학년까지 열었어요`); setTimeout(() => openOffice(ctx), 200); } catch (e) { ctx.toast(e.message); }
  });
}

/* ---------- 도서관 낙서 노트 ---------- */
const NOTE_COLORS = ['#fff7c2', '#ffd9e2', '#d7f0ff', '#dff5d8', '#efe3ff'];
const PENS = ['#2b2433', '#e2333f', '#2f6fe0', '#2f9a5a', '#f0a020'];
let noteUnsub = null;
export function openNotebook(ctx) {
  const b = ctx.openFull();
  const pf = ctx.profile(), meUid = ctx.me().uid, admin = pf.role === 'admin';
  let mode = 'text', color = 0, pen = 0, anon = false;
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">낙서 노트</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <div class="nb-write">
      <div class="nb-tabs"><button data-m="text" class="on">메모·쪽지</button><button data-m="draw">낙서</button></div>
      <div class="nb-paper" id="nbPaper">
        <textarea id="nbText" maxlength="300" placeholder="친구들에게 남기고 싶은 말을 적어 보세요"></textarea>
        <canvas id="nbCv" width="600" height="360" hidden></canvas>
      </div>
      <div class="nb-tools">
        <div class="nb-colors" id="nbColors">${NOTE_COLORS.map((c, i) => `<button class="sw ${i === 0 ? 'on' : ''}" data-c="${i}" style="background:${c}" aria-label="종이 색 ${i + 1}"></button>`).join('')}</div>
        <div class="nb-pens" id="nbPens" hidden>${PENS.map((c, i) => `<button class="sw ${i === 0 ? 'on' : ''}" data-p="${i}" style="background:${c}" aria-label="펜 색 ${i + 1}"></button>`).join('')}<button class="btn small" data-clear>지우기</button></div>
      </div>
      <div class="row nb-send"><label class="nb-anon"><input type="checkbox" id="nbAnon"> 익명</label><button class="btn primary" data-send>노트에 붙이기</button></div>
    </div>
    ${admin ? '<div class="nb-admin"><span>관리자</span><button class="btn small" data-clearall>노트 전체 지우기</button></div>' : ''}
    <div class="nb-list" id="nbList"><p class="muted-w">불러오는 중…</p></div>`;
  const close = () => { if (noteUnsub) { noteUnsub(); noteUnsub = null; } openLibrary(ctx); };
  b.querySelector('[data-x]').onclick = close;
  const paper = b.querySelector('#nbPaper'), ta = b.querySelector('#nbText'), cv = b.querySelector('#nbCv'), g = cv.getContext('2d');
  let drawn = false;
  const paintPaper = () => { paper.style.background = NOTE_COLORS[color]; };
  paintPaper();
  b.querySelectorAll('[data-m]').forEach(el => el.onclick = () => {
    mode = el.dataset.m;
    b.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === el));
    ta.hidden = mode !== 'text'; cv.hidden = mode !== 'draw'; b.querySelector('#nbPens').hidden = mode !== 'draw';
  });
  b.querySelectorAll('[data-c]').forEach(el => el.onclick = () => { color = +el.dataset.c; b.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === el)); paintPaper(); });
  b.querySelectorAll('[data-p]').forEach(el => el.onclick = () => { pen = +el.dataset.p; b.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === el)); });
  b.querySelector('[data-clear]').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); drawn = false; };
  // 손가락·마우스로 그리기
  let last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); last = pos(e); g.fillStyle = PENS[pen]; g.beginPath(); g.arc(last[0], last[1], 3, 0, 7); g.fill(); drawn = true; };
  cv.onpointermove = e => {
    if (!last) return;
    const p = pos(e);
    g.strokeStyle = PENS[pen]; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; drawn = true;
  };
  cv.onpointerup = cv.onpointercancel = () => { last = null; };
  const ca = b.querySelector('[data-clearall]');
  if (ca) { let armed = false, t; ca.onclick = async () => {
    if (!armed) { armed = true; ca.textContent = '한 번 더 누르면 모두 지워져요'; ca.classList.add('danger'); t = setTimeout(() => { armed = false; ca.textContent = '노트 전체 지우기'; ca.classList.remove('danger'); }, 3000); return; }
    clearTimeout(t); ca.disabled = true;
    try { const n = await ctx.api.clearNotes(); ctx.toast(`노트 ${n}개를 지웠어요`); } catch (x) { ctx.toast(x.message); }
    armed = false; ca.disabled = false; ca.textContent = '노트 전체 지우기'; ca.classList.remove('danger');
  }; }
  b.querySelector('#nbAnon').onchange = e => { anon = e.target.checked; };
  b.querySelector('[data-send]').onclick = async e => {
    const text = mode === 'text' ? ta.value.trim() : '';
    let drawing = '';
    if (mode === 'draw') {
      if (!drawn) return ctx.toast('먼저 낙서를 그려 주세요');
      // 작게 줄여서 저장
      const s = document.createElement('canvas'); s.width = 300; s.height = 180;
      s.getContext('2d').drawImage(cv, 0, 0, 300, 180);
      drawing = s.toDataURL('image/png');
    } else if (!text) return ctx.toast('내용을 적어 주세요');
    e.target.disabled = true;
    try {
      await ctx.api.addNote({ text, drawing, color, anon, author: dn(ctx.profile()) });
      ta.value = ''; g.clearRect(0, 0, cv.width, cv.height); drawn = false;
      ctx.toast('노트에 붙였어요');
    } catch (x) { ctx.toast(x.message); }
    e.target.disabled = false;
  };
  if (noteUnsub) noteUnsub();
  noteUnsub = ctx.api.onNotes(list => {
    const box = b.querySelector('#nbList'); if (!box || !box.isConnected) return;
    box.innerHTML = list.length ? list.map(n => `
      <article class="nb-note" style="background:${NOTE_COLORS[n.color] || NOTE_COLORS[0]}">
        ${n.drawing ? `<img src="${esc(n.drawing)}" alt="낙서">` : ''}
        ${n.text ? `<p>${esc(n.text)}</p>` : ''}
        <div class="nb-meta"><span>${n.anon ? '익명' : esc(n.author)}</span><span>${new Date(n.createdAt).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</span>
          ${n.uid === meUid || admin ? `<button data-del="${esc(n.id)}">지우기</button>` : ''}</div>
      </article>`).join('') : '<p class="muted-w">아직 아무도 안 적었어요. 첫 낙서를 남겨 보세요!</p>';
    box.querySelectorAll('[data-del]').forEach(el => el.onclick = () => ctx.api.deleteNote(el.dataset.del).catch(x => ctx.toast(x.message)));
  });
}
