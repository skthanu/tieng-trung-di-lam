'use strict';
// Trình chạy bài: dựng các bước của một bài học, một lượt ôn hay một bài kiểm tra, rồi chạy lần lượt.

/* ---------- chọn câu gây nhiễu ---------- */
const phanNghia = v => v.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
const trungNghia = (a, b) => { const x = phanNghia(a.v); return phanNghia(b.v).some(y => x.includes(y)); };
function nhieu(w, so, r, { am = false } = {}) {
  const den = w.l ? BAI.get(w.l).stt : D.bai.length;
  const ho = tron(D.tu.filter(x => x !== w && x.v && BAI.get(x.l).stt <= Math.max(den, 5) && !trungNghia(w, x) && !(am && goPy(x.p) === goPy(w.p))), r);
  // ưu tiên từ cùng số chữ và ở gần bài đang học
  ho.sort((a, b) => diem(b) - diem(a));
  function diem(x) { return (x.z.length === w.z.length ? 2 : 0) + (Math.abs(BAI.get(x.l).stt - den) <= 2 ? 2 : 0); }
  const ra = [];
  for (const x of ho) if (!ra.some(y => trungNghia(x, y) || (am && goPy(x.p) === goPy(y.p)))) { ra.push(x); if (ra.length === so) break; }
  return ra;
}
const THOI = /^(今天|明天|昨天|现在|早上|上午|中午|下午|晚上|每天|周末|下周|下个月|星期.|.+点|半|.+月|.+号)$/;
/* những thứ tự từ cùng đúng: 我明天… và 明天我… */
function thuTuDung(t) {
  const ra = [t], dai = ['我', '你', '您', '他', '她', '我们', '你们', '他们', '大家'];
  const nghi = i => { let j = i; while (j < t.length && THOI.test(t[j])) j++; return j; };
  if (dai.includes(t[0])) { const j = nghi(1); if (j > 1) ra.push([...t.slice(1, j), t[0], ...t.slice(j)]); }
  else { const j = nghi(0); if (j && dai.includes(t[j])) ra.push([t[j], ...t.slice(0, j), ...t.slice(j + 1)]); }
  const v = t.indexOf('和');
  if (v > 0 && v < t.length - 1) ra.push([...t.slice(0, v - 1), t[v + 1], '和', t[v - 1], ...t.slice(v + 2)]);
  return ra.map(x => x.join(' '));
}
const tachCau = c => {     // bỏ dấu cuối; trả null nếu câu có dấu ở giữa
  const t = c.slice(); while (typeof t[t.length - 1] === 'string') t.pop();
  return t.some(x => typeof x === 'string') ? null : t;
};
const xepDuoc = c => { const t = tachCau(c); return t && t.length >= 3 && t.length <= 8; };

