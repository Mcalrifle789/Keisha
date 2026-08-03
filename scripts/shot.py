from playwright.sync_api import sync_playwright

BASE = "C:/Users/hextu/OneDrive/Documents/Terminal GUIs/Keisha/scripts/"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1680, "height": 950})
    page.goto("http://127.0.0.1:8779/")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(900)
    page.screenshot(path=BASE + "keisha-app.png")

    # seed a couple of chat lines, then hide the boxes to reveal the chat
    page.locator("#input").click()
    page.locator("#input").type("Write me a haiku about galaxies")
    page.keyboard.press("Enter")
    page.wait_for_timeout(600)
    page.locator("#focus-toggle").click()
    page.wait_for_timeout(500)
    page.screenshot(path=BASE + "keisha-focus.png")

    browser.close()
    print("screenshots done")
