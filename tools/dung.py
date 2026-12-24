"""Đọc các file trong noidung/ và dựng js/data.js, đồng thời soát lỗi bài học.

Cần:  pip install pypinyin
Chạy: python tools/dung.py          dựng dữ liệu, in cảnh báo
      python tools/dung.py soat     in thêm những từ được dùng trước khi dạy
Mỗi câu tiếng Trung viết tách từ bằng dấu cách. Phiên âm lấy từ mục từ; chữ nào đọc khác thường thì ghi 一{yāo}.
"""
import hashlib, json, re, sys, unicodedata
from pathlib import Path
from pypinyin import Style, pinyin

sys.path.insert(0, str(Path(__file__).parent))
from hinh import doc as doc_hinh

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "noidung"
MARKS = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}
PUNCT = "，。！？、：；…“”（）,.!?%"
DIGITS = dict(zip("零一二三四五六七八九十百千万", "líng yī èr sān sì wǔ liù qī bā jiǔ shí bǎi qiān wàn".split()))
# Tên riêng và những từ chỉ dùng kèm, không tính là từ phải học
EXTRA = {
    "阮明": "Ruǎn Míng", "阮": "Ruǎn", "林芳": "Lín Fāng", "林": "Lín", "陈兰": "Chén Lán", "王": "Wáng", "李": "Lǐ", "总": "zǒng",
    "深圳": "Shēn zhèn", "今年": "jīn nián", "明年": "míng nián", "他们": "tā men", "正": "zhèng", "前面": "qián miàn", "吃饭": "chī fàn", "天": "tiān",
    "好人": "hǎo rén", "车": "chē", "跑": "pǎo", "踢": "tī", "唱": "chàng", "常": "cháng", "多大": "duō dà", "顺利": "shùn lì",
    "九五": "jiǔ wǔ", "折": "zhé", "打": "dǎ", "会": "huì", "到": "dào", "卖": "mài", "知道": "zhī dào", "钟": "zhōng", "开门": "kāi mén",
    "最近": "zuì jìn", "不错": "bú cuò", "久仰": "jiǔ yǎng", "关照": "guān zhào", "让": "ràng", "见笑": "jiàn xiào", "客气": "kè qi",
    "字": "zì", "读": "dú", "翻译": "fān yì", "刚": "gāng", "看到": "kàn dào", "接": "jiē", "查收": "chá shōu", "随时": "suí shí", "尽快": "jǐn kuài",
    "意见": "yì jiàn", "不同": "bù tóng", "看法": "kàn fǎ", "补充": "bǔ chōng", "话": "huà", "这么": "zhè me", "丑话": "chǒu huà", "前头": "qián tou",
    "想想": "xiǎng xiang", "包": "bāo", "身上": "shēn shang", "交给": "jiāo gěi", "试试": "shì shi", "别": "bié", "着急": "zháo jí", "加油": "jiā yóu",
    "担心": "dān xīn", "帮帮": "bāng bang", "迷路": "mí lù", "丢": "diū", "救护车": "jiù hù chē", "报警": "bào jǐng", "海鲜": "hǎi xiān", "过敏": "guò mǐn",
    "好久不见": "hǎo jiǔ bú jiàn", "不行": "bù xíng", "这": "zhè", "钟头": "zhōng tóu", "见": "jiàn", "晚": "wǎn",
}


def tone(s):
    """Thanh của một âm tiết: 1–4, 5 là thanh nhẹ."""
    for c in unicodedata.normalize("NFD", s):
        if c in MARKS:
            return MARKS[c]
    return 5


def retone(s, t):
    plain = "".join(c for c in unicodedata.normalize("NFD", s) if c not in MARKS)
    mark = {v: k for k, v in MARKS.items()}[t]
    plain = unicodedata.normalize("NFC", plain)
    return unicodedata.normalize("NFC", re.sub("([iuüaeo])", lambda m: m.group(1) + mark, plain, count=1))