/* ---------- các bước của một bài ---------- */
function cauCuaBai(b) {
  const g = 'bai' + b.id, ra = [];
  for (const m of b.m || []) for (const [c, v, k] of m.e) ra.push({ c, v, k, g });
  if (b.d) for (const [, c, v, k] of b.d.l) ra.push({ c, v, k, g });
  for (const i of b.w) { const w = D.tu[i]; if (w.e) ra.push({ c: w.e[0], v: w.e[1], k: w.e[2], g }); }
  return ra;
}
const coThanh = w => w.p.split(' ').some(s => s !== '+' && thanh(s) !== 5);     // 吗, 呢, 了 không có thanh để hỏi
const hoiThanh = (k, w) => k === 'chonam' && !coThanh(w) ? 'chunghia' : k;
function buocBai(b, r) {
  const B = [{ k: 'mo', b }], tu = b.w.map(i => D.tu[i]);
  if (b.s) {
    B.push({ k: 'am', b });
    if (b.n) B.push({ k: 'ghi', b });
    if (b.b) tron(b.b, r).slice(0, 4).forEach(s => B.push({ k: 'nghethanh', bo: s, d: Math.floor(r() * 4) }));
    if (b.v) tron(b.v, r).slice(0, 8).forEach(s => B.push({ k: 'phanbiet', bo: s, d: Math.floor(r() * 2) }));
    if (b.id === '0.1') B.push({ k: 'thuthanh', b });
  }
  const mau = ['nghenghia', 'chunghia', 'nghiachu', 'chonam'];
  for (let i = 0; i < tu.length; i += 3) {
    let nhom = tu.slice(i, i + 3);
    if (tu.length - i - 3 === 1) { nhom = tu.slice(i, i + 4); i++; }
    nhom.forEach(w => B.push({ k: 'tu', w }));
    tron(nhom, r).forEach((w, j) => B.push({ k: hoiThanh(mau[(i + j) % (b.s ? 3 : 4)], w), w }));
  }
  for (const m of b.m || []) {
    B.push({ k: 'nguphap', m, g: 'bai' + b.id });
    tron(m.e.filter(e => xepDuoc(e[0])), r).slice(0, 2).forEach(([c, v, k]) => B.push({ k: 'xep', c, v, ma: k, g: 'bai' + b.id }));
  }
  if (b.d) {
    B.push({ k: 'hoithoai', b }, { k: 'hoi', b });
    const loi = b.d.l.map(([, c, v, k]) => ({ c, v, ma: k, g: 'bai' + b.id }));
    const dien = loi.map(x => ({ ...x, o: x.c.findIndex(t => typeof t !== 'string' && TU.has(t[0]) && b.w.includes(TU.get(t[0]).i)) })).filter(x => x.o >= 0 && x.c.length >= 4);
    tron(dien, r).slice(0, 2).forEach(x => B.push({ k: 'dien', ...x }));
    B.push({ k: 'noicap', tu: tron(tu, r).slice(0, 5) });
    tron(loi.filter(x => x.c.length >= 3), r).slice(0, 2).forEach(x => B.push({ k: 'nghecau', ...x, ho: loi }));
    tron(tu.filter(w => w.z.length > 1), r).slice(0, 2).forEach(w => B.push({ k: 'go', w }));
    const noi = b.d.l.filter(x => x[0] === '阮明' && x[1].length >= 3).slice(-2);
    noi.forEach(([, c, v, k]) => B.push({ k: 'noi', c, v, ma: k, g: 'bai' + b.id }));
  } else {
    B.push({ k: 'noicap', tu: tron(tu, r).slice(0, 5) });
    const w = tu.find(x => x.e) || tu[0];
    B.push(w.e ? { k: 'noi', c: w.e[0], v: w.e[1], ma: w.e[2], g: 'bai' + b.id } : { k: 'noi', c: [[w.z, w.p]], v: w.v, ma: w.a, g: 'tu0' });
  }
  B.push({ k: 'viet', b });
  return B;
}
/* một lượt ôn: từ mới gặp thì hỏi dễ, từ đã chắc thì bắt nhớ ngược và gõ lại */
function buocOn(ds, r) {
  return ds.map(i => {
    const w = D.tu[i], n = (S.the[i] || { n: 1 }).n;
    const k = n <= 1 ? 'nghenghia' : n === 2 ? 'chunghia' : n === 3 ? 'nghiachu' : r() < .5 && w.z.length > 1 ? 'go' : n % 2 ? 'chonam' : 'nghiachu';
    return { k: hoiThanh(k, w), w, the: i };
  });
}
function buocKiem(ch, r) {
  const bs = D.bai.filter(b => b.id[0] === String(ch)), tu = tron(bs.flatMap(b => b.w.map(i => D.tu[i])), r), B = [];
  const kieu = ['nghenghia', 'chunghia', 'nghiachu', 'chonam'];
  tu.slice(0, 12).forEach((w, j) => B.push({ k: hoiThanh(kieu[j % 4], w), w }));
  if (ch) {
    const cau = tron(bs.flatMap(cauCuaBai), r);
    cau.filter(x => xepDuoc(x.c)).slice(0, 4).forEach(x => B.push({ k: 'xep', c: x.c, v: x.v, ma: x.k, g: x.g }));
    const hoi = cau.filter(x => x.c.length >= 4);
    hoi.slice(0, 4).forEach(x => B.push({ k: 'nghecau', c: x.c, v: x.v, ma: x.k, g: x.g, ho: hoi.slice(4) }));
  } else bs.flatMap(b => b.v || []).slice(0, 6).forEach(s => B.push({ k: 'phanbiet', bo: s, d: Math.floor(r() * 2) }));
  return tron(B, r);
}

/* ---------- chạy ---------- */
const LAM_BAI = new Set(['nghethanh', 'phanbiet', 'nghenghia', 'chunghia', 'nghiachu', 'chonam', 'xep', 'hoi', 'dien', 'nghecau', 'go']);
let CH = null;     // lượt đang chạy
const khoaNen = k => document.querySelectorAll('#man, .thanh-duoi').forEach(e => { e.inert = k; });
function chay(c) {
  CH = { i: 0, dung: 0, sai: 0, saiTu: new Set(), them: 0, nghi: Date.now(), giay: 0, ...c };
  const goc = h('div', { class: 'choi', role: 'dialog', 'aria-modal': 'true', 'aria-label': c.ten });
  CH.goc = goc;
  goc.append(
    h('header', { class: 'choi-dau' }, h('button', { type: 'button', class: 'nut-tron', 'aria-label': 'Thoát', onclick: () => veNha() }, hinh('dong')),
      h('div', { class: 'choi-vach', role: 'progressbar', 'aria-label': 'Tiến độ' }, h('i'))),
    h('main', { class: 'choi-than', tabindex: '-1' }), h('footer', { class: 'choi-chan' }));
  document.body.append(goc);
  document.body.classList.add('dang-choi'); khoaNen(true);
  CH.dem = setInterval(tinhGio, 1000);
  goc.addEventListener('pointerdown', () => { if (CH) CH.nghi = Date.now(); });
  veBuoc();
}
function tinhGio() {   // chỉ tính lúc đang học thật: không chạm gì quá 60 giây thì thôi
  if (!CH || document.hidden || Date.now() - CH.nghi > 6e4) return;
  CH.giay++; homNay().g++;
  if (CH.giay % 10 === 0) luu();
}
function dongChoi() {
  if (!CH) return;
  clearInterval(CH.dem); Loa.dung(); CH.don?.(); CH.goc.remove(); CH = null;
  document.body.classList.remove('dang-choi'); khoaNen(false); luu();
}
function veBuoc() {
  const c = CH, b = c.B[c.i];
  c.don?.(); c.don = null; c.phim = null; Loa.dung();
  if (c.bai) { S.dang = { id: c.bai.id, i: Math.min(c.i, c.goc0 - 1), hat: c.hat }; luu(); }
  c.goc.querySelector('.choi-vach i').style.transform = `scaleX(${c.i / c.B.length})`;
  const than = c.goc.querySelector('.choi-than'), chan = c.goc.querySelector('.choi-chan');
  than.className = 'choi-than b-' + b.k; chan.className = 'choi-chan'; than.replaceChildren(); chan.replaceChildren();
  than.scrollTop = 0;
  VE[b.k](b, than, chan);
  than.focus({ preventScroll: true });
}
function buocKe() {
  const c = CH;
  if (!c) return;
  c.nghi = Date.now(); c.i++;
  if (c.i >= c.B.length) { clearInterval(c.dem); c.don?.(); c.don = null; c.phim = null; Loa.dung(); c.goc.querySelector('.choi-vach i').style.transform = 'scaleX(1)'; c.xong(c); }
  else veBuoc();
}
const nutTiep = (chu, lam = buocKe) => { CH.phim = e => { if (e.key === 'Enter') { e.preventDefault(); lam(); } }; return h('button', { type: 'button', class: 'nut-chinh', onclick: lam }, chu); };

