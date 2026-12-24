"""Dùng chung cho các bài thử: mở máy chủ nội bộ và trình duyệt."""
import functools, http.server, sys, threading
from contextlib import contextmanager
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class May(http.server.ThreadingHTTPServer):
    request_queue_size = 128      # một màn có thể xin vài chục hình cùng lúc


def server():
    s = May(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f"http://127.0.0.1:{s.server_address[1]}/"


@contextmanager
def trang(may="chromium", rong=390, cao=844, luu=None, **kw):
    s, url = server()
    with sync_playwright() as p:
        b = getattr(p, may).launch(args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"] if may == "chromium" else [])
        c = b.new_context(viewport={"width": rong, "height": cao}, device_scale_factor=2, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh", **kw)
        if luu is not None: c.add_init_script("if(!sessionStorage.da){sessionStorage.da=1;localStorage.setItem('tieng-trung-di-lam'," + repr(luu) + ")}")
        t = c.new_page(); t.loi = []
        t.on("pageerror", lambda e: t.loi.append(str(e))); t.on("console", lambda m: m.type == "error" and t.loi.append(m.text))
        t.goc = url
        yield t
        b.close()
    s.shutdown()


DA_BAT = '{"ten":"Minh","phut":10,"bat":true}'
