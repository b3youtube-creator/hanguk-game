// 휴대폰에 예전 index.html이 남아 있으면 새로 받아서 한 번만 다시 엶 (새 코드와 섞이면 화면이 비어 보임)
const KEY = 'hanguk-refreshed';
const get = () => { try { return sessionStorage.getItem(KEY); } catch { return '1'; } };
if (!document.querySelector('#commHead') && !get()) {
  try { sessionStorage.setItem(KEY, '1'); } catch {}
  try { await fetch(location.href, { cache: 'reload' }); location.reload(); await new Promise(() => {}); } catch (e) { console.warn(e); }
}
