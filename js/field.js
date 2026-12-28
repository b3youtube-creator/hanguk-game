// 들판: 지금 들판에 들어와 있는 사람만 돌아다님 + 채팅
import { draw as drawAvatar, normalize, H as AH } from './avatar.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export function openFieldScene(ctx, { onPuzzle, onEdit }) {
  const b = ctx.openFull();
  b.classList.add('field-wrap');
  b.innerHTML = `
    <div class="field-top"><b>잔디밭</b><span class="muted-w" id="fCount"></span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <canvas id="fieldCv"></canvas>
    <div class="fchat-log" id="fLog"></div>
    <form class="fchat-form" id="fForm"><input id="fIn" maxlength="100" placeholder="채팅하기" autocomplete="off" enterkeyhint="send"><button class="btn primary small" type="submit">보내기</button></form>
    <div class="field-bar"><button class="btn small" data-edit>내 캐릭터 꾸미기</button><button class="btn small" data-puzzle>퍼즐 하기</button></div>`;
  const cv = b.querySelector('#fieldCv'), g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, actors = new Map(), last = performance.now(), box = null;
  let users = [], present = new Map(), chat = [];
  const unsubs = [];
  const BG = { w: 1086, h: 1448 }, bgImg = new Image(); bgImg.src = 'assets/field.jpg';

  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const k = Math.max(W / BG.w, H / BG.h);
    box = { w: BG.w * k, h: BG.h * k }; box.x = (W - box.w) / 2; box.y = (H - box.h) / 2;
  }
  const ro = new ResizeObserver(size); ro.observe(cv);

  // 들판에 들어와 있는 사람 = 70초 안에 신호를 보낸 사람 (+ 나)
  function sync() {
    const t = Date.now(), my = ctx.me().uid, seen = new Set();
    for (const u of users) {
      if (u.uid !== my && !(present.get(u.uid) > t - 70000)) continue;
      seen.add(u.uid);
      let a = actors.get(u.uid);
      if (!a) { a = { x: null, y: null, tx: 0, ty: 0, state: 'idle', t: rnd(0, 2), frame: 0, ft: 0, flip: false, blinkT: rnd(1, 4) }; actors.set(u.uid, a); }
      a.uid = u.uid; a.name = u.name || u.id || '?'; a.av = normalize(u.avatar); a.me = u.uid === ctx.me().uid;
    }
    for (const k of [...actors.keys()]) if (!seen.has(k)) actors.delete(k);
    b.querySelector('#fCount').textContent = `지금 ${actors.size}명이 잔디밭에 있어요`;
  }
  unsubs.push(ctx.api.onUsers(l => { users = l; sync(); }));
  unsubs.push(ctx.api.onField(l => { present = new Map(l.map(x => [x.uid, x.at])); sync(); }));
  const enter = () => ctx.api.enterField().catch(() => {});
  enter();
  const beat = setInterval(() => { if (!document.hidden) enter(); sync(); }, 25000);
  const onVis = () => { if (document.hidden) ctx.api.leaveField(); else enter(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', ctx.api.leaveField);

  // 채팅
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 채팅은 10초 동안만 보이고 사라짐
  const CHAT_MS = 10000;
  let logKey = '';
  const drawLog = () => {
    const live = chat.filter(m => Date.now() - m.at < CHAT_MS).slice(0, 6).reverse(), key = live.map(m => m.id).join();
    if (key === logKey) return; logKey = key;
    b.querySelector('#fLog').innerHTML = live.map(m => `<div><b>${esc(m.name)}</b> ${esc(m.text)}</div>`).join('');
  };
  unsubs.push(ctx.api.onFieldChat(l => { chat = l; drawLog(); }));
  const logTimer = setInterval(drawLog, 500);
  b.querySelector('#fForm').onsubmit = async e => {
    e.preventDefault();
    const inp = b.querySelector('#fIn'), text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const pf = ctx.profile();
    try { await ctx.api.sendFieldChat({ text, name: pf?.name || ctx.me().id || '?' }); } catch (x) { ctx.toast(x.message); inp.value = text; }
  };
  // 말풍선: 6초 안에 한 말
  const BUBBLE = CHAT_MS;
  function bubble(a, uid, topY) {
    const m = chat.find(c => c.uid === uid);
    if (!m || Date.now() - m.at > BUBBLE) return;
    g.font = '600 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
    const lines = [], maxW = 130;
    let line = '';
    for (const ch of m.text) { if (g.measureText(line + ch).width > maxW) { lines.push(line); line = ch; if (lines.length === 2) break; } else line += ch; }
    if (lines.length < 2 && line) lines.push(line); else if (lines.length === 2 && line) lines[1] = lines[1].slice(0, -1) + '…';
    const w = Math.max(...lines.map(l => g.measureText(l).width)) + 16, h = lines.length * 16 + 8, y = topY - h - 8;
    g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.roundRect(a.x - w / 2, y, w, h, 9); g.fill();
    g.beginPath(); g.moveTo(a.x - 5, y + h); g.lineTo(a.x + 5, y + h); g.lineTo(a.x, y + h + 5); g.fill();
    g.fillStyle = '#14192b'; lines.forEach((l, i) => g.fillText(l, a.x, y + 17 + i * 16));
  }

  // 잔디를 누르면 내 캐릭터가 그 자리로 걸어감. 많이 밟으면…
  let steps = 0;
  cv.onclick = e => {
    const r = cv.getBoundingClientRect(), a = actors.get(ctx.me().uid);
    if (a && a.x != null) { a.tx = e.clientX - r.left; a.ty = Math.max(100, e.clientY - r.top); a.state = 'walk'; }
    if (++steps === 7) ctx.giveTitle('t_grass'); else if (steps === 3) ctx.toast('잔디를 밟지 마세요… 라는 팻말이 있다');
  };
  function step(dt) {
    for (const a of actors.values()) {
      if (a.x == null) { if (!W) continue; a.x = rnd(30, W - 30); a.y = rnd(100, H - 60); }
      a.t -= dt; a.blinkT -= dt;
      if (a.blinkT < -.15) a.blinkT = rnd(2, 5);
      if (a.state === 'walk') {
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
        if (d < 2) { a.state = 'idle'; a.t = rnd(1.5, 4); }
        else { const v = 38 * dt; a.x += dx / d * v; a.y += dy / d * v; a.flip = dx < 0; a.ft += dt; if (a.ft > .22) { a.ft = 0; a.frame ^= 1; } }
      } else if (a.t <= 0) {
        a.state = 'walk'; a.tx = rnd(30, W - 30); a.ty = rnd(100, H - 70); a.frame = 0;
      }
    }
  }

  function render(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    step(dt);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#8fc96a'; g.fillRect(0, 0, W, H);
    if (box && bgImg.complete && bgImg.naturalWidth) { g.imageSmoothingEnabled = true; g.drawImage(bgImg, box.x, box.y, box.w, box.h); }
    const items = [...actors.values()].filter(a => a.x != null).map(a => ({ y: a.y, a, uid: a.uid })).sort((p, q) => p.y - q.y);
    for (const it of items) {
      const a = it.a, sc = 1.05; // 들판 캐릭터 크기 (예전 1.5의 0.7배)
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(a.x, a.y, 11, 3.5, 0, 0, 7); g.fill();
      drawAvatar(g, a.av, a.x, a.y + 2, sc, { frame: a.state === 'walk' ? a.frame : 0, pose: 'stand', flip: a.flip, blink: a.blinkT < 0 });
      g.font = '700 12px Pretendard Variable, sans-serif'; g.textAlign = 'center';
      const tw = g.measureText(a.name).width + 12, ty = a.y - (AH - 12) * sc;
      g.fillStyle = a.me ? '#3a6ee8' : 'rgba(20,25,43,.72)';
      g.beginPath(); g.roundRect(a.x - tw / 2, ty - 15, tw, 19, 9); g.fill();
      g.fillStyle = '#fff'; g.fillText(a.name, a.x, ty - 1);
      bubble(a, it.uid, ty - 15);
    }
    raf = requestAnimationFrame(render);
  }
  raf = requestAnimationFrame(render);

  const close = () => {
    cancelAnimationFrame(raf); ro.disconnect(); unsubs.forEach(f => f && f()); clearInterval(beat); clearInterval(logTimer);
    document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', ctx.api.leaveField);
    ctx.api.leaveField(); b.classList.remove('field-wrap');
  };
  b.querySelector('[data-x]').onclick = () => { close(); ctx.closeFull(); };
  b.querySelector('[data-puzzle]').onclick = () => { close(); onPuzzle(); };
  b.querySelector('[data-edit]').onclick = () => { close(); onEdit(); };
}
