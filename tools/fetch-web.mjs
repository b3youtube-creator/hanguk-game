// 휴대폰 인터넷 앱에 보여 줄 실제 뉴스 제목을 받아서 Firestore settings/web 문서 하나에 저장 (하루 한 번 web.yml로 실행)
// 쓰는 법: node tools/fetch-web.mjs  → 받아서 보여 주기만 함 / --save → 저장까지 (GOOGLE_APPLICATION_CREDENTIALS 필요)
// 서울시 '내 손안에 서울' RSS의 제목·날짜·링크만 (본문은 옮기지 않음)
const COUNT = 10; // 보여 줄 뉴스 개수
const FEED = 'https://mediahub.seoul.go.kr/news/rss/', FROM = '내 손안에 서울', HOST = 'mediahub.seoul.go.kr';
const SKIP = /사망|숨져|숨진|살인|살해|자살|성폭|성범죄|참사|추모|시신|팩트브리핑/; // 놀이용 화면이라 무거운 소식과 해명 자료는 뺌

const get = async url => {
  const r = await fetch(url, { headers: { 'user-agent': 'campus-game-feed/1.0' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.text();
};

const text = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function news() {
  const xml = await get(FEED), tag = (s, n) => text(s.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`))?.[1] || '');
  const list = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].map(([s]) => ({ t: tag(s, 'title'), u: tag(s, 'link').replace(/^http:/, 'https:'), d: Date.parse(tag(s, 'pubDate') || tag(s, 'dc:date')) || 0, s: FROM }))
    .filter(x => { try { return x.t && !SKIP.test(x.t) && new URL(x.u).host === HOST; } catch { return false; } }).slice(0, COUNT);
  if (list.length < 3) { console.log(xml.slice(0, 1500)); throw new Error(`뉴스가 ${list.length}개뿐`); }
  return { at: Date.now(), list };
}

// 받기에 실패하면 여기서 멈추고, 전에 저장한 뉴스가 그대로 남음
const out = { news: await news() };
console.log(JSON.stringify(out));
if (process.argv.includes('--save')) {
  const { initializeApp, applicationDefault } = await import('firebase-admin/app'), { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({ credential: applicationDefault(), projectId: 'hanguk-game' });
  await getFirestore().doc('settings/web').set(out); console.log('저장함');
}