def rows(name):
    for n, line in enumerate((SRC / name).read_text("utf-8").splitlines(), 1):
        if line.strip() and not line.startswith("#"):
            yield n, line


def cols(s):
    return [c.strip() for c in s.split("|")]


def syllables(han, py, where):
    s = [x for x in py.split() if x != "+"]
    size = len(han.replace("儿", "")) if han.endswith("儿") and len(s) == len(han) - 1 else len(han)
    if len(s) != size:
        raise SystemExit(f"{where}: “{han}” có {size} chữ nhưng phiên âm có {len(s)} tiếng: {py}")
    return py


class Book:
    def __init__(self):
        self.lex = dict(EXTRA)
        self.first = {k: 0 for k in EXTRA}      # từ -> thứ tự bài dạy lần đầu
        self.words, self.lessons, self.chapters, self.warn, self.early = [], [], [], [], []
        self.order = 0

    def add_word(self, c, where, lesson=None):
        han, py = c[0], syllables(c[0], c[1], where)
        w = {"z": han, "p": py, "h": c[2] if len(c) > 2 else "", "v": c[3] if len(c) > 3 else ""}
        if lesson and any(x["z"] == han for x in self.words):
            self.warn.append(f"{where}: “{han}” đã dạy ở bài khác")
        self.lex.setdefault(han, py)
        if lesson:
            self.lex[han] = py
            self.first[han] = self.order
        return w

    # --- tách câu ---
    def digits(self, tok):
        out = []
        for i, ch in enumerate(tok):
            s = DIGITS[ch]
            if ch == "一" and i + 1 < len(tok) and tok[i + 1] in "百千万":
                s = {"百": "yì", "千": "yì", "万": "yí"}[tok[i + 1]]
            out.append(s)
        return " ".join(out)

    def lookup(self, tok, where):
        if tok in self.lex:
            return self.lex[tok]
        if all(c in DIGITS for c in tok):
            return self.digits(tok)
        m = re.fullmatch(r"([零一二三四五六七八九十]+)(月|号|年)", tok)
        if m:
            return self.digits(m[1]) + " " + {"月": "yuè", "号": "hào", "年": "nián"}[m[2]]
        m = re.fullmatch(r"星期([一二三四五六天])", tok)
        if m:
            return "xīng qī " + {**DIGITS, "天": "tiān"}[m[1]]
        # ghép từ những từ đã biết, dài nhất trước
        parts, i = [], 0
        while i < len(tok):
            for j in range(len(tok), i, -1):
                if tok[i:j] in self.lex:
                    parts.append(self.lex[tok[i:j]]); i = j; break
            else:
                break
        if i == len(tok):
            return " ".join(parts)
        guess = " ".join(x[0] for x in pinyin(tok, style=Style.TONE))
        self.warn.append(f"{where}: chưa có phiên âm cho “{tok}”, đoán là {guess}")
        return guess

    def sentence(self, text, where, check=True):
        toks = []
        text = re.sub(r"^(.+)！\{(.+)\}$", r"\1{\2}！", text)
        for m in re.finditer(rf"([^\s{PUNCT}{{}}]+)(?:\{{([^}}]+)\}})?|([{PUNCT}])", text):
            if m[3]:
                toks.append(m[3]); continue
            toks.append([m[1], m[2] or self.lookup(m[1], where), bool(m[2])])
            if check:
                self.check(m[1], where)
        # 一, 不 đổi thanh theo tiếng đứng sau; lượng từ 个 đọc nhẹ
        for i, t in enumerate(toks):
            if isinstance(t, str) or t[2]:
                continue
            nxt = toks[i + 1] if i + 1 < len(toks) and not isinstance(toks[i + 1], str) else None
            prv = toks[i - 1] if i and not isinstance(toks[i - 1], str) else None
            if t[0] in ("一", "不") and nxt:
                n = tone(nxt[1].split()[0])
                if nxt[0] == "个":
                    n = 4
                if t[0] == "一" and nxt[0] != "楼":
                    t[1] = "yí" if n == 4 else "yì" if n < 4 else "yī"
                    if prv and prv[0] in "零一二三四五六七八九" or all(c in DIGITS for c in nxt[0]):
                        t[1] = "yī"
                elif t[0] == "不":
                    t[1] = "bú" if n == 4 else "bù"
            if t[0] == "个" and prv:
                t[1] = "ge"
        return [t if isinstance(t, str) else [t[0], t[1]] for t in toks]

    def check(self, tok, where):
        if tok in self.first or all(c in DIGITS for c in tok):
            return
        if re.fullmatch(r"([零一二三四五六七八九十]+)(月|号|年)|星期[一二三四五六天]", tok):
            return
        i = 0
        while i < len(tok):
            for j in range(len(tok), i, -1):
                if tok[i:j] in self.first:
                    i = j; break
            else:
                self.early.append(f"{where}: {tok}"); return

    # --- các bài ---
    def read_lessons(self):
        files = sorted(p.name for p in SRC.glob("[0-9]-*.txt"))
        cur = None
        for name in files:                      # lượt đầu: gom từ và thứ tự bài
            for n, line in rows(name):
                k, body = line[0], line[2:]
                if k == "=":
                    self.order += 1
                elif k == "w":
                    c = cols(body)
                    self.words.append({**self.add_word(c, f"{name}:{n}", True), "_e": c[4:6], "_at": f"{name}:{n}", "_o": self.order})
        self.total = self.order
        for i, w in enumerate(self.words):
            w["i"] = i
        by_order = {}
        for w in self.words:
            by_order.setdefault(w["_o"], []).append(w)
        order, known = 0, dict(self.first)
        for name in files:
            for n, line in rows(name):
                at, k, body = f"{name}:{n}", line[0], line[2:]
                c = cols(body)
                if k == "@":
                    self.chapters.append({"i": int(c[0]), "t": c[1], "s": c[2], "x": c[3]})
                elif k == "=":
                    order += 1
                    self.first = {a: b for a, b in known.items() if b <= order}
                    cur = {"id": c[0], "k": c[1], "t": c[2], "g": c[3], "w": [w["i"] for w in by_order.get(order, [])]}
                    self.lessons.append(cur)
                    for w in by_order.get(order, []):
                        e = w.pop("_e")
                        w["l"] = c[0]
                        if len(e) == 2:
                            w["e"] = [self.sentence(e[0], w["_at"]), e[1]]
                elif k == "s":
                    cur.setdefault("s", []).append(c)
                elif k == "n":
                    cur["n"] = c
                elif k == "b":
                    cur["b"] = [x.split() for x in c]
                elif k == "v":
                    cur["v"] = [x.split() for x in c]
                elif k == "m":
                    cur.setdefault("m", []).append({"t": c[0], "x": c[1], "e": []})
                elif k == "e":
                    cur["m"][-1]["e"].append([self.sentence(c[0], at), c[1]])
                elif k == "d":
                    cur["d"] = {"s": body.strip(), "l": []}
                elif k == "q":
                    cur["q"] = c
                elif k == "k":
                    cur["c"] = c
                elif k == "t":
                    cur["tip"] = body.strip()
                elif k != "w":
                    m = re.match(r"([^:：]+):\s*(.+)$", line)
                    if not m:
                        raise SystemExit(f"{at}: không hiểu dòng này: {line}")
                    z, v = cols(m[2])
                    cur["d"]["l"].append([m[1], self.sentence(z, at), v])
        self.first = known

    def read_sounds(self):
        """Khoá phụ phát âm: không có từ vựng, không tính vào lộ trình chính."""
        self.sounds = []
        for n, line in rows("phat-am.txt"):
            k, c = line[0], cols(line[2:])
            if k == "=":
                self.sounds.append({"id": c[0], "k": c[1], "t": c[2], "g": c[3], "w": []})
            elif k == "s":
                self.sounds[-1].setdefault("s", []).append(c)
            elif k == "n":
                self.sounds[-1]["n"] = c
            else:
                self.sounds[-1][k] = [x.split() for x in c]

    def read_handbook(self):
        self.groups, self.phrases, self.radicals = [], [], []
        for n, line in rows("so-tay.txt"):
            at, k, c = f"so-tay.txt:{n}", line[0], cols(line[2:])
            if k == "g":
                self.groups.append({"id": c[0], "t": c[1], "w": []})
            elif k == "w":
                self.groups[-1]["w"].append(self.add_word(c, at))
            elif k == "p":
                self.phrases.append({"id": c[0], "t": c[1], "c": []})
            elif k == "c":
                self.phrases[-1]["c"].append([self.sentence(c[0], at, False), c[1], c[2]])
            elif k == "r":
                self.radicals.append([c[0], c[1], c[2], [x.strip().split(":") for x in c[3].split(",")]])

    def read_scenes(self):
        self.scenes = []
        for n, line in rows("tinh-huong.txt"):
            at, k, c = f"tinh-huong.txt:{n}", line[0], cols(line[2:])
            if k == "x":
                self.scenes.append({"id": c[0], "ch": int(c[1]), "t": c[2], "s": c[3], "me": c[4], "who": c[5], "g": c[6], "l": []})
                self.first = {a: b for a, b in self.first_all.items() if b <= self.last_of(int(c[1]))}
            elif k == "n":
                self.scenes[-1]["l"].append({"n": [self.sentence(c[0], at), c[1]], "o": []})
            else:
                self.scenes[-1]["l"][-1]["o"].append([1 if k == "+" else 0, self.sentence(c[0], at), c[1], c[2]])

    def last_of(self, ch):
        return max(i + 1 for i, l in enumerate(self.lessons) if int(l["id"][0]) <= ch)


