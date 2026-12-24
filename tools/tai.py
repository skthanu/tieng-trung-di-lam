"""In ra danh sách tải cho curl: hình nét chữ và âm tiết cho phần tên. Dùng một lần khi thêm chữ mới.

python tools/tai.py net <thư mục>            rồi  curl --parallel -K <thư mục>/tai.txt
python tools/tai.py ten <thư mục>
"""
import json, re, sys, unicodedata, urllib.parse
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
MARKS = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}


def data():
    return json.loads((ROOT / "js/data.js").read_text("utf-8").split("window.DATA=", 1)[1].strip().rstrip(";"))


def num(p):
    t, s = 5, ""
    for c in unicodedata.normalize("NFD", p.lower()):
        if c in MARKS: t = MARKS[c]
        else: s += c
    return unicodedata.normalize("NFC", s).replace("ü", "v") + str(t)


def names():
    return sorted({num(p) for p in re.findall(r"\S+ [\u4e00-\u9fff] ([^\s;`]+)(?=;|`)", (ROOT / "js/ten.js").read_text("utf-8"))})


if __name__ == "__main__":
    kind, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    if kind == "net": items = [(f"https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/{urllib.parse.quote(c)}.json", f"{ord(c):x}.json") for c in data()["net"]]
    else: items = [(f"https://raw.githubusercontent.com/hugolpz/audio-cmn/master/64k/syllabs/cmn-{s}.mp3", f"s-{s}.mp3") for s in names()]
    todo = [(u, f) for u, f in items if not (out / f).exists()]
    (out / "tai.txt").write_text("".join(f'url = "{u}"\noutput = "{(out / f).as_posix()}"\n' for u, f in todo), "utf-8")
    print(len(items), "mục, cần tải", len(todo))
