from playwright.sync_api import sync_playwright

BASE = "C:/Users/hextu/OneDrive/Documents/Terminal GUIs/Keisha/scripts/"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1680, "height": 950})
    page.goto("http://127.0.0.1:8779/")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1000)
    page.screenshot(path=BASE + "revamp-galaxy.png")

    # switch to Ocean theme to show wallpaper variety
    page.locator(".theme-swatch", has_text="Ocean").click()
    page.wait_for_timeout(500)
    page.screenshot(path=BASE + "revamp-ocean.png")

    # switch to Ember
    page.locator(".theme-swatch", has_text="Ember").click()
    page.wait_for_timeout(500)
    page.screenshot(path=BASE + "revamp-ember.png")

    browser.close()
    print("done")
