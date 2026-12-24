'use strict';
// Các màn hình: Học, Ôn tập, Tình huống, Sổ tay, Cài đặt; và bộ chuyển màn theo địa chỉ #...

const MAN = document.getElementById('man');
const den = h => { location.hash = h; };
function veNha() { const ve = CH?.ve || '#hoc'; if (location.hash === ve) { dongChoi(); mo(); } else location.replace(ve); }
const lienKet = (href, lop, ...con) => h('a', { href, class: lop }, con);
const khongDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/* ---------- thẻ chấm công ---------- */
function theCong(dong = false) {
  const n = ngaySo(), thu = (new Date().getDay() + 6) % 7, dau = n - thu, chuoi = chuoiNgay();
  return h('section', { class: 'the-cong', 'aria-label': 'Các ngày đã học trong tuần' },
    h('div', { class: 'cong-tuan' }, ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((t, i) => {
      const m = dau + i, co = daHoc(m);
      return h('div', { class: 'cong-ngay' + (m === n ? ' nay' : '') + (m > n ? ' sau' : '') }, h('span', null, t),
        h('b', { class: 'cong-o' }, co ? h('span', { class: 'dau han' + (dong && m === n ? ' dong' : ''), lang: 'zh-CN', role: 'img', 'aria-label': 'Đã học' }, '到') : new Date(m * 864e5).getUTCDate()));
    })),
    h('p', { class: 'cong-chuoi' }, chuoi ? h('strong', null, chuoi + ' ngày liền') : 'Học một bài để đóng dấu hôm nay', h('span', { class: 'nhat' }, ` Hôm nay ${Math.floor(homNay().g / 60)}/${S.phut} phút`)));
}

/* ---------- Học ---------- */
function manHoc() {
  const ke = baiKe(), han = denHan().length, dang = S.dang && BAI.get(S.dang.id);
  const chinh = dang || ke;
  const gio = new Date().getHours(), chao = gio < 11 ? '早上好' : gio < 13 ? '中午好' : gio < 18 ? '下午好' : '晚上好';
  const trai = h('div', { class: 'cot-trai' },
    h('header', { class: 'chao' }, h('div', null, h('p', { class: 'chao-han han', lang: 'zh-CN' }, chao + (tenGoi() ? '，' + tenGoi() : '') + '！'), h('p', { class: 'nhat' }, { '早上好': 'Chào buổi sáng', '中午好': 'Chào buổi trưa', '下午好': 'Chào buổi chiều', '晚上好': 'Chào buổi tối' }[chao] + (S.ten ? ', ' + S.ten.trim().split(/\s+/).pop() : ''))), lienKet('#cai', 'nut-tron', hinh('cai'), h('span', { class: 'an' }, 'Cài đặt'))),
    chinh ? h('section', { class: 'bai-ke' }, anh(chinh.hinh || 'speaking-head', 'bai-ke-hinh'), h('div', { class: 'bai-ke-chu' }, h('p', { class: 'nhat' }, chinh.s ? 'Luyện phát âm' : `Bài ${chinh.id}`), h('h1', null, chinh.t), h('p', null, chinh.g + '.')),
      lienKet('#bai/' + chinh.id, 'nut-chinh', dang ? 'Học tiếp' : Object.keys(S.xong).length ? 'Học bài này' : 'Bắt đầu học'))
      : h('section', { class: 'bai-ke' }, anh('trophy', 'bai-ke-hinh'), h('div', { class: 'bai-ke-chu' }, h('h1', null, `Bạn đã học hết ${D.bai.length} bài`), h('p', null, 'Giữ thói quen ôn tập, đóng vai các tình huống và học thêm nhóm từ trong Sổ tay.')), lienKet('#on', 'nut-chinh', 'Vào ôn tập')),
    han ? lienKet('#on/lam', 'dong-on', h('strong', null, han), h('span', null, 'từ đến hạn ôn'), h('span', { class: 'dong-on-nut' }, 'Ôn ngay')) : null,
    theCong());
  const hang = b => h('li', null, lienKet('#bai/' + b.id, 'bai-hang' + (b === ke ? ' ke-tiep' : '') + (S.xong[b.id] ? ' xong' : ''), b.hinh ? anh(b.hinh) : oChu(b.k), h('span', { class: 'bai-ten' }, h('strong', null, b.t), h('span', { class: 'nhat' }, b.s ? b.g : `Bài ${b.id}, ${b.w.length} từ`)),
    S.xong[b.id] ? saoEl(soSao(S.xong[b.id])) : b === ke ? h('span', { class: 'bai-nut' }, 'Học') : null, h('span', { class: 'an' }, S.xong[b.id] ? ', đã học' : b === ke ? ', bài kế tiếp' : '')));
  /* chỉ mở chặng đang học, các chặng khác gập lại cho đỡ ngợp */
  const nay = +(chinh && !chinh.s ? chinh : ke || D.bai[0]).id[0];
  const phai = h('div', { class: 'cot-phai' }, D.chuong.map(ch => {
    const bs = D.bai.filter(b => b.id[0] === String(ch.i)), xong = bs.filter(b => S.xong[b.id]).length;
    return h('details', { class: 'chang', id: 'chang-' + ch.i, open: ch.i === nay }, h('summary', null, h('span', { class: 'chang-ten' }, h('strong', null, ch.t), h('span', { class: 'nhat' }, ch.s)), h('span', { class: 'chang-so' }, `${xong}/${bs.length}`)),
      h('div', null, h('p', { class: 'nhat chang-x' }, ch.x), h('ol', { class: 'ds-bai' }, bs.map(hang)),
        h('p', { class: 'chang-kiem' }, lienKet('#kiem/' + ch.i, 'nut-chu', xong === bs.length ? 'Kiểm tra lại chặng này' : 'Đã biết phần này? Kiểm tra để bỏ qua'))));
  }), h('details', { class: 'chang', id: 'chang-am' }, h('summary', null, h('span', { class: 'chang-ten' }, h('strong', null, 'Luyện phát âm'), h('span', { class: 'nhat' }, 'Không bắt buộc, học lúc nào cũng được')), h('span', { class: 'chang-so' }, `${D.am.filter(b => S.xong[b.id]).length}/${D.am.length}`)),
    h('div', null, h('p', { class: 'nhat chang-x' }, 'Dành cho lúc bạn đã nói được vài câu và muốn đọc chuẩn hơn.'), h('ol', { class: 'ds-bai' }, D.am.map(hang)))));
  MAN.replaceChildren(h('div', { class: 'trang-hoc' }, trai, phai));
}
/* tên gọi bằng chữ Hán nếu tra được chữ cuối */
function tenGoi() { if (!S.ten) return ''; const t = tenHan(S.ten); const c = t[t.length - 1]; return c && c.z ? (t.length > 1 ? c.z : '小' + c.z) : ''; }

