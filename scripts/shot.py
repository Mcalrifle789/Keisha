from playwright.sync_api import sync_playwright

BASE = "C:/Users/hextu/OneDrive/Documents/Terminal GUIs/Keisha/scripts/"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1280, "height": 1000})
    page.goto("http://127.0.0.1:8779/setup")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(900)
    page.screenshot(path=BASE + "keisha-setup.png")
    # a tight shot of just the header blend
    page.locator(".setup-head").screenshot(path=BASE + "keisha-hero.png")
    browser.close()
    print("done")
