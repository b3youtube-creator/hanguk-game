// 게임 자동 점검: 체험 모드(서버 데이터를 건드리지 않음)로 열어서 모든 건물·버튼·탭을 한 번씩 눌러 봄
// 쓰는 법: node tools/check.mjs [게임 폴더]   → 오류가 있으면 줄마다 ✗, 끝에 종료 코드 1
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { execSync } from 'node:child_process';

const need = createRequire(import.meta.url);
let pw; try { pw = need('playwright'); } catch { pw = need(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const root = resolve(process.argv[2] || new URL('..', import.meta.url).pathname);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer(async (q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  try { const f = await readFile(join(root, path === '/' ? 'index.html' : path)); r.writeHead(200, { 'content-type': TYPE[extname(path)] || 'text/html' }); r.end(f); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;

// 시험용 학생: 공대생, 옆방 친구 한 명, 예전에 산 칭호, 괴담은 안 나오게
const base = { coins: 99999, v2: true, semDone: 0, grades: {}, courses: {}, title: 't_ace', avatar: { skin: 1 }, ghost: { next: 9e15 } };
const demo = { accounts: {}, posts: [], notices: [], session: 'u1', settings: { exams: { 1: '2020-01-01' } }, users: {
  u1: { ...base, id: 'tester', role: 'admin', major: 'eng', inventory: { hint: 2, double: 1 }, owned: ['t_ace', 'room2'], dorm: { floor: 1, room: 1, bed: 0 } },
  u2: { ...base, id: 'friend', major: 'art', inventory: {}, owned: [], dorm: { floor: 1, room: 1, bed: 1 } } } };

const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; let where = '시작';
const bad = m => { errors.push(`${where}: ${m}`); console.log(`✗ ${where}: ${m}`); };
page.on('pageerror', e => bad(e.message));
page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) bad(m.text()); });
page.on('response', r => { if (r.url().startsWith(url) && r.status() >= 400 && !r.url().includes('favicon.ico')) bad(`파일 없음 ${r.url()}`); });
await page.route('**/*', r => r.request().url().startsWith(url) ? r.fallback() : r.abort()); // 바깥 주소(글꼴·서버)는 막음
await page.route('**/js/config.js', async r => { const t = await (await r.fetch()).text(); await r.fulfill({ contentType: 'text/javascript', body: t.replace(/export const firebaseConfig\s*=/, 'export const firebaseConfig = null; const unused =') }); });
await page.addInitScript(d => { if (!localStorage['hanguk-demo-v1']) localStorage['hanguk-demo-v1'] = d; }, JSON.stringify(demo));

const seen = () => page.evaluate(() => { const vis = s => { const e = document.querySelector(s); return e && !e.hidden ? e.innerText : ''; }; return (vis('#sheet') || vis('#full')).replace(/\s+/g, ' ').trim().slice(0, 50); });
// 열린 창을 모두 닫고 홈으로
const home = () => page.evaluate(async () => {
  for (let i = 0; i < 6; i++) {
    if (!document.querySelector('#sheet').hidden) document.querySelector('#sheetX').click();
    else if (!document.querySelector('#full').hidden) (document.querySelector('#fullBody [data-x], #fullBody [data-back]') || { click() { document.querySelector('#full').hidden = true; } }).click();
    else break;
    await new Promise(r => setTimeout(r, 30));
  }
  document.querySelector('#full').hidden = true;
  document.querySelector('.tabbar [data-tab=home]').click();
});
const tap = async (sel, i = 0) => { await page.evaluate(([s, n]) => { const e = document.querySelectorAll(s)[n]; if (!e) throw new Error(`버튼 없음: ${s} ${n}`); e.click(); }, [sel, i]); await page.waitForTimeout(80); };

try {
  await page.goto(url); await page.waitForSelector('#app.show', { timeout: 15000 }); await page.waitForTimeout(300);
  const places = await page.$$eval('.mbox', l => l.map(e => [e.dataset.place, e.innerText.trim()]));
  for (const [id, name] of places) {
    where = name; await home(); await tap(`.mbox[data-place=${id}]`);
    const spots = await page.$$eval('#fullBody .scene-spot', l => l.map(e => e.innerText.trim()));
    console.log(`${name}: ${spots.join(', ') || await seen() || '(잠김)'}`);
    for (let i = 0; i < spots.length; i++) {
      where = `${name} > ${spots[i]}`; await home(); await tap(`.mbox[data-place=${id}]`); await tap('#fullBody .scene-spot', i);
      console.log(`  ${spots[i]} → ${await seen()}`);
    }
  }
  // e-class: 신청 → 강의 → 교재 → 과제 → 시험 버튼까지 이어지는지
  // 수업 듣기: 받아쓰기를 끝까지 하면 보상을 받는지, 과자 먹기가 열리는지, 단과대에 e-class 메뉴가 없는지
  where = '수업 듣기'; const me = () => page.evaluate(() => JSON.parse(localStorage['hanguk-demo-v1']).users.u1), before = await me();
  const lesson = async i => { await home(); await tap('.mbox[data-place=eng]'); await tap('.scene-spot.spot-main'); await tap('[data-g]', i); };
  await lesson(1);
  for (let i = 0; i < 3; i++) await page.evaluate(async () => { const el = document.querySelector('.cls-in'), t = document.querySelector('[data-line]').innerText; for (let k = 1; k <= t.length; k++) { el.value = t.slice(0, k); el.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 30)); } });
  await page.waitForTimeout(150); const after = await me();
  if (!await page.$('.result') || after.coins !== before.coins + 300 || !(after.best?.cls_type > 200)) bad('받아쓰기를 끝내도 보상이나 기록이 없음');
  await lesson(0); if (!await page.$('.gym-play canvas')) bad('과자 먹기가 안 열림'); await tap('[data-x]');
  await tap('.scene-spot.spot-sub'); if (await page.$('.ec-menu') || !(await page.innerText('#fullBody')).includes('4학년')) bad('커리큘럼만 보여야 함'); await tap('[data-x]');
  if (!await page.$('.scene-spot.spot-main')) bad('커리큘럼을 닫아도 단과대로 안 돌아감');
  where = 'e-class 수업'; const eclass = async () => { await home(); await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=eclass]'); await tap('.ec-menu [data-tab=my]'); };
  await eclass(); for (const t of ['home', 'grad', 'enroll']) await tap(`.ec-menu [data-tab=${t}]`); await tap('[data-enroll]'); await tap('.ec-menu [data-tab=my]'); await tap('[data-lec]');
  for (let i = 0; i < 4; i++) await tap('[data-next]');
  if (!(await page.innerText('#fullBody')).includes('1/2')) bad('강의를 들어도 출석이 안 오름');
  if (await page.$('[data-exam]')) bad('교재도 안 읽었는데 시험 버튼이 있음');
  await tap('[data-hw]'); if (await page.$('#fullBody textarea')) bad('교재를 안 읽었는데 과제가 열림');
  await tap('[data-book]'); await tap('[data-done]'); if (await page.$('[data-exam]')) bad('과제를 안 냈는데 시험 버튼이 있음');
  await tap('[data-hw]'); await page.fill('#fullBody textarea', '기억에 남는 내용이 많았다.'); await tap('[data-send]'); await tap('[data-exam]');
  if (!(await page.innerText('#fullBody')).includes('시험')) bad('시험이 안 열림');
  await page.evaluate(() => { document.querySelector('#full').hidden = true; });
  // 시험을 다 보면 다음 학년으로 올라가는지, 학점이 모자란 채 4학년을 마쳐도 더 들을 수 있는지
  const as = async (set, w) => { where = w; await page.evaluate(s => { const d = JSON.parse(localStorage['hanguk-demo-v1']); Object.assign(d.users.u1, s); localStorage['hanguk-demo-v1'] = JSON.stringify(d); }, set); await page.reload(); await page.waitForSelector('#app.show'); await page.waitForTimeout(300); await eclass(); };
  const full = () => page.innerText('#fullBody'), old = await page.evaluate(() => { const { courses, grades, semDone } = JSON.parse(localStorage['hanguk-demo-v1']).users.u1; return { courses, grades, semDone }; });
  await as({ semDone: 0, courses: {}, grades: { kor101: 4, one1a: 4, one1b: 4, eng1a: 4, eng1b: 4 } }, '학년 마치기');
  if ((await page.innerText('[data-finish]')) !== '1학년 마치기') bad('학년 마치기 버튼 글자가 이상함');
  await tap('[data-finish]'); await page.waitForTimeout(150); await tap('.ec-menu [data-tab=home]'); if (!(await full()).includes('공대 · 2학년')) bad('2학년으로 안 올라감');
  await as({ semDone: 8, courses: {}, grades: { kor101: 4 } }, '졸업 학점 채우기');
  if (!(await full()).includes('32학점')) bad('모자란 학점이 안 보임');
  await tap('.ec-menu [data-tab=enroll]'); await tap('[data-enroll]'); await tap('.ec-menu [data-tab=my]'); if (!await page.$('[data-lec]')) bad('더 담은 수업을 못 들음');
  // 졸업요건: 학자금을 조금씩 갚으면 남은 돈이 줄고 다 갚으면 요건이 채워지는지, 전에 냈거나 졸업한 친구는 안 내도 되는지
  const grad = () => tap('.ec-menu [data-tab=grad]'), pay = async n => { await tap('[data-pay]'); await page.fill('.bk-pay input', String(n)); await tap('.bk-pay [data-ok]'); await page.waitForTimeout(150); };
  await as({ ...old, coins: 99999 }, '졸업요건'); await grad(); const had = (await me()).coins; await pay(3000);
  const part = await me(); if (part.tuition || part.coins !== had - 3000 || !(await full()).includes('7,000코인 남음')) bad('학자금을 조금 갚아도 남은 돈이 안 줄어듦');
  await pay(7000); const paid = await me(); if (!paid.tuition || paid.coins !== had - 10000 || await page.$('[data-pay]')) bad('학자금을 다 갚아도 요건이 안 채워짐');
  await as({ tuition: false, tuitionPaid: 0, coins: 50 }, '졸업요건'); await grad(); await tap('[data-pay]'); await page.fill('.bk-pay input', '51'); if (!await page.$('.bk-pay [data-ok][disabled]')) bad('가진 코인보다 많이 갚을 수 있음'); await tap('#sheetX');
  await as({ tuition: true, tuitionPaid: 0 }, '졸업요건'); await grad(); if (await page.$('[data-pay]')) bad('전에 한 번에 낸 친구에게 또 내라고 함');
  await as({ tuition: false, graduated: true }, '졸업요건'); await grad(); if (await page.$('[data-pay]')) bad('졸업한 친구에게 학자금을 내라고 함');
  await as({ graduated: true }, '졸업요건'); await tap('.ec-menu [data-tab=grad]'); if (await page.$('[data-pay]')) bad('졸업한 친구에게 학자금을 내라고 함');
  await as({ ...old, graduated: false, coins: 99999 }, '탭');
  for (const t of await page.$$eval('.tabbar button', l => l.map(e => e.dataset.tab))) {
    where = `탭 ${t}`; await home(); await tap(`.tabbar [data-tab=${t}]`);
    if (t === 'me') { const txt = await page.innerText('#meBody'); if (!txt.includes('과탑')) bad('예전에 산 칭호가 안 보임'); await tap('#bag'); }
    if (t === 'dorm') for (const [i, a] of [[0, '꾸미기'], [1, '낮잠'], [0, '일어나기'], [2, '복도로 나가기']]) { where = `기숙사 > ${a}`; await home(); await tap('.tabbar [data-tab=dorm]'); if (!(await page.innerText(`#dormActs button:nth-child(${i + 1})`)).includes(a)) bad('버튼 이름이 다름'); if ((await page.$$('#dormActs button')).length !== (a === '일어나기' ? 1 : 3)) bad('자는 동안에는 일어나기만 있어야 함'); await tap('#dormActs button', i); if (a === '낮잠' ? await seen() : a === '일어나기' && !(await seen()).includes('낮잠')) bad('회복 창은 일어날 때만 떠야 함'); console.log(`  ${where} → ${await seen()}`); }
  }
  // 방이 없는 새 학생이 스스로 4인실을 고를 수 있는지, 예전 관리자 계정(role: admin)에도 관리자 메뉴가 없는지
  await as({ dorm: null, owned: ['t_ace'] }, '방 고르기'); await home(); await tap('.tabbar [data-tab=dorm]');
  await page.evaluate(() => [...document.querySelectorAll('#view-dorm button')].find(b => /방 고르기|복도/.test(b.innerText))?.click()); await page.waitForTimeout(150);
  await page.evaluate(() => [...document.querySelectorAll('.scene-spot')].find(b => b.innerText.includes('내 방 고르기'))?.click()); await page.waitForTimeout(100);
  await tap('[data-r="2"]'); await page.waitForTimeout(150); if ((await me()).dorm?.room !== 2) bad('4인실을 못 고름');
  // 방을 고른 뒤, 복도의 '내 방 가기', 내 호실 문은 모두 기숙사 탭 화면으로. 남의 호실은 따로 열림
  const atTab = () => page.evaluate(() => document.querySelector('#full').hidden && document.querySelector('#view-dorm').classList.contains('show') && !!document.querySelector('#dormActs [data-a=hall]'));
  where = '내 방 가기'; if (!await atTab()) bad('방을 고른 뒤 기숙사 탭이 안 나옴');
  await tap('#dormActs [data-a=hall]'); await tap('[data-bar]', 2); await page.evaluate(() => [...document.querySelectorAll('.scene-spot')].find(b => /내 방.*가기/.test(b.innerText))?.click()); await page.waitForTimeout(150); if (!await atTab()) bad('내 방 가기가 기숙사 탭으로 안 감');
  await tap('#dormActs [data-a=hall]'); await tap('.scene-spot', 1); if (!await atTab()) bad('내 호실 문이 기숙사 탭으로 안 감');
  await tap('#dormActs [data-a=hall]'); await tap('.scene-spot', 0); if (await atTab() || !(await full()).includes('101호')) bad('친구 호실이 안 열림');
  await home(); await tap('.mbox[data-place=main]'); await tap('#fullBody .scene-spot'); if ((await full()).includes('관리자')) bad('관리자 메뉴가 남아 있음');
  await as({ dorm: { floor: 1, room: 1, bed: 0 }, owned: ['t_ace', 'room2'] }, '방 되돌리기');
  // 휴대폰: 앱이 휴대폰 안에서 열리고 닫히는지, 시험 중에는 못 나가는지
  where = '휴대폰'; const app = () => page.getAttribute('#phBody', 'data-app'), inside = () => page.evaluate(() => !!document.querySelector('.phone #full:not([hidden]) .ec'));
  await home(); await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=eclass]'); if (!await inside()) bad('e-class가 휴대폰 안에서 안 열림');
  await tap('.ec-menu [data-x]'); if (await app() !== 'home' || await inside()) bad('e-class를 닫아도 배경화면이 안 나옴');
  await tap('.ph-apps [data-app=hantime]'); if (await app() !== 'hantime' || await page.isHidden('#community')) bad('한대타임이 안 열림');
  await tap('#commClose'); if (await app() !== 'home' || await page.isVisible('#community')) bad('한대타임을 닫아도 배경화면이 안 나옴');
  await tap('.ph-apps [data-app=eclass]'); await tap('[data-more]'); if (await app() !== 'hantime' || await inside()) bad('공지 더 보기가 한대타임으로 안 감');
  await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=eclass]'); await tap('.ec-menu [data-tab=my]'); await tap('[data-exam]'); await tap('#phBar'); await tap('.tabbar [data-tab=home]');
  if (await app() !== 'eclass' || !await page.$('.phone .timer')) bad('시험 중에 휴대폰에서 나가짐');
  await page.reload(); await page.waitForSelector('#app.show'); await page.waitForTimeout(300);
  // 설정: 기본 배경과 앨범 사진으로 바꾸면 새로고침해도 남는지
  where = '휴대폰 설정'; const wall = () => page.evaluate(() => document.querySelector('#phBody').style.getPropertyValue('--wall')), set = async () => { await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=set]'); };
  await set(); await tap('[data-w=sunset]'); if (!(await wall()).includes('#c9608b')) bad('기본 배경이 안 바뀜');
  await page.setInputFiles('#phSet input', join(root, 'assets/emblem.png')); await page.waitForSelector('[data-w=photo].on', { timeout: 5000 });
  await page.reload(); await page.waitForSelector('#app.show'); await page.waitForTimeout(300); await set(); if (!(await wall()).includes('data:image/jpeg')) bad('앨범 사진 배경이 안 남음');
  await tap('[data-del]'); if ((await wall()).includes('data:image/jpeg') || await page.$('[data-w=photo]')) bad('사진이 안 지워짐');
  // 인터넷: 저장된 뉴스가 보이는지, 검색이 되는지, 6번 안에 무서운 이야기가 한 번은 나오는지, 자료가 없어도 열리는지
  where = '인터넷'; const web = async () => { await home(); await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=web]'); }, look = q => page.evaluate(q => { const f = document.querySelector('.wb-top'); f.q.value = q; f.requestSubmit(); }, q);
  await web(); if (!(await page.innerText('#phWeb')).includes('불러올 수 없어요')) bad('자료가 없을 때 안내가 없음'); await tap('#phWeb [data-x]');
  await page.evaluate(() => { const k = 'hanguk-demo-v1', s = JSON.parse(localStorage[k]), t = Date.now(); (s.soc ||= {}).settings = { web: { news: { list: ['눈썰매장 열려', '<b>도서관</b> 새 단장'].map(x => ({ t: x, u: 'https://example.com/', d: t, s: '점검' })) } } }; localStorage[k] = JSON.stringify(s); });
  await page.reload(); await page.waitForSelector('#app.show'); await page.waitForTimeout(300); page.on('popup', p => p.close());
  await page.evaluate(() => { window.__r = Math.random; Math.random = () => .5; }); await web(); await page.evaluate(() => { Math.random = window.__r; }); if ((await page.$$('.wb-row')).length !== 2 || await page.$('.wb-row b b')) bad('뉴스가 이상함');
  await look('눈썰매'); if ((await page.$$('.wb-hit')).length !== 1 || !await page.$('.wb-more')) bad('검색이 안 됨'); await tap('[data-nav=back]');
  let odd = 0, calm = 1; while (!odd && calm < 9) { await tap('.wb-row'); if (await page.$('.wb-at-odd .wb-broken')) odd++; else calm++; }
  if (!odd || calm < 2 || calm > 5) bad(`무서운 이야기가 나오는 때가 이상함 (${calm}번 뒤, ${odd}번)`);
  await tap('[data-nav=back]'); if (!await page.$('.wb-at-home')) bad('뒤로 가기가 안 됨'); await look('<b>없는말'); if (!await page.$('.wb-none')) bad('없는 말을 찾았는데 안내가 없음');
  // 메타 뉴스: 뉴스 사이에 섞이고, 읽으면 사라지고, 다시 열어도 안 나오는지 (시계와 무작위 수를 바꿔서 봄)
  await tap('#phWeb [data-x]'); await page.evaluate(() => { window.__r = Math.random; window.__n = Date.now; Math.random = () => 0; }); await web();
  if ((await page.$$('.wb-row')).length !== 3 || !(await page.innerText('[data-meta]')).includes('한국대학보')) bad('메타 뉴스가 안 섞임');
  await tap('[data-meta]'); if (!await page.$('.wb-at-meta article')) bad('메타 뉴스가 안 열림'); await tap('[data-nav=back]'); if (!await page.$('[data-meta]')) bad('잠깐 보고 나왔는데 사라짐');
  await tap('[data-meta]'); await page.evaluate(() => { Date.now = () => window.__n() + 9000; }); await tap('[data-nav=back]'); if (!await page.$('.wb-zap')) bad('화면이 안 깨짐');
  await page.waitForTimeout(400); if (!await page.$('.wb-at-home') || await page.$('[data-meta]')) bad('메타 뉴스가 안 사라짐');
  await tap('#phWeb [data-x]'); await web(); if (await page.$('[data-meta]')) bad('사라진 메타 뉴스가 다시 나옴'); await page.evaluate(() => { Math.random = window.__r; Date.now = window.__n; });
  await tap('#phWeb [data-x]'); if (await app() !== 'home' || await page.isVisible('#phWeb')) bad('인터넷을 닫아도 배경화면이 안 나옴');
  // 은행: 출석하고 물건을 사면 모은 돈·쓴 돈이 내역에 남고, 쓴 돈만 골라 볼 수 있는지
  where = '은행'; await home(); await tap('.tabbar [data-tab=me]'); await tap('#checkin');
  const openBk = async () => { await home(); await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=bank]'); };
  await openBk(); if (!(await page.innerText('#phBank')).includes('출석')) bad('은행에 출석이 안 보임');
  await tap('#phBank [data-f=out]'); if ((await page.innerText('#phBank')).includes('출석')) bad('쓴 돈만 보기가 안 됨');
  await tap('#phBank [data-x]'); if (await app() !== 'home' || await page.isVisible('#phBank')) bad('은행을 닫아도 배경화면이 안 나옴');
  // 적금: 가입하면 코인이 빠지되 쓴 돈으로는 안 치고, 하루 한 번만 넣고, 만기에 원금과 이자를 받는지
  where = '적금'; const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, bk = () => page.innerText('#phBank');
  const saveTab = async () => { await openBk(); await tap('#phBank [data-v=save]'); }, k0 = (await me()).coins;
  await saveTab(); await tap('[data-plan]'); await page.fill('.bk-pay input', '501'); if (!await page.$('.bk-pay [data-ok][disabled]')) bad('하루 한도보다 많이 넣을 수 있음');
  await page.fill('.bk-pay input', '300'); await tap('.bk-pay [data-ok]'); await page.waitForTimeout(150); if ((await me()).coins !== k0 - 300 || !await page.$('[data-in][disabled]')) bad('적금을 넣은 게 이상함');
  await tap('#phBank [data-v=book]'); await tap('#phBank [data-f=out]'); if ((await bk()).includes('3일 적금')) bad('적금이 쓴 돈으로 잡힘');
  await as({ save: { d: ago(1), n: 3, days: { 0: 300 } } }, '적금'); await saveTab(); await tap('[data-in]'); await page.fill('.bk-pay input', '200'); await tap('.bk-pay [data-ok]'); await page.waitForTimeout(150); if ((await me()).save.days[1] !== 200) bad('둘째 날 적금이 안 들어감');
  for (const [save, back] of [[{ d: ago(3), n: 3, days: { 0: 300, 1: 200, 2: 500 } }, 1100], [{ d: ago(9), n: 7, days: { 0: 300, 3: 200 } }, 550]]) { await as({ save }, '적금'); await saveTab(); const c = (await me()).coins; await tap('[data-take]'); await page.waitForTimeout(150); const u = await me(); if (u.coins !== c + back || u.save) bad(`만기에 ${back}코인을 못 받음 (${u.coins - c})`); }
  await as({ save: { d: ago(1), n: 7, days: { 0: 300 } } }, '적금'); await saveTab(); const c1 = (await me()).coins; await tap('[data-quit]'); await tap('[data-quit]'); await page.waitForTimeout(150); if ((await me()).coins !== c1 + 300 || (await me()).save) bad('해지해도 원금이 안 돌아옴');
  where = '한대타임 학사일정'; await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=hantime]'); await tap('[data-ctab=home]'); await tap('.sc-row button');
  if (!(await page.innerText('#sheet')).includes('학사일정표')) bad('첫 번째 아이콘이 학사일정 달력을 안 엶'); await tap('#sheetX'); await tap('#commClose');
  where = '한대타임 글쓰기'; await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=hantime]'); await tap('[data-ctab=board]'); await tap('.bd[data-b=free]'); await tap('#writeBtn');
  if (!await page.evaluate(() => { const a = document.querySelector('.write-head').getBoundingClientRect(), b = document.querySelector('.comm-body').getBoundingClientRect(); return Math.abs(a.bottom - b.bottom) < 3; })) bad('익명·완료 줄이 맨 아래에 없음');
  // 글·댓글: 아이콘과 이름이 보이고, 공감·댓글 수가 한 줄이고, 익명 번호가 사람마다 하나씩이고, 익명을 끄면 이름으로 달리는지
  where = '한대타임 댓글'; await page.fill('#ptitle', '점검 글'); await page.fill('#pbody', '점검 내용'); await tap('#postForm [type=submit]'); await tap('.post:not([data-pid^=bait])');
  await page.evaluate(async () => { const k = 'hanguk-demo-v1', s = JSON.parse(localStorage[k]), p = s.posts[0], t = Date.now() - 6e5; p.comments = ['x', 'y', 'x', p.aid].map((aid, i) => ({ id: 'k' + i, aid, anon: true, author: '', authorTitle: '', body: '댓글 ' + i, createdAt: t })); p.commentCount = 4; localStorage[k] = JSON.stringify(s); });
  await page.reload(); await page.waitForSelector('#app.show'); await page.waitForTimeout(300);
  await tap('.tabbar [data-tab=phone]'); await tap('.ph-apps [data-app=hantime]'); await tap('[data-ctab=board]'); await tap('.bd[data-b=free]'); await tap('.post:not([data-pid^=bait])');
  await tap('#canon'); await page.fill('#cinput', '이름 댓글'); await tap('.cbox .send'); await page.waitForTimeout(150);
  const names = await page.$$eval('.comment .writer', l => l.map(x => x.innerText.trim()));
  if (!/^익명1,익명2,익명1,익명\(글쓴이\).*,tester/.test(names.join())) bad(`댓글 이름이 이상함: ${names}`);
  if (!await page.evaluate(() => { const y = q => document.querySelector(q).getBoundingClientRect(), m = y('.detail .writer .mini'), v = y('.detail .vote'), c = y('.detail .cm'), h = y('.detail h2'); return m.width > 20 && m.bottom <= h.top && v.top === c.top && v.right < c.left && getComputedStyle(document.querySelector('.detail .vote')).backgroundColor === 'rgba(0, 0, 0, 0)'; })) bad('글쓴이 칸이 안 보이거나 공감·댓글 수가 한 줄이 아님');
  // 편의점 알바(행동력 6을 씀): 새 게임 2개가 열리고 닫으면 편의점으로 돌아오는지, 계산하기 알바비가 200~300(인맥 0)인지
  where = '편의점 알바'; await as({ ap: null }, '행동력 채우기'); await home(); await tap('.mbox[data-place=store]');
  for (const [i, q] of [[0, '.gym-play canvas'], [1, '.gym-play canvas']]) { await tap('.scene-spot', 1); await tap('[data-g]', i); if (!await page.$(q)) bad('알바 게임이 안 열림'); await tap('[data-x]'); if (!await page.$('.scene-spot')) bad('편의점으로 안 돌아감'); }
  const c0 = (await me()).coins; await tap('.scene-spot', 1); await tap('[data-g]', 2); for (let i = 0; i < 3; i++) await tap('[data-o]'); await page.waitForTimeout(100);
  const wage = (await me()).coins - c0; if (wage < 200 || wage > 300) bad(`알바비가 ${wage}코인`); await tap('[data-ok]');
  where = '복지동'; await home(); await tap('.tabbar [data-tab=dorm]'); await tap('#dormActs button', 2); if ((await page.$$eval('.who i', l => l.length)) !== 2) bad('복도에 사는 사람 이름이 안 보임'); await tap('.scene-spot', 1); if (!(await page.innerText('.toast')).includes('아무도 살지 않아요')) bad('빈방 문구가 안 나옴'); await tap('[data-bar]', 0); await tap('.scene-spot', 1);
  const tabs = await page.$$eval('[data-stab]', l => l.length); if (tabs < 8) bad(`가구 칸이 ${tabs}개뿐`);
  await tap('[data-buy]'); await page.waitForTimeout(100); if (!(await page.innerText('#sheet')).includes('보유')) bad('가구를 사도 보유로 안 바뀜');
  where = '은행'; await openBk(); await tap('#phBank [data-f=out]'); if (!await page.$('.bk-day li')) bad('산 가구가 은행 내역에 없음');
} catch (e) { bad(e.message); }
await browser.close(); server.close();
console.log(errors.length ? `\n오류 ${errors.length}건` : '\n모두 정상'); process.exit(errors.length ? 1 : 0);
