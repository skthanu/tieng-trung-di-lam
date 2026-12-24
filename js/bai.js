'use strict';
// Trình chạy bài: dựng các bước của một bài học, một lượt ôn hay một bài kiểm tra, rồi chạy lần lượt.

/* ---------- chọn câu gây nhiễu ---------- */
const phanNghia = v => v.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
const long = (x, y) => x === y || (y.includes(' ') && ` ${x} `.includes(` ${y} `));      // "chào buổi sáng" và "buổi sáng" cũng coi là trùng
const trungNghia = (a, b) => phanNghia(a.v).some(x => phanNghia(b.v).some(y => long(x, y) || long(y, x)));
/* biet: các từ đã gặp trong bài đang học. Đáp án nhiễu chỉ lấy từ đã học, không bao giờ đưa chữ lạ vào */
function nhieu(w, so, r, { am = false, hinh = false, biet = null } = {}) {
  const den = w.l ? BAI.get(w.l).stt : D.bai.length, moi = biet && new Set(biet);
  const quen = x => moi ? moi.has(x.i) || BAI.get(x.l).stt < den : BAI.get(x.l).stt <= den || S.the[x.i];
  const khac = (x, y) => !trungNghia(x, y) && !(am && goPy(x.p) === goPy(y.p)) && !(hinh && x.m[0] === y.m[0]);
  const ho = tron(D.tu.filter(x => x !== w && x.v && quen(x) && (!hinh || x.m) && khac(w, x)), r);
  // ưu tiên từ cùng số chữ và ở gần bài đang học
  ho.sort((a, b) => diem(b) - diem(a));
  function diem(x) { return (x.z.length === w.z.length ? 2 : 0) + (Math.abs(BAI.get(x.l).stt - den) <= 2 ? 2 : 0); }
  const ra = [];
  for (const x of ho) if (ra.every(y => khac(x, y))) { ra.push(x); if (ra.length === so) break; }
  return ra;
}
const soChon = w => w.l && w.l[0] === '0' ? 2 : 3;     // chặng đầu chỉ ba lựa chọn, về sau bốn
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
/* Mỗi bài chia thành phần: từ mới, ghép câu, hội thoại, kiểm tra. Hết một phần dài thì có chỗ nghỉ.
   Trả về B (các bước, mỗi bước mang số phần ph) và phan (tên các phần). */
