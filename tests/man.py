"""Thử các màn ngoài bài học. Chạy riêng từng phần để song song được:
python tests/man.py on|vai|so|cai|mang|tep [chromium|webkit]
on: ôn tập, kiểm tra chặng, danh sách nghe · vai: 10 tình huống · so: sổ tay, tra từ · cai: cài đặt, sao lưu
mang: mất mạng (service worker) · tep: mở thẳng index.html bằng file://
"""
import json, os, sys, tempfile
from chung import *
phan = sys.argv[1]; may = "webkit" if "webkit" in sys.argv else "chromium"; hong = 0
KHO = "tieng-trung-di-lam"


def kiem(ten, dk, them=""):
    global hong; hong += not dk; print("OK  " if dk else "HỎNG", ten, "" if dk else str(them)[:600], flush=True)


# giả một người đã học tới hết chặng 4, có từ đến hạn
GIA = r"""() => { const n = ngaySo(); D.bai.filter(b => +b.id[0] <= 4).forEach((b, i) => { S.xong[b.id] = { d: n - 3, t: 300, k: 1 }; b.w.forEach((w, j) => { themThe(w, 1); S.the[w].n = 1 + (i + j) % 6; S.the[w].d = n - (j % 3); S.the[w].s = j % 4; }); }); luu(); }"""
TRAN = "() => { const r = []; if (document.documentElement.scrollWidth > innerWidth + 1) r.push('tràn ngang ' + document.documentElement.scrollWidth); document.querySelectorAll('main button, main a').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.right > innerWidth + 1 || b.left < -1)) r.push('ngoài màn ' + e.textContent.slice(0, 20)); }); return r; }"
# trả lời một bước ôn/kiểm tra; dung=false thì cố ý sai
DAP = r"""async (dung) => { const c = CH, q = s => c.goc.querySelector(s), qa = s => [...c.goc.querySelectorAll(s)], cho = ms => new Promise(k => setTimeout(k, ms));
  if (c.i >= c.B.length) return { het: true, chu: q('.ket')?.innerText || '' };
  const b = c.B[c.i], n = c.B.length, ra = { k: b.k, i: c.i, n };
  if (q('.ds-chon')) { const nut = qa('.chon'); if (new Set(nut.map(x => x.textContent)).size !== nut.length) ra.loi = 'trùng: ' + nut.map(x => x.textContent).join('|');
    const d = nut[DS.findIndex(x => x.dung)]; (dung ? d : nut.find(x => x !== d)).click(); ra.diem = qa('.la-dung').length === 1 && !!q('.la-sai') === !dung; }
  else if (b.k === 'xep') { const t = tachCau(b.c).map(x => x[0]); if (!dung) t.reverse(); for (const x of t) qa('.xep-kho .manh').find(m => m.chu === x).click(); q('.choi-chan .nut-chinh').click(); }
  else if (b.k === 'go') { const o = q('.go-o'); o.value = goPy(b.w.p); o.dispatchEvent(new Event('input')); qa('.go-chu').find(x => x.querySelector('.han').textContent === b.w.z).click(); }
  else if (b.k === 'noicap') for (const w of b.tu) { qa('.noi-cap > div:first-child .cap').find(x => (x.querySelector('.han') || x).textContent === w.z && !x.disabled).click(); qa('.noi-cap > div:last-child .cap').find(x => x.textContent === w.v && !x.disabled).click(); }
  await cho(20); const t = q('.choi-chan .nut-chinh:not(:disabled)') || q('.choi-chan .nut-phu'); if (!t) { ra.ket = true; return ra; } t.click(); return ra; }"""
# nghe lén danh sách lựa chọn app vừa vẽ để biết nút nào đúng
DUNG = "if (!window.DA_NGHE) { DA_NGHE = 1; const o = luaChon; luaChon = (b, t, ds, x) => { DS = ds; return o(b, t, ds, x); }; veBuoc(); } 0"


