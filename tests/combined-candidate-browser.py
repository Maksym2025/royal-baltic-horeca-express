"""Run against loopback-only Netlify builds: 4187 preview ON, 4188 preview OFF."""
from pathlib import Path
import json, os
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright, expect
out=Path(os.environ.get('HORECA_BROWSER_QA_DIR','outputs/combined-candidate-qa'));out.mkdir(parents=True,exist_ok=True)
on='http://127.0.0.1:4187';off='http://127.0.0.1:4188'
results=[]
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('HORECA_CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
  for base,enabled in [(on,True),(off,False)]:
    ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block');blocked=[];errors=[]
    def intercept(route):
      if not route.request.url.startswith(base+'/') or route.request.method not in ('GET','HEAD'):
        blocked.append(route.request.method+' '+route.request.url);route.abort();return
      route.continue_()
    ctx.route('**/*',intercept);ctx.add_cookies([{'name':'rb_locale','value':'ru','url':base}]);page=ctx.new_page();page.set_default_timeout(10000);page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base+'/',wait_until='domcontentloaded')
    if page.locator("[data-welcome-registration]").count():
        expect(page.locator("[data-welcome-registration]")).to_be_visible();page.keyboard.press("Escape")
    expect(page.locator('#contact')).to_be_visible();expect(page.locator('footer form')).to_be_visible()
    access=page.locator('header a[href="/account/access"]')
    if enabled: expect(access).to_be_visible()
    else: expect(access).to_have_count(0)
    launcher=page.locator('[data-store-chat] > button');launcher.click();dialog=page.locator('[data-store-chat] dialog');dialog.get_by_role('button',name='Подобрать товары').click()
    expect(dialog).to_contain_text('Реальный склад и доставка требуют подтверждения');dialog.get_by_role('searchbox').fill('Лосось')
    card=dialog.locator('article').filter(has=page.locator('a[href="/products/salmon"]'));expect(card).to_contain_text('Коробка: Уточнить');expect(card).to_contain_text('Ориентировочная цена нетто: Уточнить')
    card.get_by_role('button',name='Сравнить / рассчитать').click();expect(dialog).to_contain_text('Физический остаток не подтверждён');expect(dialog.locator('textarea')).to_have_count(0)
    page.screenshot(path=str(out/f'chat-fallback-{"on" if enabled else "off"}.png'));page.keyboard.press('Escape')
    if enabled:
      access.click();expect(page).to_have_url(base+'/account/access');expect(page.locator('main input[name="email"]')).to_be_disabled();expect(page.locator('#contact')).to_have_count(0);expect(page.locator('footer form')).to_be_visible()
    assert not blocked and not errors,(blocked,errors);ctx.close()
    results.append({'preview':enabled,'contact_footer':True,'header_link':enabled,'chat_unknown_stock_refused':True,'zero_external_or_browser_writes':True})
  browser.close()
for method,path,want in [('GET','/account/access',503),('HEAD','/account/access',503),('POST','/account/access',503),('GET','/account',503),('POST','/api/auth/sign-up/email',503),('GET','/api/auth/callback/google',503),('GET','/api/auth/get-session',200),('GET','/admin/store/login',200),('GET','/checkout',503),('GET','/api/orders',503)]:
  try:
    rsp=urlopen(Request(off+path,method=method),timeout=10);status=rsp.status;body=rsp.read()
  except HTTPError as e: status=e.code;body=e.read()
  assert status==want,(method,path,status,want)
  if path=='/api/auth/get-session': assert body.strip()==b'null'
  if path=='/admin/store/login': assert 'Вход Root Admin' in body.decode()
  results.append({'default_off_method':method,'path':path,'status':status})
(out/'combined-results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False));print('2/2 combined browser flows and 10/10 default-off boundary checks passed')
