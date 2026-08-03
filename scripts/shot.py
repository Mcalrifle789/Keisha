from playwright.sync_api import sync_playwright

BASE = "C:/Users/hextu/OneDrive/Documents/Terminal GUIs/Keisha/scripts/"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1680, "height": 950})
    page.goto("http://127.0.0.1:8779/")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(900)

    page.locator('.cmd[data-cmd="palette"]').click()
    page.wait_for_timeout(250)
    page.locator('.cmd[data-cmd="theme"]').click()   # should replace, not stack
    page.wait_for_timeout(250)
    n_open = page.locator('.cmd-menu').count()
    print("menus open after switching:", n_open)
    page.screenshot(path=BASE + "menu-single.png")

    # apply Ocean via the theme dropdown -> menu should close + theme change
    page.locator('.cmd-menu .cm-item', has_text="Ocean").click()
    page.wait_for_timeout(500)
    print("menus open after picking:", page.locator('.cmd-menu').count())
    page.screenshot(path=BASE + "menu-applied.png")

    browser.close()
    print("done")