/* ---------- màn chào lần đầu ---------- */
function manChao() {
  let phut = 5, muc = 0;
  const ten = h('input', { type: 'text', id: 'o-ten', maxlength: 30, autocomplete: 'given-name', placeholder: 'Ví dụ: Minh' });
  const nhom = (tieu, ds, dat) => { const n = ds.map(([v, t, x], i) => h('button', { type: 'button', class: 'lc', 'aria-pressed': i === 0, onclick: ev => { n.forEach(y => y.setAttribute('aria-pressed', y === ev.currentTarget)); dat(v); } }, h('strong', null, t), x ? h('span', { class: 'nhat' }, x) : null)); return h('fieldset', null, h('legend', null, tieu), h('div', { class: 'lc-ds' }, n)); };
  MAN.replaceChildren(h('div', { class: 'trang-chao' },
    h('div', { class: 'chao-canh', 'aria-hidden': 'true' }, anh('woman-office-worker'), h('p', { class: 'chao-bong' }, chuHan('你好！', 'to'), h('span', null, 'Xin chào!')), anh('man-office-worker')),
    h('h1', null, 'Tiếng Trung cho người đi làm'), h('p', { class: 'chao-mo' }, 'Chưa biết chữ nào cũng học được. Bài đầu chỉ có ba từ: xin chào, cảm ơn, tạm biệt.'),
    h('label', { for: 'o-ten' }, 'Tên bạn (không bắt buộc)'), ten,
    nhom('Bạn đang ở đâu?', [[0, 'Chưa biết gì', 'Bắt đầu từ câu xin chào'], [1, 'Biết chào hỏi và đếm số', 'Vào thẳng chặng ngày đầu đi làm']], v => { muc = v; }),
    nhom('Mỗi ngày học bao lâu?', [[5, '5 phút'], [10, '10 phút'], [20, '20 phút']], v => { phut = v; }),
    h('button', { type: 'button', class: 'nut-chinh', onclick: () => { S.ten = ten.value.trim(); S.phut = phut; S.bat = true; if (muc) D.bai.filter(b => b.id[0] === '0').forEach(b => { S.xong[b.id] = { d: ngaySo(), t: 0, k: 1 }; b.w.forEach(i => themThe(i, 1)); }); luu(); mo(); } }, 'Vào học'),
    h('p', { class: 'nhat nho' }, 'Không cần tài khoản. Tiến độ lưu ngay trên máy này.')));
}

