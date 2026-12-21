"""Optional browser smoke test. Requires Python playwright and Chromium.
Run from repository root: CHROMIUM=/path/to/chromium python tests/browser_smoke.py
"""
import functools
import http.server
import os
import threading
from playwright.sync_api import sync_playwright, expect

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory="www"))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,
        args=["--no-sandbox", "--disable-dev-shm-usage", "--no-proxy-server"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, accept_downloads=True)
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(f"http://127.0.0.1:{server.server_port}")
    page.locator("#text").fill("櫻陽…金翹………")
    page.locator("#quick").click()
    page.locator("#choices button").first.click()
    expect(page.locator("#result")).to_have_value("櫻陽……金翹……")
    page.locator("#apply").click()
    expect(page.locator("#text")).to_have_value("櫻陽……金翹……")
    page.locator("#undo").click()
    page.reload()
    expect(page.locator("#text")).to_have_value("櫻陽…金翹………")
    page.locator("#theme").click()
    theme = page.locator("html").get_attribute("data-theme")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", theme)
    # Actual selected-range replacement
    page.locator("#text").evaluate("(t)=>t.setSelectionRange(2,3)")
    page.locator("#quick").click()
    page.locator("#choices button").first.click()
    expect(page.locator("#result")).to_have_value("……")
    page.locator("#apply").click()
    expect(page.locator("#text")).to_have_value("櫻陽……金翹………")
    # Export and replace via UTF-8 file picker
    with page.expect_download() as download:
        page.locator("#export-md").click()
    assert download.value.suggested_filename.endswith(".md")
    page.locator("#file").set_input_files({"name":"原稿.txt","mimeType":"text/plain","buffer":"試作原稿".encode()})
    expect(page.locator("#text")).to_have_value("試作原稿")
    page.locator("#tab-ext").click()
    page.locator("#add").click()
    page.locator("#ext-name").fill("通信テスト")
    page.locator("#ext-code").fill('async function run(text) { try { await fetch("http://127.0.0.1:' + str(server.server_port) + '/core.js", {mode:"no-cors"}); return "通信可"; } catch(e) { return "通信不可"; } }')
    page.locator("#save-ext").click()
    page.locator(".extension").filter(has_text="通信テスト").get_by_text("実行", exact=True).click()
    expect(page.locator("#result")).to_have_value("通信不可")
    page.locator("#cancel-preview").click()
    page.locator("#tab-ext").click()
    page.locator("#add").click()
    page.locator("#ext-name").fill("無限ループ")
    page.locator("#ext-code").fill("function run(text) { while(true) {} }")
    page.locator("#save-ext").click()
    page.locator(".extension").filter(has_text="無限ループ").get_by_text("実行", exact=True).click()
    expect(page.locator("#status")).to_contain_text("3秒",timeout=6500)
    expect(page.locator("#text")).to_have_value("試作原稿")
    page.locator("#tab-ext").click()
    with page.expect_download() as download:
        page.locator("#export-ext").click()
    assert download.value.suggested_filename=="lucia-extensions.json"
    page.locator("#ext-file").set_input_files({"name":"追加.js","mimeType":"text/javascript","buffer":b"function run(text){return text;}"})
    expect(page.locator(".extension").filter(has_text="追加")).to_be_visible()
    browser.close()
print("PASS: draft, preview, selection, undo, persistence, theme, import/export, extension registration, network restriction, timeout")
