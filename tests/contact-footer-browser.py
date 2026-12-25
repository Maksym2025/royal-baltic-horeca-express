"""Local-only UI regression. Start a credential-free Netlify candidate on loopback first."""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright, expect

out=Path(os.environ.get('HORECA_BROWSER_QA_DIR','outputs/contact-footer-qa'));out.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:4181'
links=['https://www.instagram.com/royalbaltic.eu','https://t.me/royalbalticfish','https://www.facebook.com/royalbaltic.eu','https://youtube.com/@Royal-Baltic','https://wa.me/37255570029']
labels={
 'fr': {'contact':'Contactez-nous','name':'Nom','mail':'E-mail','message':'Message','submit':'Envoyer (test)','ok':'Aucun message envoyé','subscribe':'S’abonner (test)','subok':'Aucun abonnement créé','invalid':'adresse fictive','chat':'Choisir des produits'},
 'ru': {'contact':'Свяжитесь с нами','name':'Имя','mail':'Электронная почта','message':'Сообщение','submit':'Отправить (тест)','ok':'Сообщение не отправлено','subscribe':'Подписаться (тест)','subok':'Подписка не оформлена','invalid':'вымышленный адрес','chat':'Подобрать товары'},
 'ar': {'contact':'تواصلوا معنا','name':'الاسم','mail':'البريد الإلكتروني','message':'الرسالة','submit':'إرسال (اختبار)','ok':'لم ترسل أي رسالة','subscribe':'اشتراك (اختبار)','subok':'لم يُنشأ اشتراك','invalid':'عنواناً افتراضياً','chat':'اختيار المنتجات'},
}
results=[]
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('HORECA_CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
  for loc,width,height in [('fr',1440,900),('ru',390,844),('ar',390,844)]:
    context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
    external=[]; writes=[]; errors=[]
    def intercept(route):
      url=route.request.url
      if not url.startswith(base+'/'):
        external.append(url);route.abort();return
      if route.request.method not in ('GET','HEAD'):
        writes.append(route.request.method+' '+url);route.abort();return
      route.continue_()
    context.route('**/*',intercept)
    context.add_cookies([{'name':'rb_locale','value':loc,'url':base}])
    page=context.new_page();page.set_default_timeout(10000);page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base+'/',wait_until='domcontentloaded'); c=labels[loc]
    contact=page.locator('#contact');expect(contact).to_be_visible();expect(contact.get_by_role('heading',name=c['contact'])).to_be_visible()
    photo=contact.locator('img');photo.scroll_into_view_if_needed();expect(photo).to_be_visible();page.wait_for_function("img => img.complete && img.naturalWidth===1942",arg=photo.element_handle())
    assert photo.get_attribute('src')=='/images/contact-captain-salmon.webp'
    contact.scroll_into_view_if_needed();page.screenshot(path=str(out/f'{loc}-{width}-contact.png'))
    form=contact.locator('form');name=form.get_by_label(c['name']);email=form.get_by_label(c['mail']);message=form.get_by_label(c['message']);button=form.get_by_role('button',name=c['submit']);expect(button).to_be_enabled()
    name.fill('Demo User');message.fill('Fictional test only')
    # Non-reserved domains must not be accepted as a real test. Never test a real address.
    email.fill('demo@fiction.test');button.click();expect(form.get_by_role('status')).to_contain_text(c['invalid']);expect(email).to_have_value('demo@fiction.test')
    email.fill('demo@example.com');button.click();expect(form.get_by_role('status')).to_contain_text(c['ok']);expect(name).to_have_value('');expect(message).to_have_value('');expect(email).to_have_value('')
    assert form.locator('[name]').count()==0
    page.screenshot(path=str(out/f'{loc}-{width}-contact-status.png'))
    footer=page.locator('footer.market-footer');expect(footer).to_be_visible()
    actual=footer.locator('a[target="_blank"]').evaluate_all('(links)=>links.map(a=>a.href)');assert actual==links,actual
    assert footer.locator('a[href="/legal"]').count()==1 and footer.locator('a[href="/terms"]').count()==1 and footer.locator('a[href="/privacy"]').count()==1
    assert footer.locator('a[href="/#catalog"]').count()==1
    assert '09:00–18:00' in footer.inner_text()
    sub=footer.locator('form');submail=sub.get_by_label(c['mail']);subbutton=sub.get_by_role('button',name=c['subscribe']);
    a=submail.bounding_box();b=subbutton.bounding_box();assert a and b and a['y']+a['height'] <= b['y']-1,(a,b);assert a['width'] >= 250,(a,b)
    if width>780: assert abs(a['width']-b['width']) <= 1,(a,b)
    submail.fill('demo@fiction.test');subbutton.click();expect(sub.get_by_role('status')).to_contain_text(c['invalid']);submail.fill('demo@example.com');subbutton.click();expect(sub.get_by_role('status')).to_contain_text(c['subok']);expect(submail).to_have_value('');assert sub.locator('[name]').count()==0
    footer.scroll_into_view_if_needed();page.screenshot(path=str(out/f'{loc}-{width}-footer.png'))
    # Full sections checked for horizontal overflow and photo/form separation.
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    if width>780:
      a=form.bounding_box();b=contact.bounding_box();assert a['x'] < b['x'] + b['width'] * .1 and a['x']+a['width'] < b['x']+b['width']*.45,(a,b)
    else:
      a=form.bounding_box();b=photo.bounding_box();assert b['y']+b['height']<=a['y']+1,(a,b)
    if loc=='ar': assert page.locator('html').get_attribute('dir')=='rtl'
    # Old chat remains present and safe, badge clearance remains unchanged.
    page.evaluate("const d=document.createElement('div');d.id='nl-badge-frame';document.body.appendChild(d)")
    launcher=page.locator('[data-store-chat] > button');expect(launcher).to_be_visible();r=launcher.bounding_box();assert r['y']+r['height']<=height-80+1,r
    if width <= 780:
      # Their x spans must not intersect even when vertically aligned on screen.
      for action in (button, subbutton):
        a=action.bounding_box();assert a['x']+a['width'] <= r['x']+1 or r['x']+r['width'] <= a['x']+1,(a,r)
    launcher.click();dialog=page.locator('[data-store-chat] dialog');expect(dialog).to_be_visible();expect(dialog.get_by_role('button',name=c['chat'])).to_be_visible();page.keyboard.press('Escape');expect(launcher).to_be_focused()
    assert not external,external;assert not writes,writes;assert not errors,errors
    # Homepage-only contact: catalog detail must retain footer without extra contact form.
    page.goto(base+'/products/salmon',wait_until='domcontentloaded');expect(page.locator('footer.market-footer')).to_be_visible();expect(page.locator('#contact')).to_have_count(0)
    results.append({'locale':loc,'viewport':[width,height],'photo_1942':True,'contact_test':True,'subscribe_test':True,'socials_exact':True,'legal_retained':True,'chat_badge_safe':True,'home_contact_only':True,'zero_external':True,'zero_writes':True,'zero_errors':True,'no_overflow':True})
    context.close()
  # Without JavaScript, form controls stay disabled and have no submitted field names.
  nojs=browser.new_context(java_script_enabled=False,service_workers='block');page=nojs.new_page();page.goto(base+'/',wait_until='domcontentloaded');assert page.locator('#contact form fieldset').get_attribute('disabled') is not None;assert page.locator('#contact form [name]').count()==0;assert page.locator('footer form fieldset').get_attribute('disabled') is not None;nojs.close()
  browser.close()
(out/'browser-results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False));print(json.dumps(results,indent=2,ensure_ascii=False))