function buocBai(b, r) {
  const B = [], phan = [], biet = [], tu = b.w.map(i => D.tu[i]), cap = +b.id[0], nhe = cap === 0, g = 'bai' + b.id;
  const them = (...x) => x.forEach(y => B.push({ ...y, ph: phan.length - 1 }));
  const mo = ten => { phan.push(ten); if (phan.length > 1 && !nhe && !b.s) them({ k: 'tram', truoc: phan[phan.length - 2], ke: ten }); };
  const hoi = (k, w) => them({ k: hoiThanh(k === 'nghehinh' && !w.m ? 'nghenghia' : k, w), w, biet: biet.slice() });
  if (b.s) {
    mo('Phát âm'); them({ k: 'mo', b }, { k: 'am', b });
    if (b.n) them({ k: 'ghi', b });
    if (b.b) tron(b.b, r).slice(0, 4).forEach(s => them({ k: 'nghethanh', bo: s, d: Math.floor(r() * 4) }));
    if (b.v) tron(b.v, r).slice(0, 8).forEach(s => them({ k: 'phanbiet', bo: s, d: Math.floor(r() * 2) }));
    if (b.id === 'p.1') them({ k: 'thuthanh', b });
    return { B, phan };
  }
  /* từ mới: dạy hai từ, hỏi ngay hai từ đó, rồi nhắc lại một từ trước */
  const nua = !nhe && tu.length > 6 ? Math.ceil(tu.length / 4) * 2 : tu.length;
  mo(nua < tu.length ? 'Từ mới 1' : 'Từ mới'); them({ k: 'mo', b }); if (b.n?.[2] === 'dau') them({ k: 'ghi', b });
  for (let i = 0, dau = 0, luot = 0; i < tu.length; i += 2, luot++) {
    if (i === nua) { mo('Từ mới 2'); dau = i; }
    const nhom = tu.slice(i, i + 2), cu = biet.slice(-4);
    nhom.forEach(w => { them({ k: 'tu', w }); biet.push(w.i); });
    tron(nhom, r).forEach((w, j) => hoi((nhe ? luot % 2 : j) ? 'chunghia' : 'nghehinh', w));
    if (cu.length) hoi(luot % 2 ? 'nghiachu' : 'chunghia', D.tu[cu[Math.floor(r() * cu.length)]]);
    const het = Math.min(i + 2, tu.length);
    if (het === tu.length || het === nua) {
      const c = tu.slice(dau, het); if (c.length < 4) c.unshift(...tu.slice(0, dau).slice(c.length - 4));
      if (c.length > 2) them({ k: 'noicap', tu: tron(c, r).slice(0, 5) });
    }
  }
  if (b.n && b.n[2] !== 'dau') them({ k: 'ghi', b });
  if (b.m) {
    mo('Ghép câu');
    for (const m of b.m) {
      them({ k: 'nguphap', m, g });
      tron(m.e.filter(e => xepDuoc(e[0])), r).slice(0, 2).forEach(([c, v, k]) => them({ k: 'xep', c, v, ma: k, g, goi: nhe }));
    }
  }
  mo('Hội thoại'); them({ k: 'hoithoai', b }, { k: 'hoi', b });
  const loi = b.d.l.map(([ai, c, v, k]) => ({ ai, c, v, ma: k, g })), dai = x => x.c.filter(y => typeof y !== 'string').length;
  const cuaToi = loi.filter(x => x.ai === '阮明');
  (nhe ? cuaToi.slice().sort((x, y) => dai(y) - dai(x)).slice(0, 1) : cuaToi.filter(x => dai(x) >= 2).slice(-2)).forEach(x => them({ k: 'noi', ...x }));
  /* kiểm tra ngắn cuối bài */
  mo('Kiểm tra');
  const kieu = tron(['nghenghia', 'nghiachu', cap >= 2 ? 'chonam' : 'chunghia'], r);
  tron(tu, r).slice(0, 3).forEach((w, j) => hoi(kieu[j], w));
  const khacCau = [...new Map(loi.map(x => [x.v, x])).values()];
  if (khacCau.length > 2) tron(khacCau, r).slice(0, nhe ? 1 : 2).forEach(x => them({ k: 'nghecau', ...x, ho: khacCau }));
  const dien = loi.map(x => ({ ...x, o: x.c.findIndex(t => typeof t !== 'string' && TU.has(t[0]) && b.w.includes(TU.get(t[0]).i)) })).filter(x => x.o >= 0 && dai(x) >= 3);
  tron(dien, r).slice(0, nhe ? 1 : 2).forEach(x => them({ k: 'dien', ...x, biet }));
  if (cap >= 2) tron(tu.filter(w => w.z.length > 1), r).slice(0, 1).forEach(w => them({ k: 'go', w }));
  return { B, phan };
}
/* một lượt ôn: từ mới gặp thì hỏi dễ, từ đã chắc thì bắt nhớ ngược và gõ lại */
function buocOn(ds, r) {
  return ds.map(i => {
    const w = D.tu[i], n = (S.the[i] || { n: 1 }).n;
    const kho = +w.l[0] >= 2;      // gõ phiên âm và chọn thanh chỉ hỏi từ chặng 2 trở đi
    const k = n <= 1 ? (w.m ? 'nghehinh' : 'nghenghia') : n === 2 ? 'chunghia' : n === 3 || !kho ? 'nghiachu' : r() < .5 && w.z.length > 1 ? 'go' : n % 2 ? 'chonam' : 'nghiachu';
    return { k: hoiThanh(k, w), w, the: i };
  });
}
function buocKiem(ch, r) {
  const bs = D.bai.filter(b => b.id[0] === String(ch)), tu = tron(bs.flatMap(b => b.w.map(i => D.tu[i])), r), B = [];
  const kieu = ['nghenghia', 'chunghia', 'nghiachu', ch >= 2 ? 'chonam' : 'nghenghia'];
  tu.slice(0, 12).forEach((w, j) => B.push({ k: hoiThanh(kieu[j % 4], w), w }));
  const cau = tron(bs.flatMap(cauCuaBai), r), hoi = [...new Map(cau.filter(x => x.c.length >= 3).map(x => [x.v, x])).values()];
  cau.filter(x => xepDuoc(x.c)).slice(0, 4).forEach(x => B.push({ k: 'xep', c: x.c, v: x.v, ma: x.k, g: x.g }));
  hoi.slice(0, 4).forEach(x => B.push({ k: 'nghecau', c: x.c, v: x.v, ma: x.k, g: x.g, ho: hoi.slice(4) }));
  return tron(B, r);
}

