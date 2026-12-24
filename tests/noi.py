"""Thử micro: phát tiếng người đọc vào micro giả ở bước thử thanh; giả lập máy nhận giọng nói ở bước nói theo."""
import base64, io, json, os, sys, tempfile
import numpy as np, soundfile as sf
from chung import *
from playwright.sync_api import sync_playwright
am = json.loads((ROOT / "audio/am.js").read_text("utf-8")[len("Object.assign(TIENG,"):].rstrip()[:-2])
hong = 0
def kiem(ten, dk, them=""):
    global hong; hong += not dk; print("OK  " if dk else "HỎNG", ten, them, flush=True)
s, url = server(); d = tempfile.mkdtemp()
with sync_playwright() as p:
    for k in (1, 2, 3, 4):
        x, sr = sf.read(io.BytesIO(base64.b64decode(am[f"s-ma{k}"]))); x = np.concatenate([np.zeros(int(sr * .25)), x * 2, np.zeros(int(sr * .25))]); f = os.path.join(d, f"{k}.wav"); sf.write(f, x, sr, subtype="PCM_16")
        b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", f"--use-file-for-fake-audio-capture={f}", "--mute-audio"])
        c = b.new_context(permissions=["microphone"], viewport={"width": 390, "height": 844}); c.add_init_script(f"localStorage.setItem('tieng-trung-di-lam',{DA_BAT!r})"); t = c.new_page(); loi = []; t.on("pageerror", lambda e: loi.append(str(e)))
        t.goto(url + "#bai/0.1"); t.evaluate("CH.i=CH.B.findIndex(b=>b.k==='thuthanh');veBuoc()"); t.click(f".chon-thanh button >> nth={k - 1}"); t.click(".nut-mic"); t.wait_for_timeout(3200)
        chu = t.inner_text(".b-thuthanh [role=status]"); kiem(f"đọc thanh {k}", "Khớp" in chu or "được rồi" in chu, chu + " " + str(loi)); 
        if k == 3: t.screenshot(path=os.path.join(sys.argv[1] if len(sys.argv) > 1 else d, "mic3.png"))
        b.close()
    b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--mute-audio"])
    gia = "window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){setTimeout(()=>{const r=NGHE;if(typeof r==='string'){this.onerror({error:r})}else{const a=r.map(x=>({transcript:x}));this.onresult({results:[a]})}this.onend()},80)}stop(){}};window.NGHE=['x'];"
    c = b.new_context(permissions=["microphone"], viewport={"width": 390, "height": 844}); c.add_init_script(gia + f"localStorage.setItem('tieng-trung-di-lam',{DA_BAT!r})"); t = c.new_page(); loi = []; t.on("pageerror", lambda e: loi.append(str(e))); t.goto(url + "#bai/1.1")
    def noi(nghe):
        t.evaluate("n=>{NGHE=n;CH.i=CH.B.findIndex(b=>b.k==='noi');CH.B[CH.i]={...CH.B[CH.i],c:[['我','wǒ'],['也','yě'],['很','hěn'],['好','hǎo'],'。']};veBuoc()}", nghe); t.wait_for_timeout(100); t.click(".b-noi .nut-mic"); t.wait_for_timeout(300)
        return t.evaluate("[...document.querySelectorAll('.noi-am')].map(e=>e.className.slice(-1)).join('')"), t.inner_text(".noi-kq")
    r = noi(["我也很好。"]); kiem("nói đúng", r[0] == "2222" and "Rất rõ" in r[1], str(r))
    r = noi(["我也很号。", "我叶很号"]); kiem("sai thanh 好 thành 号", r[0] == "2221" and "màu cam" in r[1], str(r)); t.screenshot(path=os.path.join(sys.argv[1] if len(sys.argv) > 1 else d, "noi.png"))
    r = noi(["今天天气"]); kiem("nói câu khác", r[0] == "0000" and "chưa nghe ra" in r[1], str(r))
    r = noi("no-speech"); kiem("im lặng", "Chưa nghe thấy" in r[1], r[1]); r = noi("not-allowed"); kiem("chặn micro", "chặn micro" in r[1], r[1])
    t.evaluate("NGHE='network'"); r = noi("network"); kiem("không có mạng nhận giọng", "thu và so với mẫu" in r[1], r[1])
    t.click(".b-noi .nut-mic"); t.wait_for_selector("text=Đang thu"); t.wait_for_timeout(700); t.click(".b-noi .nut-mic", force=True); t.wait_for_timeout(700); kiem("chuyển sang thu và so mẫu", "Giọng tôi" in t.inner_text(".noi-kq") and t.is_visible(".choi-chan .nut-chinh"), t.inner_text(".noi-kq") + str(loi))
    b.close()
print("Tổng lỗi:", hong); sys.exit(bool(hong))
