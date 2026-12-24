"""Đóng gói tài nguyên cho app.

Cần:  pip install numpy soundfile fonttools brotli pillow ;  ffmpeg
Chạy: python tools/dong.py <phần> <thư mục nguồn>
  tieng   gói giọng đọc: audio/*.js   (nguồn có cmn/, wav/, tai/ten/)
  net     hình nét chữ:  js/net/*.js  (nguồn có tai/net/, tai/hw/)
  phong   phông chữ:     fonts/*.woff2 (nguồn có tai/font/)
  bieutuong              icons/*.png
  ban     danh sách file và số phiên bản cho chế độ không mạng: js/goi.js, sw.js
"""
import base64, concurrent.futures as cf, hashlib, json, os, re, subprocess, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).parent))
from tai import ROOT, data, names


def clean(path, kind):
    """Cắt khoảng lặng hai đầu, đưa âm lượng về cùng mức, nén mp3 một kênh."""
    import numpy as np, soundfile as sf
    x, sr = sf.read(str(path), dtype="float32", always_2d=True)
    x = x.mean(1)
    x = x - x.mean()
    win = int(sr * .01)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))
    loud = np.flatnonzero(e > e.max() * .02)
    a, b = max(0, loud[0] - int(sr * .05)), min(len(x), loud[-1] + int(sr * .12))
    x = x[a:b].copy()
    v = e[a:b]; v = v[v > e.max() * .15]
    x *= min(.12 / max(float(np.sqrt((v ** 2).mean())), 1e-4), .95 / max(float(np.abs(x).max()), 1e-4))
    f = int(sr * .012); x[:f] *= np.linspace(0, 1, f); x[-f * 3:] *= np.linspace(1, 0, f * 3)
    x = np.concatenate([np.zeros(int(sr * .04), "float32"), x])
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-ar", "24000", "-ac", "1", "-b:a", "40k" if kind != "c" else "32k", "-map_metadata", "-1", "-write_xing", "0", "-f", "mp3", "-"], input=x.astype("float32").tobytes(), capture_output=True)
    if p.returncode or not p.stdout: raise SystemExit(f"{path}: {p.stderr.decode()}")
    return base64.b64encode(p.stdout).decode(), len(x) / sr


def tieng(src):
    clips = json.loads((ROOT / "tools/tieng.json").read_text("utf-8"))
    jobs, miss = [], []
    chu = lambda c: tuple(tuple(x) for x in c["sent"] if not isinstance(x, str))
    nguoi = {chu(c): src / "cmn" / f"{k}.mp3" for k, c in clips.items() if c["kind"] == "w" and (src / "cmn" / f"{k}.mp3").exists()}
    for k, c in clips.items():
        f = next((p for p in (src / "cmn" / f"{k}.mp3", src / "wav" / f"{k}.wav") if p.exists()), None)
        if c["kind"] == "c" and c["voice"] in ("lan", "phuong") and chu(c) in nguoi: f = nguoi[chu(c)]   # câu mẫu chỉ có một từ (早！ 再见！): dùng tiếng người thật
        if f: jobs.append((c["pack"], k, f, c["kind"]))
        else: miss.append(k)
    jobs += [("ten", "s-" + s, src / "tai/ten" / f"s-{s}.mp3", "s") for s in names() if (src / "tai/ten" / f"s-{s}.mp3").exists()]
    packs, total = {}, 0
    with cf.ThreadPoolExecutor(12) as ex:
        for (pack, k, _, _), (b, d) in zip(jobs, ex.map(lambda j: clean(j[2], j[3]), jobs)):
            packs.setdefault(pack, {})[k] = b; total += d
    out = ROOT / "audio"
    for f in out.glob("*.js"):
        if f.stem not in packs: f.unlink()
    for p, x in packs.items(): (out / f"{p}.js").write_text("Object.assign(TIENG," + json.dumps(x, separators=(",", ":")) + ");\n", "utf-8", newline="\n")
    print(f"{len(jobs)} đoạn, {total / 60:.1f} phút, {len(packs)} gói, {sum(f.stat().st_size for f in out.glob('*.js')) / 1e6:.1f} MB; thiếu {len(miss)}: {miss[:10]}")


def net(src):
    d, by = data()["net"], {}
    for c, ch in d.items():
        j = json.loads((src / "tai/net" / f"{ord(c):x}.json").read_text("utf-8"))
        by.setdefault(ch, {})[c] = {k: j[k] for k in ("strokes", "medians", "radStrokes") if k in j}
    (ROOT / "js/net").mkdir(exist_ok=True)
    for ch, x in by.items(): (ROOT / f"js/net/{ch}.js").write_text("Object.assign(NET," + json.dumps(x, ensure_ascii=False, separators=(",", ":")) + ");\n", "utf-8", newline="\n")
    lic = (src / "tai/hw/LICENSE").read_text("utf-8").strip()
    (ROOT / "js/hanzi-writer.min.js").write_text("/*! Hanzi Writer 3.7.3\n" + lic.replace("*/", "") + "\n*/\n" + (src / "tai/hw/hanzi-writer.min.js").read_text("utf-8"), "utf-8", newline="\n")
    (ROOT / "js/net/ARPHICPL.TXT").write_bytes((src / "tai/hw/ARPHIC").read_bytes())
    print({k: len(v) for k, v in by.items()})