/* ---------- chạy ---------- */
const LAM_BAI = new Set(['nghethanh', 'phanbiet', 'nghehinh', 'nghenghia', 'chunghia', 'nghiachu', 'chonam', 'xep', 'hoi', 'dien', 'nghecau', 'go']);
let CH = null;     // lượt đang chạy
const khoaNen = k => document.querySelectorAll('#man, .thanh-duoi').forEach(e => { e.inert = k; });
function chay(c) {
  CH = { i: 0, dung: 0, sai: 0, saiTu: new Set(), them: 0, nghi: Date.now(), giay: 0, ...c };
  const goc = h('div', { class: 'choi', role: 'dialog', 'aria-modal': 'true', 'aria-label': c.ten });
  CH.goc = goc;
  goc.append(
    h('header', { class: 'choi-dau' }, h('button', { type: 'button', class: 'nut-tron', 'aria-label': 'Thoát', onclick: () => veNha() }, hinh('dong')),
      h('div', { class: 'choi-tien' }, h('div', { class: 'choi-vach', role: 'progressbar', 'aria-label': 'Tiến độ' }, (CH.phan || ['']).map(() => h('span', null, h('i')))), CH.phan?.length > 1 ? h('p', { class: 'choi-phan' }) : null)),
    h('main', { class: 'choi-than', tabindex: '-1' }), h('footer', { class: 'choi-chan' }));
  document.body.append(goc);
  document.body.classList.add('dang-choi'); khoaNen(true);
  CH.dem = setInterval(tinhGio, 1000);
  goc.addEventListener('pointerdown', () => { if (CH) CH.nghi = Date.now(); });
  veBuoc();
}
function veVach() {
  const c = CH, nay = c.B[c.i]?.ph ?? (c.phan ? c.phan.length : 0);
  c.goc.querySelectorAll('.choi-vach i').forEach((e, p) => {
    const cua = c.phan ? c.B.filter(b => b.ph === p).length : c.B.length, da = c.phan ? c.B.slice(0, c.i).filter(b => b.ph === p).length : c.i;
    e.style.transform = `scaleX(${cua ? da / cua : 1})`;
  });
  const t = c.goc.querySelector('.choi-phan'); if (t) t.textContent = c.phan[nay] || '';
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
  if (c.bai) { let j = c.i; while (c.B[j]?.lai) j++; S.dang = { id: c.bai.id, i: c.B[j]?.so ?? c.goc0 - 1, hat: c.hat }; luu(); }     // số thứ tự gốc, không tính các câu hỏi lại
  veVach();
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
  if (c.i >= c.B.length) { clearInterval(c.dem); c.don?.(); c.don = null; c.phim = null; Loa.dung(); veVach(); c.xong(c); }
  else veBuoc();
}
const nutTiep = (chu, lam = buocKe) => { CH.phim = e => { if (e.key === 'Enter') { e.preventDefault(); lam(); } }; return h('button', { type: 'button', class: 'nut-chinh', onclick: lam }, chu); };