def lam(t, dung=lambda i: True, gioi=200):
    buoc, kieu, loi = 0, {}, []
    while buoc < gioi:
        r = t.evaluate(DAP, dung(buoc))
        if r.get("het"): return buoc, kieu, loi, r["chu"]
        kieu[r["k"]] = kieu.get(r["k"], 0) + 1; buoc += 1
        if r.get("loi"): loi.append(r["loi"])
        if r.get("ket"): loi.append(f"kẹt ở {r}"); break
    return buoc, kieu, loi, ""


if phan == "on":
    with trang(may, 360, 640, DA_BAT) as t:
        t.goto(t.goc + "#on"); kiem("ôn: màn trống khi chưa học", "Chưa có từ nào" in t.inner_text("#man"))
        t.evaluate("location.replace('#on/lam')"); t.wait_for_timeout(200); kiem("ôn: chưa có từ thì không mở bài ôn", not t.query_selector(".choi"), t.url)
        t.evaluate(GIA); t.evaluate("mo()"); t.wait_for_timeout(100)
        han = t.evaluate("denHan().length"); kiem("ôn: đếm từ đến hạn", str(han) in t.inner_text(".on-so"), t.inner_text(".on-so")); kiem("ôn: không tràn", not t.evaluate(TRAN), t.evaluate(TRAN))
        truoc = t.evaluate("structuredClone(S.the)"); ds = t.evaluate("denHan().slice(0,20)")
        t.click("text=Ôn 20 từ đầu"); t.wait_for_selector(".choi"); t.evaluate(DUNG); t.evaluate("clearInterval(CH.dem)")
        b, k, loi, ket = lam(t); sau = t.evaluate("structuredClone(S.the)"); n = t.evaluate("ngaySo()")
        kiem(f"ôn: làm hết {b} bước {k}", ket and not loi, loi)
        nang = sum(sau[str(i)]["d"] > n for i in ds); kiem("ôn: từ ôn đúng được dời sang ngày sau", nang >= len(ds) - 2, f"{nang}/{len(ds)} " + str([(truoc[str(i)], sau[str(i)]) for i in ds][:4]))
        kiem("ôn: hạn giảm", t.evaluate("denHan().length") <= han - nang, t.evaluate("denHan().length"))
        t.evaluate("location.hash='#on/them'"); t.wait_for_selector(".choi"); t.evaluate(DUNG); cu = t.evaluate("structuredClone(S.the)"); b, k, loi, ket = lam(t); kiem(f"ôn thêm: {b} bước", ket and not loi, loi)
        for sai in (0, 1):   # đủ mọi mức nhớ, mỗi mức một kiểu hỏi
            t.evaluate("()=>{dongChoi();const ds=Object.keys(S.the).map(Number).slice(100,156);ds.forEach((i,j)=>{S.the[i].n=1+j%7;S.the[i].d=ngaySo()});choiOn(ds);clearInterval(CH.dem)}"); t.evaluate(DUNG); b, k, loi, ket = lam(t, lambda i: not (sai and i % 6 == 0)); kiem(f"ôn đủ mức nhớ, {'có sai' if sai else 'đúng hết'}: {b} bước {k}", ket and not loi and len(k) >= 5 and ("Nhớ hết" in ket) == (not sai), f"{loi} {ket[:200]}")
        t.evaluate("location.hash='#hoc'"); t.wait_for_timeout(150); kiem("ôn: dấu hôm nay ở thẻ tuần", t.query_selector(".cong-ngay.nay .dau") is not None)
        # kiểm tra chặng: đúng hết thì qua, sai nhiều thì không
        t.evaluate("location.hash='#kiem/5'"); t.wait_for_selector(".choi"); t.evaluate(DUNG); b, k, loi, ket = lam(t, lambda i: i % 2 == 0)
        xong = t.evaluate("D.bai.filter(b=>b.id[0]==='5'&&S.xong[b.id]).length"); kiem(f"kiểm tra: sai một nửa không qua ({b} câu)", ket and not loi and xong == 0 and "Bỏ qua" not in ket, f"{xong} {loi} {ket}")
        t.evaluate("location.hash='#hoc'"); t.wait_for_timeout(150); t.evaluate("location.hash='#kiem/5'"); t.wait_for_selector(".choi"); t.evaluate(DUNG); b, k, loi, ket = lam(t)
        t.click("text=Bỏ qua chặng này"); t.wait_for_timeout(200); xong = t.evaluate("D.bai.filter(b=>b.id[0]==='5'&&S.xong[b.id]).length"); kiem("kiểm tra: đúng hết thì qua cả chặng", ket and not loi and xong == 8, f"{xong} {loi} {ket}")
        t.evaluate("location.hash='#nghe'"); t.wait_for_timeout(200); so = t.evaluate("document.querySelectorAll('.nghe-ds details').length"); kiem(f"nghe: {so} đoạn", so == 51, so)
        t.evaluate("window.DEM=[];Loa.phat=async(k,g)=>{DEM.push([k,g]);return true};0"); t.click(".trang > .nut-chinh"); t.wait_for_timeout(5200); r = t.evaluate("[DEM.length,new Set(DEM.map(x=>x[1])).size,document.querySelectorAll('.dang-noi').length,document.querySelectorAll('.nghe-ds details[open]').length]"); kiem("nghe: phát nối tiếp sang bài sau", r[0] >= 8 and r[1] >= 2 and r[2] == 1 and r[3] == 1, r)
        t.click(".trang > .nut-chinh"); a = t.evaluate("DEM.length"); t.wait_for_timeout(1200); kiem("nghe: bấm Dừng thì dừng", t.evaluate("DEM.length") <= a + 1 and "Phát tất cả" in t.inner_text(".trang > .nut-chinh"))
        t.click(".trang > .nut-chinh"); t.wait_for_timeout(300); t.evaluate("location.hash='#hoc'"); t.wait_for_timeout(300); a = t.evaluate("DEM.length"); t.wait_for_timeout(1200); kiem("nghe: rời màn thì ngừng", t.evaluate("DEM.length") == a)
        kiem("không lỗi JavaScript", not t.loi, t.loi)