/* ---------- Ôn tập ---------- */
function manOn() {
  const han = denHan(), the = Object.entries(S.the), yeu = the.filter(([, t]) => t.s > 0).sort((a, b) => b[1].s - a[1].s || a[1].n - b[1].n).slice(0, 12);
  const bac = [['Mới gặp', 1, 2], ['Đang nhớ', 3, 4], ['Nhớ chắc', 5, 7]].map(([t, a, b]) => [t, the.filter(([, x]) => x.n >= a && x.n <= b).length]);
  const mai = the.filter(([, t]) => t.d === ngaySo() + 1).length;
  MAN.replaceChildren(h('div', { class: 'trang' }, h('h1', null, 'Ôn tập'),
    !the.length ? h('div', { class: 'trong' }, h('p', null, 'Chưa có từ nào để ôn. Học xong bài đầu tiên, các từ trong bài sẽ tự vào đây và được hỏi lại đúng lúc bạn sắp quên.'), lienKet('#bai/' + baiKe().id, 'nut-chinh', 'Học bài ' + baiKe().id))
      : [h('section', { class: 'on-chinh' }, h('p', { class: 'on-so' }, h('strong', null, han.length), han.length ? 'từ đến hạn hôm nay' : 'từ đến hạn. Bạn đã ôn đủ.'),
          han.length ? lienKet('#on/lam', 'nut-chinh', han.length > 20 ? 'Ôn 20 từ đầu' : 'Bắt đầu ôn') : lienKet('#on/them', 'nut-phu', 'Ôn thêm 10 từ'), mai ? h('p', { class: 'nhat' }, `Ngày mai có ${mai} từ.`) : null),
        h('section', null, h('h2', null, `${the.length} từ đã học`), h('div', { class: 'bac' }, bac.map(([t, n], i) => h('div', { class: 'bac-' + i, style: `flex-grow:${Math.max(n, .001)}` }))), h('ul', { class: 'bac-chu' }, bac.map(([t, n], i) => h('li', { class: 'bac-' + i }, h('strong', null, n), ' ' + t)))),
        yeu.length ? h('section', null, h('h2', null, 'Từ hay quên'), h('div', { class: 'ket-tu' }, yeu.map(([i]) => { const w = D.tu[i]; return h('button', { type: 'button', class: 'ket-chu', onclick: () => moTu(w) }, chuHan(w.z), pyEl(w.p, 'be'), h('small', null, w.v)); }))) : null,
        h('section', null, h('h2', null, 'Nghe khi đi đường'), h('p', { class: 'nhat' }, 'Phát nối tiếp các đoạn hội thoại bạn đã học.'), D.bai.some(b => b.d && S.xong[b.id]?.t) ? lienKet('#nghe', 'nut-phu', 'Mở danh sách nghe') : h('p', { class: 'nhat' }, 'Mở được sau khi học xong bài 0.1.'))]));
}
function manNghe() {
  const ds = D.bai.filter(b => b.d && S.xong[b.id]?.t), khung = h('div', { class: 'nghe-ds' });
  let ma = 0;
  const nut = h('button', { type: 'button', class: 'nut-chinh' });
  const tat = () => khung.querySelectorAll('.dang-noi').forEach(x => x.classList.remove('dang-noi'));
  const dung = () => { ma++; Loa.dung(); tat(); nut.replaceChildren(hinh('choi'), 'Phát tất cả'); nut.onclick = () => phat(0); };
  const phat = async dau => {
    const m = ++ma; nut.replaceChildren(hinh('ngung'), 'Dừng'); nut.onclick = dung;
    for (const b of ds.slice(dau)) {
      const o = khung.querySelector(`[data-b="${b.id}"]`); tat();
      khung.querySelectorAll('details').forEach(x => { x.open = x === o; }); o.scrollIntoView({ block: 'nearest' });
      const loi = o.querySelectorAll('.loi');
      for (let i = 0; i < b.d.l.length; i++) {
        if (m !== ma || !o.isConnected) return;
        loi.forEach((x, j) => x.classList.toggle('dang-noi', i === j));
        await Loa.phat(b.d.l[i][3], 'bai' + b.id, chuCau(b.d.l[i][1])); await new Promise(k => setTimeout(k, 450));
      }
    }
    if (m === ma) dung();
  };
  ds.forEach((b, n) => khung.append(h('details', { 'data-b': b.id }, h('summary', null, chuHan(b.k, 'vua'), h('span', null, b.t), h('button', { type: 'button', class: 'nut-loa', 'aria-label': 'Phát từ bài này', onclick: e => { e.preventDefault(); phat(n); } }, hinh('choi'))),
    h('div', { class: 'hoi-thoai' }, b.d.l.map(x => bongLoi(x[0], x[1], x[2], () => Loa.phat(x[3], 'bai' + b.id, chuCau(x[1])), true).e)))));
  dung();
  MAN.replaceChildren(h('div', { class: 'trang' }, tieuDe('Nghe khi đi đường', '#on'), h('p', { class: 'nhat' }, 'Giữ màn hình sáng để tiếng phát liên tục.'), nut, khung));
  roi = dung;
}

