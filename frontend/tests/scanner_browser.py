"""Run against local Vite: python -m pip install playwright; python -m playwright install chrome msedge webkit; python frontend/tests/scanner_browser.py"""
import re
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright, expect


# Canvas video fixture: EAN-13 4006381333931, with guard bars and quiet zones.
CAMERA = """
navigator.mediaDevices.getUserMedia = async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 480;
  const ctx = canvas.getContext('2d');
  const left = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const invert = bits => [...bits].map(b => b === '1' ? '0' : '1').join('');
  const bars = '101' + [...'006381'].map((d,i) => 'LGLLGG'[i] === 'L' ? left[d] : [...invert(left[d])].reverse().join('')).join('')
    + '01010' + [...'333931'].map(d => invert(left[d])).join('') + '101';
  const draw = () => {
    ctx.fillStyle = 'white'; ctx.fillRect(0,0,640,480);
    ctx.fillStyle = 'black';
    [...bars].forEach((b,i) => { if (b === '1') ctx.fillRect(130+i*4+(window.shiftBars||0),150,4,150); });
  };
  draw();
  const stream = canvas.captureStream(10);
  const timer = setInterval(() => { if (stream.active) draw(); else clearInterval(timer); },100);
  return stream;
};
"""


def run(profile):
    with sync_playwright() as pw:
        engine = pw.webkit if profile == 'iPhone 13' else pw.chromium
        options = {} if engine == pw.webkit else {'channel': 'msedge' if profile == 'Edge' else 'chrome'}
        browser = engine.launch(**options)
        device = pw.devices[profile] if profile in pw.devices else {'viewport': {'width': 1366, 'height': 768}}
        page = browser.new_page(**device)
        page.set_default_timeout(15000)
        if profile != 'iPhone 13':
            page.add_init_script(CAMERA)
        page.route('**/api/auth/me', lambda route: route.fulfill(json={'user': {'name': 'Scanner Test'}}))
        calls, lookups = [], []

        def recognize(route):
            calls.append(route.request.post_data_json['image'])
            assert calls[-1].startswith('data:image/jpeg;base64,')
            route.fulfill(json={'barcode': {'found': True, 'barcode': '012345678905'}})

        def lookup(route):
            lookups.append(route.request.url.split('/')[-1])
            route.fulfill(json={'found': True, 'product': {'name': 'Fixture product', 'barcode': lookups[-1]}})

        page.route('**/api/vision/barcode', recognize)
        page.route('**/api/vision/barcode/*', lookup)
        button = lambda name: page.get_by_role('button', name=name, exact=True)
        page.goto('http://localhost:5173/scan')
        page.get_by_role('button', name=re.compile(r'Barcode(?: Scan a product barcode\.)?$')).click()
        if profile == 'iPhone 13':
            # Windows WebKit has no mediaDevices or canvas.captureStream.
            expect(page.get_by_text('Camera unavailable', exact=True)).to_be_visible()
            button('Enter Barcode Manually').click()
            manual = page.get_by_placeholder('Enter barcode')
            manual.fill('4006381333932')
            button('Continue').click()
            expect(page.get_by_text(re.compile('Invalid barcode'))).to_be_visible()
            manual.fill('4006381333931')
            button('Continue').click()
            expect(page.get_by_text('Source: Manual Barcode Entry')).to_be_visible()
            button('Confirm & Find Product').click()
            expect(page.get_by_text('Product Found', exact=True)).to_be_visible()
            assert lookups == ['4006381333931'] and not calls
            browser.close()
            return profile + ' (camera unavailable and manual lookup)'
        capture = button('Capture image')
        expect(capture).to_be_enabled()
        outline = page.locator('polygon').first
        original = outline.get_attribute('points')
        page.evaluate('window.shiftBars = 45')
        expect(outline).not_to_have_attribute('points', original)
        capture.click()
        button('Use Photo').click()
        field = page.get_by_label('Confirm Barcode Number')
        expect(field).to_have_value('4006381333931')
        assert not calls
        button('Re-read with AI').click()
        expect(field).to_have_value('012345678905')
        assert len(calls) == 1
        field.fill('4006381333931')
        button('Confirm & Find Product').click()
        expect(page.get_by_text('Product Found', exact=True)).to_be_visible()
        assert lookups == ['4006381333931']
        button('Scan Again').click()
        button('Scan with AI').click()
        button(re.compile('Use Photo')).click()
        expect(field).to_have_value('012345678905')
        assert len(calls) == 2
        button('Scan Again').click()
        # Hold the response until the app's real five-second timer expires.
        page.unroute('**/api/vision/barcode')
        page.route('**/api/vision/barcode', lambda route: None)
        button('Scan with AI').click()
        button(re.compile('Use Photo')).click()
        expect(page.get_by_text(re.compile('Analysis exceeded 5 seconds'))).to_be_visible(timeout=7000)
        manual = page.get_by_placeholder('Enter barcode')
        manual.fill('012345678904')
        button('Continue').click()
        expect(page.get_by_text(re.compile('Invalid barcode'))).to_be_visible()
        manual.fill('012345678905')
        button('Continue').click()
        expect(page.get_by_text('Source: Manual Barcode Entry')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        browser.close()
        return profile


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = {p: pool.submit(run, p) for p in ('Chrome', 'Pixel 7', 'Edge', 'iPhone 13')}
        failed = []
        for profile, job in jobs.items():
            try:
                print('PASS', job.result(), flush=True)
            except Exception as exc:
                print('FAIL', profile, str(exc), flush=True)
                failed.append(profile)
        raise SystemExit(bool(failed))

