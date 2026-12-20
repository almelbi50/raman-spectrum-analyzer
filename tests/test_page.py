"""The built page in a headless browser: examples, both languages, no script errors, no horizontal scroll on a phone."""
import os

import pytest

sync_api = pytest.importorskip("playwright.sync_api")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file:///" + os.path.join(ROOT, "dist", "raman-analyzer.html").replace(os.sep, "/").lstrip("/")


def test_built_page_is_current():
    with open(os.path.join(ROOT, "dist", "raman-analyzer.html"), encoding="utf-8") as fh:
        page = fh.read()
    with open(os.path.join(ROOT, "src", "core.js"), encoding="utf-8") as fh:
        assert fh.read().replace("</script", "<\\/script") in page


@pytest.mark.parametrize("width", [390, 1280])
def test_examples_run_without_errors(width):
    errors = []
    with sync_api.sync_playwright() as p:
        browser = p.chromium.launch()
        pg = browser.new_page(viewport={"width": width, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(URL)
        for _ in range(2):
            for demo in ("#demo1", "#demo2", "#demo3"):
                pg.click(demo, timeout=60000)
                pg.wait_for_function("document.querySelectorAll('#samples tr').length > 1", timeout=120000)
                pg.wait_for_timeout(300)
            assert not pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
            pg.click("#lang")
        browser.close()
    assert not errors