elif phan == "vai":
    with trang(may, 360, 640, DA_BAT) as t:
        t.goto(t.goc + "#vai"); kiem("tình huống: đủ 10", len(t.query_selector_all(".thu")) == 10); kiem("tình huống: không tràn", not t.evaluate(TRAN), t.evaluate(TRAN))
        t.evaluate("window.HU=[];Loa.phat=async(k,g)=>{const o=await Loa.lay?.(k,g);HU.push([k,g]);return true};window.setTimeout=(o=>(f,m,...a)=>o(f,Math.min(m||0,30),...a))(setTimeout);0")
        for n, v in enumerate(t.evaluate("D.vai.map(v=>v.id)")):
            t.evaluate("v=>{location.hash='#vai/'+v}", v); t.wait_for_selector(".chat-than .loi"); loi = []; sai = n % 2 == 1
            for luot in range(12):
                t.wait_for_selector(".dap, .chat-ket"); t.wait_for_timeout(60)
                if t.query_selector(".chat-ket"): break
                r = t.evaluate("""sai => { const v = D.vai.find(x => location.hash.endsWith('/' + x.id)), l = v.l[document.querySelectorAll('.chat-ghi.tot').length], nut = [...document.querySelectorAll('.dap')], loi = [];
                    if (nut.length !== l.o.length) loi.push('số lựa chọn ' + nut.length); const chu = o => cauEl(o[1]).textContent, d = l.o.find(o => o[0]);
                    if (l.o.filter(o => o[0]).length !== 1) loi.push('số câu đúng');
                    if (sai) { const o = l.o.find(o => !o[0]), b = nut.find(x => x.textContent === chu(o)); b.click(); if (!b.disabled || !b.textContent.includes(o[3])) loi.push('sai mà không giải thích'); }
                    const r = nut.map(x => x.getBoundingClientRect()); if (r.some(x => x.right > innerWidth + 1)) loi.push('tràn'); nut.find(x => x.textContent === chu(d)).click(); return loi; }""", sai and luot == 1)
                loi += r
            ket = t.inner_text(".chat-ket") if t.query_selector(".chat-ket") else ""
            luot_dung = t.evaluate("v=>S.vai[v]", v); tong = t.evaluate("v=>D.vai.find(x=>x.id===v).l.length", v)
            kiem(f"tình huống {v}: {luot_dung}/{tong}", ket and not loi and luot_dung == tong - (1 if sai else 0) and f"/{tong}" in ket, f"{loi} {ket}")
        kiem("không lỗi JavaScript", not t.loi, t.loi)
