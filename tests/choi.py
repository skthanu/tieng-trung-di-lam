"""Tự chơi trọn các bài học như người dùng, cố ý trả lời sai một số câu.

python tests/choi.py [chromium|webkit] [chặng ...]     ví dụ: python tests/choi.py webkit 0 1     (p = luyện phát âm)
Báo lỗi nếu: có lỗi JavaScript, kẹt ở một bước, thiếu tiếng, tràn ngang, nút bị che, bài không lưu,
hoặc đáp án có từ người học chưa gặp.
"""
import json, sys, time
from chung import *

# chọn đáp án ngay trong trang, dựa vào dữ liệu của bước đang hiện
LAM = r"""
async (sai) => {
  const c = CH, b = c.B[c.i], q = s => c.goc.querySelector(s), qa = s => [...c.goc.querySelectorAll(s)], cho = ms => new Promise(k => setTimeout(k, ms));
  if (c.i >= c.B.length) return { het: true, tieu: q('.ket h1')?.textContent, soTu: qa('.ket-chu').length };
  const ra = { k: b.k, i: c.i, n: c.B.length, loi: [] }, than = q('.choi-than');
  if (than.scrollWidth > than.clientWidth + 1) ra.loi.push('tràn ngang ' + than.scrollWidth + '>' + than.clientWidth);
  for (const e of qa('.choi-than button, .choi-chan button')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) ra.loi.push('nút ngoài màn: ' + e.textContent.slice(0, 20)); if (r.width && r.height < 40) ra.loi.push('nút thấp ' + Math.round(r.height) + ': ' + e.className + ' ' + e.textContent.slice(0, 20)); }
  const chon = q('.ds-chon');
  if (chon) {
    const nut = qa('.chon'), chu = nut.map(n => n.textContent);
    if (new Set(chu).size !== chu.length) ra.loi.push('lựa chọn trùng: ' + chu.join(' | '));
    if (nut.length < 2) ra.loi.push('ít lựa chọn');
    if (c.bai && b.biet) { const la = NH.filter(w => !(b.biet.includes(w.i) || BAI.get(w.l).stt < c.bai.stt)); if (la.length) ra.loi.push('đáp án có từ chưa học: ' + la.map(w => w.z)); }
    // thử sai: bấm một nút rồi xem app tô nút nào đúng
    nut[sai ? 1 : 0].click();
    if (qa('.la-dung').length !== 1) ra.loi.push('số đáp án đúng: ' + qa('.la-dung').length);
  } else if (b.k === 'xep') {
    const t = tachCau(b.c).map(x => x[0]); if (sai) t.reverse();
    if (!q('.choi-chan .nut-chinh').disabled) ra.loi.push('kiểm tra bật sớm');
    for (const x of t) { const m = qa('.xep-kho .manh').find(m => m.chu === x); if (!m) { ra.loi.push('thiếu mảnh ' + x); break; } m.click(); }
    q('.choi-chan .nut-chinh').click();
    if (!sai && !q('.choi-chan.dung')) ra.loi.push('xếp đúng mà chấm sai: ' + t.join(' '));
  } else if (b.k === 'noicap') {
    for (const w of b.tu) { qa('.noi-cap > div:first-child .cap').find(n => (n.querySelector('.han') || n).textContent === w.z && !n.disabled).click(); qa('.noi-cap > div:last-child .cap').find(n => n.textContent === w.v && !n.disabled).click(); }
  } else if (b.k === 'go') {
    const o = q('.go-o'); o.value = goPy(b.w.p); o.dispatchEvent(new Event('input'));
    const n = qa('.go-chu').find(n => n.querySelector('.han').textContent === b.w.z);
    if (!n) ra.loi.push('gõ ' + o.value + ' không thấy ' + b.w.z); else n.click();
  } else if (b.k === 'viet') { await cho(700); if (!q('.cho-viet svg path')) ra.loi.push('không vẽ được chữ ' + b.b.k); }
  await cho(20);
  const t = q('.choi-chan .nut-chinh:not(:disabled)') || q('.choi-chan .nut-phu');
  if (!t) { ra.loi.push('kẹt, không có nút tiếp'); ra.ket = true; return ra; }
  const r = t.getBoundingClientRect(), tren = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  if (!t.contains(tren)) ra.loi.push('nút tiếp bị che bởi ' + (tren?.className || tren));
  const cu = c.i; t.click(); if (CH && CH.i === cu) ra.loi.push('bấm tiếp mà không đi');
  return ra;
}
"""
NGHE = "window.NH=[];{const o=nhieu;nhieu=(...a)=>(NH=o(...a));}0"      # nghe lén các từ gây nhiễu app chọn
may = next((a for a in sys.argv[1:] if a in ("chromium", "webkit")), "chromium")
chang = [a for a in sys.argv[1:] if a.isdigit() or a == "p"] or list("p0123456")
hong = 0
with trang(may, 360, 640, DA_BAT) as t:
    t.goto(t.goc); bai = t.evaluate("[...D.bai,...D.am].map(b=>b.id)"); t.evaluate(NGHE)
    for id in [b for b in bai if b[0] in chang]:
        t.goto(t.goc + "#bai/" + id); t.wait_for_selector(".choi"); buoc, loi, kieu, t0 = 0, [], {}, time.time()
        t.evaluate("clearInterval(CH.dem)")
        while True:
            r = t.evaluate(LAM, buoc % 5 == 3)
            if r.get("het"): break
            kieu[r["k"]] = kieu.get(r["k"], 0) + 1; loi += [f"bước {r['i']} {r['k']}: {x}" for x in r["loi"]]; buoc += 1
            if r.get("ket") or buoc > 160: loi.append("không tới được cuối bài"); break
        luu = json.loads(t.evaluate("localStorage.getItem('tieng-trung-di-lam')"))
        if id not in luu["xong"]: loi.append("bài không lưu là đã xong")
        loi += t.loi; t.loi.clear(); hong += len(loi)
        print(("OK  " if not loi else "HỎNG"), id, buoc, "bước", f"{time.time() - t0:.0f}s", kieu if id.endswith(".1") else "", *["\n     " + x for x in dict.fromkeys(loi)], flush=True)
print("Tổng lỗi:", hong); sys.exit(bool(hong))
