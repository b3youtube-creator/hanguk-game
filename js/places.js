// 장소 내부: 본관, 도서관, 기숙사
import { draw as drawAvatar, normalize, whenReady, H as AH } from './avatar.js';
import { courseFacts, SUBJECT_NAMES, DORM, WALLS, FLOORS, BEDS, DESKS, ITEMS } from './data.js';
import { ALL_COURSES, courseById, progress, yearLabel, letter, collegeOf, levelOf, YEARS, yearGpa, examDay, gradDays, bookOf } from './study.js';
import { takeExam, yearGate } from './eclass.js';
import { shelfTabs, bindShelfTabs, openGenre } from './books.js';
import * as campus from './campus.js';
import { drawSpr, size, sprHTML, fillTile, ready as furnitureReady } from './furniture.js';
const TILE = 2.4; // 바닥 타일 1칸(픽셀)당 크기

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dn = u => (u && (u.name || u.id)) || '?';
const itemById = id => ITEMS.find(i => i.id === id);

/* ---------- 장면 공통 ---------- */
// 사람 하나: 그림자, 캐릭터, 머리 위 이름
function drawActor(g, a, x, y, sc) {
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y, 7 * sc, 2.2 * sc, 0, 0, 7); g.fill();
  drawAvatar(g, a.av, x, y + 2, sc, { flip: a.flip, frame: a.frame });
  if (!a.label) return;
  g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
  const tw = g.measureText(a.label).width + 12, ty = y - (AH - 12) * sc;
  g.fillStyle = a.me ? '#1f3a8a' : 'rgba(20,25,43,.72)'; g.beginPath(); g.roundRect(x - tw / 2, ty - 15, tw, 19, 9); g.fill();
  g.fillStyle = '#fff'; g.fillText(a.label, x, ty - 1);
}
// 한 손가락: 끌어서 이동, 두 손가락: 벌리고 오므려서 확대·축소 (마우스 휠도). cam: {x, y, z, min, max}. 손을 떼면 끌던 속도로 살살 미끄러지다 멈춤.
// touching(): 손을 대고 있는지, glide(dt): 화면을 그릴 때마다 불러 줌
function panZoom(cv, cam, clamp) {
  cv.style.touchAction = 'none';
  const pts = new Map();
  let drag = null, pinch = null, v = null, trail = []; // trail: 방금 지나온 손가락 자리 [시각, x, y]
  const zoomAt = (z, sx, sy) => {
    v = null;
    z = Math.min(cam.max, Math.max(cam.min, z));
    const wx = (cam.x + sx) / cam.z, wy = (cam.y + sy) / cam.z;
    cam.z = z; cam.x = wx * z - sx; cam.y = wy * z - sy; clamp();
  };
  const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); v = null; trail = [];
    if (pts.size === 1) { const [x, y] = local(e); drag = { x, y, cx: cam.x, cy: cam.y }; pinch = null; }
    else if (pts.size === 2) { const [a, b2] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b2[0], a[1] - b2[1]), z: cam.z }; drag = null; }
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, local(e));
    if (pinch && pts.size >= 2) {
      const [a, b2] = [...pts.values()], d = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
      zoomAt(pinch.z * d / Math.max(1, pinch.d), (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2);
    } else if (drag) { const [x, y] = local(e); cam.x = drag.cx - (x - drag.x); cam.y = drag.cy - (y - drag.y); clamp(); const now = performance.now(); trail = [...trail.filter(p => now - p[0] < 90), [now, x, y]]; }
  });
  const up = e => {
    pts.delete(e.pointerId);
    const now = performance.now(), a = trail[0], b2 = trail[trail.length - 1];
    if (e.type === 'pointerup' && drag && a && now - b2[0] < 60 && b2[0] - a[0] > 8) { // 멈췄다 떼면 안 미끄러짐
      const s = 1000 / (b2[0] - a[0]), cut = x => Math.max(-2600, Math.min(2600, x));
      v = [cut((a[1] - b2[1]) * s), cut((a[2] - b2[2]) * s)];
    }
    trail = [];
    if (pts.size === 1) { const [x, y] = [...pts.values()][0]; drag = { x, y, cx: cam.x, cy: cam.y }; pinch = null; }
    if (!pts.size) { drag = null; pinch = null; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomAt(cam.z * Math.exp(-e.deltaY * .0015), x, y); }, { passive: false });
  const glide = dt => {
    if (!v) return;
    const x = cam.x + v[0] * dt, y = cam.y + v[1] * dt; cam.x = x; cam.y = y; clamp();
    const slow = Math.exp(-dt / .38); v = [cam.x === x ? v[0] * slow : 0, cam.y === y ? v[1] * slow : 0]; // 끝에 닿은 쪽은 멈춤
    if (Math.hypot(...v) < 6) v = null;
  };
  return { touching: () => pts.size > 0, glide };
}
// 화면의 실제 점에 맞춘 자리 (1px씩 뚝뚝 움직이지 않게, 멈췄을 때는 또렷하게)
const snap = (v, d) => Math.round(v * d) / d;
export function scene(ctx, { title, sub, paint, spots, actors = [], back, bg, bar, world, tick }) {
  // world: 손가락으로 끌어서 둘러보는 넓은 그림 {w, h, focus:{x,y}}. paint·actors 좌표는 world 단위
  // spots의 who: 이름표 위에 적을 사람 이름들 (기숙사 복도)
  // bar: 아래 한 줄 버튼 [{label, on, go}]
  // bg: 배경 그림 {src, w, h}. 화면을 꽉 채우고, 이때 spots·actors 좌표는 그림 기준 %
  const b = ctx.openFull();
  b.classList.add('scene-wrap');
  b.innerHTML = `
    <div class="scene-top"><button class="icon-btn" data-back aria-label="뒤로">←</button><div>${title ? `<b>${esc(title)}</b>` : ''}${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>
    <canvas class="scene-cv"></canvas>
    <div class="scene-spots">${spots.map((s, i) => `<button class="spot scene-spot${s.cls ? ` ${s.cls}` : ''}" data-i="${i}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%">${s.who?.length ? `<span class="who">${s.who.map(n => `<i>${esc(n)}</i>`).join('')}</span>` : ''}<span class="pin">${esc(s.label)}</span></button>`).join('')}</div>
    ${bar ? `<div class="scene-bar">${bar.map((x, i) => `<button data-bar="${i}" class="${x.on ? 'on' : ''}" ${x.on ? 'disabled' : ''}>${esc(x.label)}</button>`).join('')}</div>` : ''}`;
  const cv = b.querySelector('canvas'), g = cv.getContext('2d');
  let W = 0, H = 0, raf = 0, t0 = performance.now();
  let bgImg = null, box = null; // box: 그림이 그려지는 위치 {x, y, w, h}
  const cam = { x: 0, y: 0, z: 1, min: .5, max: 2, set: false };
  const clampCam = () => {
    const ww = world.w * cam.z, wh = world.h * cam.z;
    cam.x = ww <= W ? (ww - W) / 2 : Math.max(0, Math.min(ww - W, cam.x));
    cam.y = wh <= H - 130 ? (wh - H) / 2 + 5 : Math.max(-70, Math.min(wh - H + 70, cam.y));
  };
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
  const ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); layout();
    if (world && W) { cam.min = Math.min(W / world.w, (H - 140) / world.h); cam.max = Math.max(cam.min * 1.2, Math.min(W, 520) / 260); if (!cam.set) { cam.set = true; cam.z = cam.min; } cam.z = Math.min(cam.max, Math.max(cam.min, cam.z)); clampCam(); } });
  ro.observe(cv);
  let lastT = performance.now(), pan = null;
  const loop = now => {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (tick) tick(dt);
    pan?.glide(dt);
    if (W) {
      g.imageSmoothingEnabled = false;
      if (world) { g.fillStyle = '#4a3726'; g.fillRect(0, 0, W, H); g.save(); { const d = Math.min(2, devicePixelRatio || 1); g.translate(-snap(cam.x, d), -snap(cam.y, d)); } g.scale(cam.z, cam.z); paint(g, world.w, world.h, (now - t0) / 1000); }
      else paint(g, W, H, (now - t0) / 1000);
      for (const a of world ? [...actors].sort((p, q) => p.y - q.y) : actors) {
        const x = world ? a.x : box ? box.x + a.x / 100 * box.w : a.x * W / 100, y = world ? a.y : box ? box.y + a.y / 100 * box.h : a.y * H / 100, sc = a.sc || (W < 520 ? 1.5 : 2);
        drawActor(g, a, x, y, sc);
      }
    }
    if (world && W) g.restore();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  if (world) pan = panZoom(cv, cam, clampCam);
  const close = () => { cancelAnimationFrame(raf); ro.disconnect(); b.classList.remove('scene-wrap'); };
  b.querySelector('[data-back]').onclick = () => { close(); back ? back() : ctx.closeFull(); };
  b.querySelectorAll('[data-bar]').forEach(el => el.onclick = () => { close(); bar[+el.dataset.bar].go(); });
  b.querySelectorAll('.scene-spot').forEach(el => el.onclick = () => { const s = spots[+el.dataset.i]; if (s.keep) s.go(); else { close(); s.go(); } });
  return { close };
}

