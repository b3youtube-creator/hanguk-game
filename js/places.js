// 장소 내부: 본관, 도서관, 카페, 기숙사
import { draw as drawAvatar, normalize, H as AH } from './avatar.js';
import { courseFacts, BOOKS, SUBJECT_NAMES, DORM, WALLS, FLOORS, BEDS, DESKS, ITEMS, DAYS } from './data.js';
import { ALL_COURSES, courseById, coursesFor, progress, yearLabel, letter, gradeOf, examPoints, collegeOf, levelOf, MAX_CREDIT, MIN_CREDIT, SEMS, semGpa, creditBlock } from './study.js';
import * as campus from './campus.js';
import { drawSpr, size, sprHTML, fillTile } from './furniture.js';
const TILE = 2.4; // 바닥 타일 1칸(픽셀)당 크기

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dn = u => (u && (u.name || u.id)) || '?';
const itemById = id => ITEMS.find(i => i.id === id);

/* ---------- 장면 공통 ---------- */
export function scene(ctx, { title, sub, paint, spots, actors = [], back, bg, bar, world, tick }) {
  // world: 손가락으로 끌어서 둘러보는 넓은 그림 {w, h, focus:{x,y}}. paint·actors 좌표는 world 단위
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
  let lastT = performance.now();
  const loop = now => {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (tick) tick(dt);
    if (W) {
      g.imageSmoothingEnabled = false;
      if (world) { g.fillStyle = '#4a3726'; g.fillRect(0, 0, W, H); g.save(); g.translate(-Math.round(cam.x), -Math.round(cam.y)); g.scale(cam.z, cam.z); paint(g, world.w, world.h, (now - t0) / 1000); }
      else paint(g, W, H, (now - t0) / 1000);
      blinkT -= 1 / 60; if (blinkT < -.15) blinkT = 2 + Math.random() * 3;
      for (const a of world ? [...actors].sort((p, q) => p.y - q.y) : actors) {
        const x = world ? a.x : box ? box.x + a.x / 100 * box.w : a.x * W / 100, y = world ? a.y : box ? box.y + a.y / 100 * box.h : a.y * H / 100, sc = a.sc || (W < 520 ? 1.5 : 2);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y, 7 * sc, 2.2 * sc, 0, 0, 7); g.fill();
        drawAvatar(g, a.av, x, y + 2, sc, { pose: a.pose, blink: blinkT < 0, flip: a.flip, frame: a.frame });
        if (a.label) {
          g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
          const tw = g.measureText(a.label).width + 12, ty = y - (AH - 12) * sc;
          g.fillStyle = a.me ? '#3a6ee8' : 'rgba(20,25,43,.72)'; g.beginPath(); g.roundRect(x - tw / 2, ty - 15, tw, 19, 9); g.fill();
          g.fillStyle = '#fff'; g.fillText(a.label, x, ty - 1);
        }
      }
    }
    if (world && W) g.restore();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  if (world) {
    // 한 손가락: 끌어서 이동, 두 손가락: 벌리고 오므려서 확대·축소 (마우스 휠도)
    cv.style.touchAction = 'none';
    const pts = new Map();
    let drag = null, pinch = null;
    const zoomAt = (z, sx, sy) => {
      z = Math.min(cam.max, Math.max(cam.min, z));
      const wx = (cam.x + sx) / cam.z, wy = (cam.y + sy) / cam.z;
      cam.z = z; cam.x = wx * z - sx; cam.y = wy * z - sy; clampCam();
    };
    const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e));
      if (pts.size === 1) { const [x, y] = local(e); drag = { x, y, cx: cam.x, cy: cam.y }; pinch = null; }
      else if (pts.size === 2) { const [a, b2] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b2[0], a[1] - b2[1]), z: cam.z }; drag = null; }
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, local(e));
      if (pinch && pts.size >= 2) {
        const [a, b2] = [...pts.values()], d = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
        zoomAt(pinch.z * d / Math.max(1, pinch.d), (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2);
      } else if (drag) { const [x, y] = local(e); cam.x = drag.cx - (x - drag.x); cam.y = drag.cy - (y - drag.y); clampCam(); }
    });
    const up = e => {
      pts.delete(e.pointerId);
      if (pts.size === 1) { const [x, y] = [...pts.values()][0]; drag = { x, y, cx: cam.x, cy: cam.y }; pinch = null; }
      if (!pts.size) { drag = null; pinch = null; }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomAt(cam.z * Math.exp(-e.deltaY * .0015), x, y); }, { passive: false });
  }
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
    title: `본관 · ${collegeOf(pf)?.name || ''}`, sub: yearLabel(pr),
    bg: { src: 'assets/hall.jpg', w: 852, h: 1846 },
    spots: [
      { label: '강의실', x: 18, y: 30, w: 17, h: 17, go: () => ctx.openClassroom() },
      { label: '과제실', x: 42, y: 30, w: 17, h: 17, go: () => ctx.openHomework() },
      { label: '학사 사무실', x: 67, y: 30, w: 17, h: 17, go: () => ctx.openOffice() },
      { label: '교수 면담', x: 12, y: 56, w: 34, h: 8, keep: true, go: () => campus.professor(ctx) },
      { label: '장학금 신청', x: 54, y: 56, w: 34, h: 8, keep: true, go: () => campus.scholarship(ctx) },
      { label: '논문 쓰기', x: 12, y: 80, w: 34, h: 8, go: () => campus.thesis(ctx) },
      { label: '졸업 심사', x: 54, y: 80, w: 34, h: 8, keep: true, go: () => campus.graduation(ctx) },
    ],
    actors: [{ av: normalize(pf.avatar), x: 50, y: 77, me: true }],
  });
}

