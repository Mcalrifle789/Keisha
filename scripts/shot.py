from playwright.sync_api import sync_playwright

BASE = "C:/Users/hextu/OneDrive/Documents/Terminal GUIs/Keisha/scripts/"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1360, "height": 640})  # deliberately short

    # SETUP: confirm we can scroll to the bottom (Save button)
    page.goto("http://127.0.0.1:8779/setup")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=BASE + "sc-setup-top.png")
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(400)
    page.screenshot(path=BASE + "sc-setup-bottom.png")

    # APP: confirm page scrolls to reach prompt/bottom
    page.goto("http://127.0.0.1:8779/")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(900)
    page.screenshot(path=BASE + "sc-app-top.png")
    page.locator(".brand").screenshot(path=BASE + "sc-brand.png")
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(400)
    page.screenshot(path=BASE + "sc-app-bottom.png")

    browser.close()
    print("done")