def text_of(sent):
    return "".join(t if isinstance(t, str) else t[0] for t in sent)


def key(kind, voice, sent):
    """Mã của một đoạn tiếng: đổi chữ, phiên âm hoặc giọng thì mã đổi theo."""
    s = sent if isinstance(sent, str) else "|".join(t if isinstance(t, str) else t[0] + ":" + t[1] for t in sent)
    return kind + hashlib.md5(f"{voice}#{s}".encode()).hexdigest()[:9]


VOICE = {"阮明": "minh", "林芳": "phuong", "王经理": "vuong", "陈兰": "lan", "李总": "ly", "服务员": "phucvu", "店员": "phucvu", "师傅": "bactai", "路人": "bactai"}
SCENE_VOICE = {"王经理": "vuong", "林芳": "phuong", "李总": "ly", "服务员": "phucvu", "师傅": "bactai"}


THU = {"一": "thứ Hai", "二": "thứ Ba", "三": "thứ Tư", "四": "thứ Năm", "五": "thứ Sáu", "六": "thứ Bảy", "天": "Chủ nhật"}


def so(tok):
    """三百八十 -> 380; không phải số thì trả None."""
    if not tok or any(c not in DIGITS for c in tok):
        return None
    tong = x = 0
    for c in tok:
        if c in "十百千万":
            m = {"十": 10, "百": 100, "千": 1000, "万": 10000}[c]
            if m == 10000:
                tong = (tong + x) * m
            else:
                tong += (x or 1) * m
            x = 0
        else:
            x = "零一二三四五六七八九".index(c)
    return tong + x