// 그리기 도구
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/* ---------- 본관 ---------- */
export function openMainHall(ctx) {
  const pf = ctx.profile();
  const pr = progress(pf);
  scene(ctx, {
    title: '본관', sub: `${collegeOf(pf)?.name || ''} ${yearLabel(pr)}`,
    bg: { src: 'assets/hall.jpg', w: 852, h: 1846 },
    spots: [
      { label: '학사 사무실', x: 67, y: 30, w: 17, h: 17, go: () => ctx.openOffice() },
      { label: '장학금 신청', x: 17, y: 30, w: 17, h: 17, keep: true, go: () => campus.scholarship(ctx) },
    ],
    actors: [{ av: normalize(pf.avatar), x: 50, y: 77, me: true }],
  });
}

/* ---------- 도서관 ---------- */
export function openLibrary(ctx, more = null) {
  if (!more) return campus.openLibraryPlace(ctx); // 새 활동(스터디·근로) 버튼을 붙여서 다시 부름
  const pf = ctx.profile();
  scene(ctx, {
    title: '도서관', sub: '책을 읽고 시험을 준비해요',
    bg: { src: 'assets/library.jpg', w: 941, h: 1672 },
    spots: [
      { label: '책 대여', x: 14, y: 20, w: 32, h: 30, go: () => ctx.openShelf() },
      { label: '자습실 퀴즈', x: 3, y: 64, w: 30, h: 14, go: () => ctx.quiz() },
      { label: '낙서 노트', x: 58, y: 24, w: 32, h: 26, go: () => ctx.openNotebook() },
      ...more,
    ],
    actors: [{ av: normalize(pf.avatar), x: 55, y: 80, me: true }],
  });
}

// 서가: 수강 중인 과목의 책(class) + 갈래별 교양 책(books.js)
export function openShelf(ctx, tab = 'class') {
  const go = t => openShelf(ctx, t);
  if (tab !== 'class') return openGenre(ctx, tab, go, () => openLibrary(ctx));
  const pf = ctx.profile(), rd = pf.read || {};
  const mine = progress(pf).taking;
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">서가</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    ${shelfTabs('class')}
    <p style="margin:0 0 12px;opacity:.85">이번 학년 과목의 책을 빌려 읽으면 시험 날부터 휴대폰 e-class에서 시험을 볼 수 있어요.</p>
    <div class="books">${mine.length ? mine.map(c => { const bk = bookOf(c); return `<button class="book" data-c="${c.id}" style="--bc:${bk.color}"><span class="spine"></span><b>${esc(bk.title)}</b><small>${esc(c.name)} · ${rd[c.id] ? '읽음' : '안 읽음'}</small></button>`; }).join('')
      : '<p class="muted-w">수강 중인 과목이 없어요. 휴대폰 e-class나 시간표에서 수강 신청부터 해 주세요.</p>'}</div>`;
  b.querySelector('[data-x]').onclick = () => openLibrary(ctx);
  bindShelfTabs(b, go);
  b.querySelectorAll('[data-c]').forEach(el => el.onclick = () => readBook(ctx, courseById(el.dataset.c)));
}
// back: 책을 덮으면 갈 곳 (서가에서는 서가, e-class에서는 e-class)
export function readBook(ctx, c, back = () => openShelf(ctx)) {
  const bk = bookOf(c);
  const facts = courseFacts(c);
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">${esc(bk.title)}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <div class="page"><small>${esc(c.name)} · ${SUBJECT_NAMES[c.subject]}</small>
      ${facts.map(([q, o, a], i) => `<p><b>${i + 1}.</b> ${esc(q.replace(/\?$/, ''))} → <b>${esc(o[a])}</b></p>`).join('')}
      <p class="muted">시험은 여기 나온 내용에서만 나와요. 잘 기억해 두세요!</p></div>
    <button class="btn primary wide" data-done style="margin-top:14px">다 읽었어요</button>`;
  b.querySelector('[data-x]').onclick = back;
  b.querySelector('[data-done]').onclick = async () => {
    try { await ctx.api.updateProfile(ctx.me().uid, { [`read.${c.id}`]: true }); ctx.toast('책을 다 읽었어요. 이제 e-class에서 과제를 낼 수 있어요'); } catch (e) { ctx.toast(e.message); }
    back();
  };
}

