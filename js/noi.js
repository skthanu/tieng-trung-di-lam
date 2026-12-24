'use strict';
// Luyện nói: nhận giọng nói (nếu trình duyệt có), thu rồi so với mẫu, và vẽ đường cao độ cho bốn thanh.

/* ---------- đường thanh điệu ---------- */
const DUONG = { 1: [[0, .1], [1, .1]], 2: [[0, .55], [.35, .5], [1, .05]], 3: [[0, .6], [.3, .92], [.62, .92], [1, .5]], 4: [[0, .05], [1, .95]], 5: [[.35, .5], [.6, .55]] };
function muot(ds, w, hh, le) {
  const p = ds.map(([x, y]) => [le + x * (w - 2 * le), le + y * (hh - 2 * le)]);
  let d = `M${p[0].map(v => v.toFixed(1))}`;
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], m = (a[0] + b[0]) / 2; d += `C${m.toFixed(1)},${a[1].toFixed(1)} ${m.toFixed(1)},${b[1].toFixed(1)} ${b.map(v => v.toFixed(1))}`; }
  return d;
}
const duongThanh = t => h('svg', { viewBox: '0 0 44 44', class: 'duong t' + t, 'aria-hidden': 'true' }, h('path', { class: 'duong-khung', d: 'M4 4V40M4 40H40' }), h('path', { class: 'duong-net', d: muot(DUONG[t], 44, 44, 8) }));

/* ---------- đo cao độ ngay trên máy ---------- */
/* Tự tương quan chuẩn hóa (kiểu McLeod) trên từng khung 40 ms, bước 10 ms */
function doCaoDo(x, sr) {
  const he = Math.max(1, Math.floor(sr / 12000)), n0 = Math.floor(x.length / he), y = new Float32Array(n0);
  for (let i = 0; i < n0; i++) { let s = 0; for (let j = 0; j < he; j++) s += x[i * he + j]; y[i] = s / he; }
  const f = sr / he, n = Math.round(f * .04), buoc = Math.round(f * .01), lo = Math.floor(f / 500), hi = Math.min(Math.ceil(f / 70), n - 2), khung = [];
  let dinh = 0;
  for (let i = 0; i + n * 2 < y.length; i += buoc) { let e = 0; for (let j = 0; j < n; j++) e += y[i + j] ** 2; dinh = Math.max(dinh, e); khung.push({ i, e }); }
  return khung.map(({ i, e }) => {
    const t = i / f;
    if (e < dinh * .012) return { t, f: 0 };
    const r = new Float32Array(hi + 2);
    for (let l = lo - 1; l <= hi + 1; l++) { let ab = 0, bb = 0; for (let j = 0; j < n; j++) { ab += y[i + j] * y[i + j + l]; bb += y[i + j + l] ** 2; } r[l] = 2 * ab / (e + bb + 1e-9); }
    let max = 0; for (let l = lo; l <= hi; l++) max = Math.max(max, r[l]);
    if (max < .5) return { t, f: 0 };
    for (let l = lo; l <= hi; l++) if (r[l] > .88 * max && r[l] >= r[l - 1] && r[l] >= r[l + 1]) {
      const a = r[l - 1], b = r[l], c = r[l + 1], d = a - 2 * b + c;
      return { t, f: f / (l + (d ? .5 * (a - c) / d : 0)) };
    }
    return { t, f: 0 };
  });
}
/* Nối các khung có giọng của một tiếng thành một đường 40 điểm, tính bằng nửa cung.
   Giọng khàn ở đáy thanh 3 hay làm máy đo ra đúng một nửa hoặc gấp đôi, nên kéo về quãng của các khung liền trước. */