def phong(src):
    from fontTools import subset
    text = "".join((ROOT / f).read_text("utf-8") for f in ("js/data.js", "js/ten.js", "js/man.js", "js/bai.js", "js/noi.js", "index.html"))
    han = {ord(c) for c in text if ord(c) > 0x2E7F} | {ord(c) for c in "，。！？、：；…“”（）？"}
    latin = set(range(0x20, 0x7F)) | {ord(c) for c in text if ord(c) < 0x2E80} | set(range(0xC0, 0x180)) | set(range(0x1CD, 0x1DD)) | set(range(0x1EA0, 0x1EFA)) | {ord(c) for c in "“”‘’…–—₫×→ơƠưƯ"} | set(range(0x300, 0x30D)) | {0x323, 0x309, 0x31B}
    for f, u, o, extra in (("WenKaiM.ttf", han, "khai.woff2", []), ("Archivo.ttf", latin, "archivo.woff2", ["--layout-features=kern,liga,mark,mkmk,ccmp,locl,tnum"])):
        subset.main([str(src / "tai/font" / f), "--unicodes=" + ",".join(f"{x:x}" for x in sorted(u)), "--flavor=woff2", f"--output-file={ROOT / 'fonts' / o}", *extra])
    for f in ("OFL-Archivo.txt", "OFL-WenKai.txt"): (ROOT / "fonts" / f).write_bytes((src / "tai/font" / f).read_bytes())
    print({f.name: f.stat().st_size // 1024 for f in (ROOT / "fonts").glob("*.woff2")}, "KB;", len(han), "chữ")


def bieutuong(src):
    """Chữ 工 (công việc) trong ô mễ tự."""
    from PIL import Image, ImageDraw, ImageFont
    (ROOT / "icons").mkdir(exist_ok=True)
    N = 1024
    def draw(pad):
        im = Image.new("RGB", (N, N), "#0C7355"); d = ImageDraw.Draw(im); a, b = pad, N - pad
        for p in (((a, a), (b, b)), ((b, a), (a, b)), ((N // 2, a), (N // 2, b)), ((a, N // 2), (b, N // 2))):
            for i in range(0, 24, 2):
                q = lambda t: (p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t)
                d.line([q((i + .15) / 24), q((i + 1.25) / 24)], fill="#4FA68B", width=9)
        d.rectangle((a, a, b, b), outline="#7CC4AD", width=14)
        f = ImageFont.truetype(str(src / "tai/font/WenKaiM.ttf"), int((b - a) * .92)); l, t, r, bt = d.textbbox((0, 0), "工", font=f)
        d.text((N / 2 - (l + r) / 2, N / 2 - (t + bt) / 2), "工", font=f, fill="#FFFFFF", stroke_width=10, stroke_fill="#FFFFFF")
        return im
    big = draw(110)
    for s in (180, 192, 512): big.resize((s, s), Image.LANCZOS).save(ROOT / f"icons/icon-{s}.png")
    draw(210).resize((512, 512), Image.LANCZOS).save(ROOT / "icons/icon-mask.png")
    print("đã vẽ biểu tượng")


def ban(src):
    rel = lambda fs: sorted(f.relative_to(ROOT).as_posix() for f in fs)
    packs = rel(ROOT.glob("audio/*.js")) + rel(ROOT.glob("js/net/*.js")) + rel(ROOT.glob("img/*.webp"))
    h = hashlib.md5()
    for f in packs: h.update((ROOT / f).read_bytes())
    vt = h.hexdigest()[:8]
    mb = sum((ROOT / f).stat().st_size for f in packs) / 1e6
    (ROOT / "js/goi.js").write_text("// Tạo bởi tools/dong.py ban\nwindow.GOI=" + json.dumps({"ban": vt, "mb": round(mb), "ds": packs}, separators=(",", ":")) + ";\n", "utf-8", newline="\n")
    core = ["./", "index.html", "manifest.webmanifest"] + rel(ROOT.glob("css/*.css")) + rel(ROOT.glob("js/*.js")) + rel(ROOT.glob("fonts/*.woff2")) + rel(ROOT.glob("icons/*.png"))
    h = hashlib.md5()
    for f in core[1:]: h.update((ROOT / f).read_bytes())
    sw = (ROOT / "tools/sw-mau.js").read_text("utf-8").replace("__APP__", h.hexdigest()[:8]).replace("__TIENG__", vt).replace("__LOI__", json.dumps(core))
    (ROOT / "sw.js").write_text(sw, "utf-8", newline="\n")
    print(f"phiên bản {h.hexdigest()[:8]}, gói tiếng {vt}, {mb:.1f} MB")


if __name__ == "__main__":
    globals()[sys.argv[1]](Path(sys.argv[2]) if len(sys.argv) > 2 else None)