/* ---------- 기숙사 ---------- */
const dormBar = (ctx, cur) => [{ label: '복지동', on: cur === 0, go: () => openWelfare(ctx) }, ...[1, 2, 3, 4].map(f => ({ label: `${f}층`, on: f === cur, go: () => openDorm(ctx, f) }))];
export function openDorm(ctx, floor = null) {
  const pf = ctx.profile();
  const myFloor = pf.dorm?.floor || 1;
  floor = floor || myFloor;
  const users = ctx.users();
  const inRoom = (f, r) => users.filter(u => u.dorm && u.dorm.floor === f && u.dorm.room === r);
  const admin = pf.role === 'admin', owned = pf.owned || [], cap = capOf(floor);
  const spots = [];
  // 문 위치 (복도 그림 기준 %): 왼쪽 앞, 왼쪽 안, 오른쪽 안, 오른쪽 앞
  const DOORS = [[15, 20, 10, 43], [27, 28, 6, 26], [67, 28, 6, 26], [75, 20, 10, 43]];
  DOORS.forEach(([x, y, w, h], i) => { const r = i + 1, who = inRoom(floor, r).map(dn); spots.push({ label: `${floor}0${r}호`, who, cls: ['d-l', 'd-l d-in', 'd-r d-in', 'd-r'][i], x, y, w, h, go: () => who.length ? openRoom(ctx, floor, r) : ctx.toast(`${floor}0${r}호에는 아무도 살지 않아요`) }); });
  // 해금했는데 아직 그 층으로 이사 안 했으면 방 고르기
  const want = owned.includes('room1') && pf.dorm?.floor !== 4 ? 4 : owned.includes('room2') && ![3, 4].includes(pf.dorm?.floor) ? 3 : 0;
  if (want) spots.push({ label: `${capOf(want)}인실 방 고르기`, x: 30, y: 68, w: 40, h: 6, go: () => pickRoom(ctx, want, () => openDorm(ctx, floor)) });
  else if (pf.dorm && pf.dorm.floor !== floor) spots.push({ label: `내 방(${pf.dorm.floor}0${pf.dorm.room}호) 가기`, x: 30, y: 68, w: 40, h: 6, go: () => openRoom(ctx, pf.dorm.floor, pf.dorm.room) });
  if (admin) spots.push({ label: '방 배정 (관리자)', x: 30, y: 78, w: 40, h: 6, go: () => assignRooms(ctx, floor) });
  scene(ctx, {
    bar: dormBar(ctx, floor),
    title: '', sub: `${floor}층 · ${cap}인실` + (pf.dorm ? '' : ' · 아직 방이 없어요'),
    bg: { src: `assets/dorm${floor}.jpg`, w: 941, h: 1672 },
    spots,
    actors: [{ av: normalize(pf.avatar), x: 50, y: 70, me: true }],
  });
}
// 기숙사 지하 1층 복지동: 가구 카탈로그 + 방 업그레이드
export function openWelfare(ctx) {
  const tier = tierOf(ctx.profile());
  scene(ctx, {
    bar: dormBar(ctx, 0),
    title: '복지동', sub: `기숙사 지하 1층 · 지금 ${tier}인실`,
    paint(g, W, H) {
      const fy = Math.round(H * .4), k = Math.min(W / 390, 1.6);
      R(g, 0, 0, W, H, '#e9e1d4'); fillTile(g, 'wall29', 0, 0, W, fy, fy / 48); fillTile(g, 'floor3', 0, fy, W, H - fy, TILE * k * .8);
      R(g, 0, fy - 1, W, 4, '#00000022');
      drawSpr(g, 'lamp3', W / 2, H * .09 + 20 * k, k * 1.4);
      drawSpr(g, 'shelf1', W * .14, fy + 4, k * .9); drawSpr(g, 'shelf6', W * .86, fy + 4, k * .9);
      drawSpr(g, 'frame5', W * .5, fy - 70 * k, k);
      // 방 업그레이드 진열: 침대들
      [['bed2', .27], ['bed7', .5], ['bed4', .73]].forEach(([b, x]) => drawSpr(g, b, W * x, H * .55, k * .75));
      drawSpr(g, 'rug7', W * .5, H * .88, k * .6);
      drawSpr(g, 'shelf8', W * .5, H * .78, k);
      drawSpr(g, 'prop28', W * .12, H * .88, k * .9); drawSpr(g, 'lamp2', W * .88, H * .86, k * .9);
    },
    spots: [
      { label: '방 업그레이드', x: 22, y: 34, w: 56, h: 18, keep: true, go: () => ctx.shop('welfare', 'room') },
      { label: '가구 카탈로그', x: 28, y: 64, w: 44, h: 14, keep: true, go: () => ctx.shop('welfare', 'chair') },
    ],
    actors: [{ av: normalize(ctx.profile().avatar), x: 50, y: 92, me: true, sc: 1.1 }],
    back: () => openDorm(ctx),
  });
}

function wallOf(u) { return WALLS.find(w => w.id === u?.deco?.wall) || WALLS[0]; }
const floorOf = u => FLOORS.find(f => f.id === u?.deco?.floor) || FLOORS[0];
const bedOf = u => BEDS.find(x => x.id === u?.deco?.bed) || BEDS[0];
const deskOf = u => DESKS.find(x => x.id === u?.deco?.desk) || DESKS[0];
// 방 등급(4인실·2인실·1인실)별로 놓을 수 있는 소품 수
// 층마다 방 크기: 1·2층 4인실, 3층 2인실, 4층 1인실
export const capOf = floor => ({ 3: 2, 4: 1 }[floor] || 4);
export const tierOf = u => u?.dorm ? capOf(u.dorm.floor) : 4;
const slotMax = tier => ({ wall: { 4: 2, 2: 3, 1: 4 }[tier], floor: { 4: 3, 2: 5, 1: 7 }[tier], rug: 1, top: 1 });
const decoOf = u => (u?.deco?.items || []).map(itemById).filter(it => it && it.sp);

