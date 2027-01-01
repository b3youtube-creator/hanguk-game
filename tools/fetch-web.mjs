// 휴대폰 인터넷 앱에 보여 줄 실제 서울 날씨와 뉴스 제목을 받아서 Firestore settings/web 문서 하나에 저장 (한 시간마다 web.yml이 실행)
// 쓰는 법: node tools/fetch-web.mjs  → 받아서 보여 주기만 함 / --save → 저장까지 (GOOGLE_APPLICATION_CREDENTIALS 필요)
// 날씨: Open-Meteo(무료, 비상업, 출처 표시). 뉴스: 서울시 '내 손안에 서울' RSS의 제목·날짜·링크만 (본문은 옮기지 않음)
const LAT = 37.566, LON = 126.978;
const FEED = 'https://mediahub.seoul.go.kr/news/rss/', FROM = '내 손안에 서울', HOST = 'mediahub.seoul.go.kr';
const SKIP = /사망|숨져|숨진|살인|살해|자살|성폭|성범죄|참사|추모|시신|팩트브리핑/; // 놀이용 화면이라 무거운 소식과 해명 자료는 뺌

const get = async url => {
  const r = await fetch(url, { headers: { 'user-agent': 'campus-game-feed/1.0' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.text();
};

async function weather() {
  const q = new URLSearchParams({ latitude: LAT, longitude: LON, timezone: 'Asia/Seoul', timeformat: 'unixtime', forecast_days: 7,
    hourly: 'temperature_2m,weather_code,precipitation_probability', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' });
  const { hourly: h, daily: d } = JSON.parse(await get(`https://api.open-meteo.com/v1/forecast?${q}`)), R = Math.round, from = Date.now() - 36e5;
  const hours = h.time.map((t, i) => ({ t: t * 1000, c: R(h.temperature_2m[i]), w: h.weather_code[i], p: h.precipitation_probability[i] ?? 0 })).filter(x => x.t > from).slice(0, 48);
  const days = d.time.map((t, i) => ({ t: t * 1000, w: d.weather_code[i], hi: R(d.temperature_2m_max[i]), lo: R(d.temperature_2m_min[i]), p: d.precipitation_probability_max[i] ?? 0 }));
  if (hours.length < 12 || days.length < 5 || [...hours, ...days].some(x => !Number.isFinite(x.c ?? x.hi))) throw new Error('날씨 모양이 이상함');
  return { at: Date.now(), hours, days };
}

const text = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function news() {
  const xml = await get(FEED), tag = (s, n) => text(s.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`))?.[1] || '');
  const list = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].map(([s]) => ({ t: tag(s, 'title'), u: tag(s, 'link').replace(/^http:/, 'https:'), d: Date.parse(tag(s, 'pubDate') || tag(s, 'dc:date')) || 0, s: FROM }))
    .filter(x => { try { return x.t && !SKIP.test(x.t) && new URL(x.u).host === HOST; } catch { return false; } }).slice(0, 30);
  if (list.length < 3) { console.log(xml.slice(0, 1500)); throw new Error(`뉴스가 ${list.length}개뿐`); }
  return { at: Date.now(), list };
}

// 하나가 실패해도 다른 하나는 저장하고, 실패한 쪽은 전에 받은 것을 그대로 둠
const out = {}; let failed = 0;
for (const [k, f] of [['weather', weather], ['news', news]]) try { out[k] = await f(); } catch (e) { failed++; console.error(`✗ ${k}: ${e.cause?.code || ''} ${e.message}`); }
console.log(JSON.stringify(out));
if (process.argv.includes('--save') && Object.keys(out).length) {
  const { initializeApp, applicationDefault } = await import('firebase-admin/app'), { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({ credential: applicationDefault(), projectId: 'hanguk-game' });
  await getFirestore().doc('settings/web').set(out, { mergeFields: Object.keys(out) }); console.log('저장함');
}
process.exit(failed ? 1 : 0);