/* ---------- Tình huống ---------- */
function manVai() {
  const dat = Math.max(0, ...D.bai.filter(b => S.xong[b.id]).map(b => +b.id[0]));
  MAN.replaceChildren(h('div', { class: 'trang' }, h('h1', null, 'Tình huống'), h('p', { class: 'nhat' }, 'Đóng vai chính mình trong những cuộc trò chuyện hay gặp. Chọn câu đáp hợp nhất, sai thì được giải thích và chọn lại.'),
    h('ul', { class: 'hop-thu' }, D.vai.map(v => { const x = VAI[v.who], d = S.vai[v.id], xa = v.ch > dat; return h('li', null, lienKet('#vai/' + v.id, 'thu', h('span', { class: 'anh to ' + x[2] }, anh(x[3])), h('span', { class: 'thu-chu' }, h('strong', null, v.t), h('span', { class: 'nhat' }, v.s)), h('span', { class: 'thu-ben' }, d ? `${d}/${v.l.length}` : xa ? `Sau chặng ${v.ch}` : 'Mới'))); }))));
}
function manDongVai(id) {
  const v = D.vai.find(x => x.id === id);
  if (!v) return den('#vai');
  const g = 'vai-' + id, x = VAI[v.who], than = h('div', { class: 'chat-than', 'aria-live': 'polite' }), chan = h('div', { class: 'chat-chan' });
  let i = 0, dung1 = 0;
  const xuong = () => requestAnimationFrame(() => { const c = than.lastElementChild; c?.scrollIntoView({ block: 'end', behavior: 'smooth' }); });
  const ghi = (chu, lop) => { than.append(h('p', { class: 'chat-ghi ' + lop }, chu)); };
  async function luot() {
    const l = v.l[i], b = bongLoi(v.who, l.n[0], l.n[1], () => Loa.phat(l.n[2], g, chuCau(l.n[0])), true);
    let sai = false;
    than.append(b.e); b.e.classList.toggle('khong-nghia', true);
    b.e.querySelector('.loi-than').append(h('button', { type: 'button', class: 'nut-chu', onclick: ev => { b.e.classList.remove('khong-nghia'); ev.currentTarget.remove(); } }, 'Xem nghĩa'));
    xuong(); b.doc();
    const ds = tron(l.o);
    chan.replaceChildren(h('p', { class: 'nhat' }, 'Bạn đáp thế nào?'), ...ds.map(o => h('button', { type: 'button', class: 'dap', onclick: ev => {
      const n = ev.currentTarget; Loa.dung();
      if (!o[0]) { sai = true; n.disabled = true; n.append(h('span', { class: 'dap-ly' }, h('b', null, `“${o[2]}”`), ' ', o[3])); return; }
      if (!sai) dung1++;
      chan.replaceChildren();
      const t = bongLoi('阮明', o[1], o[2], () => Loa.phat(o[4], g, chuCau(o[1])), true);
      than.append(t.e); ghi(o[3], 'tot'); xuong();
      i++;
      t.doc().then(k => k !== false && new Promise(z => setTimeout(z, 500))).then(() => { if (!than.isConnected) return; i < v.l.length ? luot() : xong(); });
    } }, cauEl(o[1]))));
  }
  function xong() {
    S.vai[id] = Math.max(S.vai[id] || 0, dung1); homNay().o++; luu();
    const ke = D.vai[D.vai.indexOf(v) + 1];
    chan.replaceChildren(h('p', { class: 'chat-ket' }, h('strong', null, `Chọn đúng ngay ${dung1}/${v.l.length} lượt.`), dung1 === v.l.length ? ' Trọn vẹn, bạn sẵn sàng gặp thật rồi.' : ' Thử lại một lượt để quen miệng.'),
      h('div', { class: 'hang-nut' }, h('button', { type: 'button', class: 'nut-phu', onclick: () => manDongVai(id) }, 'Thử lại'), ke ? lienKet('#vai/' + ke.id, 'nut-chinh', ke.t) : lienKet('#vai', 'nut-chinh', 'Về danh sách')));
    xuong();
  }
  MAN.replaceChildren(h('div', { class: 'chat' }, h('header', { class: 'chat-dau' }, lienKet('#vai', 'nut-tron', hinh('lui'), h('span', { class: 'an' }, 'Quay lại')), h('div', null, h('h1', null, v.t), h('p', { class: 'nhat' }, `Nói chuyện với ${x[0].replace(/^(Nhân|Người|Bác)/, s => s.toLowerCase())}`))), than, chan));
  ghi(`${v.s} Vai của bạn: ${v.me.toLowerCase()}.`, ''); luot();
  roi = () => { Loa.dung(); };
}