def nghia_ngan(b):
    """Nghĩa thật ngắn của từng từ trong câu, để hiện ngay dưới mỗi chữ. Chỗ nào máy rút chưa hay thì ghi trong noidung/nghia-ngan.txt."""
    tay = {c[0]: c[1] for _, l in rows("nghia-ngan.txt") for c in [cols(l)]}
    tu = {}
    for w in [*b.words, *[w for g in b.groups for w in g["w"]]]:
        tu.setdefault(w["z"], re.split(r"[,;]", re.sub(r"\s*\([^)]*\)", "", w["v"]))[0].strip())
    ra, thieu = {}, set()

    def mot(z):
        if z in tay: return tay[z]
        n = so(z)
        if n is not None: return str(n)
        m = re.fullmatch(r"(.+)(月|号|年)", z)
        if m and so(m[1]) is not None: return {"月": "tháng ", "号": "ngày ", "年": "năm "}[m[2]] + str(so(m[1]))
        m = re.fullmatch(r"星期(.)", z)
        if m and m[1] in THU: return THU[m[1]]
        if z in tu: return tu[z]
        thieu.add(z); return ""

    def di(x):
        if isinstance(x, list):
            for t in x:
                if isinstance(t, list) and len(t) == 2 and all(isinstance(y, str) for y in t) and re.search(r"[\u4e00-\u9fff]", t[0]) and not re.search(r"[，。！？ ]", t[0]) and re.search(r"[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]", t[1]):
                    ra.setdefault(t[0], mot(t[0]))
                else: di(t)
    for l in b.lessons:
        di([e[0] for m in l.get("m", []) for e in m["e"]]); di([x[1] for x in l.get("d", {}).get("l", [])])
    di([w["e"][0] for w in b.words if "e" in w]); di([c[0] for p in b.phrases for c in p["c"]])
    di([l["n"][0] for s in b.scenes for l in s["l"]] + [o[1] for s in b.scenes for l in s["l"] for o in l["o"]])
    return ra, thieu


