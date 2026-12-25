"""Local read-only Chromium review. Start the isolated candidate on loopback first."""
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright, expect

base = "http://127.0.0.1:4187"
output = Path(os.environ.get("HORECA_BROWSER_QA_DIR", "outputs/customer-access-qa"))
output.mkdir(parents=True, exist_ok=True)
matrix = [
    (1440,900,"fr","Connexion","Inscription","Continuer avec Google"),
    (390,844,"ru","Вход","Регистрация","Продолжить с Google"),
    (390,844,"ar","تسجيل الدخول","إنشاء حساب","المتابعة باستخدام Google"),
    (390,844,"en","Sign in","Sign up","Continue with Google"),
    (390,844,"de","Anmelden","Registrieren","Mit Google fortfahren"),
]
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("HORECA_CHROMIUM_PATH"),headless=True,
        args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking"])
    for w,h,locale,login,signup,google in matrix:
        ctx=browser.new_context(viewport={"width":w,"height":h},service_workers="block")
        blocked=[]; posts=[]; errors=[]
        def intercept(route):
            req=route.request
            if not req.url.startswith(base+"/"):
                blocked.append(req.url);route.abort();return
            if req.method not in ["GET","HEAD"]:
                posts.append(req.method+" "+req.url);route.abort();return
            route.continue_()
        ctx.route("**/*",intercept)
        ctx.add_cookies([{"name":"rb_locale","value":locale,"url":base}])
        page=ctx.new_page();page.set_default_timeout(12000)
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(base+"/",wait_until="networkidle")
        if page.locator("[data-welcome-registration]").count():
            page.locator("[data-welcome-registration][open]").wait_for(state="visible");page.keyboard.press("Escape")
        link=page.locator('header a[href="/account/access"]')
        expect(link).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "Homepage overflows"
        header_bounds=link.bounding_box()
        assert header_bounds and header_bounds["width"]>=32, header_bounds
        link.click(); expect(page).to_have_url(base+"/account/access")
        page.wait_for_load_state("networkidle")
        assert page.locator("html").get_attribute("lang")==locale
        assert page.locator("html").get_attribute("dir")==("rtl" if locale=="ar" else "ltr")
        main=page.locator('main[aria-labelledby]').first
        card=main.locator("section").first
        expect(card).to_be_visible()
        expect(main.locator('input[name="email"]')).to_be_disabled()
        expect(main.locator('input[name="password"]')).to_be_disabled()
        expect(main.get_by_role("button",name=google,exact=True)).to_be_disabled()
        expect(main.locator('button[type="submit"]')).to_be_disabled()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "Access page overflows"
        assert card.evaluate("(el)=>el.scrollWidth <= el.clientWidth+1"),"Card overflows"
        page.wait_for_function('() => Array.from(document.querySelectorAll("main img")).every(el=>el.complete && el.naturalWidth>0)')
        assert main.locator('img[alt="Royal Baltic"]').evaluate("(el)=>el.complete && el.naturalWidth>0"), "Whale not loaded"
        assert main.locator('img[alt=""]').first.evaluate("(el)=>el.complete && el.naturalWidth>0"), "Background not loaded"
        main.get_by_role("button",name=signup,exact=True).first.click()
        expect(main.locator('input[name="name"]')).to_be_visible()
        expect(main.locator('input[name="name"]')).to_be_disabled()
        expect(main.get_by_role("button",name=signup,exact=True).first).to_have_attribute("aria-pressed","true")
        assert card.evaluate("(el)=>el.scrollWidth <= el.clientWidth+1"),"Signup card overflows"
        card.screenshot(path=str(output/f"signup-{locale}-{w}.png"))
        main.get_by_role("button",name=login,exact=True).first.click()
        expect(main.locator('input[name="name"]')).to_have_count(0)
        expect(main.get_by_role("button",name=login,exact=True).first).to_have_attribute("aria-pressed","true")
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=str(output/f"signin-{locale}-{w}.png"))
        card.screenshot(path=str(output/f"signin-card-{locale}-{w}.png"))
        assert not blocked and not posts and not errors, {"blocked":blocked,"posts":posts,"errors":errors}
        results.append({"locale":locale,"width":w,"height":h,"headerLink":header_bounds,"noPost":True,"externalRequests":0,"jsErrors":0,"rtl":locale=="ar","result":"PASS"})
        ctx.close()
    browser.close()

http=[]
for method,path,expected in [
    ("GET","/account/access",200),("HEAD","/account/access",200),
    ("POST","/account/access",503),("GET","/account",503),
    ("GET","/admin/store/login",200),("GET","/api/auth/get-session",200),
    ("POST","/api/auth/sign-up/email",503),("POST","/api/auth/sign-in/email",503),
    ("POST","/api/auth/sign-in/social",503),("GET","/api/auth/callback/google",503),
    ("GET","/api/auth/verify-email",503),("GET","/checkout",503),("GET","/api/orders",503)
]:
    try:
        rsp=urlopen(Request(base+path,method=method),timeout=10)
        status=rsp.status;body=rsp.read();headers=rsp.headers
    except HTTPError as e:
        status=e.code;body=e.read();headers=e.headers
    assert status==expected,(method,path,status,expected)
    if path=="/admin/store/login": assert "Вход Root Admin" in body.decode()
    if path=="/api/auth/get-session": assert body.strip()==b"null"
    if path=="/account/access" and method in ["GET","HEAD"]:
        assert "noindex" in headers.get("X-Robots-Tag","")
        assert "no-store" in headers.get("Cache-Control","")
    http.append({"method":method,"path":path,"status":status})
(output/"browser-results.json").write_text(json.dumps({"browser":results,"http":http},ensure_ascii=False,indent=2))
print(f"{len(results)}/{len(matrix)} browser configurations and {len(http)}/{len(http)} HTTP boundary checks passed")