/* ---------- Sổ tay ---------- */
const tieuDe = (t, ve) => h('header', { class: 'trang-dau' }, lienKet(ve, 'nut-tron', hinh('lui'), h('span', { class: 'an' }, 'Quay lại')), h('h1', null, t));
const hangTu = w => h('li', null, h('button', { type: 'button', class: 'hang-tu', onclick: () => moTu(w) }, h('span', { class: 'hang-chu' }, chuHan(w.z, 'vua'), pyEl(w.p)), h('span', { class: 'hang-nghia' }, w.v)), nutLoa(() => docTu(w), 'Nghe ' + w.z));
const MUC_SO = [
  ['tu', '词', 'Tra từ', 'Tìm bằng tiếng Việt, phiên âm hoặc chữ Hán'], ['congso', '工', 'Từ theo chủ đề', 'Phòng ban, chức danh, kho hàng, món ăn'], ['cau', '说', 'Câu dùng ngay', 'Mẫu câu cho họp, nhắn tin, lúc chưa hiểu'],
  ['nguphap', '文', 'Mẫu câu đã học', 'Mọi điểm ngữ pháp trong các bài'], ['am', '音', 'Bảng phát âm', 'Nghe lại từng âm và cách đặt miệng'], ['bo', '部', '34 bộ thủ hay gặp', 'Nhìn bộ đoán được nghĩa của chữ'], ['ten', '名', 'Tên tiếng Trung của bạn', 'Gõ họ tên, xem chữ Hán và cách đọc'], ['nguon', '源', 'Nguồn và giấy phép', 'Giọng đọc, nét chữ, phông chữ']];
