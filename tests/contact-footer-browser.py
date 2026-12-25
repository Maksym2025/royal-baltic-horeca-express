"""Local UI regression: mailto links intercepted before opening any mail application."""
from pathlib import Path
import json, os, re
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect
out=Path(os.environ.get('HORECA_BROWSER_QA_DIR','outputs/contact-footer-qa'));out.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:4181'
links=['https://www.instagram.com/royalbaltic.eu','https://t.me/royalbalticfish','https://www.facebook.com/royalbaltic.eu','https://youtube.com/@Royal-Baltic','https://wa.me/37255570029']
labels={
 'fr': {'contact':'Contactez-nous','name':'Nom','mail':'E-mail','message':'Message','submit':'Écrire','ok':'Vérifiez le message','subscribe':'Demander l’abonnement','subok':'Aucun abonnement n’est encore créé','chat':'Choisir des produits','signin':'Connexion'},
 'ru': {'contact':'Свяжитесь с нами','name':'Имя','mail':'Электронная почта','message':'Сообщение','submit':'Написать','ok':'Проверьте черновик','subscribe':'Запросить подписку','subok':'Подписка пока не оформлена','chat':'Подобрать товары','signin':'Вход'},
 'ar': {'contact':'تواصلوا معنا','name':'الاسم','mail':'البريد الإلكتروني','message':'الرسالة','submit':'كتابة رسالة','ok':'راجعوا المسودة','subscribe':'طلب الاشتراك','subok':'لم يُنشأ اشتراك بعد','chat':'اختيار المنتجات','signin':'تسجيل الدخول'},
 'en': {'contact':'Contact us','name':'Name','mail':'Email','message':'Message','submit':'Write email','ok':'Review the draft','subscribe':'Request subscription','subok':'No subscription has been created','chat':'Find products','signin':'Sign in'},
 'de': {'contact':'Kontaktieren Sie uns','name':'Name','mail':'E-Mail','message':'Nachricht','submit':'E-Mail schreiben','ok':'Prüfen Sie den Entwurf','subscribe':'Abonnement anfragen','subok':'Noch kein Abonnement erstellt','chat':'Produkte finden','signin':'Anmelden'},
}
banned=re.compile(r'\b(?:test(?:ing|shop|daten|bestellung)?|demo(?:nstration|formular)?|preview|fictional|fictif|fictives?|fiktiv\w*|vorschau)\b|тест\w*|демонстрац\w*|вымышл\w*|предпросмотр\w*|اختبار|تجريب|معاينة|افتراضي',re.I)
results=[]
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('HORECA_CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
  for loc,width,height in [('fr',1440,900),('ru',390,844),('ar',390,844),('en',1440,900),('de',390,844)]:
    context=browser.new_context(viewport={'width':width,'height':height},service_workers='block');external=[];writes=[];errors=[]
    def intercept(route):
      url=route.request.url
      if not url.startswith(base+'/'):
        external.append(url);route.abort();return
      if route.request.method not in ('GET','HEAD'):
        writes.append(route.request.method+' '+url);route.abort();return
      route.continue_()
    context.route('**/*',intercept)
    context.add_init_script("""window.__mailDrafts=[];document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.href.startsWith('mailto:')){e.preventDefault();window.__mailDrafts.push(a.href);}},true);""")
    context.add_cookies([{'name':'rb_locale','value':loc,'url':base}]);page=context.new_page();page.set_default_timeout(10000);page.on('pageerror',lambda e: errors.append(str(e)));page.goto(base+'/',wait_until='domcontentloaded');c=labels[loc]
    if page.locator("[data-welcome-registration]").count():
        page.locator("[data-welcome-registration][open]").wait_for(state="visible");page.keyboard.press("Escape")
    assert not banned.search(page.locator('body').inner_text()),loc
    contact=page.locator('#contact');expect(contact.get_by_role('heading',name=c['contact'])).to_be_visible();photo=contact.locator('img');photo.scroll_into_view_if_needed();page.wait_for_function("img => img.complete && img.naturalWidth===1942",arg=photo.element_handle());form=contact.locator('form');name=form.get_by_label(c['name']);email=form.get_by_label(c['mail']);message=form.get_by_label(c['message']);button=form.get_by_role('button',name=c['submit']);expect(button).to_be_enabled();contact.screenshot(path=str(out/f'{loc}-{width}-contact.png'))
    name.fill('Example Name');message.fill('Please provide information &bcc=invalid@example.org');email.fill('bad');button.click();assert page.evaluate('window.__mailDrafts.length')==0
    email.fill('customer@example.org');button.click();expect(form.get_by_role('status')).to_contain_text(c['ok']);drafts=page.evaluate('window.__mailDrafts');assert len(drafts)==1
    url=urlparse(drafts[0]);params=parse_qs(url.query);assert url.path=='sale@royal-baltic.com' and set(params)=={'subject','body'} and 'customer@example.org' in params['body'][0] and '&bcc=' in params['body'][0] and 'bcc' not in params
    assert form.locator('[name]').count()==0
    footer=page.locator('footer.market-footer');expect(footer).to_be_visible();actual=footer.locator('a[target="_blank"]').evaluate_all('(links)=>links.map(a=>a.href)');assert actual==links;assert footer.locator('a[target="_blank"]').evaluate_all('(links)=>links.every(a=>a.getBoundingClientRect().width>=44 && a.getBoundingClientRect().height>=44 && a.getAttribute("aria-label") && !a.innerText.trim() || a.getAttribute("aria-label")==="Facebook")')
    for link in footer.locator('a[target="_blank"]').all(): assert link.get_attribute('aria-label') and link.bounding_box()['width']>=44
    assert footer.locator('a[href="mailto:sale@royal-baltic.com"]').count()==1 and footer.locator('a[href="mailto:b2b@royal-baltic.eu"]').count()==1
    wave=footer.locator(':scope > svg');assert wave.is_visible() and wave.bounding_box()['height']>=60 and wave.locator('path').count()==1
    assert footer.locator('dl dt').count()==5 and footer.locator('dl dd').all_text_contents()==['09:00–18:00']*5
    assert footer.locator('.rb-footer-legal a[href="/legal"]').count()==1 and footer.locator('.rb-footer-legal a[href="/terms"]').count()==1 and footer.locator('.rb-footer-legal a[href="/privacy"]').count()==1
    sub=footer.locator('form');submail=sub.get_by_label(c['mail']);subbutton=sub.get_by_role('button',name=c['subscribe']);submail.fill('customer@example.org');subbutton.click();assert page.evaluate('window.__mailDrafts.length')==1
    sub.locator('input[type="checkbox"]').check();subbutton.click();expect(sub.get_by_role('status')).to_contain_text(c['subok']);drafts=page.evaluate('window.__mailDrafts');assert len(drafts)==2;url=urlparse(drafts[1]);assert url.path=='sale@royal-baltic.com' and 'customer@example.org' in parse_qs(url.query)['body'][0]
    assert sub.locator('[name]').count()==0;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1');footer.screenshot(path=str(out/f'{loc}-{width}-footer.png'))
    if width>780:
      a=form.bounding_box();b=contact.bounding_box();assert a['x']+a['width'] < b['x']+b['width']*.45,(a,b)
      a=footer.locator('dl').bounding_box();b=sub.bounding_box();assert (b['x']>a['x'] if loc!='ar' else b['x']<a['x']),(a,b)
    launcher=page.locator('[data-store-chat] > button');page.evaluate("const d=document.createElement('div');d.id='nl-badge-frame';document.body.appendChild(d)");r=launcher.bounding_box();assert r['y']+r['height']<=height-80+1;launcher.click();dialog=page.locator('[data-store-chat] dialog');expect(dialog.get_by_role('button',name=c['chat'])).to_be_visible();assert not banned.search(dialog.inner_text());page.keyboard.press('Escape')
    access=page.locator('header a[href="/account/access"]');expect(access).to_be_visible();access.click();expect(page).to_have_url(base+'/account/access');main=page.locator('main[aria-labelledby]');expect(main.get_by_role('heading',name=c['signin'],exact=True)).to_be_visible();assert main.locator('img[alt="Royal Baltic"]').evaluate('(el)=>{const r=el.getBoundingClientRect();return Math.abs(r.width-r.height)<1&&getComputedStyle(el).borderRadius==="50%"}')
    expect(main.locator('input[name="email"]')).to_be_disabled();assert not banned.search(main.inner_text());main.locator('section').first.screenshot(path=str(out/f'{loc}-{width}-auth.png'));expect(page.locator('#contact')).to_have_count(0)
    assert not external and not writes and not errors,(external,writes,errors);context.close();results.append({'locale':loc,'viewport':[width,height],'mailDrafts':2,'consentRequired':True,'publicCopyClean':True,'socialIcons':5,'days':5,'roundLogo':True,'zeroExternal':True,'zeroWrites':True})
  nojs=browser.new_context(java_script_enabled=False,service_workers='block');page=nojs.new_page();page.goto(base+'/',wait_until='domcontentloaded');assert page.locator('#contact form fieldset').get_attribute('disabled') is not None;assert page.locator('#contact form [name]').count()==0;assert page.locator('footer form fieldset').get_attribute('disabled') is not None;nojs.close();browser.close()
(out/'browser-results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False));print(json.dumps(results,indent=2,ensure_ascii=False))