elif phan == "so":
    with trang(may, 360, 640, DA_BAT) as t:
        t.goto(t.goc + "#so")
        for m in t.evaluate("MUC_SO.map(x=>x[0])"):
            t.evaluate("m=>{location.hash='#so/'+m}", m); t.wait_for_timeout(200); t.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); t.wait_for_timeout(100)
            chu = t.inner_text("#man"); x = t.evaluate(TRAN); kiem(f"sổ tay {m}: {len(chu)} chữ", len(chu) > (20 if m == "ten" else 60) and not x and "undefined" not in chu and "null" not in chu, x)
        t.evaluate("location.hash='#so/tu'"); t.wait_for_selector(".o-tim")
        for go, can in [("họp", "开会"), ("hop dong", "合同"), ("kaihui", "开会"), ("kāi huì", "开会"), ("开会", "开会"), ("nv", "女儿"), ("mi bo", "牛肉面"), ("cam on", "谢谢"), ("lương", "工资"), ("luong", "工资"), ("nghi phep", "请假"), ("bao gia", "报价"), ("mua", "买"), ("an", "吃"), ("may in", "打印机")]:
            t.fill(".o-tim", go); t.wait_for_timeout(50); ds = t.evaluate("[...document.querySelectorAll('.hang-tu .han')].map(e=>e.textContent)"); kiem(f"tra “{go}” ra {ds[:3]}", (can in ds[:6]) if can else len(ds) > 0, ds[:8])
        t.fill(".o-tim", "zzzq"); t.wait_for_timeout(50); kiem("tra không có thì nói rõ", "Không có" in t.inner_text("#man"))
        t.fill(".o-tim", "<img src=x onerror=alert(1)>"); t.wait_for_timeout(50); kiem("ô tìm không chạy mã lạ", t.query_selector("#man img") is None)
        t.fill(".o-tim", "公司"); t.click(".hang-tu"); t.wait_for_selector("dialog[open]"); t.wait_for_timeout(700); d = t.inner_text("dialog[open]"); kiem("mở từ: có nghĩa, câu mẫu, nét chữ", "công ty" in d and t.query_selector("dialog[open] .o-chu svg path") is not None, d)
        t.evaluate("location.hash='#so/ten'"); t.wait_for_selector(".o-tim")
        for go, can in [("Nguyễn Thị Lan", "阮氏兰"), ("Trần Văn Hùng", "陈文雄"), ("Lê Minh", "黎明"), ("Phạm Quốc Bảo", "范国")]:
            t.fill(".o-tim", go); t.wait_for_timeout(50); r = t.evaluate("tenHan(document.querySelector('.o-tim').value).map(x=>x.z||'?').join('')"); kiem(f"tên {go} → {r}", r.startswith(can) and "null" not in t.inner_text(".ten-kq"), r)
        kiem("không lỗi JavaScript", not t.loi, t.loi)
