"""The monthly count (count.js), at the clock's real address with a stand-in for Float.

    python3 checks/count.py      (from the repo root, after `cd checks && npm install`)
"""
import json, mimetypes, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, "checks", "out"); os.makedirs(S, exist_ok=True)
axe = open(os.path.join(ROOT, "checks", "node_modules", "axe-core", "axe.min.js")).read()
HOME = "https://liquidclock.bitscribbles.com/"; fails = []; errs = []
def ok(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond: fails.append(msg)
def audit(q, el, tag):
    q.evaluate(axe); r = q.evaluate("e=>axe.run(document.querySelector(e),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id))", el)
    ok(not r, f"{tag} axe: {r or 'none'}")
def site(route):
    f = os.path.join(ROOT, route.request.url[len(HOME):].split("?")[0] or "index.html")
    if os.path.isfile(f): route.fulfill(path=f, content_type=mimetypes.guess_type(f)[0])
    else: route.fulfill(status=404)

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
    # `python3 checks/count.py Europe/Paris` runs one of the two alone
    for zone, ask in [z for z in (("America/Vancouver", False), ("Europe/Paris", True)) if z[0] in (sys.argv[1:] or z)]:
        c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id=zone, service_workers="block")
        c.add_init_script("try{const d=localStorage.getItem('__day');if(d){const T=Date.parse(d)-Date.now(),N=Date.now,D=Date;window.Date=class extends D{constructor(...a){a.length?super(...a):super(N()+T)}static now(){return N()+T}}}}catch(e){}")
        sent = []; answer = [503]
        def count(route):
            cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type"}
            if route.request.method == "OPTIONS": return route.fulfill(status=204, headers=cors)
            sent.append(json.loads(route.request.post_data)); route.fulfill(status=answer[0], headers=cors)
        c.route(HOME + "**", site); c.route("https://sync.bitscribbles.com/**", count)
        q = c.new_page(); q.on("pageerror", lambda e: errs.append(str(e)))
        def load(day, wait=1800):
            if q.url.startswith(HOME): q.evaluate("d=>localStorage.setItem('__day',d+'T20:00:00Z')", day)
            q.goto(HOME); q.wait_for_timeout(wait)
        q.goto(HOME + "manifest.json"); load("2027-02-03")
        card = q.locator("#cnt"); ok(not card.is_visible(), f"{zone}: the notice waits for the welcome")
        q.locator("#ob1 .obskip").click(); q.wait_for_timeout(400)
        ok(card.is_visible() and sent == [], "the notice shows, and nothing is sent"); audit(q, "#cnt", "notice")
        q.screenshot(path=S + f"/count-{'ask' if ask else 'tell'}.png")
        q.locator("#hub").click(); q.wait_for_timeout(500); ok(not card.is_visible(), "hidden while the settings are open")
        q.evaluate("document.getElementById('pn').classList.remove('open');const s=document.getElementById('say');s.innerHTML='<p>Tea</p>'"); q.wait_for_timeout(500)
        ok(not card.is_visible(), "it gives way to a nudge's words"); q.evaluate("document.getElementById('say').innerHTML=''"); ok(card.is_visible(), "and comes back after")
        load("2027-02-03"); ok(sent == [] and card.is_visible(), "opened again that day: nothing sent")
        load("2027-02-04"); ok(sent == ([] if ask else [{"app": "liquid-clock", "zone": zone, "first": True}]), "next day, unanswered: " + ("nothing" if ask else "one"))
        q.locator("#cntY").click(); q.wait_for_timeout(400); ok(len(sent) == 1 and not card.is_visible(), "yes: one sent, notice gone")
        load("2027-02-04"); ok(len(sent) == 1, "refused (503): not tried again that day")
        answer[0] = 201; load("2027-02-05"); load("2027-02-06"); ok(len(sent) == 2 and sent[1]["first"], "another day, then once a month")
        load("2027-03-01"); ok(len(sent) == 3 and sent[2]["first"] is False, "next month: one, not new")
        q.locator("#hub").click(); q.locator("#tCol").click(); q.wait_for_timeout(500)
        row = q.locator("#cntRow"); q.locator("text=What a count sends").click(); row.scroll_into_view_if_needed(); q.wait_for_timeout(300)
        ok(row.get_attribute("aria-checked") == "true", "Settings: the switch is on"); audit(q, "#pn", "Settings"); q.screenshot(path=S + "/count-settings.png")
        row.click(); ok(row.get_attribute("aria-checked") == "false", "switched off"); load("2027-04-01"); ok(len(sent) == 3 and not card.is_visible(), "off: nothing sent, no notice")
        q.evaluate("localStorage.removeItem('lc.count')"); q.goto(HOME + "?embed"); q.wait_for_timeout(1800); ok(len(sent) == 3 and not card.is_visible(), "inside another page: never")
        if not ask:
            ok(q.evaluate("['Europe/London','Atlantic/Canary','Asia/Nicosia','GB','UTC',''].every(z=>COUNT.askFirst(z,false))&&!COUNT.askFirst('Asia/Tokyo',false)&&COUNT.askFirst('Asia/Tokyo',true)"), "Europe, unknown places and Global Privacy Control ask first")
        c.close()
    ok(not errs, f"no page errors {errs or ''}"); b.close()
print("\n" + ("All checks passed." if not fails else f"{len(fails)} failed."))
