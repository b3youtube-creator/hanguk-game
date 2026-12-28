// 체험 모드: Firebase 설정 전, 이 기기(브라우저)에만 저장
const KEY = 'hanguk-demo-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let S = Object.assign({ users: {}, accounts: {}, posts: [], notices: [], session: null }, load());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} emit(); };

const subs = new Set();
const sub = fn => { subs.add(fn); queueMicrotask(() => subs.has(fn) && fn()); return () => subs.delete(fn); };
function emit() { queueMicrotask(() => { for (const f of [...subs]) if (subs.has(f)) f(); }); }

async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const fail = m => { throw new Error(m); };
const uidOf = () => S.session;
const clone = o => JSON.parse(JSON.stringify(o));

// 'a.b.c' 꼴 이름으로 안쪽 값 읽고 쓰기 (Firestore와 같은 방식)
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
function put(u, patch) {
  for (const [k, v] of Object.entries(patch)) {
    const p = k.split('.'); let o = u;
    while (p.length > 1) { const s = p.shift(); o = o[s] = o[s] || {}; }
    o[p[0]] = v;
  }
}

export function createLocalApi() {
  return {
    mode: 'demo',
    onAuth(cb) {
      let last;
      return sub(() => {
        const u = S.session ? { uid: S.session, id: S.users[S.session]?.id } : null;
        const k = u && u.uid;
        if (k !== last) { last = k; cb(u); }
      });
    },
    async register(id, pw) {
      if (S.accounts[id]) fail('이미 있는 아이디예요.');
      if (pw.length < 6) fail('비밀번호는 6자 이상이어야 해요.');
      const uid = 'u' + Date.now().toString(36);
      S.accounts[id] = { uid, pw: await hash(pw) };
      S.users[uid] = { id, role: id === 'unnamed' ? 'admin' : '', coins: 5000, v2: true, semDone: 0, grades: {}, inventory: {}, owned: [], title: '', courses: {}, createdAt: Date.now() };
      S.session = uid; save();
    },
    async login(id, pw) {
      const a = S.accounts[id];
      if (!a || a.pw !== await hash(pw)) fail('아이디 또는 비밀번호가 맞지 않아요.');
      S.session = a.uid; save();
    },
    async logout() { S.session = null; save(); },

    async nameTaken(name, uid) { return Object.entries(S.users).some(([k, u]) => k !== uid && (u.name === name || u.id === name)); },
    onProfile(uid, cb) { return sub(() => S.users[uid] && cb({ uid, ...clone(S.users[uid]) })); },
    async updateProfile(uid, patch) { put(S.users[uid], patch); save(); },
    async act(uid, { set = {}, inc = {} }) { const u = S.users[uid]; put(u, set); for (const [k, n] of Object.entries(inc)) put(u, { [k]: (at(u, k) || 0) + n }); save(); },
    async change(uid, fn) { const patch = fn(clone(S.users[uid])); if (patch) { put(S.users[uid], patch); save(); } return !!patch; },
    onReviews(cb) { return sub(() => cb(clone(S.reviews || []).sort((a, b) => b.createdAt - a.createdAt))); },
    async addReview({ course, star, text, author }) { const id = `${course}_${uidOf()}`; S.reviews = (S.reviews || []).filter(r => r.id !== id); S.reviews.push({ id, uid: uidOf(), course, star, text, author, createdAt: Date.now() }); save(); },
    async deleteReview(id) { S.reviews = (S.reviews || []).filter(r => r.id !== id); save(); },
    async getThesis(uid) { return (S.theses || {})[uid] || { title: '', body: '' }; },
    async saveThesis({ title, body }) { (S.theses = S.theses || {})[uidOf()] = { title, body }; save(); },
    async addCoins(uid, n) { S.users[uid].coins += n; save(); },
    async buyItem(uid, item) {
      const u = S.users[uid];
      if (u.coins < item.price) fail('코인이 모자라요.');
      if (item.type === 'consumable') {
        const k = item.same || item.id;
        u.inventory[k] = (u.inventory[k] || 0) + 1;
      } else {
        if (u.owned.includes(item.id)) fail('이미 가지고 있어요.');
        u.owned.push(item.id);
      }
      u.coins -= item.price; save();
    },
    async useItem(uid, k) { const u = S.users[uid]; if ((u.inventory[k] || 0) > 0) { u.inventory[k]--; save(); } },
    onRanking(cb) {
      return sub(() => cb(Object.entries(S.users).map(([uid, u]) => ({ uid, ...u })).sort((a, b) => b.coins - a.coins).slice(0, 10)));
    },

    onNotices(cb) { return sub(() => cb(clone(S.notices || []).sort((a, b) => b.createdAt - a.createdAt))); },
    async addNotice({ title, body }) { (S.notices = S.notices || []).push({ id: 'n' + Date.now().toString(36), uid: uidOf(), title, body, createdAt: Date.now() }); save(); },
    async deleteNotice(id) { S.notices = (S.notices || []).filter(n => n.id !== id); save(); },
    onNotes(cb) { return sub(() => cb(clone(S.notes || []).sort((a, b) => b.createdAt - a.createdAt))); },
    async addNote({ text, drawing, author, anon, color }) { (S.notes = S.notes || []).push({ id: 'm' + Date.now().toString(36), uid: uidOf(), author, anon: !!anon, text: text || '', drawing: drawing || '', color: color || 0, createdAt: Date.now() }); save(); },
    async deleteNote(id) { S.notes = (S.notes || []).filter(n => n.id !== id); save(); },
    async clearNotes() { const n = (S.notes || []).length; S.notes = []; save(); return n; },
    async enterField() { (S.field = S.field || {})[uidOf()] = Date.now(); save(); },
    // 채팅: 두 사람의 방 하나 (방 이름은 두 사람 uid를 차례대로 이어 붙인 것)
    onChats(cb) { return sub(() => cb(Object.entries(S.chats || {}).filter(([, c]) => c.members.includes(uidOf())).map(([id, c]) => ({ id, ...clone(c) })))); },
    onMessages(cid, cb) { return sub(() => cb(clone((S.msgs || {})[cid] || []))); },
    async sendMessage(to, text) {
      const members = [uidOf(), to].sort(), cid = members.join('_'), at = Date.now(), old = (S.chats = S.chats || {})[cid];
      S.chats[cid] = { members, last: text.slice(0, 60), lastBy: uidOf(), at, read: { ...(old?.read || {}), [uidOf()]: at } };
      ((S.msgs = S.msgs || {})[cid] = S.msgs[cid] || []).push({ id: 'g' + at.toString(36) + Math.random().toString(36).slice(2, 5), uid: uidOf(), text, at }); save();
    },
    async readChat(cid) { const c = (S.chats || {})[cid]; if (c) { c.read = { ...c.read, [uidOf()]: Date.now() }; save(); } },
    // 여럿이 함께 하는 것들(과팅·조별과제·대전·투표·공연·인증)의 문서 다루기. 경로 이름은 Firestore와 같음
    onCol(col, { mine, eq } = {}, cb) { return sub(() => cb(Object.entries((S.soc || {})[col] || {}).map(([id, d]) => ({ id, ...clone(d) })).filter(d => (!mine || d.members?.includes(uidOf())) && Object.entries(eq || {}).every(([k, v]) => d[k] === v)).sort((a, b) => b.at - a.at).slice(0, 60))); },
    async getOne(col, id) { const d = (S.soc || {})[col]?.[id]; return d ? { id, ...clone(d) } : null; },
    async addOne(col, data, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8)) { S.soc = S.soc || {}; (S.soc[col] = S.soc[col] || {})[id] = clone(data); save(); return id; },
    async editOne(col, id, fn) { const d = (S.soc || {})[col]?.[id]; if (!d) return false; const patch = fn(clone(d)); if (!patch) return false; put(d, patch); save(); return true; },
    async delOne(col, id) { if ((S.soc || {})[col]) { delete S.soc[col][id]; save(); } },
    async leaveField() { if (S.field) { delete S.field[uidOf()]; save(); } },
    onField(cb) { return sub(() => cb(Object.entries(S.field || {}).map(([uid, at]) => ({ uid, at })))); },
    async sendFieldChat({ text, name }) { (S.fieldChat = S.fieldChat || []).push({ id: 'c' + Date.now().toString(36), uid: uidOf(), name, text, at: Date.now() }); S.fieldChat = S.fieldChat.slice(-30); save(); },
    onFieldChat(cb) { return sub(() => cb(clone(S.fieldChat || []).sort((a, b) => b.at - a.at))); },
    onUsers(cb) { return sub(() => cb(Object.entries(S.users).map(([uid, u]) => ({ uid, ...clone(u) })))); },
    onSettings(cb) { return sub(() => cb(clone(S.settings || {}))); },
    async setSettings(patch) { S.settings = { ...(S.settings || {}), ...patch }; save(); },
    async assignDorm(uid, dorm) { const u = S.users[uid]; if (!u) return; if (dorm) u.dorm = dorm; else delete u.dorm; save(); },
    onPosts(cb) { return sub(() => cb(clone(S.posts).sort((a, b) => b.createdAt - a.createdAt).slice(0, 100))); },
    async addPost({ title, body, anon, board = 'free', author, authorTitle }) {
      const id = 'p' + Date.now().toString(36), aid = anon ? 'a' + Math.random().toString(36).slice(2, 9) : null;
      if (anon) (S.anonIds = S.anonIds || {})[`${id}_${uidOf()}`] = { uid: uidOf(), pid: id, aid, name: author };
      S.posts.push({ id, ...(anon ? { aid, author: '', authorTitle: '' } : { uid: uidOf(), author, authorTitle }), anon: !!anon, board, title, body, likes: [], commentCount: 0, comments: [], createdAt: Date.now() });
      save();
    },
    async myAid(pid) { return (S.anonIds || {})[`${pid}_${uidOf()}`]?.aid || null; },
    async anonAuthors(pid) { return new Map(Object.values(S.anonIds || {}).filter(x => x.pid === pid).map(x => [x.aid, { uid: x.uid, name: x.name }])); },
    async toggleLike(pid, liked) {
      const p = S.posts.find(x => x.id === pid); if (!p) return;
      p.likes = liked ? p.likes.filter(x => x !== uidOf()) : [...new Set([...p.likes, uidOf()])];
      save();
    },
    async deletePost(pid) { S.posts = S.posts.filter(p => p.id !== pid); save(); },
    onComments(pid, cb) { return sub(() => { const p = S.posts.find(x => x.id === pid); cb(p ? clone(p.comments) : []); }); },
    async addComment(pid, { body, anon, author, authorTitle }) {
      const p = S.posts.find(x => x.id === pid); if (!p) return;
      let aid = null;
      if (anon) { const k = `${pid}_${uidOf()}`; S.anonIds = S.anonIds || {}; if (!S.anonIds[k]) S.anonIds[k] = { uid: uidOf(), pid, aid: 'a' + Math.random().toString(36).slice(2, 9), name: author }; aid = S.anonIds[k].aid; }
      p.comments.push({ id: 'c' + Date.now().toString(36), ...(anon ? { aid, author: '', authorTitle: '' } : { uid: uidOf(), author, authorTitle }), anon: !!anon, body, createdAt: Date.now() });
      p.commentCount = p.comments.length; save();
    },
  };
}
