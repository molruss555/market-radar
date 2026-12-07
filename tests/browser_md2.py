"""Run from the repo root with Playwright and Chromium installed."""
import json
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
    allowed = (f"{origin}/md-2.0/", f"{origin}/assets/", f"{origin}/data/md2.json")

    def record_unexpected_request(request):
        if not request.url.startswith(allowed):
            external.append(request.url)

    feed = json.loads((PUBLIC / "data/md2.json").read_text())
    assert len(feed["headlines"]) >= 10
    page.on("request", record_unexpected_request)
    page.goto(url)
    expect(page.locator("#sections button")).to_have_count(3)
    expect(page.locator("[data-story]:visible")).to_have_count(10)
    by_id = {row["id"]: row for row in feed["news"]}
    top = [by_id[key] for key in feed["headlines"][:10]]
    assert any(row["impacts"] for row in top), "No impacts in the actual visible top ten"
    for row in top:
        card = page.locator(f'[data-story="{row["id"]}"]:visible')
        expect(card.locator(".impact-company")).to_have_count(len(row["impacts"]))
        for impact in row["impacts"]:
            label = card.locator(f'[data-ticker="{impact["ticker"]}"]')
            expect(label).to_be_visible()
            expect(label.locator(".impact-sign")).to_have_text(impact["sign"])
            expect(label).to_contain_text(f'({impact["ticker"]})')
    expect(page.locator("[data-stock]:visible")).to_have_count(min(len(feed["ranking"]), 5))
    if not feed["quotes"]["count"]:
        expect(page.get_by_text("Котировки пока недоступны")).to_be_visible()
    if len(feed["ranking"]) > 5:
        page.locator("details summary").filter(has_text="Показать остальные акции").click()
        expect(page.locator("[data-stock]:visible")).to_have_count(len(feed["ranking"]))
    expect(page.locator("#clock")).to_contain_text("ET")
    expect(page.locator("#market-next")).not_to_be_empty()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("details summary").filter(has_text="Читать далее").click()
    expect(page.locator("[data-story]:visible")).to_have_count(len(feed["headlines"]))
    page.get_by_role("button", name="Моё направление", exact=True).click()
    expect(page.locator("#watch-choice option")).to_have_count(100)
    event = next(row for row in feed["news"] if row["associated"])
    company = event["associated"][0]
    page.locator("#watch-choice").select_option(company)
    page.get_by_role("button", name="Добавить", exact=True).click()
    expect(page.locator(f'[data-story="{event["id"]}"]')).to_be_visible()
    page.locator("#watch-kind").select_option("event")
    page.locator("#watch-choice").select_option(event["id"])
    page.get_by_role("button", name="Добавить", exact=True).click()
    page.get_by_role("button", name=f"Удалить {event['copy'][0][0]}", exact=True).click()
    expect(page.locator(f'[data-story="{event["id"]}"]')).to_be_visible()
    page.get_by_role("button", name="Настройки", exact=True).click()
    for control in page.get_by_role("checkbox").all():
        control.check()
    page.locator("#language").select_option("en")
    expect(page.get_by_role("button", name="My watchlist")).to_be_visible()
    page.locator("#language").select_option("es")
    expect(page.get_by_role("button", name="Mi seguimiento")).to_be_visible()
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.reload()
    expect(page.locator("[data-story]:visible")).to_have_count(10)
    page.get_by_role("button", name="Ajustes").click()
    for control in page.get_by_role("checkbox").all():
        expect(control).to_be_checked()
    expect(page.locator("#content .watch-list li")).to_have_count(len(feed["sources"]))
    page.get_by_role("button", name="Mi seguimiento").click()
    expect(page.locator(f'[data-story="{event["id"]}"]')).to_be_visible()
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