function duongGiong(khung) {
  const cum = [[]];
  for (const k of khung) {
    if (!k.f) continue;
    let c = cum[cum.length - 1], f = k.f;
    if (c.length && k.t - c[c.length - 1].t > .16) cum.push(c = []);
    if (c.length) { const c0 = c[c.length - 1], m = c0.f, gan = k.t - c0.t < .045; if (gan && f / m < .62) f *= 2; else if (gan && f / m > 1.65) f /= 2; if (Math.abs(Math.log2(f / m)) > (gan ? .42 : .9)) continue; }
    c.push({ t: k.t, f });
  }
  const c = cum.reduce((a, b) => b.length > a.length ? b : a);
  if (c.length < 9) return null;
  const s = c.map(k => 12 * Math.log2(k.f / 100)), m = s.map((_, i) => { const a = s.slice(Math.max(0, i - 2), i + 3).sort((p, q) => p - q); return a[a.length >> 1]; });
  const t0 = c[0].t, dai = c[c.length - 1].t - t0, ra = [];
  for (let i = 0, j = 0; i < 40; i++) {       // bỏ 14% đầu (phụ âm) và 5% cuối (hơi tàn)
    const t = t0 + dai * (.14 + .81 * i / 39);
    while (j < c.length - 2 && c[j + 1].t < t) j++;
    const d = c[j + 1].t - c[j].t;
    ra.push(m[j] + (m[j + 1] - m[j]) * Math.min(1, Math.max(0, (t - c[j].t) / d)));
  }
  return ra;
}
/* đoán thanh từ hình dáng đường; chỉ là gợi ý, không phải chấm điểm */
function doanThanh(s) {
  const n = s.length, tb = (a, b) => { const x = s.slice(Math.floor(a * n), Math.max(Math.floor(a * n) + 1, Math.floor(b * n))); return x.reduce((p, q) => p + q, 0) / x.length; };
  const dau = tb(0, .12), cuoi = tb(.88, 1), day = Math.min(...s), iDay = s.indexOf(day) / n, dinh = Math.max(...s), iDinh = s.indexOf(dinh) / n;
  const len = cuoi - day;
  const nua = s.slice(Math.floor(n * .4)), phang = Math.max(...nua) - Math.min(...nua);
  if (dinh - day < 2.4 || (phang < 1.3 && dau < cuoi + 1.5)) return 1;      // cao lên lúc bật chữ rồi giữ ngang vẫn là thanh 1
  if (dau - day > 1.8 && len > 1.6 && iDay > .25 && iDay < .84) return 3;
  if (cuoi - dau > 1.8 || (len > 3 && iDay < .4)) return 2;
  if (dinh - cuoi > 2.4) return 4;
  return iDinh > .5 ? 2 : 1;
}
/* So với thanh cần đọc. Thanh 3 đọc tự nhiên thường chỉ xuống mà không nhấc lên, nhìn đường sẽ giống thanh 4, nên không báo sai. */
const khopThanh = (g, t) => g === t || (t === 3 && g === 4);

let mic = null;
async function moMic() {
  if (mic && mic.getAudioTracks()[0]?.readyState === 'live') return mic;
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('khong-mic');
  return mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
}
const tatMic = () => { mic?.getTracks().forEach(t => t.stop()); mic = null; };
const loiMic = e => e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.error === 'not-allowed') ? 'Trình duyệt đang chặn micro. Mở quyền micro cho trang này rồi thử lại.' : e && e.name === 'NotFoundError' ? 'Không thấy micro nào trên máy.' : 'Không dùng được micro ở đây. Nếu bạn mở app bằng cách bấm đúp file, hãy dùng bản trên mạng.';

/* thu tới khi bấm dừng hoặc hết giờ, trả về Blob */
async function thuAm(ms, coDung) {
  const st = await moMic(), kieu = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(k => MediaRecorder.isTypeSupported(k)), m = new MediaRecorder(st, kieu ? { mimeType: kieu } : undefined), ds = [];
  return new Promise((ok, loi) => {
    m.ondataavailable = e => e.data.size && ds.push(e.data);
    m.onstop = () => ok(new Blob(ds, { type: m.mimeType })); m.onerror = loi;
    const het = setTimeout(() => m.state === 'recording' && m.stop(), ms);
    coDung(() => { clearTimeout(het); if (m.state === 'recording') m.stop(); });
    m.start();
  });
}
let nguCanh = null;
async function giaiAm(blob) {
  nguCanh = nguCanh || new (window.AudioContext || window.webkitAudioContext)();
  const b = await nguCanh.decodeAudioData(await blob.arrayBuffer());
  return [b.getChannelData(0), b.sampleRate];
}