elif phan == "cai":
    with trang(may, 360, 640, None, accept_downloads=True) as t:
        def dat(s): t.evaluate("([k,v])=>{luu=()=>true;localStorage.setItem(k,v)}", [KHO, s]); t.reload(); t.wait_for_timeout(300)      # chặn app tự lưu lúc rời trang, kẻo ghi đè
        t.goto(t.goc); t.fill("#o-ten", "Nguyễn Thị Lan"); t.click("text=Biết chào hỏi và đếm số"); t.click("text=20 phút"); t.click("text=Vào học")
        kiem("lần đầu: biết chào hỏi thì sang bài 1.1", t.evaluate("baiKe().id") == "1.1" and t.evaluate("S.phut") == 20 and "兰" in t.inner_text(".chao"), t.inner_text(".chao"))
        t.evaluate(GIA); t.evaluate("location.hash='#cai'"); t.wait_for_selector(".cai"); kiem("cài đặt: không tràn", not t.evaluate(TRAN), t.evaluate(TRAN))
        t.click("text=Tối"); kiem("nền tối", t.evaluate("document.documentElement.dataset.nen") == "toi"); t.click("text=Ẩn"); t.click("text=30 phút")
        with t.expect_download() as x: t.click("button:text-is('Lưu ra file')")
        f = os.path.join(tempfile.mkdtemp(), "sao-luu.json"); x.value.save_as(f); truoc = json.loads(t.evaluate(f"localStorage.getItem('{KHO}')"))
        t.on("dialog", lambda d: d.accept()); t.click("button:text-is('Xóa tiến độ')"); t.wait_for_timeout(200); kiem("xóa tiến độ thì về màn chào", t.query_selector("#o-ten") is not None and t.evaluate("Object.keys(S.the).length") == 0)
        t.click("text=Vào học"); t.evaluate("location.hash='#cai'"); t.wait_for_selector(".cai")
        t.set_input_files("#tep", files=[{"name": "x.json", "mimeType": "application/json", "buffer": b'{"app":"khac","s":{}}'}]); t.wait_for_timeout(200); kiem("file lạ thì từ chối", t.evaluate("Object.keys(S.the).length") == 0 and "không phải bản sao lưu" in t.inner_text("body"))
        t.set_input_files("#tep", f); t.wait_for_timeout(400); sau = json.loads(t.evaluate(f"localStorage.getItem('{KHO}')")); khac = [k for k in truoc if truoc[k] != sau.get(k)]; kiem("khôi phục y nguyên", not khac, khac)
        t.reload(); t.wait_for_timeout(300); kiem("tải lại trang vẫn còn", t.evaluate("Object.keys(S.the).length") > 200 and t.evaluate("document.documentElement.dataset.nen") == "toi")
        dat("{hỏng"); kiem("dữ liệu hỏng thì vẫn mở được app", len(t.inner_text("#man")) > 50, t.loi); t.loi[:] = [x for x in t.loi if "JSON" not in x]
        # người đã học bản đầu (6 bài phát âm mang số 0.1 tới 0.6, thứ tự từ khác)
        cu = {"bat": 1, "ten": "", "xong": {"0.1": {"d": 5, "t": 90}, "1.1": {"d": 6, "t": 80}}, "the": {}, "dang": {"id": "0.2", "i": 3, "hat": 1}, "cai": {"py": False}}
        cu["the"] = {str(t.evaluate("TU_CU.indexOf('吗')")): {"n": 3, "d": 9, "s": 0}, str(t.evaluate("TU.get('合同').i")): {"n": 2, "d": 8, "s": 0}}
        dat(json.dumps(cu))
        r = t.evaluate("[S.xong['p.1']?.t,S.xong['0.1']?.k,S.xong['1.1']?.t,S.the[TU.get('吗').i]?.n,S.the[TU.get('合同').i]?.n,Object.keys(S.the).length,S.dang,S.cai.py,S.cai.boi,baiKe().id]"); kiem("tiến độ bản đầu chuyển đúng", r == [90, 1, 80, 3, 2, 2, None, False, True, "1.2"], r)
        kiem("không lỗi JavaScript", not t.loi, t.loi)
