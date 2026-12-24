'use strict';
// Phần nền: dựng phần tử, lưu tiến độ, phát tiếng, phiên âm, ô chữ mễ tự.

const D = window.DATA;
const TU = new Map(D.tu.map(w => [w.z, w]));          // chữ -> mục từ trong bài
const BAI = new Map([...D.bai, ...D.am].map((b, i) => [b.id, Object.assign(b, { stt: i })]));     // D.am: khoá phụ luyện phát âm
const SO_TU = new Map(D.nhom.flatMap(n => n.w.map(w => [w.z, w])));

/* ---------- dựng phần tử ---------- */
function h(tag, a, ...con) {
  const e = tag === 'svg' || h.svg.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (k.startsWith('aria-') && v != null) { e.setAttribute(k, v); continue; }     // aria-pressed cần đúng chữ "true"/"false"
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of con.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
h.svg = new Set(['path', 'line', 'rect', 'g', 'circle', 'text', 'polyline']);

const HINH = {
  hoc: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22zM20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22z"/>',
  on: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
  vai: '<path d="M4 5h11v8H9l-3.5 3v-3H4zM18 9h2.5v8H19v2.8L15.8 17H10"/>',
  so: '<path d="M6 3h12v18l-6-4-6 4zM9 8h6M9 11.5h4"/>',
  cai: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  loa: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  cham: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  dong: '<path d="M5 5l14 14M19 5L5 19"/>',
  lui: '<path d="M14.5 5l-7 7 7 7"/>',
  vao: '<path d="M9.5 5l7 7-7 7"/>',
  dung: '<path d="M4.5 12.5l5 5 10-11"/>',
  but: '<path d="M4 20l1.2-4.6L16 4.6l3.4 3.4L8.6 18.8zM14 6.6L17.4 10"/>',
  choi: '<path d="M8 5l11 7-11 7z"/>',
  ngung: '<path d="M8 5v14M16 5v14"/>',
  tim: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  roi: '<path d="M6 6l11 11M17.5 8.5v9h-9"/>',
  sao: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z"/>',
  xoa: '<path d="M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5"/>',
};
const hinh = (ten, lop) => h('svg', { viewBox: '0 0 24 24', class: 'hinh ' + (lop || ''), 'aria-hidden': 'true', html: HINH[ten] });

/* ---------- tiến độ ---------- */
const KHO = 'tieng-trung-di-lam';
const MOI = { ten: '', phut: 10, bat: false, xong: {}, the: {}, ngay: {}, vai: {}, dang: null, v: 2, cai: { py: true, nghia: true, boi: true, tung: true, nen: 'auto' } };
const ngaySo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/* Bản 1 xếp từ theo thứ tự khác và mở đầu bằng 6 bài phát âm: đổi thẻ nhớ sang số mới, giữ tiến độ của người đã học */
const TU_CU = "你|好|你好|妈妈|爸爸|不|大|他|哥哥|弟弟|喝|八|谢谢|小|去|七|九|是|吃|茶|四|十|我|早|很|忙|水|二|一|个|对不起|没关系|不客气|再见|您|早上|你们|大家|吗|也|呢|累|叫|什么|名字|姓|贵姓|请问|认识|高兴|哪|国|人|中国|越南|她|来自|朋友|做|工作|公司|在|职员|会计|工程师|经理|这|那|谁|的|同事|名片|我们|办公室|会|说|中文|越南语|一点儿|学习|和|都|听|懂|听不懂|请|再|一遍|慢|怎么|意思|今天|明天|上班|下班|回家|一起|走|好的|吧|三|五|六".split('|');
function nangCap(s) {
  if (s.v >= 2) return s;
  const the = {}, xong = {};
  for (const [i, t] of Object.entries(s.the || {})) the[TU_CU[i] ? TU.get(TU_CU[i]).i : i] = t;
  for (const [id, x] of Object.entries(s.xong || {})) xong[id[0] === '0' ? 'p.' + id.slice(2) : id] = x;
  if (Object.keys(xong).some(id => /^[1-9]/.test(id))) D.bai.filter(b => b.id[0] === '0').forEach(b => { xong[b.id] = { d: ngaySo(), t: 0, k: 1 }; });   // đã học chặng sau thì khỏi học lại chặng mở đầu
  return { ...s, v: 2, the, xong, dang: null };
}
const S = (() => {
  let c = {};
  try { c = JSON.parse(localStorage.getItem(KHO)) || {}; } catch (e) { /* bộ nhớ bị chặn thì học không lưu */ }
  return nangCap({ ...structuredClone(MOI), ...c, v: c.v || (c.bat ? 1 : 2), cai: { ...MOI.cai, ...c.cai } });
})();
function luu() { try { localStorage.setItem(KHO, JSON.stringify(S)); return true; } catch (e) { return false; } }

const homNay = () => { const n = ngaySo(); return S.ngay[n] || (S.ngay[n] = { g: 0, b: 0, o: 0 }); };
const daHoc = n => { const x = S.ngay[n]; return !!x && (x.b > 0 || x.o > 0); };
function chuoiNgay() {
  let n = ngaySo(), c = 0;
  if (!daHoc(n)) n--;
  while (daHoc(n)) { c++; n--; }
  return c;
}
const baiKe = () => D.bai.find(b => !S.xong[b.id]);

/* Thẻ nhớ: mỗi từ ở một nấc, nhớ thì lên nấc và lâu mới gặp lại, quên thì tụt nấc. */
const NAC = [0, 1, 2, 4, 8, 16, 32, 64];
function themThe(i, nac = 1) { if (!S.the[i]) S.the[i] = { n: nac, d: ngaySo() + NAC[nac], s: 0 }; }
function chamThe(i, dung) {
  const t = S.the[i];
  if (!t) return;
  if (dung && t.d > ngaySo()) return;      // ôn thêm khi chưa đến hạn thì giữ nguyên lịch
  if (dung) t.n = Math.min(t.n + 1, NAC.length - 1); else { t.n = Math.max(1, t.n - 2); t.s++; }
  t.d = ngaySo() + (dung ? NAC[t.n] : 1);
}
const denHan = () => { const n = ngaySo(); return Object.keys(S.the).filter(i => S.the[i].d <= n).map(Number).sort((a, b) => S.the[a].n - S.the[b].n || S.the[a].d - S.the[b].d); };

/* ---------- số ngẫu nhiên có hạt giống, để thoát ra vào lại vẫn đúng bài ---------- */
function hat(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tron(a, r = Math.random) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- phiên âm ---------- */
const DAU = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
function thanh(s) { for (const c of s.normalize('NFD')) if (DAU[c]) return DAU[c]; return 5; }
const boThanh = s => s.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC');
const goPy = p => boThanh(p).toLowerCase().replace(/[\s+’']/g, '').replace(/ü/g, 'v');
function datThanh(s, t) {
  s = boThanh(s);
  if (t === 5) return s;
  const dau = Object.keys(DAU).find(k => DAU[k] === t), l = s.toLowerCase();
  let i = l.search(/[ae]/);
  if (i < 0) i = l.indexOf('ou');
  if (i < 0) for (let j = l.length - 1; j >= 0; j--) if ('iouü'.includes(l[j])) { i = j; break; }
  return (s.slice(0, i + 1) + dau + s.slice(i + 1)).normalize('NFC');
}
/* "nǚ ér" -> nǚ'ér; dấu + trong dữ liệu là chỗ tách từ */
function tiengPy(p) {
  const ra = [];
  let dau = true;
  for (const s of p.split(' ')) {
    if (s === '+') { ra.push([' ', 0]); dau = true; continue; }
    ra.push([(!dau && /^[aoeāáǎàōóǒòēéěè]/i.test(s) ? '’' : '') + s, thanh(s)]);
    dau = false;
  }
  return ra;
}
const chuPy = p => tiengPy(p).map(x => x[0]).join('');
const pyEl = (p, lop) => h('span', { class: 'py ' + (lop || ''), lang: 'zh-Latn' }, tiengPy(p).map(([s, t]) => t ? h('span', { class: 't' + t }, s) : s));

/* ---------- cách đọc viết theo kiểu tiếng Việt, chỉ để dễ bắt chước ----------
   Dấu ’ sau phụ âm là bật hơi, hiện thành chữ h nhỏ. Thanh 1 để trơn, 2 là dấu sắc, 3 là dấu hỏi, 4 là mũi tên rơi xuống. */
const BOI_DAU = { b: 'b', p: 'p’', m: 'm', f: 'ph', d: 't', t: 'th', n: 'n', l: 'l', g: 'c', k: 'kh', h: 'h', j: 'ch', q: 'ch’', x: 'x', zh: 'tr', ch: 'tr’', sh: 's', r: 'r', z: 'ts', c: 'ts’', s: 'x' };
const BOI_VAN = { a: 'a', ai: 'ai', an: 'an', ang: 'ang', ao: 'ao', o: 'ua', e: 'ơ', ei: 'ây', en: 'ân', eng: 'âng', er: 'ơr', i: 'i', ia: 'i-a', iang: 'iang', iao: 'iao', ie: 'iê', iu: 'iêu', ian: 'iên', in: 'in', ing: 'ing', iong: 'iung', ong: 'ung', ou: 'âu', u: 'u', ua: 'oa', uai: 'oai', uan: 'oan', uang: 'oang', ui: 'uây', un: 'uân', uo: 'ua', ü: 'uy', üe: 'uyê', üan: 'uyên', ün: 'uyn',
  yi: 'i', ya: 'ya', yao: 'yao', ye: 'yê', you: 'yêu', yan: 'yên', yang: 'yang', yin: 'in', ying: 'ing', yong: 'yung', yu: 'uy', yue: 'uyê', yuan: 'uyên', yun: 'uyn', wu: 'u', wa: 'oa', wo: 'ua', wai: 'oai', wei: 'uây', wan: 'oan', wen: 'uân', wang: 'oang' };
function boiTieng(s, t = thanh(s)) {
  let p = boThanh(s).toLowerCase(), duoi = '';
  if (p.length > 2 && p.endsWith('r') && p !== 'er') { p = p.slice(0, -1); duoi = 'r'; }
  const m = p.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(.+)$/), d = m[1] || '';
  let v = m[2];
  if ('jqx'.includes(d) && d && v[0] === 'u') v = 'ü' + v.slice(1);
  v = v === 'i' && /^(zh|ch|sh|r|z|c|s)$/.test(d) ? 'ư' : BOI_VAN[v];
  if (v == null) return s;
  let dau = d ? BOI_DAU[d] : '';
  if (d === 'g' && /^o[a]|^uâ/.test(v)) { dau = 'qu'; v = v.slice(1); }
  if (t === 2 || t === 3) {
    let i = v.search(/[êơâư]/);
    if (i < 0) i = v === 'ua' ? 0 : v.includes('a') ? v.indexOf('a') : Math.max(v.lastIndexOf('u'), v.lastIndexOf('i'), v.lastIndexOf('y'));
    v = (v.slice(0, i + 1) + (t === 2 ? '\u0301' : '\u0309') + v.slice(i + 1)).normalize('NFC');
  }
  return dau + v + duoi;
}
/* nhận phiên âm của một từ hoặc cả câu; hai thanh 3 liền nhau thì tiếng trước đọc như thanh 2 */
function boiEl(c) {
  const ds = (typeof c === 'string' ? [[0, c]] : c.filter(t => typeof t !== 'string')).flatMap(t => t[1].split(' ').filter(x => x !== '+').map(x => [x, thanh(x)]));
  for (let i = ds.length - 2; i >= 0; i--) if (ds[i][1] === 3 && ds[i + 1][1] === 3) ds[i][1] = 2;
  return h('span', { class: 'boi' }, ds.map(([x, t], i) => [i ? ' ' : '', h('span', { class: 'boi-t' }, boiTieng(x, t).split('’').map((k, j) => [j ? h('sup', null, 'h') : null, k]), t === 4 ? hinh('roi', 'roi') : null)]));
}
const dongBoi = c => S.cai.boi ? h('p', { class: 'dong-boi' }, h('span', { class: 'nhat' }, 'Đọc gần như '), boiEl(c)) : null;

/* ---------- hình ---------- */
const anh = (ten, lop) => h('img', { src: `img/${ten}.webp`, class: lop, alt: '', width: 240, height: 240, draggable: 'false' });
const hinhTu = (w, lop = '') => w.m ? h('span', { class: 'hinh-tu ' + lop, 'aria-hidden': 'true' }, anh(w.m[0]), w.m[1] ? anh(w.m[1], 'phu') : null) : null;

/* ---------- chữ và câu ---------- */
const chuHan = (s, lop) => h('span', { class: 'han ' + (lop || ''), lang: 'zh-CN' }, s);
const chuCau = c => c.map(t => typeof t === 'string' ? t : t[0]).join('');
function cauEl(c, { tra = false, lop = '', nghia = false } = {}) {
  const e = h('span', { class: 'cau ' + lop, lang: 'zh-CN' });
  c.forEach((t, i) => {
    if (typeof t === 'string') {
      const cho = e.lastElementChild;
      if (cho && !'“'.includes(t)) cho.querySelector('.cau-han').append(t); else e.dataset.mo = t;
      return;
    }
    const mo = e.dataset.mo || ''; delete e.dataset.mo;
    const w = tra && (TU.get(t[0]) || SO_TU.get(t[0]));
    e.append(h(w ? 'button' : 'span', { class: 'cau-tu', type: w ? 'button' : null, onclick: w ? ev => { ev.stopPropagation(); moTu(w); } : null },
      h('span', { class: 'cau-py' }, pyEl(t[1])), h('span', { class: 'cau-han han' }, mo + t[0]), nghia && S.cai.tung ? h('span', { class: 'cau-ng', lang: 'vi' }, D.ngan[t[0]] || '') : null));
  });
  return e;
}
/* Ô mễ tự: khung chữ của vở tập viết. kieu: muc (đã viết), mo (chữ mờ để đồ), ke (bài kế tiếp) */
function oChu(c, kieu = 'muc', lop = '') {
  return h('span', { class: `o-chu o-${kieu} ${lop}` },
    h('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' },
      h('path', { class: 'o-cheo', d: 'M2 2L98 98M98 2L2 98' }), h('path', { class: 'o-thap', d: 'M50 2V98M2 50H98' }), h('rect', { class: 'o-vien', x: 1, y: 1, width: 98, height: 98 })),
    h('span', { class: 'o-han han', lang: 'zh-CN' }, c));
}
const oChuoi = (z, kieu, lop) => h('span', { class: 'o-chuoi' }, [...z].map(c => oChu(c, kieu, lop)));

/* ---------- tiếng ---------- */
window.TIENG = {};
const Loa = (() => {
  const may = new Audio(), url = new Map(), goi = {};
  let so = 0, nha = null;
  may.preload = 'auto';
  // iPhone chỉ cho phát sau lần chạm đầu tiên
  const mo = () => { if (may.src) return; may.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=='; may.play().catch(() => {}); };
  addEventListener('pointerup', mo, { once: true, capture: true });
  addEventListener('keydown', mo, { once: true, capture: true });
  const tai = g => goi[g] || (goi[g] = new Promise((ok, loi) => {
    const s = h('script', { src: `audio/${g}.js` });
    s.onload = ok; s.onerror = () => { delete goi[g]; s.remove(); loi(new Error('thiếu gói tiếng ' + g)); };
    document.head.append(s);
  }));
  function docMay(chu, cham) {   // không có gói tiếng thì nhờ giọng của máy
    return new Promise(ok => {
      if (!window.speechSynthesis || !chu) return ok(false);
      const u = new SpeechSynthesisUtterance(chu);
      u.lang = 'zh-CN'; u.rate = cham ? .6 : .9; u.onend = () => ok(true); u.onerror = () => ok(false);
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }
  function dung() { so++; may.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); if (nha) { nha(false); nha = null; } }
  /* phát một đoạn, xong thì trả về true, bị ngắt giữa chừng thì false */
  async function phat(ma, g, chu, cham = false) {
    dung();
    const luot = so;
    try { if (!TIENG[ma]) await tai(g); } catch (e) { /* đọc bằng giọng máy ở dưới */ }
    if (luot !== so) return false;
    if (!TIENG[ma]) return docMay(chu, cham);
    if (!url.has(ma)) {
      const b = atob(TIENG[ma]), u = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      url.set(ma, URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' })));
    }
    return new Promise(ok => {
      nha = ok;
      const het = k => { if (nha === ok) { nha = null; ok(k); } };
      may.onended = () => het(true); may.onerror = () => het(false);
      may.src = url.get(ma);
      may.preservesPitch = may.webkitPreservesPitch = true;
      may.defaultPlaybackRate = may.playbackRate = cham ? .7 : 1;
      may.play().catch(() => het(false));
    });
  }
  return { phat, dung, tai, may };
})();
const docTu = (w, cham) => Loa.phat(w.a, w.l ? 'tu' + w.l[0] : 'sotay', w.z, cham);

function nutLoa(doc, nhan = 'Nghe', lop = '') {
  const b = h('button', { type: 'button', class: 'nut-loa ' + lop, 'aria-label': nhan, onclick: async ev => {
    ev.stopPropagation(); b.classList.add('dang'); await doc(false); b.classList.remove('dang');
  } }, hinh('loa'));
  return b;
}
const nutCham = doc => h('button', { type: 'button', class: 'nut-cham', onclick: ev => { ev.stopPropagation(); doc(true); } }, 'Nghe chậm');

/* ---------- nét chữ ---------- */
window.NET = {};
const Net = {
  goi: {},
  nap(src) { return this.goi[src] || (this.goi[src] = new Promise((ok, loi) => { const s = h('script', { src }); s.onload = ok; s.onerror = () => { delete this.goi[src]; s.remove(); loi(new Error(src)); }; document.head.append(s); })); },
  async tai(c) {
    await this.nap('js/hanzi-writer.min.js');
    if (NET[c]) return NET[c];
    const ch = D.net[c];
    if (ch == null) throw new Error('không có nét của ' + c);
    await this.nap(`js/net/${ch}.js`);
    return NET[c];
  },
  async tao(cho, c, tuyChon = {}) {
    await this.tai(c);
    const css = getComputedStyle(document.documentElement), mau = v => css.getPropertyValue(v).trim();
    return HanziWriter.create(cho, c, { padding: 6, charDataLoader: () => NET[c], strokeColor: mau('--muc'), outlineColor: mau('--mo'), highlightColor: mau('--xanh'), drawingColor: mau('--muc'), drawingWidth: 22, strokeAnimationSpeed: 1.1, delayBetweenStrokes: 180, ...tuyChon });
  },
};

/* ---------- hộp nổi ---------- */
function hop(noi, { nhan } = {}) {
  const d = h('dialog', { class: 'hop', 'aria-label': nhan });
  const dong = () => { d.close(); };
  d.append(h('div', { class: 'hop-trong' }, h('button', { type: 'button', class: 'hop-dong', 'aria-label': 'Đóng', onclick: dong }, hinh('dong')), noi));
  d.addEventListener('click', e => { if (e.target === d) dong(); });
  d.addEventListener('close', () => { Loa.dung(); d.remove(); });
  document.body.append(d);
  d.showModal();
  return dong;
}

/* Thẻ chi tiết một từ, mở từ bất cứ đâu */
function moTu(w) {
  const cho = h('div', { class: 'chitiet-net' });
  const nac = w.i != null && S.the[w.i];
  const viet = async c => {
    cho.replaceChildren(oChu('', 'muc', 'o-viet'));
    const o = h('div', { class: 'cho-viet' }); cho.firstChild.append(o);
    try { const v = await Net.tao(o, c, { width: 200, height: 200, showCharacter: false }); v.animateCharacter(); } catch (e) { cho.replaceChildren(h('p', { class: 'nhat' }, 'Chữ này chưa có hình các nét.')); }
  };
  hop(h('div', { class: 'chitiet' }, hinhTu(w, 'vua'),
    h('div', { class: 'chitiet-chu' }, [...w.z].map(c => h('button', { type: 'button', 'aria-label': 'Xem cách viết ' + c, onclick: () => viet(c) }, oChu(c)))),
    h('div', { class: 'chitiet-am' }, pyEl(w.p, 'lon'), nutLoa(() => docTu(w)), nutCham(() => docTu(w, true))), dongBoi(w.p),
    h('p', { class: 'chitiet-nghia' }, w.v),
    w.h ? h('p', { class: 'nhat' }, `Hán Việt: ${w.h}`) : null,
    w.e ? h('div', { class: 'chitiet-vd' }, cauEl(w.e[0], { nghia: true }), nutLoa(() => Loa.phat(w.e[2], 'bai' + w.l, chuCau(w.e[0])), 'Nghe câu ví dụ'), h('p', { class: 'nhat' }, w.e[1])) : null,
    cho,
    [...w.z].some(c => D.net[c] != null) ? h('p', { class: 'nhat nho' }, 'Chạm vào chữ để xem cách viết từng nét.') : null,
    nac ? h('p', { class: 'nhat nho' }, `Đang ở nấc nhớ ${nac.n}/7${nac.s ? `, đã quên ${nac.s} lần` : ''}.`) : null), { nhan: w.z });
}

function baoNho(chu) {
  document.querySelector('.bao')?.remove();
  const e = h('div', { class: 'bao', role: 'status' }, chu);
  document.body.append(e);
  setTimeout(() => e.remove(), 3200);
}
