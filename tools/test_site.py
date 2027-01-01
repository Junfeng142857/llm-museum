"""Browser smoke test. Run after tools/preview.py --standalone, or give a deployed URL."""
import argparse
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright, expect


def smoke(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.goto(url, wait_until="load")
    doc = json.loads(page.locator('#catalog').text_content())
    exhibits = [x for h in doc['halls'] for x in h['exhibits']]
    expect(page.locator('.cards a')).to_have_count(len(doc['halls']))
    published = page.locator('.atrium time')
    stamp = datetime.fromisoformat(published.get_attribute('datetime').replace('Z', '+00:00'))
    local = stamp.astimezone(timezone(timedelta(hours=8)))
    months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
    assert published.inner_text().replace('Sept ', 'Sep ') == f"{local.day} {months[local.month-1]} {local.year}"
    page.evaluate('document.fonts.ready')
    check_width = "() => document.documentElement.scrollWidth <= window.innerWidth + 1"
    assert page.evaluate(check_width), 'horizontal overflow'
    assert page.evaluate('Array.from(document.images).every(img=>img.complete && img.naturalWidth>0)')
    # A guided visit must reach every label, including the single-exhibit hall.
    page.locator('.visit a').click()
    expect(page.locator('.hall')).to_be_visible()
    expect(published).to_have_count(0)
    for ex in exhibits:
        expect(page.locator('.label h2')).to_have_text(ex['name'])
        assert page.evaluate(check_width), ex['id']
        panel = page.locator('.apparatus')
        expect(panel).to_be_visible()
        slider = panel.locator('input[type=range]')
        if slider.count():
            slider.press('End')
            assert slider.input_value() == slider.get_attribute('max')
            slider.press('Home')
            assert slider.input_value() == slider.get_attribute('min')
        else:
            btns = panel.locator('button')
            assert btns.count() >= 2
            for btn in btns.all():
                btn.evaluate('b => b.click()')
                expect(btn).to_have_attribute("aria-pressed", "true")
        assert panel.locator('p').inner_text().strip()
        assert not errors, errors
        page.locator('.guide .primary').click()
    expect(page.locator('.lobby')).to_be_visible()
    # Search, deep linking, saving, local persistence, collection filters and navigation.
    page.locator('button[data-action=search]').click()
    page.locator('#query').fill(exhibits[0]['name'])
    page.locator('#matches a').first.click()
    expect(page.locator('.label h2')).to_have_text(exhibits[0]['name'])
    page.locator('.label .save').click()
    page.reload()
    expect(page.locator('.label .save')).to_have_attribute("aria-pressed", "true")
    page.locator('.actions a[href="#saved"]').click()
    expect(page.locator('.entry')).to_have_count(1)
    page.locator('.entry button').click()
    expect(page.locator('.entry')).to_have_count(0)
    page.locator('a[href="#collection"]').last.click()
    expect(page.locator('.entry')).to_have_count(len(exhibits))
    page.locator('#scope').select_option(doc['halls'][0]['id'])
    expect(page.locator('.entry')).to_have_count(len(doc['halls'][0]['exhibits']))
    page.locator('#filter').fill('qzz000zzq')
    expect(page.locator('.entry')).to_have_count(0)
    phone = page.locator('[data-action=menu]').is_visible()
    if phone:
        page.locator('[data-action=menu]').click()
    page.locator('a[href="#timeline"]').click()
    expect(page.locator('.year .entry')).to_have_count(len(exhibits))
    page.locator('.years button').last.click()
    assert page.evaluate(check_width)
    page.locator('header .logo').click()
    page.locator('[data-action=zoom]').click()
    expect(page.locator('dialog')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('dialog')).not_to_be_visible()
    if phone:
        page.locator('[data-action=menu]').click()
    page.locator('[data-action=halls]').click()
    page.locator('.flyout a').first.click()
    expect(page.locator('.hall')).to_be_visible()
    if phone and len(doc['halls'][0]['exhibits']) > 1:
        page.locator('#choice').select_option(exhibits[1]['id'])
        expect(page.locator('.label h2')).to_have_text(exhibits[1]['name'])
    page.locator('footer a[href="#about"]').click()
    expect(page.locator('.about')).to_be_visible()
    assert page.evaluate(check_width)
    page.locator('header .logo').click()
    page.locator('[data-action=random]').click()
    expect(page.locator('.label')).to_be_visible()
    assert not errors, errors
    print(f"Passed at {page.viewport_size['width']}px · {len(exhibits)} exhibits, controls and navigation", flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('url', nargs='?', default=(Path(__file__).resolve().parents[1]/'dist/LLM-Museum.html').as_uri())
    cli.add_argument('--widths', nargs='+', type=int, default=[1440,390])
    args = cli.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for width in args.widths:
            tab=browser.new_page(viewport=dict(width=width,height=850))
            tab.set_default_timeout(4500)
            smoke(tab, args.url)
            tab.close()
        browser.close()