elif phan == "mang":
    with trang("chromium", 390, 844, DA_BAT) as t:
        t.goto(t.goc); t.evaluate("caches.open('bibo-v1').then(c=>c.put('x',new Response('1')))"); t.wait_for_function("navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>0)"); t.wait_for_timeout(1500); t.reload(); t.wait_for_timeout(500)
        kiem("service worker điều khiển trang", t.evaluate("!!navigator.serviceWorker.controller")); kiem("giữ nguyên bộ nhớ của app khác cùng địa chỉ", t.evaluate("caches.has('bibo-v1')"))
        t.evaluate("location.hash='#cai'"); t.wait_for_selector(".cai"); t.click("text=Tải hết giọng đọc về máy"); t.wait_for_selector("text=Giờ bạn học được cả khi không có mạng", timeout=60000)
        n = t.evaluate("caches.open('ttdl-tieng-'+GOI.ban).then(c=>c.keys()).then(k=>k.length)"); kiem(f"tải hết {n} gói", n == t.evaluate("GOI.ds.length"), n)
        t.context.set_offline(True); t.goto(t.goc + "#hoc"); t.reload(); t.wait_for_timeout(600); kiem("mất mạng: mở được app", t.query_selector(".bai-hang img") is not None and t.evaluate("document.querySelector('.bai-hang img').naturalWidth") > 0)
        r = t.evaluate("(async()=>{const r=[];for(const b of ['0.1','3.4','6.8']){const l=BAI.get(b).d;const k=l?l.l[0][3]:'s-ma1',g=l?'bai'+b:'am';r.push(await Loa.phat(k,g,'')!==false)}return r})()"); kiem("mất mạng: có tiếng", all(r), r)
        t.evaluate("location.hash='#viet/3.4'"); t.wait_for_selector(".choi"); t.wait_for_timeout(900); kiem("mất mạng: có nét chữ", t.query_selector(".cho-viet svg path") is not None)
        t.loi[:] = [x for x in t.loi if "ERR_INTERNET_DISCONNECTED" not in x]; kiem("không lỗi JavaScript", not t.loi, t.loi)
elif phan == "tep":
    with sync_playwright() as p:
        b = getattr(p, may).launch(args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"] if may == "chromium" else []); t = b.new_page(viewport={"width": 390, "height": 844}); loi = []; t.on("pageerror", lambda e: loi.append(str(e))); t.on("console", lambda m: m.type == "error" and loi.append(m.text))
        t.goto((ROOT / "index.html").as_uri()); t.click("text=Vào học"); t.click("text=Bắt đầu học"); t.wait_for_selector(".choi"); kiem("mở file: vào được bài đầu", True)
        r = t.evaluate("Loa.phat('s-ma1','am','')")
        if may == "webkit": print("BỎ  mở file: có tiếng (WebKit bản Windows không phát được âm thanh nào, phải thử trên iPhone)"); loi[:] = [x for x in loi if "Origin null" not in x]   # manifest không dùng được với file://, vô hại
        else: kiem("mở file: có tiếng", r is not False, r)
        t.evaluate("location.hash='#viet/0.1'"); t.wait_for_timeout(1200); kiem("mở file: có nét chữ", t.query_selector(".cho-viet svg path") is not None)
        r = t.evaluate("[...document.fonts].map(f=>f.family+' '+f.status)"); kiem("mở file: phông chữ", len(r) >= 2 and all("loaded" in x for x in r), r); kiem("không lỗi JavaScript", not loi, loi); b.close()
print(phan, may, "- tổng lỗi:", hong); sys.exit(bool(hong))