def soat_phien_am(b):
    """So với phiên âm máy đoán cả câu; chỉ in chỗ khác nhau ngoài thanh nhẹ và biến điệu."""
    seen = set()
    def walk(x):
        if isinstance(x, list) and x and all(isinstance(t, str) or (isinstance(t, list) and len(t) == 2 and all(isinstance(y, str) for y in t)) for t in x) and any(isinstance(t, list) for t in x):
            han = [(c, s) for t in x if isinstance(t, list) for c, s in zip(t[0].replace("儿", "") if len(t[1].split()) < len(t[0]) else t[0], [y for y in t[1].split() if y != "+"])]
            other = [y[0] for y in pinyin("".join(c for c, _ in han), style=Style.TONE)]
            for (c, s), o in zip(han, other):
                if s.lower() != o and c not in "一不" and tone(s) != 5 and tone(o) != 5:
                    seen.add(f"{c}: mình {s}, máy {o} trong {text_of(x)}")
        elif isinstance(x, (list, dict)):
            for y in (x.values() if isinstance(x, dict) else x):
                walk(y)
    walk([b.lessons, b.words, b.phrases, b.scenes])
    for w in [*b.words, *[w for g in b.groups for w in g["w"]]]:
        walk([[w["z"], w["p"]]])
    for s in sorted(seen):
        print("phiên âm?", s)