// 자는 사람 위에 떠다니는 z z
function paintZ(g, bx, by, bw, bh, t) {
  const yy = by - bh * .9; g.textAlign = 'left'; g.fillStyle = '#5a6aa8';
  g.font = '700 13px Pretendard Variable, sans-serif'; g.fillText('z', bx + bw * .32, yy - 6 - Math.sin(t * 2) * 3);
  g.font = '700 10px Pretendard Variable, sans-serif'; g.fillText('z', bx + bw * .5, yy - 18 - Math.sin(t * 2 + 1) * 3);
}
// 내 자리 한 칸(벽지 위 절반 + 바닥 아래 절반)을 그림
function paintZone(g, zx, zy, zw, zh, u, t, o = {}) {
  const k = o.k || zw / 175, wallH = Math.round(zh * .46), fy = zy + wallH;
  const wl = wallOf(u), fl = floorOf(u);
  g.save(); g.beginPath(); g.rect(zx, zy, zw, zh); g.clip();
  // 벽지(세로 48칸 타일을 벽 높이에 맞춰 늘려서 반복), 바닥(32칸 타일 반복)
  R(g, zx, zy, zw, wallH, '#e9e1d4'); fillTile(g, wl.sp, zx, zy, zw, wallH, wallH / 48);
  R(g, zx, fy, zw, zh - wallH, '#b59b7c'); fillTile(g, fl.sp, zx, fy, zw, zh - wallH, TILE);
  R(g, zx, fy - 1, zw, 4, '#00000022');
  if (o.door) { // 거실로 나가는 문 (벽에 뚫린 문틀)
    const dx = zx + zw * o.door[0], dw = zw * (o.door[1] - o.door[0]), dt = zy + 10;
    R(g, dx - 5, dt - 5, dw + 10, fy - dt + 5, '#5a4029'); R(g, dx, dt, dw, fy - dt, o.doorColor || '#c79f74');
    R(g, dx, dt, dw, 6, '#00000022');
  }
  // 가구 (deco.pos에 사용자가 옮긴 위치가 있으면 그 자리: [가운데 x, 바닥 y] 방 크기 대비 비율)
  const items = decoOf(u), by = s => items.filter(it => it.slot === s);
  const pos = u?.deco?.pos || {}, rot = u?.deco?.rot || {}, hits = o.hits;
  const look = (key, sp) => { const al = itemById(key)?.alt; return al && rot[key] ? [sp, ...al][rot[key] % (al.length + 1)] : sp; };
  const P = (key, x, y) => pos[key] ? [zx + zw * pos[key][0], zy + zh * pos[key][1]] : [x, y];
  const put = (key, sp, x, y, kk) => { let [px, py] = P(key, x, y); const sh = size(look(key, sp), kk)[1]; if (!pos[key] && py - sh < zy + 4) py = zy + 4 + sh; const r = drawSpr(g, look(key, sp), px, py, kk); if (r && hits) hits.push({ key, ...r }); return r; };
  const rug = by('rug')[0]; if (rug) put(rug.id, rug.sp, zx + zw * .6, zy + zh * .99, k * .62);
  const top = by('top')[0]; if (top) put(top.id, top.sp, zx + zw / 2, zy + 16 * k, k * 1.5);
  const desk = deskOf(u), bed = bedOf(u);
  const [dw, dh] = size(desk.sp, k), dcx = zx + zw * .97 - dw / 2, dby = fy + zh * .15;
  const cap = slotMax(o.tier || 4);
  const wallSlots = [[dcx, dby - dh - 6 * k], [zx + zw * .34, fy - zh * .2], [zx + zw * .58, fy - zh * .2], [zx + zw * .16, fy - zh * .27]];
  by('wall').slice(0, cap.wall).forEach((it, i) => put(it.id, it.sp, wallSlots[i][0], wallSlots[i][1], k));
  const list = [];
  list.push({ y: P('desk', dcx, dby)[1], f: () => put('desk', desk.sp, dcx, dby, k) });
  const [bw, bh] = size(bed.sp, k);
  const [bcx, bby] = P('bed', zx + zw * .04 + bw / 2, zy + zh * .93);
  list.push({ y: bby, f: () => {
    const r = drawSpr(g, bed.sp, bcx, bby, k); if (r && hits) hits.push({ key: 'bed', ...r });
    if (o.lying) { // 침대에 누움: 베개에 머리를 대고 이불(침대N_이불 그림)을 덮음
      const top = bby - bh, sc = .95;
      g.save(); g.beginPath(); g.rect(bcx - bw / 2, top, bw, bh); g.clip();
      drawAvatar(g, o.lying.av, bcx, top + bh * .03 + AH * sc, sc);
      g.restore();
      drawSpr(g, bed.sp.replace('bed', 'quilt'), bcx, bby, k);
      if (t !== null) paintZ(g, bcx, bby, bw, bh, t);
      g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
      const lb = o.lying.label, tw = g.measureText(lb).width + 12, ly = bby - bh - 4;
      g.fillStyle = o.lying.me ? '#1f3a8a' : 'rgba(20,25,43,.72)'; g.beginPath(); g.roundRect(bcx - tw / 2, ly - 15, tw, 19, 9); g.fill(); g.fillStyle = '#fff'; g.fillText(lb, bcx, ly - 1);
    }
  } });
  const floorSlots = [[zx + zw * .5, fy + zh * .1], [zx + zw * .85, zy + zh * .99], [zx + zw * .63, zy + zh * .97], [zx + zw * .45, zy + zh * .8], [zx + zw * .74, zy + zh * .76], [zx + zw * .36, zy + zh * .99], [zx + zw * .6, fy + zh * .12]];
  by('floor').slice(0, cap.floor).forEach((it, i) => list.push({ y: P(it.id, ...floorSlots[i])[1], f: () => put(it.id, it.sp, floorSlots[i][0], floorSlots[i][1], k) }));
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  g.restore();
  return { bx: bcx, by: bby, bw, bh };
}

