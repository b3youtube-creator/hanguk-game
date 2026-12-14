// 들판: 친구들 캐릭터가 돌아다니며 쉬는 장면
import { draw as drawAvatar, normalize, H as AH } from './avatar.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export function openFieldScene(ctx, { onPuzzle, onEdit }) {
  const b = ctx.openFull();
  b.classList.add('field-wrap');
  b.innerHTML = `
    <div class="field-top"><b>들판</b><span class="muted-w" id="fCount"></span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <canvas id="fieldCv"></canvas>
    <div class="field-bar"><button class="btn small" data-edit>내 캐릭터 꾸미기</button><button class="btn primary small" data-puzzle>퍼즐 하기</button></div>`;
  const cv = b.querySelector('#fieldCv'), g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, actors = new Map(), deco = [], unsub = null, last = performance.now();

  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    // 꽃·나무·벤치 위치 (화면 크기에 맞춰 한 번)
    deco = [];
    for (let i = 0; i < Math.round(W * H / 2600); i++) deco.push({ t: 'f', x: rnd(0, W), y: rnd(60, H), c: ['#fff', '#ffd6e5', '#ffe680', '#cfe0ff'][i % 4] });
    deco.push({ t: 'tree', x: 34, y: 120 }, { t: 'tree', x: W - 40, y: 170 }, { t: 'tree', x: W * .2, y: H - 40 }, { t: 'tree', x: W - 60, y: H - 90 });
    deco.push({ t: 'bench', x: W * .5, y: H * .32 }, { t: 'bench', x: W * .28, y: H * .7 });
    deco.sort((a, b) => a.y - b.y);
  }
  const ro = new ResizeObserver(size); ro.observe(cv);

  function sync(users) {
    const seen = new Set();
    for (const u of users) {
      seen.add(u.uid);
      let a = actors.get(u.uid);
      if (!a) { a = { x: null, y: null, tx: 0, ty: 0, state: 'idle', t: rnd(0, 2), frame: 0, ft: 0, flip: false, blinkT: rnd(1, 4) }; actors.set(u.uid, a); }
      a.name = u.name || u.id || '?'; a.av = normalize(u.avatar); a.me = u.uid === ctx.me().uid;
    }
    for (const k of [...actors.keys()]) if (!seen.has(k)) actors.delete(k);
    b.querySelector('#fCount').textContent = `${actors.size}명이 쉬고 있어요`;
  }
  unsub = ctx.api.onUsers(sync);

  function step(dt) {
    for (const a of actors.values()) {
      if (a.x == null) { if (!W) continue; a.x = rnd(30, W - 30); a.y = rnd(100, H - 60); }
      a.t -= dt; a.blinkT -= dt;
      if (a.blinkT < -.15) a.blinkT = rnd(2, 5);
      if (a.state === 'walk') {
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
        if (d < 2) { a.state = Math.random() < .45 ? 'sit' : 'idle'; a.t = a.state === 'sit' ? rnd(4, 9) : rnd(1, 3); }
        else { const v = 38 * dt; a.x += dx / d * v; a.y += dy / d * v; a.flip = dx < 0; a.ft += dt; if (a.ft > .22) { a.ft = 0; a.frame ^= 1; } }
      } else if (a.t <= 0) {
        a.state = 'walk'; a.tx = rnd(30, W - 30); a.ty = rnd(100, H - 70); a.frame = 0;
      }
    }
  }

  function drawTree(x, y) {
    g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(x, y, 26, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#7a5233'; g.fillRect(x - 5, y - 26, 10, 26);
    for (const [dx, dy, r, c] of [[0, -50, 30, '#3f8f4a'], [-14, -44, 20, '#4fa457'], [12, -60, 18, '#64b96a'], [-6, -66, 12, '#86cf7e']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
  }
  function drawBench(x, y) {
    g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x - 28, y + 2, 56, 5);
    g.fillStyle = '#6b4a2e'; g.fillRect(x - 24, y - 6, 4, 8); g.fillRect(x + 20, y - 6, 4, 8);
    g.fillStyle = '#b07a48'; g.fillRect(x - 28, y - 10, 56, 6); g.fillRect(x - 28, y - 22, 56, 5);
  }
  function render(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    step(dt);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#8fd07a'); grd.addColorStop(1, '#6fbf62');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.08)';
    for (let y = 0; y < H; y += 48) for (let x = (y / 48 % 2) * 24; x < W; x += 48) g.fillRect(x, y, 24, 24);
    const items = [...deco.map(d => ({ y: d.y, d })), ...[...actors.values()].filter(a => a.x != null).map(a => ({ y: a.y, a }))].sort((p, q) => p.y - q.y);
    for (const it of items) {
      if (it.d) {
        const d = it.d;
        if (d.t === 'f') { g.fillStyle = d.c; g.fillRect(d.x, d.y, 3, 3); g.fillStyle = '#f2c84b'; g.fillRect(d.x + 1, d.y + 1, 1, 1); }
        else if (d.t === 'tree') drawTree(d.x, d.y); else drawBench(d.x, d.y);
        continue;
      }
      const a = it.a, sc = 2.5;
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(a.x, a.y, 16, 5, 0, 0, 7); g.fill();
      drawAvatar(g, a.av, a.x, a.y + 2, sc, { frame: a.state === 'walk' ? a.frame : 0, pose: a.state === 'sit' ? 'sit' : 'stand', flip: a.flip, blink: a.blinkT < 0 });
      g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
      const tw = g.measureText(a.name).width + 12, ty = a.y - (AH - 3) * sc - 2;
      g.fillStyle = a.me ? '#3a6ee8' : 'rgba(20,25,43,.72)';
      g.beginPath(); g.roundRect(a.x - tw / 2, ty - 15, tw, 19, 9); g.fill();
      g.fillStyle = '#fff'; g.fillText(a.name, a.x, ty - 1);
      if (a.state === 'sit') { g.font = '12px sans-serif'; g.fillText('💤', a.x + 22, ty + 6); }
    }
    raf = requestAnimationFrame(render);
  }
  raf = requestAnimationFrame(render);

  const close = () => { cancelAnimationFrame(raf); ro.disconnect(); unsub && unsub(); b.classList.remove('field-wrap'); };
  b.querySelector('[data-x]').onclick = () => { close(); ctx.closeFull(); };
  b.querySelector('[data-puzzle]').onclick = () => { close(); onPuzzle(); };
  b.querySelector('[data-edit]').onclick = () => { close(); onEdit(); };
}