/* chấm một câu: hiện dải kết quả ở chân màn hình */
function cham(b, dung, { dap, doc } = {}) {
  const c = CH;
  if (c.da) return; c.da = true;
  if (b.w && !dung) c.saiTu.add(b.w.i);
  if (!b.lai) { dung ? c.dung++ : c.sai++; if (b.the != null) { chamThe(b.the, dung); homNay().o++; luu(); } }
  if (!dung && (b.lan || 0) < 2) { c.B.push({ ...b, lai: true, lan: (b.lan || 0) + 1 }); }
  const chan = c.goc.querySelector('.choi-chan');
  chan.className = 'choi-chan ' + (dung ? 'dung' : 'sai');
  chan.replaceChildren(h('div', { class: 'kq', role: 'status' }, h('span', { class: 'kq-dau' }, hinh(dung ? 'dung' : 'dong')),
    h('div', { class: 'kq-chu' }, h('strong', null, dung ? tron(['Đúng rồi', 'Chuẩn', 'Chính xác'])[0] : 'Chưa đúng'), dap ? h('div', { class: 'kq-dap' }, dap) : null)),
    nutTiep('Tiếp tục', () => { c.da = false; buocKe(); }));
  c.goc.querySelector('.choi-than').classList.add('da-cham');
  doc?.();
}
document.addEventListener('keydown', e => {
  if (!CH || document.querySelector('dialog[open]')) return;
  if (CH.da || !CH.phim) { if (CH.phim && e.key === 'Enter') CH.phim(e); return; }
  CH.phim(e);
});

const deBai = chu => h('h2', { class: 'de' }, chu);
const dapTu = w => [chuHan(w.z, 'vua'), ' ', pyEl(w.p), h('span', { class: 'nhat' }, ' ' + w.v)];

/* danh sách lựa chọn dùng chung. ds: [{e: phần tử, dung}] */
function luaChon(b, than, ds, { dap, doc, lop = '', nghe } = {}) {
  const nut = ds.map((x, i) => h('button', { type: 'button', class: 'chon', onclick: () => {
    if (CH.da) return;
    nut.forEach((n, j) => { n.disabled = true; if (ds[j].dung) n.classList.add('la-dung'); });
    if (!x.dung) nut[i].classList.add('la-sai');
    cham(b, !!x.dung, { dap, doc });
  } }, h('span', { class: 'chon-so', 'aria-hidden': 'true' }, i + 1), h('span', { class: 'chon-chu' }, x.e)));
  than.append(h('div', { class: 'ds-chon ' + lop }, nut));
  CH.phim = e => { const n = +e.key; if (n >= 1 && n <= nut.length) nut[n - 1].click(); else if (e.key === ' ' && nghe) { e.preventDefault(); nghe(); } };
}
const loaTo = (doc, ngay = true) => {
  const e = h('div', { class: 'loa-to' }, nutLoa(() => doc(false), 'Nghe lại', 'to'), nutCham(doc));
  if (ngay) setTimeout(() => e.isConnected && e.querySelector('.nut-loa').click(), 250);
  return e;
};