// 기숙사 구조. rooms: 개인 방 [x, y, w, h, 문 위치('bottom' 아래 벽 / 'wall' 방 안쪽 벽)], living: 거실
const DOOR = [.42, .6];
const LAYOUT = {
  4: { w: 720, h: 820, living: [0, 320, 720, 180], rooms: [[0, 0, 360, 320, 'bottom'], [360, 0, 360, 320, 'bottom'], [0, 500, 360, 320, 'wall'], [360, 500, 360, 320, 'wall']] },
  2: { w: 840, h: 570, living: [0, 380, 840, 190], rooms: [[0, 0, 420, 380, 'bottom'], [420, 0, 420, 380, 'bottom']] },
  1: { w: 760, h: 720, living: [0, 420, 760, 300], rooms: [[0, 0, 760, 420, 'bottom']] },
};
function paintLiving(g, L) {
  const [x0, y0, w, lh] = L.living;
  const cx = x0 + w / 2, cy = y0 + lh * .62, K = 1.25;
  if (L !== LAYOUT[1]) { // 4인실·2인실 거실: 바닥 2번 + 소파 1번만 (단순하게)
    R(g, x0, y0, w, lh, '#c79f74'); fillTile(g, 'floor2', x0, y0, w, lh, TILE);
    drawSpr(g, 'sofa1', cx, y0 + lh * .75, K);
  } else {
    R(g, x0, y0, w, lh, '#c79f74'); fillTile(g, 'floor3', x0, y0, w, lh, TILE);
    drawSpr(g, 'rug7', cx, cy + 85, K * .8);
    const list = [
      ['shelf1', x0 + 70, y0 + 135, K], ['prop28', x0 + 150, y0 + 130, K], ['shelf6', x0 + w - 70, y0 + 130, K], ['lamp2', x0 + w - 150, y0 + 125, K],
      ['sofa3', cx, cy - 10, K], ['sofa4', cx - 170, cy + 10, K], ['shelf8', cx, cy + 60, K],
      ['prop36', x0 + w - 110, y0 + lh - 10, K], ['prop12', x0 + 40, y0 + lh - 12, K],
    ];
    list.sort((a, b) => a[2] - b[2]).forEach(([sp, x, y, kk]) => drawSpr(g, sp, x, y, kk));
  }
  g.font = '700 13px Pretendard Variable, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(60,40,20,.55)'; g.fillText('거실', cx, y0 + 30);
}
function paintWalls(g, L) {
  const wt = 8, wc = '#5a4029';
  for (const [x, y, w, h, door] of L.rooms) {
    if (x > 0) R(g, x - wt / 2, y, wt, h, wc); // 옆 방과 사이 벽
    if (door === 'bottom') {
      const d0 = x + w * DOOR[0], d1 = x + w * DOOR[1], yb = y + h;
      R(g, x, yb - wt / 2, d0 - x, wt, wc); R(g, d1, yb - wt / 2, x + w - d1, wt, wc); R(g, d0 - 4, yb - 10, 4, 14, wc); R(g, d1, yb - 10, 4, 14, wc);
    } else R(g, x, y - 2, w, 4, '#00000030');
  }
  R(g, 0, 0, L.w, 4, wc); R(g, 0, 0, 4, L.h, wc); R(g, L.w - 4, 0, 4, L.h, wc); R(g, 0, L.h - 4, L.w, 4, wc);
}
// 방 안에서 걸어 다닐 수 있는 바닥, 문 앞 지점
const rnd2 = (a, b) => a + Math.random() * (b - a);
function floorRect(L, i) {
  if (i === 'L') { const [x, y, w, h] = L.living; return [x + 30, y + 45, x + w - 30, y + h - 16]; }
  const [zx, zy, zw, zh] = L.rooms[i], fy = zy + zh * .46;
  return [zx + 22, fy + 24, zx + zw - 22, zy + zh - 10];
}
function doorPts(L, i) { // [방 안쪽, 거실 쪽]
  const [zx, zy, zw, zh, door] = L.rooms[i], dx = zx + zw * (DOOR[0] + DOOR[1]) / 2;
  return door === 'bottom' ? [[dx, zy + zh - 14], [dx, zy + zh + 22]] : [[dx, zy + zh * .46 + 16], [dx, zy - 12]];
}
function walker(L, a) {
  const plan = () => {
    const to = a.stay || Math.random() < .6 ? a.home : 'L', r = floorRect(L, to), tgt = [rnd2(r[0], r[2]), rnd2(r[1], r[3])];
    const path = [];
    if (a.at !== to) {
      if (a.at !== 'L') path.push(...doorPts(L, a.at));
      if (to !== 'L') path.push(...doorPts(L, to).reverse());
    }
    path.push(tgt); a.path = path; a.at = to;
  };
  a.wait = rnd2(.5, 3);
  return dt => {
    if (!a.path || !a.path.length) { a.frame = 0; a.wait -= dt; if (a.wait <= 0) { plan(); a.wait = rnd2(1.5, 4.5); } return; }
    const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
    if (d < 2) { a.path.shift(); return; }
    const v = 46 * dt; a.x += dx / d * Math.min(v, d); a.y += dy / d * Math.min(v, d);
    if (Math.abs(dx) > 1) a.flip = dx < 0;
    a.ft = (a.ft || 0) + dt; if (a.ft > .22) { a.ft = 0; a.frame ^= 1; }
  };
}
const lying = u => !!(u && u.rest);
// 집 안을 걸어 다니는 사람 하나 (i: 방 번호)
function roomActor(L, u, i, my) {
  const r = floorRect(L, i), a = { home: i, at: i, av: normalize(u.avatar), x: rnd2(r[0], r[2]), y: rnd2(r[1], r[3]), sc: 1.05, label: dn(u), me: u.uid === my, frame: 0 };
  a.step = walker(L, a);
  return a;
}
// 거실과 방 전체 (people: 방 순서대로 사람, 없으면 빈 방). 자는 사람들의 침대 자리를 돌려줌
function paintSuite(g, L, tier, people, my) {
  const beds = [];
  paintLiving(g, L);
  L.rooms.forEach(([zx, zy, zw, zh, door], i) => {
    const u = people[i];
    const z = paintZone(g, zx, zy, zw, zh, u, null, { k: 1.25, tier, door: door === 'wall' ? DOOR : null, lying: lying(u) ? { av: normalize(u.avatar), label: dn(u), me: u.uid === my } : null });
    if (lying(u)) beds.push(z);
    if (!u) { g.font = '600 13px Pretendard Variable, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(20,25,43,.6)'; g.beginPath(); g.roundRect(z.bx - 28, z.by - z.bh * .55 - 14, 56, 22, 11); g.fill(); g.fillStyle = '#fff'; g.fillText('빈 방', z.bx, z.by - z.bh * .55 + 1); }
  });
  paintWalls(g, L);
  return beds;
}
// 집은 가구와 타일이 많아 매번 새로 그리면 휴대폰에서 끊김. 한 장으로 그려 두고 옮기기만 하고, 꾸민 것·사람·확대 배율이 바뀔 때만 다시 그림
let avatarsReady = false; whenReady(() => { avatarsReady = true; });
function suitePainter(L, tier, my) {
  const c = document.createElement('canvas'); let sig = '', at = 0, beds = [], seen = 0, since = 0;
  return (g, people, t) => {
    const z = g.getTransform().a, now = performance.now();
    if (z !== seen) { seen = z; since = now; }
    const s = JSON.stringify([furnitureReady(), avatarsReady, document.fonts?.status, people.map(u => u && [u.uid, dn(u), !!u.rest, u.rest && u.avatar, u.deco])]);
    if (s !== sig || (z !== at && now - since > 180)) { // 확대·축소는 끝난 뒤에 한 번만 또렷하게
      sig = s; at = z; c.width = Math.ceil(L.w * z); c.height = Math.ceil(L.h * z);
      const q = c.getContext('2d'); q.scale(z, z); q.imageSmoothingEnabled = false; beds = paintSuite(q, L, tier, people, my);
    }
    g.save(); g.imageSmoothingEnabled = z !== at; g.drawImage(c, 0, 0, c.width / at, c.height / at); g.restore();
    beds.forEach(b => paintZ(g, b.bx, b.by, b.bw, b.bh, t));
  };
}
// 집 하나 그리기: tier 4·2·1, residents: 방 순서대로 사람(없으면 빈 방)
function openSuite(ctx, { tier, title, sub, residents, back, reopen }) {
  const L = LAYOUT[tier], pf = ctx.profile(), my = ctx.me().uid;
  const people = residents.map(u => u && (u.uid === my ? { ...u, ...pf, uid: my } : u));
  const actors = people.map((u, i) => u && !lying(u) ? roomActor(L, u, i, my) : null).filter(Boolean);
  const mine = people.some(u => u && u.uid === my);
  const meLying = mine && lying(pf), house = suitePainter(L, tier, my);
  scene(ctx, {
    title, sub,
    world: { w: L.w, h: L.h },
    tick: dt => actors.forEach(a => a.step(dt)),
    paint(g, W, H, t) { R(g, 0, 0, W, H, '#4a3726'); house(g, people, t); },
    spots: mine ? [
      { label: meLying ? '일어나기' : '낮잠', x: meLying ? 29 : 6, y: 91, w: 42, h: 7, go: () => campus.nap(ctx, reopen) },
      ...(meLying ? [] : [{ label: '내 방 꾸미기', x: 52, y: 91, w: 42, h: 7, go: () => decorate(ctx, reopen) }]),
    ] : [],
    actors,
    back,
  });
}
// 하단 '기숙사' 탭 그림. 4인실·2인실은 내 방이 가운데 크게 보이고 나머지는 연하게 보이다가, 끌거나 확대·축소하면 또렷해짐. 1인실·방 배정 전에는 내 방만.
// getUser: 나, getUsers: 모두. 멈추는 함수를 돌려줌
export function myRoomCanvas(cv, getUser, getUsers) {
  const g = cv.getContext('2d'); let raf = 0, last = performance.now(), key = '', dim = 1, clamp = () => {}, pan = null, house = null;
  const actors = new Map(); // uid → 걸어 다니는 사람
  const cam = { x: 0, y: 0, z: 1, min: 1, max: 1 }, home = { x: 0, y: 0, z: 1 };
  const loop = now => {
    if (!cv.isConnected) return;
    raf = requestAnimationFrame(loop);
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    const u = getUser(), my = u.uid, tier = tierOf(u), L = LAYOUT[tier], share = !!u.dorm && tier > 1, mine = share && L.rooms[u.dorm.bed] ? u.dorm.bed : 0;
    const people = L.rooms.map((_, i) => i === mine ? u : share ? getUsers().find(x => x.uid !== my && x.dorm && x.dorm.floor === u.dorm.floor && x.dorm.room === u.dorm.room && x.dorm.bed === i) : null);
    const [rx, ry, zw, zh] = L.rooms[mine];
    const k = `${tier}-${mine}-${share}-${W}x${H}`;
    if (k !== key) { // 처음엔 내 방이 가운데
      key = k; actors.clear(); dim = 1; house = suitePainter(L, tier, my);
      const z = Math.min(W * (share ? .9 : 1) / zw, H / zh);
      Object.assign(home, { x: (rx + zw / 2) * z - W / 2, y: (ry + zh / 2) * z - H / 2, z });
      Object.assign(cam, home, { min: share ? Math.min(z, W / L.w, H / L.h) : z, max: share ? z * 1.8 : z });
      // 끌 수 있는 범위: 방(과 거실)이 가운데 올 때까지. 축소할수록 좁아져서 다 줄이면 집 전체가 가운데
      const c = [...L.rooms, L.living].map(([x, y, w, h]) => [x + w / 2, y + h / 2]), mid = [L.w / 2, L.h / 2];
      const fit = (v, i, half) => { const f = Math.min(1, (cam.z - cam.min) / (home.z - cam.min || 1)), at = p => (mid[i] + (p - mid[i]) * f) * cam.z - half; return Math.max(at(Math.min(...c.map(p => p[i]))), Math.min(at(Math.max(...c.map(p => p[i]))), v)); };
      clamp = share ? () => { cam.x = fit(cam.x, 0, W / 2); cam.y = fit(cam.y, 1, H / 2); } : () => Object.assign(cam, home);
    }
    pan.glide(dt);
    people.forEach((p, i) => { if (!p || lying(p)) return; const a = actors.get(p.uid); if (!a || a.home !== i) { const n = roomActor(L, p, i, my); n.stay = i === mine; if (!share) n.label = ''; actors.set(p.uid, n); } else { a.av = normalize(p.avatar); if (share) a.label = dn(p); } });
    for (const id of actors.keys()) if (!people.some(p => p && p.uid === id && !lying(p))) actors.delete(id);
    g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#e2ebfd'; g.fillRect(0, 0, W, H);
    g.translate(-snap(cam.x, d), -snap(cam.y, d)); g.scale(cam.z, cam.z);
    if (share) house(g, people, t);
    else paintZone(g, rx, ry, zw, zh, u, t, { k: 1.25, tier, lying: lying(u) ? { av: normalize(u.avatar), label: dn(u), me: true } : null });
    const list = [...actors.values()]; list.forEach(a => a.step(dt));
    list.sort((a, b) => a.y - b.y).forEach(a => drawActor(g, a, a.x, a.y, a.sc));
    if (!share) return;
    // 가만히 내 방을 보고 있으면 내 방 바깥을 연하게
    const atHome = !pan.touching() && Math.hypot(cam.x - home.x, cam.y - home.y) < 30 && Math.abs(cam.z / home.z - 1) < .06;
    dim += ((atHome ? 1 : 0) - dim) * Math.min(1, dt * 8);
    if (dim > .01) { g.fillStyle = `rgba(226,235,253,${.62 * dim})`; g.beginPath(); g.rect(-20, -20, L.w + 40, L.h + 40); g.rect(rx - 4, ry - 4, zw + 8, zh + 8); g.fill('evenodd'); }
  };
  pan = panZoom(cv, cam, () => clamp());
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
export function openRoom(ctx, floor, room) {
  const cap = capOf(floor);
  const users = ctx.users().filter(u => u.dorm && u.dorm.floor === floor && u.dorm.room === room);
  openSuite(ctx, {
    tier: cap, title: `${floor}0${room}호`, sub: `${cap}인실 · ${users.length}명 · 두 손가락으로 확대`,
    residents: Array.from({ length: cap }, (_, i) => users.find(u => u.dorm.bed === i)),
    back: () => openDorm(ctx, floor), reopen: () => openRoom(ctx, floor, room),
  });
}
// 2인실(3층)·1인실(4층) 해금 후 들어갈 방 고르기. 꽉 찬 방은 못 고르고, 누가 있으면 한 번 물어봄
export function pickRoom(ctx, floor, back) {
  const cap = capOf(floor), my = ctx.me().uid, b = ctx.openFull();
  const inRoom = r => ctx.users().filter(u => u.uid !== my && u.dorm && u.dorm.floor === floor && u.dorm.room === r);
  const move = async r => {
    const used = new Set(inRoom(r).map(u => u.dorm.bed)), bed = [...Array(cap).keys()].find(i => !used.has(i));
    if (bed === undefined) return ctx.toast('방이 꽉 찼어요');
    try { await ctx.api.updateProfile(my, { dorm: { floor, room: r, bed } }); ctx.toast(`${floor}0${r}호에 입실했어요!`); openRoom(ctx, floor, r); } catch (e) { ctx.toast(e.message); }
  };
  const render = (ask = 0) => {
    b.innerHTML = `
      <div class="ghead"><span class="gtitle">${cap}인실 방 고르기</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
      <p class="muted-w">${floor}층에서 들어갈 방을 골라 주세요. 꽉 찬 방은 고를 수 없어요.</p>
      <div class="room-pick">${[1, 2, 3, 4].map(r => { const p = inRoom(r), full = p.length >= cap;
        return `<button data-r="${r}" ${full ? 'disabled' : ''}><b>${floor}0${r}호</b><span>${p.length}/${cap}명</span><small>${full ? '꽉 찼어요' : p.length ? esc(p.map(dn).join(', ')) : '빈 방'}</small></button>`; }).join('')}</div>
      ${ask ? `<div class="pick-ask"><div class="card-w"><p>이미 <b>${esc(inRoom(ask).map(dn).join(', '))}</b>님이 입실해 있어요.<br>${floor}0${ask}호 남은 자리에 들어갈까요?</p>
        <div class="row ed-actions"><button class="btn" data-no>다른 방 보기</button><button class="btn primary" data-yes>들어가기</button></div></div></div>` : ''}`;
    b.querySelector('[data-x]').onclick = back;
    b.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { const r = +el.dataset.r; inRoom(r).length ? render(r) : move(r); });
    if (ask) { b.querySelector('[data-no]').onclick = () => render(); b.querySelector('[data-yes]').onclick = () => move(ask); }
  };
  render();
}

