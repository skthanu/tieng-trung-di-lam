"""Tải hình Fluent Emoji 3D (Microsoft, giấy phép MIT) ghi trong noidung/hinh.txt thành img/<tên>.webp. Chỉ tải hình còn thiếu, xoá hình không dùng nữa.

Cần:  pip install pillow
Chạy: python tools/hinh.py          Tên hình xem tại https://github.com/microsoft/fluentui-emoji/tree/main/assets
"""
import io, re, sys, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/"
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def doc():
    """-> (từ: [hình], bài: (hình, cảnh), mọi tên hình)"""
    tu, bai, ten = {}, {}, set()
    for n, l in enumerate((ROOT / "noidung/hinh.txt").read_text("utf-8").splitlines(), 1):
        if not l.strip() or l[0] == "#": continue
        if l[0] == "%": ten.add(l[1:].strip()); continue
        c = [x.strip() for x in l.lstrip("@ ").split("|")]
        ds = [x.strip() for x in c[1].split(" + ")]
        ten.update(ds)
        if l[0] == "@": bai[c[0]] = (slug(ds[0]), c[2])
        else:
            if c[0] in tu: raise SystemExit(f"hinh.txt:{n}: “{c[0]}” ghi hai lần")
            tu[c[0]] = [slug(x) for x in ds]
    return tu, bai, ten


def lay(ten):
    from PIL import Image
    ra = ROOT / "img" / f"{slug(ten)}.webp"
    if ra.exists(): return
    f = re.sub(r"[ ]", "_", ten.lower())
    q = urllib.parse.quote
    nguoi = re.match(r"(Man|Woman|Boy|Girl|Child|Person|Old|People|Busts?)\b", ten)
    thu = [f"{ten}/{'Light' if nguoi else 'Default'}/3D/{f}_3d_{'light' if nguoi else 'default'}.png", f"{ten}/3D/{f}_3d.png", f"{ten}/Default/3D/{f}_3d_default.png"]
    for u in thu:
        try:
            with urllib.request.urlopen(BASE + q(u), timeout=30) as r: im = Image.open(io.BytesIO(r.read())).convert("RGBA")
            break
        except urllib.error.HTTPError: continue
    else: return f"không có hình “{ten}”"
    im = im.crop(im.getbbox()); s = max(im.size)
    sq = Image.new("RGBA", (s, s)); sq.paste(im, ((s - im.width) // 2, s - im.height))
    sq.resize((240, 240), Image.LANCZOS).save(ra, quality=84, method=6)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ten = doc()[2]; (ROOT / "img").mkdir(exist_ok=True)
    with ThreadPoolExecutor(12) as ex: loi = [x for x in ex.map(lay, sorted(ten)) if x]
    can = {slug(t) for t in ten}
    for f in (ROOT / "img").glob("*.webp"):
        if f.stem not in can: f.unlink()
    ds = list((ROOT / "img").glob("*.webp"))
    print(len(ds), "hình,", round(sum(f.stat().st_size for f in ds) / 1e6, 1), "MB"); print("\n".join(loi))