const VE = {
  mo({ b }, than, chan) {
    const ch = D.chuong[+b.id[0]];
    than.append(h('div', { class: 'mo-bai' }, oChu(b.k, 'muc', 'o-lon'),
      h('p', { class: 'nhat' }, `Bài ${b.id}, chặng ${ch.t.toLowerCase()}`), h('h1', null, b.t), h('p', { class: 'mo-dich' }, b.g + '.'),
      h('p', { class: 'nhat' }, b.s ? `${b.s.length} âm, ${b.w.length} từ` : `${b.w.length} từ mới, ${b.m.length} mẫu câu, 1 đoạn hội thoại`)));
    chan.append(nutTiep('Bắt đầu'));
  },
  tu({ w }, than, chan) {
    than.append(h('div', { class: 'the-tu' }, h('div', { class: 'the-chu' }, oChuoi(w.z, 'muc', w.z.length > 3 ? 'o-nho' : w.z.length > 2 ? 'o-vua' : 'o-to')),
      h('div', { class: 'the-am' }, pyEl(w.p, 'lon')), h('p', { class: 'the-nghia' }, w.v),
      w.h ? h('p', { class: 'nhat' }, 'Hán Việt: ' + w.h) : null, loaTo(ch => docTu(w, ch)),
      w.e ? h('div', { class: 'vidu' }, nutLoa(() => Loa.phat(w.e[2], 'bai' + w.l, chuCau(w.e[0])), 'Nghe câu ví dụ'), h('div', null, cauEl(w.e[0]), h('p', { class: 'nhat' }, w.e[1]))) : null));
    chan.append(nutTiep('Tiếp tục'));
  },
  am({ b }, than, chan) {
    than.append(deBai('Nghe từng âm và đọc theo'), h('p', { class: 'nhat' }, 'Chạm vào từng dòng để nghe. Đọc to thành tiếng nhé.'));
    than.append(h('ul', { class: 'ds-am' }, b.s.map(([nhan, py, t, x, k]) => {
      const doc = c => Loa.phat(k, k.startsWith('s-') ? 'am' : 'bai' + b.id, '', c);
      const li = h('li', null, h('button', { type: 'button', class: 'dong-am', onclick: async () => { li.classList.add('nghe'); await doc(false); } },
        b.id === '0.1' ? duongThanh(+nhan) : h('span', { class: 'am-nhan' }, nhan), h('span', { class: 'am-chu' }, h('span', { class: 'am-py' }, pyEl(py)), h('strong', null, t), x ? h('span', { class: 'nhat' }, x) : null), hinh('loa')));
      return li;
    })));
    chan.append(nutTiep('Tiếp tục'));
  },
  ghi({ b }, than, chan) {
    than.append(h('div', { class: 'ghi-chu' }, h('h2', null, b.n[0]), h('p', null, b.n[1])));
    chan.append(nutTiep('Đã hiểu'));
  },
  nghethanh(b, than) {
    const ma = b.bo[b.d], doc = c => Loa.phat('s-' + ma, 'am', '', c), goc = ma.slice(0, -1);
    than.append(deBai('Bạn nghe thấy thanh mấy?'), loaTo(doc));
    luaChon(b, than, b.bo.map((x, i) => ({ e: [duongThanh(i + 1), pyEl(datThanh(goc.replace('v', 'ü'), i + 1), 'vua')], dung: i === b.d })), { lop: 'luoi', nghe: doc, dap: ['Đây là ', h('strong', null, 'thanh ' + (b.d + 1)), ': ', pyEl(datThanh(goc, b.d + 1))] });
  },
  phanbiet(b, than) {
    const ten = m => pyEl(datThanh(m.slice(0, -1).replace(/^([ln])v/, '$1ü'), +m.slice(-1)), 'lon'), doc = c => Loa.phat('s-' + b.bo[b.d], 'am', '', c);
    than.append(deBai('Bạn nghe thấy tiếng nào?'), loaTo(doc));
    luaChon(b, than, b.bo.map((x, i) => ({ e: ten(x), dung: i === b.d })), { lop: 'luoi', nghe: doc, dap: h('span', { class: 'so-sanh' }, b.bo.map(x => h('button', { type: 'button', class: 'nghe-lai', onclick: () => Loa.phat('s-' + x, 'am') }, hinh('loa'), pyEl(datThanh(x.slice(0, -1), +x.slice(-1)))))) });
  },
  thuthanh(b, than, chan) { veThuThanh(than); chan.append(nutTiep('Tiếp tục')); },
  nghenghia(b, than) {
    const r = hat(b.w.i * 7 + CH.i), ds = tron([b.w, ...nhieu(b.w, 3, r, { am: true })], r), doc = c => docTu(b.w, c);
    than.append(deBai('Từ vừa nghe có nghĩa là gì?'), loaTo(doc));
    luaChon(b, than, ds.map(x => ({ e: x.v, dung: x === b.w })), { nghe: doc, dap: dapTu(b.w) });
  },
  chunghia(b, than) {
    const r = hat(b.w.i * 11 + CH.i), ds = tron([b.w, ...nhieu(b.w, 3, r)], r);
    than.append(deBai('Chữ này nghĩa là gì?'), h('div', { class: 'de-chu' }, oChuoi(b.w.z, 'muc', b.w.z.length > 3 ? 'o-nho' : 'o-vua')));
    luaChon(b, than, ds.map(x => ({ e: x.v, dung: x === b.w })), { dap: dapTu(b.w), doc: () => docTu(b.w) });
  },
  nghiachu(b, than) {
    const r = hat(b.w.i * 13 + CH.i), ds = tron([b.w, ...nhieu(b.w, 3, r)], r);
    than.append(deBai('Chọn chữ có nghĩa này'), h('p', { class: 'de-nghia' }, b.w.v));
    luaChon(b, than, ds.map(x => ({ e: [chuHan(x.z, 'vua'), S.the[b.w.i]?.n > 3 ? null : pyEl(x.p, 'be')], dung: x === b.w })), { lop: 'luoi', dap: dapTu(b.w), doc: () => docTu(b.w) });
  },
  chonam(b, than) {
    const r = hat(b.w.i * 17 + CH.i), t = b.w.p.split(' '), goc = b.w.p, bo = new Set([goc]);
    for (let n = 0; bo.size < 4 && n < 60; n++) {
      const u = t.slice(), i = Math.floor(r() * u.length);
      if (u[i] === '+' || thanh(u[i]) === 5) continue;
      u[i] = datThanh(u[i], 1 + Math.floor(r() * 4));
      if (n > 12 && u.length > 1) { const j = Math.floor(r() * u.length); if (u[j] !== '+' && thanh(u[j]) !== 5) u[j] = datThanh(u[j], 1 + Math.floor(r() * 4)); }
      bo.add(u.join(' '));
    }
    const doc = c => docTu(b.w, c);
    than.append(deBai('Nghe và chọn đúng thanh điệu'), h('div', { class: 'de-chu' }, chuHan(b.w.z, 'to')), loaTo(doc));
    luaChon(b, than, tron([...bo], r).map(x => ({ e: pyEl(x, 'vua'), dung: x === goc })), { lop: 'luoi', nghe: doc, dap: dapTu(b.w) });
  },
  nguphap({ m, g }, than, chan) {
    than.append(h('div', { class: 'ngu-phap' }, h('h2', null, m.t), h('p', null, m.x), h('ul', null, m.e.map(([c, v, k]) => h('li', null, nutLoa(() => Loa.phat(k, g, chuCau(c))), h('div', null, cauEl(c, { tra: true }), h('p', { class: 'nhat' }, v)))))));
    chan.append(nutTiep('Tiếp tục'));
  },
  xep(b, than, chan) {
    const t = tachCau(b.c), dau = b.c.filter(x => typeof x === 'string').join(''), dungCa = thuTuDung(t.map(x => x[0]));
    const kho = h('div', { class: 'xep-kho' }), dong = h('div', { class: 'xep-dong', 'aria-label': 'Câu của bạn' }), da = [];
    let ds = tron(t.map((x, i) => ({ x, i })), hat(CH.i * 31 + t.length));
    if (ds.every((d, i) => d.i === i)) ds = ds.reverse();
    const nut = ds.map(({ x }) => h('button', { type: 'button', class: 'manh', onclick: ev => {
      if (CH.da) return;
      const n = ev.currentTarget, o = da.indexOf(n);
      if (o >= 0) { da.splice(o, 1); n.cho.append(n); n.cho.classList.remove('trong'); } else { da.push(n); n.cho.classList.add('trong'); n.cho.style.width = n.offsetWidth + 'px'; dong.append(n); }
      kiem.disabled = da.length !== t.length;
    } }, S.cai.py ? pyEl(x[1], 'be') : null, chuHan(x[0])));
    nut.forEach((n, i) => { n.chu = ds[i].x[0]; n.cho = h('span', { class: 'xep-cho' }, n); kho.append(n.cho); });
    const doc = () => Loa.phat(b.ma, b.g, chuCau(b.c));
    const kiem = h('button', { type: 'button', class: 'nut-chinh', disabled: true, onclick: () => {
      const dung = dungCa.includes(da.map(n => n.chu).join(' '));
      dong.classList.add(dung ? 'la-dung' : 'la-sai');
      cham(b, dung, { doc, dap: dung ? null : cauEl(b.c) });
    } }, 'Kiểm tra');
    than.append(deBai('Xếp thành câu'), h('p', { class: 'de-nghia' }, b.v), dong, kho);
    chan.append(kiem);
    CH.phim = e => { if (e.key === 'Enter' && !kiem.disabled) kiem.click(); else if (e.key === 'Backspace' && da.length) da[da.length - 1].click(); };
    void dau;
  },
  dien(b, than) {
    const w = TU.get(b.c[b.o][0]), r = hat(w.i * 19 + CH.i), ds = tron([w, ...nhieu(w, 3, r)], r);
    const c = cauEl(b.c), o = c.querySelectorAll('.cau-tu')[b.c.slice(0, b.o).filter(x => typeof x !== 'string').length];
    o.classList.add('o-trong');
    than.append(deBai('Chọn từ còn thiếu'), h('div', { class: 'de-cau' }, c), h('p', { class: 'nhat' }, b.v));
    luaChon({ ...b, w }, than, ds.map(x => ({ e: [chuHan(x.z, 'vua'), pyEl(x.p, 'be')], dung: x === w })), { lop: 'luoi', dap: dapTu(w), doc: () => { o.classList.remove('o-trong'); Loa.phat(b.ma, b.g, chuCau(b.c)); } });
  },
  nghecau(b, than) {
    const r = hat(b.c.length * 23 + CH.i), khac = tron(b.ho.filter(x => x.v !== b.v), r).slice(0, 2), doc = c => Loa.phat(b.ma, b.g, chuCau(b.c), c);
    than.append(deBai('Câu này nói gì?'), loaTo(doc));
    luaChon(b, than, tron([b, ...khac], r).map(x => ({ e: x.v, dung: x.v === b.v })), { nghe: doc, dap: cauEl(b.c) });
  },
  hoi({ b, ...x }, than) {
    const [q, ...ds] = b.q, r = hat(CH.i + 5);
    const nghe = async () => { for (const [, c, , k] of b.d.l) { if (!await Loa.phat(k, 'bai' + b.id, chuCau(c))) return; await new Promise(z => setTimeout(z, 300)); } };
    than.append(deBai(q), h('p', { class: 'nhat' }, 'Theo đoạn hội thoại vừa nghe.'), h('button', { type: 'button', class: 'nut-phu', onclick: nghe }, hinh('loa'), 'Nghe lại đoạn này'));
    luaChon({ b, ...x }, than, tron(ds.map((e, i) => ({ e, dung: i === 0 })), r), {});
  },
  noicap(b, than, chan) {
    const r = hat(CH.i * 3 + 1), trai = tron(b.tu, r), phai = tron(b.tu, r);
    let chon = null, con = b.tu.length;
    const mk = (w, e, ben) => { const n = h('button', { type: 'button', class: 'cap', onclick: () => {
      if (n.disabled) return;
      if (ben === 'z') docTu(w);
      if (!chon || chon.ben === ben) { chon?.n.classList.remove('chon-roi'); chon = { w, n, ben }; n.classList.add('chon-roi'); return; }
      const a = chon; chon = null; a.n.classList.remove('chon-roi');
      if (a.w === w) { [a.n, n].forEach(x => { x.classList.add('khop'); x.disabled = true; }); if (!--con) { chan.replaceChildren(nutTiep('Tiếp tục')); } }
      else { CH.saiTu.add(w.i); [a.n, n].forEach(x => { x.classList.remove('lac'); void x.offsetWidth; x.classList.add('lac'); }); }
    } }, e); return n; };
    than.append(deBai('Nối chữ với nghĩa'), h('div', { class: 'noi-cap' }, h('div', null, trai.map(w => mk(w, [chuHan(w.z, 'vua'), pyEl(w.p, 'be')], 'z'))), h('div', null, phai.map(w => mk(w, w.v, 'v')))));
    chan.append(h('button', { type: 'button', class: 'nut-chinh', disabled: true }, 'Tiếp tục'));
  },
  /* gõ như nhắn WeChat: gõ phiên âm không dấu rồi chọn chữ trên thanh gợi ý */
  go(b, than, chan) {
    const w = b.w, can = goPy(w.p), o = h('input', { type: 'text', class: 'go-o', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Gõ phiên âm không dấu', placeholder: 'Gõ phiên âm, ví dụ nihao' });
    const goiY = h('div', { class: 'go-goi', 'aria-live': 'polite' });
    const nhac = h('button', { type: 'button', class: 'nut-chu', onclick: () => { nhac.replaceWith(h('p', { class: 'go-nhac' }, pyEl(w.p, 'vua'))); docTu(w); b = { ...b, nhac: true }; o.focus(); } }, 'Cho tôi xem phiên âm');
    const ho = tron(D.tu.filter(x => x !== w), hat(w.i));
    const loc = () => {
      const v = goPy(o.value).replace(/u:/g, 'v');
      goiY.replaceChildren();
      if (!v) return;
      const hop = x => goPy(x.p).startsWith(v);
      let ds = [...(hop(w) && v.length >= Math.min(2, can.length) ? [w] : []), ...ho.filter(hop)].slice(0, 5);
      ds = tron(ds, hat(w.i + v.length));
      if (!ds.length) goiY.append(h('span', { class: 'nhat' }, 'Không có từ nào đọc như vậy. Kiểm tra lại chính tả.'));
      ds.forEach((x, i) => goiY.append(h('button', { type: 'button', class: 'go-chu', onclick: () => {
        if (CH.da) return;
        o.blur(); o.disabled = true; goiY.replaceChildren(); o.value = x.z; o.classList.add(x === w ? 'la-dung' : 'la-sai');
        cham(b, x === w, { dap: dapTu(w), doc: () => docTu(w) });
      } }, h('small', null, i + 1), chuHan(x.z))));
    };
    o.addEventListener('input', loc);
    than.append(deBai('Nhắn từ này bằng tiếng Trung'), h('p', { class: 'de-nghia' }, w.v), h('div', { class: 'go-khung' }, o, goiY), nhac);
    CH.phim = e => { const n = +e.key; if (n && goiY.children[n - 1]?.click) { e.preventDefault(); goiY.children[n - 1].click(); } };
    if (matchMedia('(hover: hover)').matches) setTimeout(() => o.focus(), 60);
    void chan;
  },
  hoithoai({ b }, than, chan) {
    const g = 'bai' + b.id, ds = b.d.l.map(x => bongLoi(x[0], x[1], x[2], () => Loa.phat(x[3], g, chuCau(x[1])), true));
    const khung = h('div', { class: 'hoi-thoai giau-chu' }, ds.map(d => d.e));
    let chayMa = 0;
    const phatCa = async () => {
      const ma = ++chayMa;
      nut.replaceChildren(hinh('ngung'), 'Dừng'); nut.onclick = () => { chayMa++; Loa.dung(); lai(); };
      for (const d of ds) {
        if (ma !== chayMa || !CH) return;
        ds.forEach(x => x.e.classList.toggle('dang-noi', x === d));
        d.e.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        CH.nghi = Date.now();
        if (!await d.doc() && ma === chayMa && !d.im) { d.im = true; await new Promise(k => setTimeout(k, 600)); }
        await new Promise(k => setTimeout(k, 350));
      }
      if (ma === chayMa) { lai(); hien(); }
    };
    const lai = () => { ds.forEach(x => x.e.classList.remove('dang-noi')); nut.replaceChildren(hinh('choi'), 'Nghe cả đoạn'); nut.onclick = phatCa; };
    const nut = h('button', { type: 'button', class: 'nut-phu' });
    const hien = () => { khung.classList.remove('giau-chu'); hienNut.remove(); batTat.hidden = false; };
    const hienNut = h('button', { type: 'button', class: 'nut-chu', onclick: hien }, 'Hiện lời thoại');
    const batTat = h('div', { class: 'bat-tat', hidden: true }, nutBat('Phiên âm', 'py', khung, 'khong-py'), nutBat('Nghĩa', 'nghia', khung, 'khong-nghia'));
    lai();
    than.append(deBai('Nghe hội thoại'), h('p', { class: 'nhat' }, b.d.s + ' Nghe một lượt trước khi đọc.'), h('div', { class: 'ht-dieu' }, nut, hienNut, batTat), khung);
    chan.append(nutTiep('Tiếp tục'));
    CH.don = () => { chayMa++; };
  },
  noi(b, than, chan) { veNoi(b, than, chan); },
  viet({ b }, than, chan) {
    const cho = h('div', { class: 'cho-viet' }), khung = oChu('', 'muc', 'o-viet'), loi = h('p', { class: 'nhat viet-loi' }, 'Xem máy viết mẫu.');
    khung.append(cho);
    than.append(deBai('Viết chữ ' ), h('p', { class: 'viet-mo' }, h('strong', null, b.c[1]), '. ', b.c[2]), khung, loi);
    than.querySelector('.de').append(chuHan(b.k));
    const bo = h('button', { type: 'button', class: 'nut-phu', onclick: buocKe }, 'Bỏ qua'); chan.append(bo);
    let huy = false; CH.don = () => { huy = true; };
    (async () => {
      try {
        const rong = Math.min(280, than.clientWidth - 48), v = await Net.tao(cho, b.k, { width: rong, height: rong, showCharacter: false });
        khung.style.width = rong + 'px';
        if (huy) return;
        await v.animateCharacter();
        if (huy) return;
        loi.textContent = 'Đến lượt bạn: viết đè lên nét mờ, đúng thứ tự.';
        v.quiz({ showHintAfterMisses: 2, onMistake: () => { loi.textContent = 'Chưa khớp nét này, thử lại từ đầu nét.'; }, onCorrectStroke: d => { loi.textContent = d.strokesRemaining ? `Đúng. Còn ${d.strokesRemaining} nét.` : ''; }, onComplete: () => { if (huy) return; loi.textContent = 'Đẹp! Bạn vừa viết xong chữ này.'; chan.replaceChildren(nutTiep('Tiếp tục')); } });
      } catch (e) { loi.textContent = 'Không tải được hình nét chữ. Bạn có thể bỏ qua bước này.'; }
    })();
  },
};
function nutBat(ten, khoa, khung, lop) {
  const ap = () => { khung.classList.toggle(lop, !S.cai[khoa]); n.setAttribute('aria-pressed', S.cai[khoa]); };
  const n = h('button', { type: 'button', class: 'nut-bat', onclick: () => { S.cai[khoa] = !S.cai[khoa]; luu(); ap(); } }, ten);
  ap(); return n;
}

/* ---------- nhân vật và bong bóng lời thoại ---------- */
const VAI = { '阮明': ['Minh', '明', 'v1'], '林芳': ['Phương', '芳', 'v2'], '王经理': ['Sếp Vương', '王', 'v3'], '陈兰': ['Trần Lan', '兰', 'v4'], '李总': ['Sếp Lý', '李', 'v5'], '服务员': ['Nhân viên', '服', 'v6'], '店员': ['Người bán', '店', 'v6'], '师傅': ['Bác tài', '师', 'v5'], '路人': ['Người qua đường', '路', 'v6'] };
function bongLoi(ai, c, v, doc, tra) {
  const [ten, chu, mau] = VAI[ai], toi = ai === '阮明';
  const e = h('div', { class: 'loi ' + (toi ? 'loi-toi' : '') }, h('span', { class: 'anh ' + mau, 'aria-hidden': 'true' }, chuHan(chu)),
    h('div', { class: 'loi-than' }, h('span', { class: 'loi-ten' }, ten), h('div', { class: 'loi-bong' }, h('div', { class: 'loi-chu' }, cauEl(c, { tra }), h('p', { class: 'loi-nghia' }, v)), h('span', { class: 'loi-song', 'aria-hidden': 'true' }, [4, 9, 14, 8, 12, 5, 10, 6].map(x => h('i', { style: `height:${x}px` }))), nutLoa(doc, 'Nghe câu này'))));
  return { e, doc };
}

/* ---------- kết thúc ---------- */
function manKet({ tieu, moTa, phan = [], nut, dau }) {
  const than = CH.goc.querySelector('.choi-than'), chan = CH.goc.querySelector('.choi-chan');
  than.className = 'choi-than b-ket'; chan.className = 'choi-chan';
  than.replaceChildren(h('div', { class: 'ket' }, dau ? theCong(true) : null, h('h1', null, tieu), moTa ? h('p', null, moTa) : null, phan));
  chan.replaceChildren(...nut); than.scrollTop = 0;
}
function choiBai(id) {
  const b = BAI.get(id), dang = S.dang && S.dang.id === id ? S.dang : null, ha = dang ? dang.hat : Math.floor(Math.random() * 1e9);
  const B = buocBai(b, hat(ha));
  chay({ ten: b.t, B, bai: b, hat: ha, goc0: B.length, i: dang ? Math.min(dang.i, B.length - 1) : 0, xong: c => {
    const lan = !S.xong[id], ti = c.dung + c.sai ? Math.round(100 * c.dung / (c.dung + c.sai)) : 100, truoc = daHoc(ngaySo());
    S.xong[id] = { d: ngaySo(), t: Math.max(ti, S.xong[id]?.t || 0) }; S.dang = null; homNay().b++;
    b.w.forEach(i => { themThe(i); if (c.saiTu.has(i)) S.the[i].d = Math.min(S.the[i].d, ngaySo() + 1); });
    luu();
    const ke = baiKe(), phut = Math.max(1, Math.round(c.giay / 60));
    manKet({ tieu: lan ? 'Xong bài ' + id : 'Học lại xong', dau: !truoc,
      moTa: `${b.w.length} từ, đúng ${ti}% ngay lần đầu, ${phut} phút.`,
      phan: [h('div', { class: 'ket-tu' }, b.w.map(i => { const w = D.tu[i]; return h('button', { type: 'button', class: 'ket-chu' + (c.saiTu.has(i) ? ' yeu' : ''), onclick: () => moTu(w) }, chuHan(w.z), pyEl(w.p, 'be'), h('small', null, w.v)); })),
        c.saiTu.size ? h('p', { class: 'nhat' }, 'Từ gạch chân là từ bạn vừa nhầm. Mai app sẽ hỏi lại.') : null,
        b.tip ? h('aside', { class: 'meo' }, h('strong', null, 'Mẹo ở công sở'), h('p', null, b.tip)) : null],
      nut: [h('button', { type: 'button', class: 'nut-phu', onclick: () => veNha() }, 'Về trang học'), ke ? h('button', { type: 'button', class: 'nut-chinh', onclick: () => { location.replace('#bai/' + ke.id); } }, 'Học bài ' + ke.id) : null].filter(Boolean) });
  } });
}
function choiOn(ds, ten = 'Ôn tập') {
  chay({ ten, B: buocOn(ds, Math.random), xong: c => {
    const con = denHan().length;
    manKet({ tieu: 'Ôn xong ' + ds.length + ' từ', dau: homNay().o === ds.length && !homNay().b, moTa: c.sai ? `Nhớ ${c.dung}, quên ${c.sai}. Từ quên sẽ quay lại vào ngày mai.` : 'Nhớ hết, không sót từ nào.',
      phan: c.saiTu.size ? [h('div', { class: 'ket-tu' }, [...c.saiTu].map(i => { const w = D.tu[i]; return h('button', { type: 'button', class: 'ket-chu yeu', onclick: () => moTu(w) }, chuHan(w.z), pyEl(w.p, 'be'), h('small', null, w.v)); }))] : [],
      nut: [h('button', { type: 'button', class: con ? 'nut-phu' : 'nut-chinh', onclick: () => veNha() }, 'Xong'), con ? h('button', { type: 'button', class: 'nut-chinh', onclick: () => { dongChoi(); choiOn(denHan().slice(0, 20)); } }, 'Ôn tiếp') : null].filter(Boolean) });
  } });
}
function choiKiem(ch) {
  chay({ ten: 'Kiểm tra chặng ' + ch, B: buocKiem(ch, Math.random), xong: c => {
    const ti = Math.round(100 * c.dung / (c.dung + c.sai)), bs = D.bai.filter(b => b.id[0] === String(ch)), chua = bs.filter(b => !S.xong[b.id]), dat = ti >= 80;
    if (dat) { homNay().o++; luu(); }
    const bo = () => { chua.forEach(b => { S.xong[b.id] = { d: ngaySo(), t: ti, k: 1 }; b.w.forEach(i => themThe(i, c.saiTu.has(i) ? 1 : 3)); }); luu(); veNha(); baoNho(`Đã đánh dấu xong chặng ${D.chuong[ch].t.toLowerCase()}.`); };
    manKet({ tieu: `Đúng ${ti}%`, moTa: dat ? (chua.length ? 'Bạn nắm chặng này rồi. Có thể bỏ qua và học chặng sau; các từ vẫn được đưa vào ôn tập.' : 'Bạn nắm chắc chặng này.') : 'Dưới 80%. Nên học lại những bài có từ bên dưới.',
      phan: [h('div', { class: 'ket-tu' }, [...c.saiTu].map(i => { const w = D.tu[i]; return h('button', { type: 'button', class: 'ket-chu yeu', onclick: () => moTu(w) }, chuHan(w.z), pyEl(w.p, 'be'), h('small', null, `Bài ${w.l}`)); }))],
      nut: [h('button', { type: 'button', class: dat && chua.length ? 'nut-phu' : 'nut-chinh', onclick: () => veNha() }, 'Về trang học'), dat && chua.length ? h('button', { type: 'button', class: 'nut-chinh', onclick: bo }, 'Bỏ qua chặng này') : null].filter(Boolean) });
  } });
}