export function decorate(ctx, reopen) {
  const pf = ctx.profile();
  const owned = pf.owned || [];
  const has = x => !x.price && !ITEMS.find(i => i.id === x.id) || owned.includes(x.id);
  const walls = WALLS.filter(has), floors = FLOORS.filter(has), beds = BEDS.filter(has), desks = DESKS.filter(has);
  const decor = owned.map(itemById).filter(it => it?.type === 'decor' && it.sp);
  let st = { wall: wallOf(pf).id, floor: floorOf(pf).id, bed: bedOf(pf).id, desk: deskOf(pf).id, items: (pf.deco?.items || []).filter(id => decor.some(d => d.id === id)), pos: { ...(pf.deco?.pos || {}) }, rot: { ...(pf.deco?.rot || {}) } };
  const SLOT_NAME = { wall: '벽', floor: '바닥', rug: '러그', top: '벽 위쪽' };
  const b = ctx.openFull();
  const pic = (x, key) => `<button class="${st[key] === x.id ? 'on' : ''}" data-k="${key}" data-v="${x.id}">${sprHTML(x.thumb || x.sp, 44)}<span>${esc(x.name)}</span></button>`;
  const render = () => {
    b.innerHTML = `
      <div class="deco-top"><div class="ghead"><span class="gtitle">내 방 꾸미기</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
        <button class="btn primary wide" data-move>가구 위치 옮기기</button></div>
      <p class="muted-w deco-tip">새 벽지·바닥·가구는 기숙사 지하 1층 복지동에서 살 수 있어요.</p>
      <h3 class="ed-h">벽지</h3><div class="deco-grid">${walls.map(x => pic(x, 'wall')).join('')}</div>
      <h3 class="ed-h">바닥</h3><div class="deco-grid">${floors.map(x => pic(x, 'floor')).join('')}</div>
      <h3 class="ed-h">침대</h3><div class="deco-grid">${beds.map(x => pic(x, 'bed')).join('')}</div>
      <h3 class="ed-h">책상</h3><div class="deco-grid">${desks.map(x => pic(x, 'desk')).join('')}</div>
      <h3 class="ed-h">소품 <small class="muted-w">벽 ${slotMax(tierOf(pf)).wall}개 · 바닥 ${slotMax(tierOf(pf)).floor}개 · 러그 1개 · 전구 1개</small></h3>
      ${decor.length ? `<div class="deco-grid">${decor.map(it => `<button class="${st.items.includes(it.id) ? 'on' : ''}" data-d="${it.id}">${sprHTML(it.sp, 44)}<span>${esc(it.name)}</span></button>`).join('')}</div>` : '<p class="muted-w">아직 소품이 없어요. 기숙사 복지동에서 사 보세요.</p>'}
      <div class="row ed-actions"><button class="btn primary wide" data-save>저장하기</button></div>`;
    b.querySelector('[data-x]').onclick = () => reopen();
    b.querySelectorAll('[data-k]').forEach(el => el.onclick = () => { st[el.dataset.k] = el.dataset.v; render(); });
    b.querySelectorAll('[data-d]').forEach(el => el.onclick = () => {
      const id = el.dataset.d, it = itemById(id);
      if (st.items.includes(id)) st.items = st.items.filter(x => x !== id);
      else {
        const same = st.items.filter(x => itemById(x)?.slot === it.slot);
        const SLOT_MAX = slotMax(tierOf(pf));
        if (same.length >= SLOT_MAX[it.slot]) { if (SLOT_MAX[it.slot] === 1) st.items = st.items.filter(x => x !== same[0]); else return ctx.toast(`${SLOT_NAME[it.slot]}에는 ${SLOT_MAX[it.slot]}개까지 놓을 수 있어요`); }
        st.items = [...st.items, id];
      }
      render();
    });
    b.querySelector('[data-move]').onclick = () => arrange(ctx, b, pf, st, render);
    b.querySelector('[data-save]').onclick = async () => {
      const keep = new Set(['bed', 'desk', ...st.items]);
      st.pos = Object.fromEntries(Object.entries(st.pos).filter(([key]) => keep.has(key)));
      st.rot = Object.fromEntries(Object.entries(st.rot || {}).filter(([key, v]) => keep.has(key) && v));
      try { await ctx.api.updateProfile(ctx.me().uid, { deco: st }); ctx.toast('저장했어요'); reopen(); } catch (e) { ctx.toast(e.message); }
    };
  };
  render();
}

