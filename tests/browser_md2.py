"""Run from the repo root with Playwright and Chromium installed."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / "public"


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def exercise(browser, url, viewport):
    context = browser.new_context(viewport=viewport, is_mobile=viewport["width"] < 500,
                                  has_touch=viewport["width"] < 500)
    page = context.new_page()
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    origin = url.removesuffix("/md-2.0/")
    allowed = (f"{origin}/md-2.0/", f"{origin}/assets/")

    def record_unexpected_request(request):
        if not request.url.startswith(allowed):
            external.append(request.url)

    page.on("request", record_unexpected_request)
    page.goto(url)
    expect(page.locator("#sections button")).to_have_count(3)
    expect(page.locator("[data-story]:visible")).to_have_count(10)
    expect(page.locator("[data-stock]:visible")).to_have_count(5)
    expect(page.locator("#clock")).to_contain_text("ET")
    expect(page.locator("#market-next")).not_to_be_empty()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_text("Читать далее · 20 новостей").click()
    expect(page.locator("[data-story]:visible")).to_have_count(30)
    page.get_by_text("Показать акции 6–10").click()
    expect(page.locator("[data-stock]:visible")).to_have_count(10)
    page.locator('[data-stock="NVDA"]').get_by_role("button").click()
    expect(page.locator('[data-stock="NVDA"]').get_by_role("button")).to_have_text("В Моём направлении")
    page.get_by_role("button", name="Моё направление", exact=True).click()
    expect(page.locator("[data-story]:visible")).to_have_count(1)
    expect(page.locator("#watch-choice option")).to_have_count(100)
    page.locator("#watch-choice").select_option("ORCL")
    page.get_by_role("button", name="Добавить", exact=True).click()
    expect(page.locator('[data-story="23"]')).to_be_visible()
    page.locator("#watch-kind").select_option("sector")
    page.locator("#watch-choice").select_option("industry")
    page.get_by_role("button", name="Добавить", exact=True).click()
    expect(page.locator('[data-story="16"]')).to_be_visible()
    page.locator("#watch-kind").select_option("country")
    page.locator("#watch-choice").select_option("JP")
    page.get_by_role("button", name="Добавить", exact=True).click()
    expect(page.locator('[data-story="7"]')).to_be_visible()
    page.locator("#watch-kind").select_option("event")
    page.locator("#watch-choice").select_option("21")
    page.get_by_role("button", name="Добавить", exact=True).click()
    expect(page.locator('[data-story="21"]')).to_be_visible()
    page.get_by_role("button", name="Удалить NVIDIA (NVDA)").click()
    expect(page.locator('[data-story="1"]')).to_have_count(0)
    page.get_by_role("button", name="Настройки", exact=True).click()
    for control in page.get_by_role("checkbox").all():
        control.check()
    page.locator("#language").select_option("en")
    expect(page.get_by_role("button", name="My watchlist")).to_be_visible()
    page.locator("#language").select_option("es")
    expect(page.get_by_role("button", name="Mi seguimiento")).to_be_visible()
    page.reload()
    expect(page.get_by_role("button", name="Ajustes")).to_be_visible()
    page.get_by_role("button", name="Ajustes").click()
    for control in page.get_by_role("checkbox").all():
        expect(control).to_be_checked()
    expect(page.get_by_text("NOAA · no disponible")).to_be_visible()
    page.get_by_role("button", name="Mi seguimiento").click()
    expect(page.locator('[data-story="23"]')).to_be_visible()
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    assert page.evaluate("navigator.serviceWorker.controller.scriptURL.endsWith('/md-2.0/sw.js')")
    context.set_offline(True)
    page.reload()
    expect(page.locator("[data-story]:visible")).to_have_count(10)
    assert not errors and not external, (errors, external)
    context.close()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=PUBLIC)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/md-2.0/"
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                exercise(browser, url, {"width": 390, "height": 844})
                exercise(browser, url, {"width": 1440, "height": 900})
                browser.close()
            print("MD 2.0 mobile and desktop browser scenarios passed")
        finally:
            server.shutdown()
