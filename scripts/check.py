#!/usr/bin/env python3
"""Comprobación local: sirve la web, busca errores de JS y saca capturas."""
import subprocess, time, sys, os
from playwright.sync_api import sync_playwright
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for name, vp, mobile, scheme in [("mobile", {"width": 390, "height": 844}, True, "light"), ("desktop", {"width": 1280, "height": 900}, False, "light"), ("mobile-dark", {"width": 390, "height": 844}, True, "dark")]:
            ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile, color_scheme=scheme)
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("requestfailed", lambda r: errs.append("req failed " + r.url))
            pg.goto("http://127.0.0.1:8765/index.html"); pg.wait_for_selector("section#s12")
            n = pg.eval_on_selector_all("section", "e=>e.length")
            ov = pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            print(name, "sections", n, "h-overflow", ov, "h", pg.evaluate("document.body.scrollHeight"))
            pg.screenshot(path=os.path.join(root, "screenshot-%s.png" % name), full_page=(name != "desktop") and False)
            if name == "desktop":
                pg.screenshot(path=os.path.join(root, "screenshot-desktop-full.png"), full_page=True)
            if name == "mobile":
                pg.screenshot(path=os.path.join(root, "screenshot-mobile-full.png"), full_page=True)
            ctx.close()
        b.close()
finally:
    srv.terminate()
print("ERRORS:", errs)