/* bước thử thanh ở bài p.1 */
function veThuThanh(than) {
  let t = 1;
  const bang = h('svg', { viewBox: '0 0 320 170', class: 'bang-thanh', role: 'img', 'aria-label': 'Đường cao độ' }), loi = h('p', { class: 'nhat', role: 'status' }, 'Nghe mẫu, rồi bấm micro và đọc “ma” đúng thanh này.');
  const ve = duong => {
    bang.replaceChildren(...[34, 68, 102, 136].map(y => h('line', { x1: 0, x2: 320, y1: y, y2: y, class: 'bang-ke' })), h('path', { class: `bang-mau t${t}`, d: muot(DUONG[t], 320, 170, 24) }));
    if (duong) {
      const lo = Math.min(...duong), hi = Math.max(...duong), giua = (lo + hi) / 2, cao = Math.max(9, hi - lo);
      bang.append(h('polyline', { class: 'bang-ban', points: duong.map((v, i) => `${(24 + 272 * i / (duong.length - 1)).toFixed(1)},${(85 - (v - giua) / cao * 122).toFixed(1)}`).join(' ') }));
    }
  };
  const chon = h('div', { class: 'chon-thanh', role: 'group', 'aria-label': 'Chọn thanh' }, [1, 2, 3, 4].map(i => h('button', { type: 'button', class: 'nut-bat', 'aria-pressed': i === 1, onclick: ev => { t = i; chon.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === ev.currentTarget)); ve(); Loa.phat('s-ma' + t, 'am'); } }, pyEl(datThanh('ma', i), 'vua'))));
  const nut = h('button', { type: 'button', class: 'nut-mic', 'aria-label': 'Thu giọng của tôi', onclick: async () => {
    Loa.dung(); nut.disabled = true; nut.classList.add('thu'); loi.textContent = 'Đọc đi…';
    try {
      const [x, sr] = await giaiAm(await thuAm(1700, () => {})), d = duongGiong(doCaoDo(x, sr));
      if (!d) loi.textContent = 'Chưa nghe rõ giọng. Đọc to và kéo dài hơn một chút.';
      else { ve(d); const g = doanThanh(d); loi.textContent = g === t ? `Khớp dáng thanh ${t}. Thử thanh khác nhé.` : khopThanh(g, t) ? 'Giọng đã hạ xuống, được rồi. Bắt đầu thấp hơn nữa để khỏi lẫn với thanh 4.' : `Đường của bạn giống thanh ${g} hơn. ${{ 1: 'Giữ giọng cao và ngang đều.', 2: 'Bắt đầu vừa phải rồi kéo lên.', 3: 'Hạ giọng thật trầm rồi mới nhấc nhẹ.', 4: 'Bắt đầu thật cao rồi thả xuống dứt khoát.' }[t]}`; }
    } catch (e) { loi.textContent = loiMic(e); }
    nut.disabled = false; nut.classList.remove('thu');
  } }, hinh('mic'));
  ve();
  than.append(deBai('Thử giọng của bạn'), chon, bang, h('div', { class: 'loa-to doi' }, nutLoa(() => Loa.phat('s-ma' + t, 'am'), 'Nghe mẫu', 'to'), nut), loi, h('p', { class: 'nhat nho' }, 'Đường đậm là mẫu, đường mảnh là giọng bạn. Giọng được phân tích ngay trên máy, không gửi đi đâu. Bước này không bắt buộc.'));
  CH.don = tatMic;
}

