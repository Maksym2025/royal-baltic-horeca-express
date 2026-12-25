"""Isolated browser acceptance for the first-visit glass welcome dialog."""
from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright,expect
base = "http://127.0.0.1:4181"
out = Path(os.environ.get("HORECA_BROWSER_QA_DIR","outputs/welcome-registration"));out.mkdir(parents=True,exist_ok=True)
matrix=[("ru",1440,900,"Регистрация","Закрыть"),("en",390,844,"Sign up","Close"),("fr",1280,720,"Inscription","Fermer"),("de",360,640,"Registrieren","Schließen"),("ar",390,844,"إنشاء حساب","إغلاق")]
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("HORECA_CHROMIUM_PATH"),headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking"])
    for locale,w,h,signup,close in matrix:
        ctx=browser.new_context(viewport={"width":w,"height":h},service_workers="block")
        blocked=[];errors=[]
        def intercept(r):
            if not r.request.url.startswith(base+"/") or r.request.method not in ["GET","HEAD"]:
                blocked.append(r.request.method+" "+r.request.url);r.abort();return
            r.continue_()
        ctx.route("**/*",intercept);ctx.add_cookies([{"name":"rb_locale","value":locale,"url":base}])
        page=ctx.new_page();page.on("pageerror",lambda e: errors.append(str(e)));page.goto(base+"/")
        dlg=page.locator("[data-welcome-registration]");expect(dlg).to_be_visible()
        expect(dlg.get_by_role("heading",name=signup,exact=True)).to_be_visible()
        expect(dlg.locator('input[name=name]')).to_be_disabled()
        expect(dlg.locator('input[name=email]')).to_be_disabled()
        expect(dlg.locator('button[type=submit]')).to_be_disabled()
        expect(dlg.locator('button').filter(has_text="Google")).to_be_disabled()
        expect(dlg.locator('img[alt="Royal Baltic"]')).to_be_visible()
        assert dlg.locator('img[alt="Royal Baltic"]').evaluate('(el)=>getComputedStyle(el).borderRadius==="50%"')
        b=dlg.bounding_box();assert abs(b["x"]+b["width"]/2-w/2)<3 and abs(b["y"]+b["height"]/2-h/2)<3,b
        assert b["width"]<=w-20 and b["height"]<=h-20,b
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert dlg.evaluate("(el)=>getComputedStyle(el,'::backdrop').backgroundColor")=="rgba(9, 24, 38, 0.14)"
        assert dlg.locator("section").evaluate("(el)=>getComputedStyle(el).backgroundImage.includes('0.84')")
        page.screenshot(path=str(out/f"{locale}-{w}.png"))
        if locale=="ru": dlg.get_by_role("button",name=close,exact=True).click()
        else: page.keyboard.press("Escape")
        expect(dlg).not_to_be_visible()
        expect(page.locator('header a[href="/account/access"]')).to_be_visible()
        assert page.evaluate("sessionStorage.getItem('rb-welcome-registration-v1')")=="1"
        page.reload();expect(dlg).not_to_be_visible()
        page.locator('header a[href="/account/access"]').click();expect(page).to_have_url(base+"/account/access")
        expect(page.locator("main[aria-labelledby]")).to_be_visible()
        assert page.locator("[data-welcome-registration]").count()==0
        assert not blocked and not errors,(blocked,errors)
        ctx.close();results.append({"locale":locale,"viewport":[w,h],"centered":True,"closeAndReload":True,"accountLink":True,"noWrites":True,"noExternal":True})
    ctx=browser.new_context(java_script_enabled=False,service_workers="block");page=ctx.new_page();page.goto(base+"/");expect(page.locator("[data-welcome-registration]")).not_to_be_visible();ctx.close()
    browser.close()
(out/"results.json").write_text(json.dumps(results,indent=2))
print(f"{len(results)}/{len(matrix)} desktop/mobile/RTL; no-JS nonblocking passed")