// 내 방 가구를 손가락으로 끌어서 옮기기
function arrange(ctx, b, pf, st, back) {
  const tier = tierOf(pf), [, , zw, zh] = LAYOUT[tier].rooms[0], k = 1.25;
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">위치 옮기기</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p class="muted-w">가구를 손가락으로 끌어서 옮겨 보세요.</p>
    <canvas class="arrange-cv"></canvas>
    <div class="row ed-actions"><button class="btn" data-reset>처음 위치로</button><button class="btn" data-rot disabled>방향 돌리기</button><button class="btn primary" data-ok>다 옮겼어요</button></div>`;
  const cv = b.querySelector('canvas'), g = cv.getContext('2d');
  const cw = Math.min(b.clientWidth - 32, 520), ch = cw * zh / zw, dpr = devicePixelRatio || 1;
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; cv.width = cw * dpr; cv.height = ch * dpr;
  let hits = [], drag = null, sel = null;
  st.rot = st.rot || {};
  const rotBtn = b.querySelector('[data-rot]');
  const draw = () => {
    rotBtn.disabled = !(sel && itemById(sel)?.alt);
    hits = [];
    g.setTransform(dpr * cw / zw, 0, 0, dpr * cw / zw, 0, 0); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, zw, zh);
    paintZone(g, 0, 0, zw, zh, { ...pf, deco: st }, 0, { k, tier, hits });
    if (drag) {
      // 칸(격자) 보여 주기: 벽 구역·바닥 구역
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1;
      for (let x = 0; x <= zw; x += G) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, zh); g.stroke(); }
      for (let y = FY; y <= zh; y += G) { g.beginPath(); g.moveTo(0, y); g.lineTo(zw, y); g.stroke(); }
      for (let y = FY; y >= 0; y -= G) { g.beginPath(); g.moveTo(0, y); g.lineTo(zw, y); g.stroke(); }
      const h = drag.r; g.strokeStyle = drag.bad ? '#e5484d' : '#1f3a8a'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(h.x - 2, h.y - 2, h.w + 4, h.h + 4); g.setLineDash([]);
    }
  };
  // 규칙: 가구는 칸(G)에 맞춰 붙고, 벽 가구(액자·창문 등)는 벽에만, 바닥 가구는 바닥에만. 같은 층(벽/바닥)끼리 겹치면 안 놓임
  const G = 8 * 1.92 * k, FY = Math.round(zh * .46);
  const layer = key => key === 'bed' || key === 'desk' ? 'floor' : ({ wall: 'wall', top: 'wall', rug: 'rug' }[itemById(key)?.slot] || 'floor');
  const foot = h => layer(h.key) === 'wall' ? [h.x, h.y, h.w, h.h] : (d => [h.x, h.y + h.h - d, h.w, d])(Math.max(G, h.key === 'bed' ? h.h * .85 : h.h * .45));
  const overlap = (a, b) => a[0] < b[0] + b[2] - 1 && b[0] < a[0] + a[2] - 1 && a[1] < b[1] + b[3] - 1 && b[1] < a[1] + a[3] - 1;
  const clash = key => { const me = hits.find(h => h.key === key); if (!me) return false; const L = layer(key);
    return hits.some(h => h.key !== key && layer(h.key) === L && overlap(foot(me), foot(h))); };
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * zw / r.width, (e.clientY - r.top) * zh / r.height]; };
  cv.onpointerdown = e => {
    const [x, y] = pt(e);
    const h = [...hits].reverse().find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (!h) return;
    cv.setPointerCapture(e.pointerId);
    sel = h.key; drag = { key: h.key, sx: x, sy: y, left: h.x, by: h.y + h.h, w: h.w, hh: h.h, r: h, prev: st.pos[h.key], bad: false }; draw();
  };
  cv.onpointermove = e => {
    if (!drag) return;
    const [x, y] = pt(e), L = layer(drag.key), { w, hh } = drag;
    let left = Math.round((drag.left + x - drag.sx) / G) * G;
    let by = FY + Math.round((drag.by + y - drag.sy - FY) / G) * G;
    left = Math.max(0, Math.min(Math.floor((zw - w) / G) * G, left));
    if (L === 'wall') by = Math.max(FY - Math.floor((FY - hh) / G) * G, Math.min(FY - G, by)); // 벽 안에서만
    else by = Math.max(FY + G, Math.min(FY + Math.floor((zh - FY) / G) * G, by));             // 바닥 안에서만
    st.pos[drag.key] = [(left + w / 2) / zw, by / zh];
    draw(); drag.r = hits.find(h => h.key === drag.key) || drag.r; drag.bad = clash(drag.key); draw();
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (drag?.bad) { if (drag.prev) st.pos[drag.key] = drag.prev; else delete st.pos[drag.key]; ctx.toast('다른 가구랑 겹쳐서 놓을 수 없어요'); }
    drag = null; draw();
  };
  rotBtn.onclick = () => { const al = itemById(sel)?.alt; if (!al) return; st.rot[sel] = ((st.rot[sel] || 0) + 1) % (al.length + 1); draw(); };
  b.querySelector('[data-reset]').onclick = () => { st.pos = {}; draw(); };
  b.querySelector('[data-x]').onclick = b.querySelector('[data-ok]').onclick = () => back();
  draw(); setTimeout(draw, 300);
}

// 관리자: 방 배정
function assignRooms(ctx, floor) {
  const users = ctx.users().slice().sort((a, b) => dn(a).localeCompare(dn(b)));
  const b = ctx.openFull();
  const opts = [];
  for (let f = 1; f <= DORM.floors; f++) for (let r = 1; r <= DORM.roomsPerFloor; r++) for (let bd = 0; bd < capOf(f); bd++) opts.push({ v: `${f}-${r}-${bd}`, l: `${f}0${r}호 ${bd + 1}번 침대 (${capOf(f)}인실)` });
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

/* ---------- 본관 학사 사무실 ---------- */
function listPage(ctx, title, back, html) {
  const b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${esc(title)}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>${html}`;
  b.querySelector('[data-x]').onclick = back;
  return b;
}
export function openOffice(ctx) {
  const pf = ctx.profile(), g = pf.grades || {};
  const pr = progress(pf);
  const admin = pf.role === 'admin', gd = gradDays(ctx.settings());
  const users = ctx.users();
  const b = listPage(ctx, '학사 사무실', () => openMainHall(ctx), `
    <div class="card-w"><b>${esc(dn(pf))}</b> · ${collegeOf(pf)?.name || '전공 미정'} ${yearLabel(pr)} · Lv.${levelOf(pf)}<br>평점 <b>${pr.gpa.toFixed(2)}</b> / 4.5 · 이수 ${pr.credits}학점
      <div class="bar" style="margin-top:8px"><i style="width:${pr.yearDone / YEARS * 100}%"></i></div></div>
    ${yearGate(pr)}
    <h3 class="ed-h">성적표</h3>
    ${[...Array(YEARS)].map((_, i) => i + 1).map(y => { const cs = ALL_COURSES.filter(c => c.year === y && g[c.id] !== undefined); if (!cs.length) return '';
      return `<div class="yr-row"><div class="row"><span>${y}학년</span><span class="muted-w">평점 ${yearGpa(pf, y).toFixed(2)}</span></div>${cs.map(c => `<div class="row gr-row"><span>${esc(c.name)} <small>${c.credit}학점</small></span><span class="row" style="gap:8px"><b>${letter(g[c.id])}</b>${g[c.id] < 3.5 && !pr.graduated ? `<button class="btn small" data-re="${c.id}">재수강 ⚡2</button>` : ''}</span></div>`).join('')}</div>`; }).join('') || '<p class="muted-w">아직 받은 성적이 없어요.</p>'}
    ${admin ? `<h3 class="ed-h">관리자 · 학사일정 날짜</h3>
      <p class="muted-w">시험은 그날 0시부터 볼 수 있어요. 졸업 심사와 졸업식은 달력에 보여 주기만 해요. 학사일정 달력도 같이 바뀌어요.</p>
      <div class="exam-days">${[1, 2, 3, 4].map(y => `<label>${y}학년 시험<input class="input" type="date" data-y="${y}" value="${esc(examDay(ctx.settings(), y))}"></label>`).join('')}${[['from', '졸업 심사 시작'], ['to', '졸업 심사 끝'], ['party', '졸업식']].map(([k, t]) => `<label>${t}<input class="input" type="date" data-g="${k}" value="${esc(gd[k])}"></label>`).join('')}</div>
      <button class="btn primary wide" data-days>날짜 저장하기</button>
      <h3 class="ed-h">친구들 학년</h3>
      <div class="assign">${users.map(u => { const p = progress(u); return `<div class="assign-row"><span>${esc(dn(u))}</span><span class="muted-w">${collegeOf(u)?.name || '전공 미정'} · ${yearLabel(p)} · ${p.gpa.toFixed(2)}</span></div>`; }).join('')}</div>` : ''}`);
  b.querySelectorAll('[data-re]').forEach(el => el.onclick = () => takeExam(ctx, courseById(el.dataset.re), () => openOffice(ctx), true));
  const save = b.querySelector('[data-days]');
  if (save) save.onclick = async () => {
    const days = [...b.querySelectorAll('[data-y]')].map(el => el.value), grad = Object.fromEntries([...b.querySelectorAll('[data-g]')].map(el => [el.dataset.g, el.value]));
    if (days.some((d, i) => !d || d < days[i - 1])) return ctx.toast('날짜를 모두 적고, 학년 순서대로 넣어 주세요');
    if (!grad.from || !grad.to || !grad.party || grad.to < grad.from) return ctx.toast('졸업 심사와 졸업식 날짜를 확인해 주세요');
    try { await ctx.api.setSettings({ exams: Object.fromEntries(days.map((d, i) => [i + 1, d])), grad }); ctx.toast('학사일정을 저장했어요'); setTimeout(() => openOffice(ctx), 200); } catch (e) { ctx.toast(e.message); }
  };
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