def main():
    b = Book()
    b.read_lessons()
    b.read_sounds()
    b.read_handbook()
    b.first_all = dict(b.first)
    b.read_scenes()
    clips = {}   # mã -> {gói, giọng, câu}

    def clip(pack, voice, sent, kind="c"):
        k = key(kind, voice, sent)
        clips.setdefault(k, {"pack": pack, "voice": voice, "sent": sent, "kind": kind})
        return k

    for w in b.words:
        for x in ("_at", "_o"):
            w.pop(x)
        ch = w["l"][0]
        w["a"] = clip("tu" + ch, "phuong", [[w["z"], w["p"]]], "w")
        if "e" in w:
            w["e"].append(clip("bai" + w["l"], "lan", w["e"][0]))
    for l in b.lessons + b.sounds:
        pack = "bai" + l["id"]
        for s in l.get("b", []) + l.get("v", []):
            for x in s:
                clips.setdefault("s-" + x, {"pack": "am", "voice": "am", "sent": x, "kind": "s"})
        for m in l.get("m", []):
            for e in m["e"]:
                e.append(clip(pack, "lan", e[0]))
        if "d" in l:
            for x in l["d"]["l"]:
                x.append(clip(pack, VOICE[x[0]], x[1]))
    for g in b.groups:
        for w in g["w"]:
            w["a"] = clip("sotay", "phuong", [[w["z"], w["p"]]], "w")
    for p in b.phrases:
        for c in p["c"]:
            c.append(clip("cau", "lan", c[0]))
    for s in b.scenes:
        for l in s["l"]:
            l["n"].append(clip("vai-" + s["id"], SCENE_VOICE[s["who"]], l["n"][0]))
            for o in l["o"]:
                if o[0]:
                    o.append(clip("vai-" + s["id"], "minh", o[1]))
        good = [[o[0] for o in l["o"]].count(1) for l in s["l"]]
        assert set(good) == {1}, (s["id"], good)
    # âm mẫu ở khoá phát âm: đổi "mā" thành "ma1"
    def num(s):
        t = tone(s)
        p = unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", s) if c not in MARKS))
        return p.replace("ü", "v") + str(t)
    for l in b.sounds:
        for s in l["s"]:
            x = num(s[1].split()[0]) if " " not in s[1] else None
            if x:
                clips.setdefault("s-" + x, {"pack": "am", "voice": "am", "sent": x, "kind": "s"})
                s.append("s-" + x)
            else:                                 # câu mẫu đổi thanh
                han = {"mā ma": "妈妈", "nǐ hǎo": "你好", "bú shì": "不是", "yí ge": "一个", "yì tiān": "一天"}[s[1]]
                s.append(clip("bai" + l["id"], "phuong", [[han, s[1]]]))
    # hình cho từ và bài
    hinh_tu, hinh_bai, _ = doc_hinh()
    la = set(hinh_tu) - {w["z"] for w in b.words}
    if la: raise SystemExit(f"hinh.txt có từ không nằm trong bài nào: {la}")
    for w in b.words:
        if w["z"] in hinh_tu: w["m"] = hinh_tu[w["z"]]
    for l in b.lessons:
        l["hinh"], l["canh"] = hinh_bai[l["id"]]
    ngan, thieu = nghia_ngan(b)
    if thieu: print("! chưa có nghĩa ngắn:", " ".join(sorted(thieu)))
    data = {"chuong": b.chapters, "bai": b.lessons, "am": b.sounds, "ngan": ngan, "tu": b.words, "nhom": b.groups, "cau": b.phrases, "bo": b.radicals, "vai": b.scenes}
    chars = sorted({c for w in b.words for c in w["z"]} | {l["k"] for l in b.lessons})
    net = {}                    # chữ -> chặng đầu tiên gặp, để biết lấy hình nét ở gói nào
    for l in b.lessons:
        for c in l["k"] + "".join(b.words[i]["z"] for i in l["w"]):
            net.setdefault(c, int(l["id"][0]))
    data["net"] = net
    (ROOT / "js" / "data.js").write_text("// Tạo bởi tools/dung.py từ noidung/, đừng sửa tay\nwindow.DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", "utf-8", newline="\n")
    (ROOT / "tools" / "tieng.json").write_text(json.dumps(clips, ensure_ascii=False, indent=0), "utf-8", newline="\n")
    print(f"{len(b.lessons)} bài, {len(b.sounds)} bài phát âm, {len(b.words)} từ ({sum('m' in w for w in b.words)} có hình), {len(chars)} chữ, {sum(len(g['w']) for g in b.groups)} từ sổ tay, {len(clips)} đoạn tiếng")
    kinds = {}
    for c in clips.values():
        kinds[c["kind"]] = kinds.get(c["kind"], 0) + 1
    print(kinds)
    for w in sorted(set(b.warn)):
        print("!", w)
    if "soat" in sys.argv:
        for e in sorted(set(b.early)):
            print("sớm:", e)
        soat_phien_am(b)


if __name__ == "__main__":
    main()
