from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright, expect
root=Path(os.environ.get('HORECA_BROWSER_QA_DIR','outputs/support-catalog-qa'))
root.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:4174'
results=[]
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('HORECA_CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
  for width,height,locale in [(1440,900,'fr'),(390,844,'ru'),(390,844,'ar')]:
    context=browser.new_context(viewport={'width':width,'height':height},service_workers='block',permissions=['clipboard-read','clipboard-write'])
    outbound=[]; writes=[]; errors=[]
    def intercept(route):
      url=route.request.url
      if not url.startswith(base+'/'):
        outbound.append(url); route.abort(); return
      if route.request.method not in ('GET','HEAD'):
        writes.append(route.request.method+' '+url); route.abort(); return
      route.continue_()
    context.route('**/*',intercept)
    context.add_cookies([{'name':'rb_locale','value':locale,'url':base}])
    page=context.new_page(); page.set_default_timeout(10000); page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(base+'/',wait_until='networkidle')
    if page.locator("[data-welcome-registration]").count():
        page.locator("[data-welcome-registration][open]").wait_for(state="visible");page.keyboard.press("Escape")
    launcher=page.locator('[data-store-chat] > button'); expect(launcher).to_be_visible(); launcher.click()
    dialog=page.locator('[data-store-chat] dialog'); expect(dialog).to_be_visible()
    if locale=='fr':
      # Existing FAQ still works and leads to the new guided mode.
      dialog.get_by_role('button',name='Prix et disponibilité',exact=True).click()
      expect(dialog.locator('role=log')).to_contain_text('prix')
      dialog.locator('role=log').get_by_role('button',name='Choisir des produits').click()
      search='Saumon'; quantity='Quantité souhaitée'; units='Unité de quantité'; compare='Comparer / estimer'; copy='Copier le brouillon'; out='Indisponible : aucune commande possible.'; stock='Quantité supérieure à la limite du calcul.'; unknown='Aucun produit trouvé.'; sel='Saumon'; threshold='Objectif minimum atteint'; roe='Œufs'; minimum='Quantité inférieure'; draft='Brouillon de demande (non envoyé)'
    elif locale=='ru':
      dialog.get_by_role('button',name='Подобрать товары',exact=True).click()
      search='Лосось'; quantity='Желаемое количество'; units='Единица количества'; compare='Сравнить / рассчитать'; copy='Копировать черновик'; out='Нет в наличии: заказать нельзя.'; stock='Количество превышает предел расчёта.'; unknown='Товаров не найдено.';sel='Лосось';threshold='Целевой минимум в расчёте достигнут';roe='Икра';minimum='Количество меньше';draft='Черновик заявки (не отправлен)'
    else:
      dialog.get_by_role('button',name='اختيار المنتجات',exact=True).click()
      search='salmon'; quantity='الكمية المطلوبة'; units='وحدة الكمية'; compare='مقارنة / تقدير'; copy='نسخ المسودة'; out='غير متاح: لا يمكن الطلب.'; stock='الكمية تتجاوز حد الحساب.'; unknown='لم يتم العثور على منتجات.';sel='salmon';threshold='تم بلوغ الحد الأدنى';roe='roe';minimum='الكمية أقل';draft='مسودة استفسار (لم ترسل)'
    q=dialog.get_by_role('searchbox'); q.fill(search)
    # Match exact stable ID from product link, not title spelling across locales.
    card=dialog.locator('article').filter(has=page.locator('a[href="/products/salmon"]'))
    expect(card).to_be_visible()
    card.get_by_role('button',name=compare,exact=True).click()
    fld=dialog.get_by_label(quantity,exact=True); fld.fill('3')
    expect(dialog).to_contain_text(threshold)
    expect(dialog.locator('textarea')).to_be_visible()
    draft_text=dialog.locator('textarea').input_value()
    assert '223' in draft_text or '٢٢٣' in draft_text, draft_text
    dialog.get_by_role('button',name=copy,exact=True).click()
    assert page.evaluate('navigator.clipboard.readText()')==draft_text
    page.screenshot(path=str(root/f'qa-{locale}-{width}-draft.png'))
    assert dialog.locator('article').first.locator('..').bounding_box()['height']>=100
    dialog.locator("fieldset select").select_option('kg'); fld.fill('15')
    expect(dialog.locator('textarea')).to_be_visible()
    # Save the actual screen focused on the quantity and request block.
    fld.scroll_into_view_if_needed(); page.screenshot(path=str(root/f'qa-{locale}-{width}-estimate.png'))
    fld.fill('65'); expect(dialog).to_contain_text(stock); expect(dialog.locator('textarea')).to_have_count(0)
    fld.fill('14.9'); expect(dialog.locator('textarea')).to_have_count(0)
    q.fill('no-such-product-714'); expect(dialog).to_contain_text(unknown)
    q.fill(''); card=dialog.locator('article').filter(has=page.locator('a[href="/products/salmon"]'))
    card.get_by_role('button',pressed=True).click()
    q.fill(''); roe_card=dialog.locator('article').filter(has=page.locator('a[href="/products/roe"]')); roe_card.get_by_role('button',name=compare,exact=True).click(); expect(dialog).to_contain_text(out); expect(dialog.locator('textarea')).to_have_count(0)
    # Screenshot the product comparison/search header at top.
    dialog.locator('section').first.evaluate('(el)=>{el.scrollTop=0;}'); assert dialog.locator('article').first.locator('..').bounding_box()['height']>=100; page.screenshot(path=str(root/f'qa-{locale}-{width}-products.png'))
    rect=dialog.bounding_box(); assert rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=width+1 and rect['y']+rect['height']<=height+1,rect
    assert dialog.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
    assert not writes,writes
    assert not outbound,outbound
    assert not errors,errors
    page.keyboard.press('Escape'); expect(dialog).not_to_be_visible(); expect(launcher).to_be_focused()
    results.append({'locale':locale,'viewport':[width,height],'stock_refused':True,'unknown_refused':True,'exact_kg':True,'copy_matches':True,'zero_external':True,'zero_writes':True,'no_pageerrors':True,'no_overflow':True,'keyboard_close_focus':True})
    context.close()
  browser.close()
print(json.dumps(results,ensure_ascii=False,indent=2))
(root/'browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