const SO = {
  tu() {
    const o = h('input', { type: 'search', class: 'o-tim', placeholder: 'Ví dụ: họp, kaihui, 开会', 'aria-label': 'Tìm từ' }), kq = h('div', null), tatCa = [...D.tu, ...D.nhom.flatMap(n => n.w.filter(w => !TU.has(w.z)))];
    const ve = () => {
      const q = o.value.trim();
      if (!q) { kq.replaceChildren(...D.chuong.map(c => h('section', null, h('h2', null, c.t), h('ul', { class: 'ds-tu' }, D.tu.filter(w => w.l[0] === String(c.i)).map(hangTu))))); return; }
      const v = khongDau(q), p = goPy(q), chuCai = /[a-z]/.test(v), coDau = q.toLowerCase().normalize('NFC'), tu = s => ` ${s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).join(' ')} `;
      const diem = w => {
        if (w.z.includes(q) || goPy(w.p) === p) return 5;
        if (!chuCai) return 0;
        const chinh = w.v.replace(/\([^)]*\)/g, ' ');          // phần trong ngoặc chỉ là ghi chú, xếp sau
        if (tu(chinh).includes(tu(coDau))) return 4;
        if (tu(khongDau(chinh)).includes(tu(v))) return 3;
        if (tu(khongDau(w.v)).includes(tu(v))) return 2;
        return goPy(w.p).startsWith(p) || khongDau(w.v).includes(v) ? 1 : 0;
      };
      const ds = tatCa.map(w => [w, diem(w)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
      kq.replaceChildren(ds.length ? h('ul', { class: 'ds-tu' }, ds.slice(0, 60).map(x => hangTu(x[0]))) : h('p', { class: 'nhat' }, `Không có “${q}” trong app. Thử một từ ngắn hơn.`));
    };
    o.addEventListener('input', ve); ve();
    return [tieuDe('Tra từ', '#so'), o, kq];
  },
  congso() { return [tieuDe('Từ theo chủ đề', '#so'), h('p', { class: 'nhat' }, 'Những từ này không nằm trong bài học. Chọn nhóm sát công việc của bạn.'), ...D.nhom.map(n => h('details', { class: 'nhom' }, h('summary', null, n.t, h('span', { class: 'nhat' }, n.w.length + ' từ')), h('ul', { class: 'ds-tu' }, n.w.map(hangTu))))]; },
  cau() { return [tieuDe('Câu dùng ngay', '#so'), ...D.cau.map(n => h('section', null, h('h2', null, n.t), h('ul', { class: 'ds-cau' }, n.c.map(([c, v, luc, k]) => h('li', null, nutLoa(() => Loa.phat(k, 'cau', chuCau(c))), h('div', null, cauEl(c), h('p', null, v), h('p', { class: 'nhat nho' }, luc)))))))]; },
  nguphap() { return [tieuDe('Mẫu câu đã học', '#so'), ...D.chuong.map(ch => h('details', { class: 'nhom' }, h('summary', null, ch.t), D.bai.filter(b => b.id[0] === String(ch.i)).flatMap(b => (b.m || []).map(m => h('div', { class: 'ngu-phap' }, h('h3', null, m.t), h('p', null, m.x), h('ul', null, m.e.map(([c, v, k]) => h('li', null, nutLoa(() => Loa.phat(k, 'bai' + b.id, chuCau(c))), h('div', null, cauEl(c, { tra: true, nghia: true }), h('p', { class: 'nhat' }, v)))))))))) ]; },
  am() { return [tieuDe('Bảng phát âm', '#so'), ...D.am.map(b => h('section', null, h('h2', null, b.t), h('ul', { class: 'ds-am' }, b.s.map(([nhan, py, t, x, k]) => h('li', null, h('button', { type: 'button', class: 'dong-am', onclick: () => Loa.phat(k, k.startsWith('s-') ? 'am' : 'bai' + b.id) }, b.id === 'p.1' ? duongThanh(+nhan) : h('span', { class: 'am-nhan' }, nhan), h('span', { class: 'am-chu' }, h('span', { class: 'am-py' }, pyEl(py)), h('strong', null, t), x ? h('span', { class: 'nhat' }, x) : null), hinh('loa'))))), b.n ? h('p', { class: 'nhat' }, h('strong', null, b.n[0] + '. '), b.n[1]) : null, lienKet('#bai/' + b.id, 'nut-phu', 'Luyện nghe phần này')))]; },
  bo() { return [tieuDe('34 bộ thủ hay gặp', '#so'), h('p', { class: 'nhat' }, 'Bộ thủ là mảnh ghép lặp lại trong nhiều chữ, thường gợi ý nghĩa.'), h('ul', { class: 'ds-bo' }, D.bo.map(([z, hv, v, vd]) => h('li', null, oChu(z, 'muc'), h('div', null, h('strong', null, v), h('span', { class: 'nhat' }, ' bộ ' + hv), h('p', { class: 'bo-vd' }, vd.map(([c, n]) => h('span', null, chuHan(c), ' ' + n)))))))]; },
  ten() {
    const o = h('input', { type: 'text', class: 'o-tim', placeholder: 'Ví dụ: Nguyễn Thị Lan', 'aria-label': 'Họ và tên của bạn', value: S.ten.includes(' ') ? S.ten : '' }), kq = h('div', { class: 'ten-kq', 'aria-live': 'polite' });
    const ve = () => {
      const t = tenHan(o.value); if (!t.length) { kq.replaceChildren(); return; }
      const co = t.filter(x => x.z), thieu = t.filter(x => !x.z);
      kq.replaceChildren(...[h('div', { class: 'ten-chu' }, t.map(x => h('div', null, oChu(x.z || '？', x.z ? 'muc' : 'mo'), x.p ? pyEl(x.p) : null, h('span', { class: 'nhat' }, x.v)))),
        co.length ? h('button', { type: 'button', class: 'nut-phu', onclick: async () => { for (const x of co) if (!await Loa.phat('s-' + goPy(x.p) + thanh(x.p), 'ten', x.z)) break; } }, hinh('loa'), 'Nghe cách đọc') : null,
        co.length === t.length && t.length > 1 ? h('p', null, 'Tự giới thiệu: ', chuHan(`我叫${t.map(x => x.z).join('')}。`, 'vua')) : null,
        thieu.length ? h('p', { class: 'nhat' }, `Chưa có chữ cho “${thieu.map(x => x.v).join(', ')}”. Hãy gõ đủ dấu tiếng Việt, hoặc hỏi một đồng nghiệp Trung Quốc chọn giúp chữ gần âm.`) : null,
        h('p', { class: 'nhat nho' }, 'Đây là chữ hay dùng nhất cho mỗi âm Hán Việt. Tên bạn có thể mang nghĩa khác; nếu hộ khẩu hay gia đình có ghi chữ Hán thì dùng chữ đó.')].filter(Boolean));
    };
    o.addEventListener('input', ve); ve();
    return [tieuDe('Tên tiếng Trung của bạn', '#so'), o, kq];
  },
  nguon() { return [tieuDe('Nguồn và giấy phép', '#so'), h('ul', { class: 'nguon' },
    h('li', null, h('strong', null, 'Giọng người thật cho từ và âm tiết'), ' Audio-CMN (CC BY-SA 4.0, 2015): Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. github.com/hugolpz/audio-cmn. App đã cắt khoảng lặng, chỉnh âm lượng và nén lại; các file tiếng này vẫn theo giấy phép CC BY-SA 4.0.'),
    h('li', null, h('strong', null, 'Giọng đọc câu, hội thoại và các từ còn thiếu'), ' do máy tạo bằng Kokoro-82M v1.1-zh (Apache 2.0).'),
    h('li', null, h('strong', null, 'Hình minh họa'), ' Fluent Emoji của Microsoft (MIT).'),
    h('li', null, h('strong', null, 'Hình nét chữ'), ' Hanzi Writer (MIT, David Chanin) và dữ liệu Make Me a Hanzi (Arphic Public License).'),
    h('li', null, h('strong', null, 'Phông chữ'), ' Archivo và LXGW WenKai (SIL Open Font License).'),
    h('li', null, h('strong', null, 'Bài học'), ' biên soạn riêng cho app. Trình tự ngữ pháp tham khảo Giáo trình Hán ngữ quyển 1 đến 3; không chép bài khóa.'))]; },
};
function manSo(muc) {
  if (SO[muc]) { MAN.replaceChildren(h('div', { class: 'trang' }, SO[muc]())); return; }
  MAN.replaceChildren(h('div', { class: 'trang' }, h('h1', null, 'Sổ tay'), h('ul', { class: 'muc-so' }, MUC_SO.map(([k, c, t, x]) => h('li', null, lienKet('#so/' + k, 'muc-lk', chuHan(c), h('span', null, h('strong', null, t), h('span', { class: 'nhat' }, x)), hinh('vao')))))));
}

/* ---------- Cài đặt ---------- */
function apNen() { const n = S.cai.nen; document.documentElement.dataset.nen = n === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'toi' : 'sang') : n; document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--nen').trim(); }
function manCai() {
  const nhom = (t, ds, nay, dat) => h('fieldset', null, h('legend', null, t), h('div', { class: 'lc-ds' }, ds.map(([v, n]) => h('button', { type: 'button', class: 'lc', 'aria-pressed': v === nay, onclick: ev => { ev.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === ev.currentTarget)); dat(v); luu(); } }, n))));
  const ten = h('input', { type: 'text', id: 'cai-ten', maxlength: 30, value: S.ten, onchange: e => { S.ten = e.target.value.trim(); luu(); baoNho('Đã lưu tên.'); } });
  const tep = h('input', { type: 'file', accept: '.json,application/json', class: 'an', id: 'tep', onchange: async e => {
    try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== KHO || typeof j.s?.the !== 'object') throw 0; if (!confirm('Thay tiến độ trên máy này bằng bản sao lưu?')) return; Object.assign(S, structuredClone(MOI), nangCap({ v: 1, ...j.s })); S.cai = { ...MOI.cai, ...S.cai }; luu(); apNen(); mo(); baoNho('Đã khôi phục tiến độ.'); } catch (x) { baoNho('File này không phải bản sao lưu của app.'); }
  } });
  const tai = h('p', { class: 'nhat', role: 'status' }, 'Tải một lần, khoảng ' + (window.GOI?.mb || '?') + ' MB, để học cả khi không có mạng.');
  MAN.replaceChildren(h('div', { class: 'trang cai' }, tieuDe('Cài đặt', '#hoc'), h('label', { for: 'cai-ten' }, 'Tên của bạn'), ten,
    nhom('Mục tiêu mỗi ngày', [[5, '5 phút'], [10, '10 phút'], [20, '20 phút'], [30, '30 phút']], S.phut, v => { S.phut = v; }),
    nhom('Nền', [['auto', 'Theo máy'], ['sang', 'Sáng'], ['toi', 'Tối']], S.cai.nen, v => { S.cai.nen = v; apNen(); }),
    nhom('Phiên âm khi xếp câu và đọc hội thoại', [[true, 'Hiện'], [false, 'Ẩn']], S.cai.py, v => { S.cai.py = v; }),
    nhom('Cách đọc kiểu tiếng Việt', [[true, 'Hiện'], [false, 'Ẩn']], S.cai.boi, v => { S.cai.boi = v; }),
    h('p', { class: 'nhat cai-chu' }, 'Dòng “Đọc gần như” chỉ để dễ bắt chước lúc đầu. Giọng mẫu mới là chuẩn; quen rồi thì nên tắt. Chữ h nhỏ là bật hơi, mũi tên là giọng rơi xuống.'),
    nhom('Nghĩa dưới từng chữ trong câu', [[true, 'Hiện'], [false, 'Ẩn']], S.cai.tung, v => { S.cai.tung = v; }),
    h('section', null, h('h2', null, 'Học không cần mạng'), tai, h('button', { type: 'button', class: 'nut-phu', disabled: !('caches' in window) || !navigator.serviceWorker?.controller, onclick: ev => taiHet(ev.currentTarget, tai) }, 'Tải hết giọng đọc về máy')),
    h('section', null, h('h2', null, 'Sao lưu tiến độ'), h('p', { class: 'nhat' }, 'Tiến độ chỉ nằm trên máy này. Lưu ra file trước khi đổi điện thoại hoặc xóa dữ liệu trình duyệt.'), h('div', { class: 'hang-nut' },
      h('button', { type: 'button', class: 'nut-phu', onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ app: KHO, s: S })], { type: 'application/json' })), download: 'tien-do-tieng-trung.json' }); a.click(); } }, 'Lưu ra file'), h('button', { type: 'button', class: 'nut-phu', onclick: () => tep.click() }, 'Khôi phục từ file'), tep)),
    h('section', null, h('h2', null, 'Bắt đầu lại'), h('button', { type: 'button', class: 'nut-xoa', onclick: () => { if (confirm('Xóa toàn bộ tiến độ trên máy này? Không lấy lại được nếu chưa sao lưu.')) { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, structuredClone(MOI)); luu(); den('#hoc'); mo(); } } }, 'Xóa tiến độ')),
    h('p', null, lienKet('#so/nguon', 'nut-chu', 'Nguồn và giấy phép'))));
}
async function taiHet(nut, loi) {
  nut.disabled = true; let n = 0, hong = 0; const ds = window.GOI.ds, kho = await caches.open('ttdl-tieng-' + GOI.ban);
  await Promise.all([0, 1, 2, 3].map(async k => { for (let i = k; i < ds.length; i += 4) { try { if (!await kho.match(ds[i])) { const r = await fetch(ds[i]); if (!r.ok) throw 0; await kho.put(ds[i], r); } } catch (e) { hong++; } loi.textContent = `Đã tải ${++n - hong}/${ds.length} gói…`; } }));
  loi.textContent = hong ? `Còn ${hong} gói chưa tải được. Kiểm tra mạng rồi bấm lại.` : 'Xong. Giờ bạn học được cả khi không có mạng.'; nut.disabled = !hong;
}

