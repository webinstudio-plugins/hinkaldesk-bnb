import os, json
from playwright.sync_api import sync_playwright

URL = "https://hinkaldesk-bnb.pages.dev"
OUT = r"c:\Users\user\Desktop\work\수익실행_202612\bnb-privacy-hinkal\qa_shots"
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    resp = page.goto(URL, wait_until="networkidle", timeout=45000)
    page.wait_for_timeout(3500)

    desktop_metrics = page.evaluate("""() => ({
        title: document.title,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        scrollHeight: document.documentElement.scrollHeight,
        bodyLen: document.body.innerText.length
    })""")
    page.screenshot(path=os.path.join(OUT, "01_desktop_hero.png"), full_page=False)

    page.evaluate("window.scrollTo(0, Math.min(900, document.body.scrollHeight * 0.42))")
    page.wait_for_timeout(800)
    page.screenshot(path=os.path.join(OUT, "02_desktop_mid.png"), full_page=False)

    page.evaluate("window.scrollTo(0, Math.max(0, document.body.scrollHeight - 900))")
    page.wait_for_timeout(800)
    page.screenshot(path=os.path.join(OUT, "03_desktop_bot.png"), full_page=False)

    page.set_viewport_size({"width": 1280, "height": 720})
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(600)
    page.screenshot(path=os.path.join(OUT, "hackquest_card_1280x720.png"), full_page=False)

    page.set_viewport_size({"width": 390, "height": 844})
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(800)
    mobile_metrics = page.evaluate("""() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
    })""")
    page.screenshot(path=os.path.join(OUT, "04_mobile_390.png"), full_page=False)

    logo_page = browser.new_page(viewport={"width": 512, "height": 512})
    logo_page.set_content("""
    <html><body style="margin:0;width:512px;height:512px;background:#101935;display:flex;align-items:center;justify-content:center;">
      <svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
        <rect width="512" height="512" fill="#101935"/>
        <rect x="30" y="30" width="452" height="452" rx="38" fill="#17244B" stroke="#22D3EE" stroke-width="8"/>
        <path d="M160 120 L160 320 M352 120 L352 320 M160 220 L352 220" stroke="#EEF2F7" stroke-width="26" stroke-linecap="round"/>
        <circle cx="256" cy="220" r="34" fill="#22D3EE" stroke="#101935" stroke-width="10"/>
        <text x="256" y="400" text-anchor="middle" fill="#EEF2F7" font-size="36" font-weight="800" letter-spacing="5" font-family="Arial,sans-serif">HINKALDESK</text>
        <text x="256" y="440" text-anchor="middle" fill="#22D3EE" font-size="20" font-weight="700" letter-spacing="6" font-family="Arial,sans-serif">BNB CHAIN · MCP</text>
      </svg>
    </body></html>
    """)
    logo_page.screenshot(path=os.path.join(OUT, "logo_512.png"))

    browser.close()
    print(json.dumps({
        "status": resp.status if resp else None,
        "desktop": desktop_metrics,
        "mobile": mobile_metrics,
        "errors": errors
    }, indent=2))