/* ---------- nói theo ---------- */
const NhanGiong = window.SpeechRecognition || window.webkitSpeechRecognition;
const AM_CHU = new Map();   // chữ -> phiên âm, gom từ mọi từ trong bài
for (const w of [...D.tu, ...SO_TU.values()]) { const s = w.p.split(' ').filter(x => x !== '+'); if (s.length === w.z.length) [...w.z].forEach((c, i) => { if (!AM_CHU.has(c)) AM_CHU.set(c, s[i]); }); }
/* so từng tiếng: đúng chữ hoặc cùng âm cùng thanh = 2, cùng âm khác thanh = 1, khác = 0 */
function soLoi(c, nghe) {
  const mau = c.filter(t => typeof t !== 'string').flatMap(([z, p]) => { const s = p.split(' ').filter(x => x !== '+'); return s.length === z.length ? [...z].map((x, i) => [x, s[i]]) : s.map((x, i) => [z[i], x]); });
  const n = [...nghe.replace(/[^\u4e00-\u9fff]/g, '')], giong = (a, b) => { if (a[0] === b) return 2; const p = AM_CHU.get(b); return !p || boThanh(p) !== boThanh(a[1]) ? 0 : thanh(p) === thanh(a[1]) || thanh(a[1]) === 5 ? 2 : 1; };
  const Q = Array.from({ length: mau.length + 1 }, () => new Array(n.length + 1).fill(0));
  for (let i = 1; i <= mau.length; i++) for (let j = 1; j <= n.length; j++) Q[i][j] = Math.max(Q[i - 1][j], Q[i][j - 1], Q[i - 1][j - 1] + giong(mau[i - 1], n[j - 1]));
  const ra = new Array(mau.length).fill(0);
  for (let i = mau.length, j = n.length; i && j;) { const g = giong(mau[i - 1], n[j - 1]); if (g && Q[i][j] === Q[i - 1][j - 1] + g) { ra[i - 1] = g; i--; j--; } else if (Q[i - 1][j] >= Q[i][j - 1]) i--; else j--; }
  return mau.map((m, i) => [...m, ra[i]]);
}
function veNoi(b, than, chan) {
  const doc = c => Loa.phat(b.ma, b.g, chuCau(b.c), c), kq = h('div', { class: 'noi-kq', role: 'status' }), nut = h('button', { type: 'button', class: 'nut-mic to', 'aria-label': 'Bấm để nói' }, hinh('mic'));
  let dung = null, huy = false, thuNhan = !!NhanGiong && location.protocol !== 'file:';
  const loi = chu => kq.replaceChildren(h('p', { class: 'nhat' }, chu));
  const xong = () => { nut.disabled = false; nut.classList.remove('thu'); dung = null; if (!huy) chan.replaceChildren(nutTiep('Tiếp tục')); };
  function nhan() {
    const r = new NhanGiong(); let co = false;
    r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 3;
    r.onresult = e => {
      co = true; if (huy) return;
      const ds = [...e.results[0]].map(a => soLoi(b.c, a.transcript)), diem = d => d.reduce((s, x) => s + x[2], 0), tot = ds.sort((x, y) => diem(y) - diem(x))[0], ti = Math.round(50 * diem(tot) / tot.length);
      kq.replaceChildren(h('div', { class: 'noi-chu' }, tot.map(([z, p, g]) => h('span', { class: 'noi-am g' + g }, pyEl(p, 'be'), chuHan(z)))),
        h('p', null, tot.every(x => x[2] === 2) ? 'Rất rõ, người Trung Quốc nghe hiểu ngay.' : ti >= 85 ? 'Gần như trọn câu. Tiếng màu cam đúng âm nhưng lệch thanh, tiếng màu đỏ máy chưa nghe ra.' : ti >= 55 ? 'Nghe được phần lớn. Nghe lại mẫu ở tiếng màu cam và đỏ.' : 'Máy chưa nghe ra câu này. Nghe chậm rồi thử lại.'),
        h('p', { class: 'nhat nho' }, 'Máy nghe được: ', chuHan(e.results[0][0].transcript)));
    };
    r.onerror = e => { co = true; if (e.error === 'network' || e.error === 'service-not-allowed' || e.error === 'language-not-supported') { thuNhan = false; loi('Trình duyệt này không chấm giọng được. Bấm micro lần nữa để thu và so với mẫu.'); } else if (e.error === 'no-speech') loi('Chưa nghe thấy tiếng. Bấm micro rồi nói ngay.'); else if (e.error !== 'aborted') loi(loiMic(e)); };
    r.onend = () => { if (!co) loi('Chưa nghe rõ, thử lại nhé.'); xong(); };
    dung = () => r.stop(); r.start();
  }
  async function thu() {
    loi('Đang mở micro…'); nut.disabled = true;
    const bl = await thuAm(9000, d => { dung = d; nut.disabled = false; loi('Đang thu… bấm lần nữa khi nói xong.'); }), u = URL.createObjectURL(bl), may = new Audio(u);
    if (huy) return;
    kq.replaceChildren(h('p', null, 'Nghe mẫu rồi nghe giọng bạn, tự so chỗ nào khác.'), h('div', { class: 'so-sanh' }, h('button', { type: 'button', class: 'nghe-lai', onclick: () => doc(false) }, hinh('loa'), 'Mẫu'), h('button', { type: 'button', class: 'nghe-lai', onclick: () => { Loa.dung(); may.currentTime = 0; may.play(); } }, hinh('loa'), 'Giọng tôi')));
    xong();
  }
  nut.onclick = async () => {
    CH.nghi = Date.now();
    if (dung) { dung(); return; }
    Loa.dung(); nut.classList.add('thu'); loi('Đang nghe… bấm lần nữa khi nói xong.');
    try { if (thuNhan) nhan(); else await thu(); } catch (e) { loi(loiMic(e)); xong(); }
  };
  than.append(deBai('Nghe rồi nói theo'), h('div', { class: 'de-cau' }, cauEl(b.c, { nghia: true })), h('p', { class: 'nhat' }, b.v), dongBoi(b.c), loaTo(doc), h('div', { class: 'noi-mic' }, nut), kq,
    thuNhan ? h('p', { class: 'nhat nho' }, 'Để chấm phát âm, trình duyệt gửi đoạn ghi âm tới dịch vụ nhận giọng nói của Google hoặc Apple.') : null);
  chan.append(h('button', { type: 'button', class: 'nut-phu', onclick: buocKe }, 'Bỏ qua'));
  CH.don = () => { huy = true; dung?.(); tatMic(); };
}