/* chấm một câu: hiện dải kết quả ở chân màn hình */
function cham(b, dung, { dap, doc } = {}) {
  const c = CH;
  if (c.da) return; c.da = true;
  if (b.w && !dung) c.saiTu.add(b.w.i);
  if (!b.lai) { dung ? c.dung++ : c.sai++; if (b.the != null) { chamThe(b.the, dung); homNay().o++; luu(); } }
  if (!dung && (b.lan || 0) < 2) {      // sai thì hỏi lại ở cuối phần đang học
    let j = c.i + 1; while (j < c.B.length && (b.ph == null || c.B[j].ph === b.ph)) j++;
    c.B.splice(j, 0, { ...b, lai: true, lan: (b.lan || 0) + 1 });
  }
  const chan = c.goc.querySelector('.choi-chan');
  chan.className = 'choi-chan ' + (dung ? 'dung' : 'sai');
  chan.replaceChildren(h('div', { class: 'kq', role: 'status' }, h('span', { class: 'kq-dau' }, hinh(dung ? 'dung' : 'dong')),
    h('div', { class: 'kq-chu' }, h('strong', null, dung ? tron(['Đúng rồi', 'Chuẩn', 'Chính xác'])[0] : 'Chưa đúng, đáp án là'), dap ? h('div', { class: 'kq-dap' }, dap) : null)),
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
  than.append(h('div', { class: `ds-chon ${lop}${nut.length === 3 ? ' ba' : ''}` }, nut));
  CH.phim = e => { const n = +e.key; if (n >= 1 && n <= nut.length) nut[n - 1].click(); else if (e.key === ' ' && nghe) { e.preventDefault(); nghe(); } };
}
const loaTo = (doc, ngay = true) => {
  const e = h('div', { class: 'loa-to' }, nutLoa(() => doc(false), 'Nghe lại', 'to'), nutCham(doc));
  if (ngay) setTimeout(() => e.isConnected && e.querySelector('.nut-loa').click(), 250);
  return e;
};

const VE = {
  mo({ b }, than, chan) {
    const p = CH.bai && CH.bai.w.length ? Math.max(3, Math.round(CH.goc0 * 13 / 60)) : 4;
    than.append(h('div', { class: 'mo-bai' }, b.hinh ? anh(b.hinh, 'mo-hinh') : oChu(b.k, 'muc', 'o-lon'),
      h('p', { class: 'nhat' }, b.s ? 'Luyện phát âm, không bắt buộc' : `Bài ${b.id}, khoảng ${p} phút`), h('h1', null, b.t), h('p', { class: 'mo-dich' }, b.g + '.'),
      h('p', { class: 'nhat' }, b.s ? `${b.s.length} âm` : `${b.w.length} từ mới và một đoạn hội thoại`)));
    chan.append(nutTiep('Bắt đầu'));
  },
  tram({ truoc, ke }, than, chan) {
    than.append(h('div', { class: 'tram' }, anh('check-mark-button'), h('h2', null, `Xong phần ${truoc.toLowerCase()}`), h('p', null, `Tiếp theo là phần ${ke.toLowerCase()}. Mệt thì nghỉ ở đây, app nhớ chỗ này cho bạn.`)));
    chan.append(h('button', { type: 'button', class: 'nut-phu', onclick: () => { S.dang.i++; luu(); veNha(); } }, 'Để lúc khác'), nutTiep('Học tiếp'));
  },
  tu({ w, so: b0 }, than, chan) {
    const nhan = CH.bai?.id === '0.1' && b0 === 2, chu = t => nhan ? h('small', { class: 'the-nhan' }, t) : null;      // thẻ đầu tiên có chú thích từng dòng
    const han = w.h && (w.l[0] !== '0' || /^0\.[67]$/.test(w.l));
    than.append(h('div', { class: 'the-tu' }, hinhTu(w, 'to'),
      h('div', { class: 'the-chu' }, oChuoi(w.z, 'muc', w.z.length > 3 || (w.m && w.z.length > 2) ? 'o-nho' : 'o-vua')),
      h('p', { class: 'the-nghia' }, w.v),
      h('div', { class: 'the-am' }, pyEl(w.p, 'lon'), chu('phiên âm, tức là cách đọc')), dongBoi(w.p),
      han ? h('p', { class: 'nhat' }, 'Hán Việt: ' + w.h) : null, loaTo(ch => docTu(w, ch)), nhan ? h('p', { class: 'nhat' }, 'Bấm loa nghe lại, rồi đọc to theo.') : null,
      w.e && chuCau(w.e[0]).length > w.z.length + 1 ? h('div', { class: 'vidu' }, nutLoa(() => Loa.phat(w.e[2], 'bai' + w.l, chuCau(w.e[0])), 'Nghe câu ví dụ'), h('div', null, cauEl(w.e[0], { nghia: true }), h('p', { class: 'nhat' }, w.e[1]))) : null));
    chan.append(nutTiep('Tiếp tục'));
  },
  am({ b }, than, chan) {
    than.append(deBai('Nghe từng âm và đọc theo'), h('p', { class: 'nhat' }, 'Chạm vào từng dòng để nghe. Đọc to thành tiếng nhé.'));
    than.append(h('ul', { class: 'ds-am' }, b.s.map(([nhan, py, t, x, k]) => {
      const doc = c => Loa.phat(k, k.startsWith('s-') ? 'am' : 'bai' + b.id, '', c);
      const li = h('li', null, h('button', { type: 'button', class: 'dong-am', onclick: async () => { li.classList.add('nghe'); await doc(false); } },
        b.id === 'p.1' ? duongThanh(+nhan) : h('span', { class: 'am-nhan' }, nhan), h('span', { class: 'am-chu' }, h('span', { class: 'am-py' }, pyEl(py)), h('strong', null, t), x ? h('span', { class: 'nhat' }, x) : null), hinh('loa')));
      return li;
    })));
    chan.append(nutTiep('Tiếp tục'));
  },
  ghi({ b }, than, chan) {
    const mau = [[1, 'ā', 'cao và đều'], [2, 'á', 'đi lên, như dấu sắc'], [3, 'ǎ', 'trầm xuống, như dấu hỏi'], [4, 'à', 'rơi nhanh từ cao xuống']];
    than.append(h('div', { class: 'ghi-chu' }, h('h2', null, b.n[0]), h('p', null, b.n[1]),
      b.n[2] === 'thanh' ? h('ul', { class: 'ghi-thanh' }, mau.map(([t, m, x]) => h('li', null, h('button', { type: 'button', onclick: () => Loa.phat('s-ma' + t, 'am') }, duongThanh(t), pyEl('m' + m, 'vua'), h('span', null, x), hinh('loa'))))) : null));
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
  nghehinh(b, than) {
    const r = hat(b.w.i * 5 + CH.i), ds = tron([b.w, ...nhieu(b.w, soChon(b.w), r, { am: true, hinh: true, biet: b.biet })], r), doc = c => docTu(b.w, c);
    if (ds.length < 2) return VE.nghenghia(b, than);
    than.append(deBai('Bạn vừa nghe từ nào?'), loaTo(doc));
    luaChon(b, than, ds.map(x => ({ e: [hinhTu(x), h('span', null, x.v)], dung: x === b.w })), { lop: 'luoi hinh-luoi', nghe: doc, dap: dapTu(b.w) });
  },
  nghenghia(b, than) {
    const r = hat(b.w.i * 7 + CH.i), ds = tron([b.w, ...nhieu(b.w, soChon(b.w), r, { am: true, biet: b.biet })], r), doc = c => docTu(b.w, c);
    than.append(deBai('Từ vừa nghe có nghĩa là gì?'), loaTo(doc));
    luaChon(b, than, ds.map(x => ({ e: x.v, dung: x === b.w })), { nghe: doc, dap: dapTu(b.w) });
  },
  chunghia(b, than) {      // lúc học bài thì luôn có phiên âm và loa; ôn tới nấc 3 mới bỏ
    const r = hat(b.w.i * 11 + CH.i), ds = tron([b.w, ...nhieu(b.w, soChon(b.w), r, { biet: b.biet })], r), goi = !(S.the[b.w.i]?.n > 2);
    than.append(deBai('Từ này nghĩa là gì?'), h('div', { class: 'de-chu' }, oChuoi(b.w.z, 'muc', b.w.z.length > 3 ? 'o-nho' : 'o-vua'), goi ? h('div', { class: 'de-goi' }, pyEl(b.w.p, 'lon'), nutLoa(() => docTu(b.w))) : null));
    luaChon(b, than, ds.map(x => ({ e: x.v, dung: x === b.w })), { dap: dapTu(b.w), doc: () => docTu(b.w) });
  },
  nghiachu(b, than) {
    const r = hat(b.w.i * 13 + CH.i), ds = tron([b.w, ...nhieu(b.w, soChon(b.w), r, { biet: b.biet })], r);
    than.append(deBai('Từ nào có nghĩa này?'), h('div', { class: 'de-nghia' }, hinhTu(b.w, 'vua'), h('p', null, b.w.v)));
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
    than.append(h('div', { class: 'ngu-phap' }, h('h2', null, m.t), h('p', null, m.x), h('ul', null, m.e.map(([c, v, k]) => h('li', null, nutLoa(() => Loa.phat(k, g, chuCau(c))), h('div', null, cauEl(c, { tra: true, nghia: true }), h('p', { class: 'nhat' }, v)))))));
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
    } }, S.cai.py ? pyEl(x[1], 'be') : null, chuHan(x[0]), b.goi ? h('small', null, D.ngan[x[0]]) : null));
    nut.forEach((n, i) => { n.chu = ds[i].x[0]; n.cho = h('span', { class: 'xep-cho' }, n); kho.append(n.cho); });
    const doc = () => Loa.phat(b.ma, b.g, chuCau(b.c));
    const kiem = h('button', { type: 'button', class: 'nut-chinh', disabled: true, onclick: () => {
      const dung = dungCa.includes(da.map(n => n.chu).join(' '));
      dong.classList.add(dung ? 'la-dung' : 'la-sai');
      cham(b, dung, { doc, dap: dung ? null : cauEl(b.c) });
    } }, 'Kiểm tra');
    than.append(deBai('Bấm từng từ để ghép thành câu'), h('p', { class: 'de-nghia' }, b.v), dong, kho);
    chan.append(kiem);
    CH.phim = e => { if (e.key === 'Enter' && !kiem.disabled) kiem.click(); else if (e.key === 'Backspace' && da.length) da[da.length - 1].click(); };
    void dau;
  },
  dien(b, than) {
    const w = TU.get(b.c[b.o][0]), r = hat(w.i * 19 + CH.i), ds = tron([w, ...nhieu(w, soChon(w), r, { biet: b.biet })], r);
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
    than.append(deBai('Nối chữ với nghĩa'), h('div', { class: 'noi-cap' }, h('div', null, trai.map(w => mk(w, [chuHan(w.z, 'vua'), pyEl(w.p, 'be')], 'z'))), h('div', null, phai.map(w => mk(w, [hinhTu(w, 'be'), h('span', null, w.v)], 'v')))));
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
  /* hội thoại diễn như phim: nhân vật đứng trong cảnh, lời thoại hiện từng câu */
  hoithoai({ b }, than, chan) {
    const g = 'bai' + b.id, L = b.d.l, ai = [...new Set(L.map(x => x[0]))], phai = ai.includes('阮明') ? '阮明' : ai[1];
    let i = 0, luot = 0;
    const cho = { trai: h('div', { class: 'vai-dien trai' }), phai: h('div', { class: 'vai-dien phai' }) };
    const dat = (ben, v) => { if (cho[ben].dataset.vai !== v) { cho[ben].dataset.vai = v; cho[ben].replaceChildren(anh(VAI[v][3])); } };
    if (phai) dat('phai', phai);
    const kia = ai.find(v => v !== phai); if (kia) dat('trai', kia);
    const loi = h('div', { class: 'canh-loi', 'aria-live': 'polite' }), cham = L.map(() => h('i'));
    const nut = (ten, bieu, lam) => h('button', { type: 'button', class: 'nut-tron', 'aria-label': ten, onclick: lam }, hinh(bieu));
    const lui = nut('Câu trước', 'lui', () => { luot++; di(i - 1); }), tien = nut('Câu sau', 'vao', () => { luot++; di(i + 1); });
    const doc = c => Loa.phat(L[i][3], g, chuCau(L[i][1]), c);
    const ve = () => {
      const [v, c, nghia] = L[i], ben = v === phai ? 'phai' : 'trai';
      dat(ben, v);
      for (const k of ['trai', 'phai']) cho[k].classList.toggle('noi', k === ben);
      loi.className = 'canh-loi ' + ben;
      loi.replaceChildren(h('strong', { class: 'canh-ten' }, VAI[v][0]), cauEl(c, { tra: true, nghia: true }), h('p', { class: 'loi-nghia' }, nghia));
      cham.forEach((e, j) => e.classList.toggle('nay', j === i));
      lui.disabled = i === 0; tien.disabled = i === L.length - 1;
    };
    const di = async j => { i = Math.max(0, Math.min(L.length - 1, j)); ve(); await doc(false); };
    async function chieu() {      // chạy một mạch từ đầu; bấm gì cũng dừng lại ở câu đang xem
      const m = ++luot;
      for (let j = 0; j < L.length; j++) {
        if (m !== luot || !CH) return;
        CH.nghi = Date.now(); i = j; ve();
        const t = Date.now(); await doc(false);
        if (Date.now() - t < 250) await new Promise(k => setTimeout(k, 1500));      // không phát được tiếng thì vẫn đủ lúc để đọc
        await new Promise(k => setTimeout(k, 550));
      }
    }
    const san = h('div', { class: 'canh canh-' + b.canh, 'aria-hidden': 'true' }, (CANH[b.canh] || []).map(([ten, x, y, r]) => { const e = anh(ten); e.style.cssText = `left:${x}%;bottom:${y}%;width:${r}%`; return e; }), cho.trai, cho.phai);
    const khung = h('div', { class: 'canh-khung' }, san, loi);
    than.append(h('p', { class: 'canh-ke' }, b.d.s), khung,
      h('div', { class: 'canh-cham', 'aria-hidden': 'true' }, cham),
      h('div', { class: 'ht-dieu' }, h('button', { type: 'button', class: 'nut-chu', onclick: chieu }, 'Xem lại cả đoạn'), h('button', { type: 'button', class: 'nut-chu', onclick: () => { luot++; doc(true); } }, 'Nghe chậm'), h('div', { class: 'bat-tat' }, nutBat('Phiên âm', 'py', khung, 'khong-py'), nutBat('Nghĩa', 'nghia', khung, 'khong-nghia'))));
    chan.append(h('div', { class: 'canh-dieu' }, lui, nutLoa(() => { luot++; return doc(false); }, 'Nghe lại câu này'), tien), nutTiep('Tiếp tục'));      // nằm ở thanh dưới nên câu dài mấy cũng bấm được
    CH.don = () => { luot++; };
    ve(); setTimeout(() => khung.isConnected && !luot && chieu(), 400);
  },
  noi(b, than, chan) { veNoi(b, than, chan); },
  viet({ b }, than, chan) {
    const cho = h('div', { class: 'cho-viet' }), khung = oChu('', 'muc', 'o-viet'), loi = h('p', { class: 'nhat viet-loi' }, 'Xem máy viết mẫu.');
    khung.append(cho);
    than.append(deBai('Viết chữ ' ), h('p', { class: 'viet-mo' }, h('strong', null, b.c[1]), '. ', b.c[2]), khung, loi);
    than.querySelector('.de').append(chuHan(b.k));
    const bo = h('button', { type: 'button', class: 'nut-phu', onclick: buocKe }, 'Thôi, để lúc khác'); chan.append(bo);
    let huy = false; CH.don = () => { huy = true; };
    (async () => {
      try {
        const rong = Math.min(280, than.clientWidth - 48), v = await Net.tao(cho, b.k, { width: rong, height: rong, showCharacter: false });
        khung.style.width = rong + 'px';
        if (huy) return;
        await v.animateCharacter();
        if (huy) return;
        loi.textContent = 'Đến lượt bạn: viết đè lên nét mờ, đúng thứ tự.';
        v.quiz({ showHintAfterMisses: 2, onMistake: () => { loi.textContent = 'Chưa khớp nét này, thử lại từ đầu nét.'; }, onCorrectStroke: d => { loi.textContent = d.strokesRemaining ? `Đúng. Còn ${d.strokesRemaining} nét.` : ''; }, onComplete: () => { if (huy) return; loi.textContent = 'Đẹp! Bạn vừa viết xong chữ này.'; chan.replaceChildren(nutTiep('Xong')); } });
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
const VAI = { '阮明': ['Minh', '明', 'v1', 'man-office-worker'], '林芳': ['Phương', '芳', 'v2', 'woman-office-worker'], '王经理': ['Sếp Vương', '王', 'v3', 'man-in-tuxedo'], '陈兰': ['Trần Lan', '兰', 'v4', 'woman-technologist'], '李总': ['Sếp Lý', '李', 'v5', 'man-white-hair'], '服务员': ['Nhân viên', '服', 'v6', 'woman-cook'], '店员': ['Người bán', '店', 'v6', 'woman-tipping-hand'], '师傅': ['Bác tài', '师', 'v5', 'man-mechanic'], '路人': ['Người qua đường', '路', 'v6', 'old-man'] };
/* đồ vật trong từng cảnh: [hình, trái %, đáy %, rộng %] */
const CANH = {
  vanphong: [['desktop-computer', 40, 22, 21], ['potted-plant', 2, 48, 13], ['framed-picture', 43, 64, 15]], tra: [['teapot', 38, 20, 17], ['hot-beverage', 53, 20, 11], ['potted-plant', 84, 50, 13]],
  thangmay: [['elevator', 34, 26, 32]], cua: [['door', 38, 21, 25], ['potted-plant', 64, 21, 12]], hop: [['bar-chart', 40, 52, 21], ['hot-beverage', 45, 20, 11]],
  dienthoai: [['mobile-phone', 41, 34, 18]], khachsan: [['bellhop-bell', 42, 24, 16], ['potted-plant', 84, 50, 13], ['luggage', 58, 10, 13]], pho: [['office-building', 30, 26, 22], ['convenience-store', 51, 26, 20], ['deciduous-tree', 2, 44, 15]],
  quanan: [['red-paper-lantern', 32, 66, 12], ['red-paper-lantern', 56, 66, 12], ['pot-of-food', 40, 18, 20]], cuahang: [['t-shirt', 33, 58, 15], ['t-shirt', 52, 58, 15], ['shopping-bags', 41, 18, 18]],
  duong: [['taxi', 36, 18, 28], ['vertical-traffic-light', 60, 48, 11], ['deciduous-tree', 28, 46, 13]], hieuthuoc: [['medical-symbol', 42, 58, 16], ['pill', 43, 22, 14]],
  tet: [['red-paper-lantern', 32, 62, 14], ['red-paper-lantern', 54, 62, 14], ['red-envelope', 43, 22, 14]], nha: [['couch-and-lamp', 10, 20, 34], ['framed-picture', 48, 60, 14]], sanbay: [['airplane-departure', 39, 54, 22], ['luggage', 43, 14, 14]],
};
function bongLoi(ai, c, v, doc, tra) {
  const [ten, , mau, hinhVai] = VAI[ai], toi = ai === '阮明';
  const e = h('div', { class: 'loi ' + (toi ? 'loi-toi' : '') }, h('span', { class: 'anh ' + mau, 'aria-hidden': 'true' }, anh(hinhVai)),
    h('div', { class: 'loi-than' }, h('span', { class: 'loi-ten' }, ten), h('div', { class: 'loi-bong' }, h('div', { class: 'loi-chu' }, cauEl(c, { tra }), h('p', { class: 'loi-nghia' }, v)), h('span', { class: 'loi-song', 'aria-hidden': 'true' }, [4, 9, 14, 8, 12, 5, 10, 6].map(x => h('i', { style: `height:${x}px` }))), nutLoa(doc, 'Nghe câu này'))));
  return { e, doc };
}

/* ---------- kết thúc ---------- */
function manKet({ tieu, moTa, phan = [], nut, dau, sao }) {
  const than = CH.goc.querySelector('.choi-than'), chan = CH.goc.querySelector('.choi-chan');
  than.className = 'choi-than b-ket'; chan.className = 'choi-chan';
  than.replaceChildren(h('div', { class: 'ket' }, sao ? saoEl(sao, 'to') : null, h('h1', null, tieu), moTa ? h('p', null, moTa) : null, phan, dau ? theCong(true) : null));
  chan.replaceChildren(...nut); than.scrollTop = 0;
}
const soSao = x => !x || x.k ? 0 : x.t >= 90 ? 3 : x.t >= 70 ? 2 : 1;
const saoEl = (n, lop = '') => h('span', { class: 'sao ' + lop, role: 'img', 'aria-label': `${n} trên 3 sao` }, [1, 2, 3].map(i => hinh('sao', i <= n ? 'co' : '')));
const theKet = (ds, yeu) => h('div', { class: 'ket-tu' }, ds.map(i => { const w = D.tu[i]; return h('button', { type: 'button', class: 'ket-chu' + (yeu.has(i) ? ' yeu' : ''), onclick: () => moTu(w) }, hinhTu(w, 'be'), chuHan(w.z), pyEl(w.p, 'be'), h('small', null, w.v)); }));
function choiBai(id) {
  const b = BAI.get(id), dang = S.dang && S.dang.id === id ? S.dang : null, ha = dang ? dang.hat : Math.floor(Math.random() * 1e9);
  const { B, phan } = buocBai(b, hat(ha));
  B.forEach((x, i) => { x.so = i; });
  let tu0 = dang ? Math.min(dang.i, B.length - 1) : 0;
  if (B[tu0].k === 'tram') tu0++;
  chay({ ten: b.t, B, phan, bai: b, hat: ha, goc0: B.length, i: tu0, xong: c => {
    const lan = !S.xong[id], ti = c.dung + c.sai ? Math.round(100 * c.dung / (c.dung + c.sai)) : 100, truoc = daHoc(ngaySo()), phut = Math.max(1, Math.round(c.giay / 60));
    S.xong[id] = { d: ngaySo(), t: Math.max(ti, S.xong[id]?.t || 0) }; S.dang = null; homNay().b++;
    b.w.forEach(i => { themThe(i); if (c.saiTu.has(i)) S.the[i].d = Math.min(S.the[i].d, ngaySo() + 1); });
    luu();
    const ke = b.s ? D.am[D.am.indexOf(b) + 1] : baiKe();
    manKet({ tieu: b.s ? 'Xong phần phát âm này' : lan ? 'Xong bài ' + id : 'Học lại xong', sao: soSao({ t: ti }), dau: !truoc,
      moTa: b.s ? `Đúng ${ti}% ngay lần đầu.` : `Bạn vừa học ${b.w.length} từ trong ${phut} phút, đúng ${ti}% ngay lần đầu.`,
      phan: [b.w.length ? theKet(b.w, c.saiTu) : null,
        c.saiTu.size ? h('p', { class: 'nhat' }, 'Từ gạch chân là từ bạn vừa nhầm. Mai app sẽ hỏi lại.') : null,
        b.tip ? h('aside', { class: 'meo' }, h('strong', null, 'Mẹo dùng'), h('p', null, b.tip)) : null,
        b.c ? h('p', null, h('button', { type: 'button', class: 'nut-chu', onclick: () => location.replace('#viet/' + id) }, 'Tập viết chữ ', chuHan(b.k, 'vua')), h('span', { class: 'nhat' }, ' (không bắt buộc)')) : null],
      nut: [h('button', { type: 'button', class: 'nut-phu', onclick: () => veNha() }, 'Về trang học'), ke ? h('button', { type: 'button', class: 'nut-chinh', onclick: () => { location.replace('#bai/' + ke.id); } }, b.s ? 'Phần tiếp' : 'Học bài ' + ke.id) : null].filter(Boolean) });
  } });
}
function choiViet(id) { const b = BAI.get(id); chay({ ten: 'Tập viết chữ ' + b.k, B: [{ k: 'viet', b }], xong: () => veNha() }); }
function choiOn(ds, ten = 'Ôn tập') {
  chay({ ten, B: buocOn(ds, Math.random), xong: c => {
    const con = denHan().length;
    manKet({ tieu: 'Ôn xong ' + ds.length + ' từ', dau: homNay().o === ds.length && !homNay().b, moTa: c.sai ? `Nhớ ${c.dung}, quên ${c.sai}. Từ quên sẽ quay lại vào ngày mai.` : 'Nhớ hết, không sót từ nào.',
      phan: c.saiTu.size ? [theKet([...c.saiTu], c.saiTu)] : [],
      nut: [h('button', { type: 'button', class: con ? 'nut-phu' : 'nut-chinh', onclick: () => veNha() }, 'Xong'), con ? h('button', { type: 'button', class: 'nut-chinh', onclick: () => { dongChoi(); choiOn(denHan().slice(0, 20)); } }, 'Ôn tiếp') : null].filter(Boolean) });
  } });
}
function choiKiem(ch) {
  chay({ ten: 'Kiểm tra chặng ' + ch, B: buocKiem(ch, Math.random), xong: c => {
    const ti = Math.round(100 * c.dung / (c.dung + c.sai)), bs = D.bai.filter(b => b.id[0] === String(ch)), chua = bs.filter(b => !S.xong[b.id]), dat = ti >= 80;
    if (dat) { homNay().o++; luu(); }
    const bo = () => { chua.forEach(b => { S.xong[b.id] = { d: ngaySo(), t: ti, k: 1 }; b.w.forEach(i => themThe(i, c.saiTu.has(i) ? 1 : 3)); }); luu(); veNha(); baoNho(`Đã đánh dấu xong chặng ${D.chuong[ch].t.toLowerCase()}.`); };
    manKet({ tieu: `Đúng ${ti}%`, moTa: dat ? (chua.length ? 'Bạn nắm chặng này rồi. Có thể bỏ qua và học chặng sau; các từ vẫn được đưa vào ôn tập.' : 'Bạn nắm chắc chặng này.') : 'Dưới 80%. Nên học lại những bài có từ bên dưới.',
      phan: [theKet([...c.saiTu], c.saiTu)],
      nut: [h('button', { type: 'button', class: dat && chua.length ? 'nut-phu' : 'nut-chinh', onclick: () => veNha() }, 'Về trang học'), dat && chua.length ? h('button', { type: 'button', class: 'nut-chinh', onclick: bo }, 'Bỏ qua chặng này') : null].filter(Boolean) });
  } });
}
