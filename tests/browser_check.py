"""Optional local smoke test. pip install playwright; playwright install chromium.
Run from repo root: python tests/browser_check.py. No real network/credentials used.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def do_GET(self):
  if self.path.startswith('/api/'):self.send_error(503);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root/'public')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as p:
  opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
  if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
  b=p.chromium.launch(**opts); c=b.new_context(viewport={'width':390,'height':844},locale='ru-RU'); page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url);page.get_by_text('Остановка завода полупроводников').wait_for();assert page.locator('.fact').count()>=3
  timer=page.locator('#market-timer');assert re.fullmatch(r'\d+:\d\d:\d\d',timer.inner_text());old=timer.inner_text();page.wait_for_timeout(1200);assert timer.inner_text()!=old
  page.locator('#language').select_option('en');page.get_by_text('Semiconductor factory shutdown').wait_for()
  page.locator('#language').select_option('es');page.get_by_text('Cierre de fábrica de semiconductores').wait_for()
  page.locator('#language').select_option('ru');page.get_by_role('button',name='Предстоит',exact=True).click();page.get_by_text('США — Китай: торговые переговоры').wait_for();assert page.locator('.news').count()==1
  page.get_by_role('button',name='Категории',exact=True).click();page.get_by_role('button',name='Технологии · 1').click();page.get_by_text('Остановка завода полупроводников').wait_for();assert page.locator('.news').count()==1
  page.get_by_role('button',name='Моё направление',exact=True).click();page.locator('input.field').fill('полупроводников');page.get_by_role('button',name='Сохранить',exact=True).click();page.get_by_text('Остановка завода полупроводников').wait_for()
  page.get_by_role('button',name='Архив',exact=True).click();page.locator('input.field').fill('Бразилия');assert page.locator('.news').count()==1
  page.get_by_role('button',name='Сегодня',exact=True).click();page.evaluate('navigator.serviceWorker.ready');page.wait_for_function('navigator.serviceWorker.controller !== null');page.reload();page.get_by_text('Остановка завода полупроводников').wait_for()
  c.set_offline(True);page.reload();page.get_by_text('Остановка завода полупроводников').wait_for();page.wait_for_function("document.querySelector('#synced-at').textContent.includes('Последняя сохранённая')");assert not errors,errors
  print('Browser: demo, ticking timer, 3 languages, calendar, category, personal topic, archive, service worker and offline reload PASS');b.close()
finally:server.shutdown()