/* ---------- chuyển màn ---------- */
let roi = null;
function mo() {
  roi?.(); roi = null; dongChoi(); document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const [m, x] = location.hash.slice(1).split('/');
  const nav = { hoc: 'hoc', '': 'hoc', bai: 'hoc', viet: 'hoc', kiem: 'hoc', on: 'on', nghe: 'on', vai: 'vai', so: 'so' }[m];
  document.querySelectorAll('.thanh-duoi a').forEach(a => a.getAttribute('href') === '#' + nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.body.classList.toggle('dang-chat', m === 'vai' && !!x); document.body.classList.toggle('chua-bat', !S.bat);
  scrollTo(0, 0);
  if (!S.bat) return manChao();
  if (m === 'bai' && BAI.has(x)) { manHoc(); choiBai(x); }
  else if (m === 'viet' && BAI.get(x)?.c) { manHoc(); choiViet(x); }
  else if (m === 'kiem' && D.chuong[x]) { manHoc(); choiKiem(+x); }
  else if (m === 'on') { manOn(); if (x) { const the = Object.keys(S.the).map(Number), ds = x === 'them' ? tron(the).sort((a, b) => S.the[a].n - S.the[b].n).slice(0, 10) : denHan().slice(0, 20); if (ds.length) { choiOn(ds); CH.ve = '#on'; } else location.replace('#on'); } }
  else if (m === 'nghe') manNghe();
  else if (m === 'vai') x ? manDongVai(x) : manVai();
  else if (m === 'so') manSo(x);
  else if (m === 'cai') manCai();
  else manHoc();
}
addEventListener('hashchange', mo);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apNen);
document.addEventListener('visibilitychange', () => { if (document.hidden) luu(); });
apNen(); mo();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