/* ---------- 도서관 ---------- */
export function openLibrary(ctx, more = null) {
  if (!more) return campus.openLibraryPlace(ctx); // 새 활동(스터디·근로) 버튼을 붙여서 다시 부름
  const pf = ctx.profile();
  scene(ctx, {
    title: '도서관', sub: '책을 읽고 과제를 준비해요',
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

// 서가: 수강 중인 과목의 책
export function openShelf(ctx) {
  const pf = ctx.profile(), st = pf.courses || {}, rd = pf.read || {};
  const mine = progress(pf, 4).taking;
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">서가</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p style="margin:0 0 12px;opacity:.85">이번 학기 과목의 책을 빌려 읽으면 본관 과제실에서 과제를 낼 수 있어요.</p>
    <div class="books">${mine.length ? mine.map(c => { const bk = BOOKS[c.subject]; return `<button class="book" data-c="${c.id}" style="--bc:${bk.color}"><span class="spine"></span><b>${esc(bk.title)}</b><small>${esc(c.name)} · ${rd[c.id] ? '읽음' : '안 읽음'}</small></button>`; }).join('')
      : '<p class="muted-w">수강 중인 과목이 없어요. 본관 강의실이나 시간표에서 수강 신청부터 해 주세요.</p>'}</div>`;
  b.querySelector('[data-x]').onclick = () => openLibrary(ctx);
  b.querySelectorAll('[data-c]').forEach(el => el.onclick = () => readBook(ctx, courseById(el.dataset.c)));
}
function readBook(ctx, c) {
  const bk = BOOKS[c.subject];
  const facts = courseFacts(c);
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">${esc(bk.title)}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <div class="page"><small>${esc(c.name)} · ${SUBJECT_NAMES[c.subject]}</small>
      ${facts.map(([q, o, a], i) => `<p><b>${i + 1}.</b> ${esc(q.replace(/\?$/, ''))} → <b>${esc(o[a])}</b></p>`).join('')}
      <p class="muted">시험은 여기 나온 내용에서만 나와요. 잘 기억해 두세요!</p></div>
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
      ['MENU', '아메리카노 500', '라떼 ·', '케이크 ·'].forEach((s, i) => g.fillText(s, W * .1, fy * .14 + 20 + i * 16));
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
      ...campus.cafeSpots(ctx),
      { label: '자리에 앉기', x: 60, y: 62, w: 32, h: 14, keep: true, go: () => { sitting = !sitting; Object.assign(actors[0], sitting ? { x: 75, y: 72, pose: 'sit' } : { x: 50, y: 90, pose: 'stand' }); } },
    ],
    actors,
  });
  return sc;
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
  DOORS.forEach(([x, y, w, h], i) => { const r = i + 1; spots.push({ label: `${floor}0${r}호 ${inRoom(floor, r).length}/${cap}`, x, y, w, h, go: () => openRoom(ctx, floor, r) }); });
  // 해금했는데 아직 그 층으로 이사 안 했으면 방 고르기
  const want = owned.includes('room1') && pf.dorm?.floor !== 4 ? 4 : owned.includes('room2') && ![3, 4].includes(pf.dorm?.floor) ? 3 : 0;
  if (want) spots.push({ label: `${capOf(want)}인실 방 고르기`, x: 30, y: 68, w: 40, h: 6, go: () => pickRoom(ctx, want, () => openDorm(ctx, floor)) });
  else if (pf.dorm && pf.dorm.floor !== floor) spots.push({ label: `내 방(${pf.dorm.floor}0${pf.dorm.room}호) 가기`, x: 30, y: 68, w: 40, h: 6, go: () => openRoom(ctx, pf.dorm.floor, pf.dorm.room) });
  if (admin) spots.push({ label: '방 배정 (관리자)', x: 30, y: 78, w: 40, h: 6, go: () => assignRooms(ctx, floor) });
  scene(ctx, {
    bar: dormBar(ctx, floor),
    title: '', sub: `${floor}층 · ${cap}인실` + (pf.dorm ? ` · 내 방 ${pf.dorm.floor}0${pf.dorm.room}호` : ' · 아직 방이 없어요'),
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
      drawAvatar(g, o.lying.av, bcx, top + bh * .03 + AH * sc, sc, { blink: true });
      g.restore();
      drawSpr(g, bed.sp.replace('bed', 'quilt'), bcx, bby, k);
      const yy = top + bh * .1;
      g.font = '700 13px Pretendard Variable, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#5a6aa8'; g.fillText('z', bcx + bw * .32, yy - 6 - Math.sin(t * 2) * 3); g.font = '700 10px Pretendard Variable, sans-serif'; g.fillText('z', bcx + bw * .5, yy - 18 - Math.sin(t * 2 + 1) * 3);
      g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
      const lb = o.lying.label, tw = g.measureText(lb).width + 12, ly = bby - bh - 4;
      g.fillStyle = o.lying.me ? '#3a6ee8' : 'rgba(20,25,43,.72)'; g.beginPath(); g.roundRect(bcx - tw / 2, ly - 15, tw, 19, 9); g.fill(); g.fillStyle = '#fff'; g.fillText(lb, bcx, ly - 1);
    }
  } });
  const floorSlots = [[zx + zw * .5, fy + zh * .1], [zx + zw * .85, zy + zh * .99], [zx + zw * .63, zy + zh * .97], [zx + zw * .45, zy + zh * .8], [zx + zw * .74, zy + zh * .76], [zx + zw * .36, zy + zh * .99], [zx + zw * .6, fy + zh * .12]];
  by('floor').slice(0, cap.floor).forEach((it, i) => list.push({ y: P(it.id, ...floorSlots[i])[1], f: () => put(it.id, it.sp, floorSlots[i][0], floorSlots[i][1], k) }));
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  g.restore();
  return { bx: bcx, by: bby, bh };
}

// 기숙사 구조. rooms: 개인 방 [x, y, w, h, 문 위치('bottom' 아래 벽 / 'wall' 방 안쪽 벽)], living: 거실
const DOOR = [.42, .6];
const LAYOUT = {
  4: { w: 720, h: 980, living: [0, 320, 720, 340], rooms: [[0, 0, 360, 320, 'bottom'], [360, 0, 360, 320, 'bottom'], [0, 660, 360, 320, 'wall'], [360, 660, 360, 320, 'wall']] },
  2: { w: 840, h: 700, living: [0, 380, 840, 320], rooms: [[0, 0, 420, 380, 'bottom'], [420, 0, 420, 380, 'bottom']] },
  1: { w: 760, h: 720, living: [0, 420, 760, 300], rooms: [[0, 0, 760, 420, 'bottom']] },
};
function paintLiving(g, L) {
  const [x0, y0, w, lh] = L.living;
  const cx = x0 + w / 2, cy = y0 + lh * .62, K = 1.25;
  if (L !== LAYOUT[1]) { // 4인실·2인실 거실: 바닥 2번 + 소파 1번만 (단순하게)
    R(g, x0, y0, w, lh, '#c79f74'); fillTile(g, 'floor2', x0, y0, w, lh, TILE);
    drawSpr(g, 'sofa1', cx, cy, K);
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
  const wt = 8, wc = '#5a4029', [lx, ly, lw, lh] = L.living;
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
    const to = Math.random() < .6 ? a.home : 'L', r = floorRect(L, to), tgt = [rnd2(r[0], r[2]), rnd2(r[1], r[3])];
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
// 집 하나 그리기: tier 4·2·1, residents: 방 순서대로 사람(없으면 빈 방)
function openSuite(ctx, { tier, title, sub, residents, back, reopen }) {
  const L = LAYOUT[tier], pf = ctx.profile(), my = ctx.me().uid;
  const people = residents.map(u => u && (u.uid === my ? { ...u, ...pf, uid: my } : u));
  const lying = u => !!(u && u.rest);
  const actors = people.map((u, i) => {
    if (!u || lying(u)) return null;
    const r = floorRect(L, i);
    const a = { i, home: i, at: i, av: normalize(u.avatar), x: rnd2(r[0], r[2]), y: rnd2(r[1], r[3]), sc: 1.05, label: dn(u), me: u.uid === my, frame: 0 };
    a.step = walker(L, a);
    return a;
  }).filter(Boolean);
  const mine = people.some(u => u && u.uid === my);
  const meLying = mine && lying(pf);
  const setRest = rest => async () => { try { await ctx.api.updateProfile(my, { rest }); } catch (e) { ctx.toast(e.message); } reopen(); };
  scene(ctx, {
    title, sub,
    world: { w: L.w, h: L.h },
    tick: dt => actors.forEach(a => a.step(dt)),
    paint(g, W, H, t) {
      R(g, 0, 0, W, H, '#4a3726');
      paintLiving(g, L);
      L.rooms.forEach(([zx, zy, zw, zh, door], i) => {
        const u = people[i];
        const z = paintZone(g, zx, zy, zw, zh, u, t, { k: 1.25, tier, door: door === 'wall' ? DOOR : null, lying: lying(u) ? { av: normalize(u.avatar), label: dn(u), me: u.uid === my } : null });
        if (!u) { g.font = '600 13px Pretendard Variable, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(20,25,43,.6)'; g.beginPath(); g.roundRect(z.bx - 28, z.by - z.bh * .55 - 14, 56, 22, 11); g.fill(); g.fillStyle = '#fff'; g.fillText('빈 방', z.bx, z.by - z.bh * .55 + 1); }
      });
      paintWalls(g, L);
    },
    spots: mine ? [
      { label: meLying ? '일어나기' : '침대에 눕기', x: 6, y: 91, w: 42, h: 7, go: setRest(!meLying) },
      { label: '내 방 꾸미기', x: 52, y: 91, w: 42, h: 7, go: () => decorate(ctx, reopen) },
    ] : [],
    actors,
    back,
  });
}
// 하단 '기숙사' 탭: 내 방만 크게 그림 (움직이는 그림). 멈추는 함수를 돌려줌
export function myRoomCanvas(cv, getUser) {
  const g = cv.getContext('2d'); let raf = 0, a = null, last = performance.now();
  const loop = now => {
    if (!cv.isConnected) return;
    raf = requestAnimationFrame(loop);
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const u = getUser(), tier = tierOf(u), [, , zw, zh] = LAYOUT[tier].rooms[0], t = now / 1000, z = Math.min(W / zw, H / zh), me = { av: normalize(u.avatar), label: dn(u), me: true };
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#f3f5f9'; g.fillRect(0, 0, W, H);
    g.translate((W - zw * z) / 2, (H - zh * z) / 2); g.scale(z, z);
    paintZone(g, 0, 0, zw, zh, u, t, { k: 1.25, tier, lying: u.rest ? me : null });
    if (u.rest) { a = null; return; }
    if (!a || a.zw !== zw) a = { zw, x: zw * .5, y: zh * .85, frame: 0, ft: 0, wait: 1 };
    if (a.to) { const dx = a.to[0] - a.x, dy = a.to[1] - a.y, l = Math.hypot(dx, dy); if (l < 2) { a.to = null; a.frame = 0; a.wait = 1 + Math.random() * 3; } else { const v = Math.min(l, 46 * dt); a.x += dx / l * v; a.y += dy / l * v; if (Math.abs(dx) > 1) a.flip = dx < 0; a.ft += dt; if (a.ft > .22) { a.ft = 0; a.frame ^= 1; } } }
    else if ((a.wait -= dt) <= 0) a.to = [zw * (.3 + Math.random() * .6), zh * (.62 + Math.random() * .34)];
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(a.x, a.y, 9, 3, 0, 0, 7); g.fill();
    drawAvatar(g, me.av, a.x, a.y + 2, 1.05, { frame: a.frame, flip: a.flip, blink: t % 4 < .15 });
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
export function openRoom(ctx, floor, room, home = null) {
  const cap = capOf(floor);
  const users = ctx.users().filter(u => u.dorm && u.dorm.floor === floor && u.dorm.room === room);
  openSuite(ctx, {
    tier: cap, title: `${floor}0${room}호`, sub: `${cap}인실 · ${users.length}명 · 두 손가락으로 확대`,
    residents: Array.from({ length: cap }, (_, i) => users.find(u => u.dorm.bed === i)),
    back: home || (() => openDorm(ctx, floor)), reopen: () => openRoom(ctx, floor, room, home),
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
      <div class="ghead"><span class="gtitle">내 방 꾸미기</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
      <h3 class="ed-h">벽지</h3><div class="deco-grid">${walls.map(x => pic(x, 'wall')).join('')}</div>
      <h3 class="ed-h">바닥</h3><div class="deco-grid">${floors.map(x => pic(x, 'floor')).join('')}</div>
      <h3 class="ed-h">침대</h3><div class="deco-grid">${beds.map(x => pic(x, 'bed')).join('')}</div>
      <h3 class="ed-h">책상</h3><div class="deco-grid">${desks.map(x => pic(x, 'desk')).join('')}</div>
      <h3 class="ed-h">소품 <small class="muted-w">벽 ${slotMax(tierOf(pf)).wall}개 · 바닥 ${slotMax(tierOf(pf)).floor}개 · 러그 1개 · 전구 1개</small></h3>
      ${decor.length ? `<div class="deco-grid">${decor.map(it => `<button class="${st.items.includes(it.id) ? 'on' : ''}" data-d="${it.id}">${sprHTML(it.sp, 44)}<span>${esc(it.name)}</span></button>`).join('')}</div>` : '<p class="muted-w">아직 소품이 없어요. 기숙사 복지동에서 사 보세요.</p>'}
      <p class="muted-w">새 벽지·바닥·가구는 기숙사 지하 1층 복지동에서 살 수 있어요.</p>
      <div class="row ed-actions"><button class="btn" data-move>위치 옮기기</button><button class="btn primary" data-save>저장하기</button></div>`;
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
      const h = drag.r; g.strokeStyle = drag.bad ? '#e5484d' : '#3a6ee8'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(h.x - 2, h.y - 2, h.w + 4, h.h + 4); g.setLineDash([]);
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

/* ---------- 본관: 강의실 · 과제실 · 학사 사무실 ---------- */
function listPage(ctx, title, back, html) {
  const b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${esc(title)}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>${html}`;
  b.querySelector('[data-x]').onclick = back;
  return b;
}
const courseLine = (c, right, note = '') => `<div class="course"><span class="sw" style="background:${c.color}"></span><div class="ci"><b>${esc(c.name)}</b><span>${DAYS[c.day]} ${c.start}:00~${c.start + c.len}:00 · ${c.credit}학점 · ${SUBJECT_NAMES[c.subject]}${note ? ` · ${note}` : ''}</span></div><div class="row" style="gap:6px">${right}</div></div>`;

function yearGate(pr, maxYear) {
  if (pr.graduated) return '<div class="card-w">🎓 한국대학교를 졸업했어요. 축하해요!</div>';
  if (pr.finished) return '<div class="card-w">8학기를 모두 마쳤어요! 본관의 <b>졸업 심사</b>에서 남은 요건을 확인해 보세요.</div>';
  if (pr.locked) return `<div class="card-w">${pr.year - 1}학년을 모두 마쳤어요. 관리자가 ${pr.year}학년을 열면 다음 학기가 시작돼요. (지금 열린 학년: ${maxYear}학년까지)</div>`;
  return '';
}
// 수강 신청 목록 (강의실·시간표에서 같이 씀)
export function enrollHTML(ctx) {
  const pf = ctx.profile(), st = pf.courses || {}, g = pf.grades || {}, pr = progress(pf, ctx.settings().maxYear);
  const row = c => {
    const on = st[c.id] === 'enrolled' || g[c.id] !== undefined, started = pf.hw?.[c.id] || pf.att?.[c.id];
    const right = g[c.id] !== undefined ? `<span class="tag">${letter(g[c.id])}</span>` : on ? `<span class="tag">수강 중</span>${started ? '' : `<button class="btn ghost small" data-drop="${c.id}">빼기</button>`}`
      : creditBlock(pf, pr, c) ? `<span class="muted" style="font-size:12px">${pr.load + c.credit > MAX_CREDIT ? '학점 초과' : '필수 먼저'}</span>` : `<button class="btn ghost small" data-enroll="${c.id}">신청</button>`;
    return courseLine(c, right, c.must ? '<i class="must">필수</i>' : '');
  };
  const all = coursesFor(pf, pr.sem), part = (t, l) => l.length ? `<h4 class="en-h">${t} <small>${l.length}과목</small></h4>${l.map(row).join('')}` : '';
  return part('교양', all.filter(c => !c.major)) + part(`${collegeOf(pf)?.name || ''} 전공`, all.filter(c => c.major));
}
export function bindEnroll(ctx, b, done) {
  const go = (attr, v, msg) => b.querySelectorAll(`[data-${attr}]`).forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ set: { [`courses.${el.dataset[attr]}`]: v } })) { ctx.toast(msg); done(); } });
  go('enroll', 'enrolled', '수강 신청 완료'); go('drop', null, '수강을 취소했어요');
}

export function openClassroom(ctx) {
  const pf = ctx.profile(), g = pf.grades || {}, hw = pf.hw || {}, rd = pf.read || {}, att = pf.att || {};
  const maxYear = ctx.settings().maxYear, pr = progress(pf, maxYear), gate = yearGate(pr, maxYear), mine = pr.taking;
  const b = listPage(ctx, `강의실 · ${yearLabel(pr)}`, () => openMainHall(ctx), gate || `
    <p class="muted-w">강의 듣기(2번까지) → 책 대여해 읽기 → 과제 → 시험 순서예요. 출석 20점, 과제 10점, 시험 70점으로 A+(4.5)부터 F(0)까지 나와요.</p>
    ${mine.length ? `<div class="list">${mine.map(c => {
      const a = att[c.id] || 0;
      if (g[c.id] !== undefined) return courseLine(c, `<span class="tag">${letter(g[c.id])}</span>`);
      const next = !rd[c.id] ? '도서관에서 책 대여' : !hw[c.id] ? '과제실로' : '시험 가능';
      return courseLine(c, `${a < 2 ? `<button class="btn ghost small" data-att="${c.id}">강의 듣기 ⚡1</button>` : ''}${hw[c.id] ? `<button class="btn primary small" data-exam="${c.id}">시험 ⚡1</button>` : ''}`, `출석 ${a}/2 · ${next}`);
    }).join('')}</div>` : '<div class="card-w">이번 학기에 신청한 과목이 없어요. 아래에서 골라 주세요.</div>'}
    ${pr.canFinish ? '<button class="btn primary wide" data-finish style="margin:14px 0">이번 학기 마치기</button>' : ''}
    <h3 class="ed-h">수강 신청 <small class="muted-w">${pr.load} / ${MAX_CREDIT}학점 · ${MIN_CREDIT}학점부터 학기를 마칠 수 있어요</small></h3><div class="list">${enrollHTML(ctx)}</div>`);
  bindEnroll(ctx, b, () => openClassroom(ctx));
  b.querySelectorAll('[data-att]').forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ ap: -1, inc: { [`att.${el.dataset.att}`]: 1, 'stat.know': 1 }, day: 'lec' })) ctx.toast('강의를 들었어요. 출석 +10점, 지식 +1'); openClassroom(ctx); });
  b.querySelectorAll('[data-exam]').forEach(el => el.onclick = () => takeExam(ctx, courseById(el.dataset.exam), () => openClassroom(ctx)));
  const fin = b.querySelector('[data-finish]');
  if (fin) fin.onclick = async () => { fin.disabled = true; const gpa = semGpa(pf, pr.sem); if (await ctx.act({ coins: 2000, set: { semDone: pr.semDone + 1 } })) ctx.toast(`학기를 마쳤어요! 평점 ${gpa.toFixed(2)} · +2,000코인`); openClassroom(ctx); };
}
// 시험: 행동력 1. 재수강이면 더 좋은 성적만 남김
async function takeExam(ctx, c, back, retake = false) {
  if (!await ctx.act({ ap: retake ? -2 : -1 })) return;
  ctx.exam(c, { back, facts: courseFacts(c), onDone: async right => {
    const p = ctx.profile(), old = p.grades?.[c.id], pts = examPoints(right, p.att?.[c.id] || (retake ? 2 : 0)), g = gradeOf(pts), best = retake ? Math.max(old || 0, g) : g;
    const pay = retake ? 0 : Math.round(g * 100);
    const saved = await ctx.act({ coins: pay, set: { [`grades.${c.id}`]: best, [`courses.${c.id}`]: 'passed' } });
    return { saved, big: letter(g), msg: retake ? (g > (old || 0) ? `${letter(old)}에서 ${letter(g)}(으)로 올랐어요!` : `이번엔 ${letter(g)}. 더 좋은 성적 ${letter(best)}이(가) 남아요.`) : `${pts}점 · ${c.credit}학점 ${g ? '이수' : '미이수'}`, pay };
  } });
}

export function openHomework(ctx) {
  const pf = ctx.profile(), g = pf.grades || {}, hw = pf.hw || {}, rd = pf.read || {}, pr = progress(pf, ctx.settings().maxYear);
  const mine = pr.locked ? [] : pr.taking.filter(c => g[c.id] === undefined);
  const b = listPage(ctx, '과제실', () => openMainHall(ctx), `
    <p class="muted-w">도서관에서 그 과목 책을 빌려 읽었으면 과제를 낼 수 있어요. 과제를 내면 <b>200코인</b>을 받고 시험을 볼 수 있어요.</p>
    ${mine.length ? `<div class="list" style="display:grid;gap:8px">${mine.map(c => courseLine(c,
      hw[c.id] ? '<span class="tag">제출함</span>' : rd[c.id] ? `<button class="btn primary small" data-hw="${c.id}">과제 쓰기</button>` : '<span class="tag gray">책 먼저</span>')).join('')}</div>`
      : '<p class="muted-w">과제를 낼 과목이 없어요. 강의실에서 수강 신청을 확인해 주세요.</p>'}`);
  b.querySelectorAll('[data-hw]').forEach(el => el.onclick = () => writeHomework(ctx, courseById(el.dataset.hw)));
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
      if (!await ctx.act({ coins: 200, set: { [`hw.${c.id}`]: true } })) return;
      ctx.toast('과제 제출! +200코인. 이제 강의실에서 시험을 볼 수 있어요');
      openHomework(ctx);
    } catch (e) { ctx.toast(e.message); }
  };
}

export function openOffice(ctx) {
  const pf = ctx.profile(), g = pf.grades || {};
  const maxYear = ctx.settings().maxYear;
  const pr = progress(pf, maxYear);
  const admin = pf.role === 'admin';
  const users = ctx.users();
  const b = listPage(ctx, '학사 사무실', () => openMainHall(ctx), `
    <div class="card-w"><b>${esc(dn(pf))}</b> · ${collegeOf(pf)?.name || '전공 미정'} ${yearLabel(pr)} · Lv.${levelOf(pf)}<br>평점 <b>${pr.gpa.toFixed(2)}</b> / 4.5 · 이수 ${pr.credits}학점
      <div class="bar" style="margin-top:8px"><i style="width:${pr.semDone / SEMS * 100}%"></i></div></div>
    ${yearGate(pr, maxYear)}
    <h3 class="ed-h">성적표</h3>
    ${[...Array(SEMS)].map((_, i) => i + 1).map(s => { const cs = ALL_COURSES.filter(c => c.sem === s && g[c.id] !== undefined); if (!cs.length) return '';
      return `<div class="yr-row"><div class="row"><span>${Math.ceil(s / 2)}학년 ${s % 2 ? 1 : 2}학기</span><span class="muted-w">평점 ${semGpa(pf, s).toFixed(2)}</span></div>${cs.map(c => `<div class="row gr-row"><span>${esc(c.name)} <small>${c.credit}학점</small></span><span class="row" style="gap:8px"><b>${letter(g[c.id])}</b>${g[c.id] < 3.5 && !pr.graduated ? `<button class="btn small" data-re="${c.id}">재수강 ⚡2</button>` : ''}</span></div>`).join('')}</div>`; }).join('') || '<p class="muted-w">아직 받은 성적이 없어요.</p>'}
    ${admin ? `<h3 class="ed-h">관리자 · 학년 열기</h3>
      <p class="muted-w">게임 기간에 맞춰 다음 학년을 열어 주세요. 열린 학년까지만 진행할 수 있어요.</p>
      <div class="ed-choices">${[1, 2, 3, 4].map(y => `<button class="opt-chip ${maxYear === y ? 'on' : ''}" data-y="${y}">${y}학년까지</button>`).join('')}</div>
      <h3 class="ed-h">친구들 학년</h3>
      <div class="assign">${users.map(u => { const p = progress(u, maxYear); return `<div class="assign-row"><span>${esc(dn(u))}</span><span class="muted-w">${collegeOf(u)?.name || '전공 미정'} · ${yearLabel(p)} · ${p.gpa.toFixed(2)}</span></div>`; }).join('')}</div>` : ''}`);
  b.querySelectorAll('[data-re]').forEach(el => el.onclick = () => takeExam(ctx, courseById(el.dataset.re), () => openOffice(ctx), true));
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
