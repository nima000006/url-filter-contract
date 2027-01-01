"""Real Chromium smoke checks on a production build. Install Playwright with pip first."""
import json
import os
import pathlib
import tempfile
from playwright.sync_api import sync_playwright, expect

passed=[]
def check(name, f):
    f()
    passed.append(name)
    print('PASS', name)
with sync_playwright() as p:
    opts={'headless':True, 'args':['--no-sandbox']}
    if os.getenv('CHROMIUM_PATH'): opts['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**opts)
    context=browser.new_context(viewport={'width':1200,'height':850}, accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(os.getenv('TEST_URL','http://127.0.0.1:4173/'))
    check('production app loads', lambda:expect(page.get_by_role('heading',name='URL Filter Contract')).to_be_visible())
    page.get_by_role('button',name='Compare actual output').click()
    check('manual defective output fails',lambda:expect(page.get_by_role('status')).to_contain_text('FAIL'))
    check('expected remaining duplicate sequence',lambda:expect(page.get_by_role('row',name='"tag"').get_by_role('cell').nth(0)).to_have_text('["typescript","react"]'))
    page.get_by_role('button',name='Safe reference').click()
    check('safe reference passes',lambda:expect(page.get_by_role('status')).to_contain_text('PASS'))
    page.get_by_role('button',name='Lossy object control').click()
    check('lossy object control fails',lambda:expect(page.get_by_role('status')).to_contain_text('FAIL'))
    with page.expect_download() as d:
        page.get_by_role('button',name='Download JSON report').click()
    dl=d.value
    def downloaded():
        with tempfile.TemporaryDirectory() as td:
            dest=pathlib.Path(td)/'report.json';dl.save_as(dest)
            report=json.loads(dest.read_text())
            assert report['schemaVersion']==1 and report['pass'] is False
            row=next(r for r in report['rows'] if r['key']=='tag')
            assert row['expected']==['typescript','react'] and row['observed']==['react']
            assert report['operations'][1]['key']=='page'
    check('download verifies source and observed filter values',downloaded)
    page.get_by_role('button',name='Add edit').click()
    page.get_by_role('button',name='Safe reference').click()
    check('invalid empty key gives error',lambda:expect(page.get_by_role('alert')).to_contain_text('cannot be empty'))
    page.get_by_role('button',name='Remove edit 3').click()
    page.get_by_role('button',name='Safe reference').click()
    check('valid edits after removal recover',lambda:expect(page.get_by_role('status')).to_contain_text('PASS'))
    page.get_by_label('Actual query or full HTTP(S) URL').fill('tag=typescript&tag=react&page=1&sort=recent&q=C%2B%2B')
    page.get_by_role('button',name='Compare actual output').click()
    check('absent empty field is detected',lambda:expect(page.get_by_role('row',name='"archived"')).to_contain_text('missing'))
    page.get_by_role('button',name='Reset sample').click()
    check('reset hides obsolete result',lambda:expect(page.get_by_role('status')).to_have_count(0))
    page.set_viewport_size({'width':375,'height':812})
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    passed.append('mobile avoids page overflow');print('PASS mobile avoids page overflow')
    page.get_by_label('Initial query or full HTTP(S) URL').focus()
    page.keyboard.press('Tab')
    check('Tab reaches first labelled action',lambda:expect(page.get_by_label('Action').first).to_be_focused())
    page.keyboard.press('Shift+Tab')
    check('Shift+Tab returns to source input',lambda:expect(page.get_by_label('Initial query or full HTTP(S) URL')).to_be_focused())
    page.get_by_role('button',name='Safe reference').click()
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    passed.append('mobile results avoid page overflow');print('PASS mobile results avoid page overflow')
    assert not errors, errors
    passed.append('no page errors');print('PASS no page errors')
    print('Chromium',browser.version,'checks',len(passed))
    browser.close()
