"""Tạo giọng đọc cho các câu và những từ chưa có bản thu người thật (Kokoro v1.1-zh, chạy trên máy, không cần mạng).

Cần:  pip install kokoro-onnx misaki[zh] soundfile ;  hai file kokoro-v1.1-zh.onnx và voices-v1.1-zh.bin
Chạy: python tools/doc.py <thư mục model> <thư mục ra> [phần/tổng]   ví dụ 0/6 để chia cho 6 tiến trình
Phiên âm lấy từ bài học (tools/tieng.json) nên máy đọc đúng như chữ hiện trên màn hình.
"""
import json, re, sys, unicodedata
from pathlib import Path

ZH = {"b":"ㄅ","p":"ㄆ","m":"ㄇ","f":"ㄈ","d":"ㄉ","t":"ㄊ","n":"ㄋ","l":"ㄌ","g":"ㄍ","k":"ㄎ","h":"ㄏ","j":"ㄐ","q":"ㄑ","x":"ㄒ","zh":"ㄓ","ch":"ㄔ","sh":"ㄕ","r":"ㄖ","z":"ㄗ","c":"ㄘ","s":"ㄙ","a":"ㄚ","o":"ㄛ","e":"ㄜ","ie":"ㄝ","ai":"ㄞ","ei":"ㄟ","ao":"ㄠ","ou":"ㄡ","an":"ㄢ","en":"ㄣ","ang":"ㄤ","eng":"ㄥ","er":"ㄦ","i":"ㄧ","u":"ㄨ","v":"ㄩ","ii":"ㄭ","iii":"十","ve":"月","ia":"压","ian":"言","iang":"阳","iao":"要","in":"阴","ing":"应","iong":"用","iou":"又","ong":"中","ua":"穵","uai":"外","uan":"万","uang":"王","uei":"为","uen":"文","ueng":"瓮","uo":"我","van":"元","vn":"云"}
MARKS = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}
PUNCT = {"，": ",", "、": ",", "。": ".", "！": "!", "？": "?", "：": ":", "；": ";", "“": "“", "”": "”"}
# vai -> (giọng, tốc độ)
CAST = {"phuong": ("zf_072", .92), "lan": ("zf_043", .9), "phucvu": ("zf_005", .92), "minh": ("zm_045", .92), "vuong": ("zm_025", .95), "ly": ("zm_009", .9), "bactai": ("zm_015", .92)}


def split(s):
    """nǐ -> (thanh mẫu, vận mẫu, thanh, có 儿)"""
    t, plain = 5, ""
    for c in unicodedata.normalize("NFD", s.lower()):
        if c in MARKS: t = MARKS[c]
        else: plain += c
    p = unicodedata.normalize("NFC", plain).replace("ü", "v")
    erhua = len(p) > 2 and p.endswith("r") and p != "er"
    if erhua: p = p[:-1]
    if p == "er": return "", "er", t, False
    m = re.match(r"(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(.+)$", p)
    ini, fin = m[1] or "", m[2]
    if ini in ("j", "q", "x") and fin[0] == "u": fin = "v" + fin[1:]
    if not ini:
        if fin.startswith("yu"): fin = "v" + fin[2:]
        elif fin.startswith("y"): fin = fin[1:] if fin[1] == "i" else "i" + fin[1:]
        elif fin.startswith("w"): fin = fin[1:] if fin[1] == "u" else "u" + fin[1:]
        fin = {"iou": "iou", "uei": "uei", "uen": "uen", "ve": "ve"}.get(fin, fin)
    fin = {"iu": "iou", "ui": "uei", "un": "uen"}.get(fin, fin)
    if fin == "i" and ini in ("z", "c", "s"): fin = "ii"
    if fin == "i" and ini in ("zh", "ch", "sh", "r"): fin = "iii"
    return ini, fin, t, erhua


def phonemes(sent):
    words = []
    for tok in sent:
        if isinstance(tok, str): words.append(tok); continue
        for part in tok[1].split("+"):
            words.append([list(split(s)) for s in part.split()])
    # hai thanh 3 liền nhau: tiếng trước thành thanh 2, xét từ phải sang
    nxt = None
    for w in reversed(words):
        if isinstance(w, str): nxt = None; continue
        for s in reversed(w):
            if s[2] == 3 and nxt == 3: s[2] = 2
            nxt = s[2]
    out = ""
    for i, w in enumerate(words):
        if isinstance(w, str): out += PUNCT.get(w, ""); continue
        if i and not isinstance(words[i - 1], str): out += "/"
        for ini, fin, t, er in w:
            if er and fin == "e": fin, er = "er", False      # zhèr
            out += (ZH[ini] if ini else "") + ZH[fin] + ("R" if er else "") + str(t)
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    import numpy as np, onnxruntime as ort, soundfile as sf
    from kokoro_onnx import Kokoro
    model, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    i, n = map(int, (sys.argv[3] if len(sys.argv) > 3 else "0/1").split("/"))
    clips = json.loads((Path(__file__).parent / "tieng.json").read_text("utf-8"))
    human = set(p.stem for p in Path(sys.argv[4]).glob("*.mp3")) if len(sys.argv) > 4 else set()
    todo = [(k, c) for k, c in sorted(clips.items()) if c["kind"] != "s" and k not in human]
    todo = [x for x in todo[i::n] if not (out / (x[0] + ".wav")).exists()]
    o = ort.SessionOptions(); o.intra_op_num_threads = 3
    k = Kokoro.from_session(ort.InferenceSession(str(model / "kokoro-v1.1-zh.onnx"), o, providers=["CPUExecutionProvider"]), str(model / "voices-v1.1-zh.bin"))
    for key, c in todo:
        v, sp = CAST[c["voice"]]
        ph = phonemes(c["sent"])
        if ph[-1] not in ".!?": ph += "."
        x, sr = k.create(ph, voice=v, speed=sp, is_phonemes=True)
        sf.write(str(out / (key + ".wav")), x, sr)
    print(f"phần {i}/{n}: {len(todo)} đoạn", flush=True)


if __name__ == "__main__":
    main()
