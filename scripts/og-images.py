"""Preview images (LinkedIn, WhatsApp...) for the project and publication pages (needs playwright + Chrome).

Photographs each page's own header, in light mode, with the short title. Run it after adding a page or
changing its short title or art, with the site already built:

    npm run build && npx astro preview --port 4321
    python scripts/og-images.py                      # writes src/assets/og/<id>.png
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/assets/og'
SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4321'
SIZE = {'width': 1200, 'height': 627}
CSS = '''
  .site-head, .site-foot, .back, .totop, .progress, .skip, .meta-row > :not(.label), .page-head .lede, .page-updated, .citation,
  .page-head .case-links, .page-head .btn, .page-head .grille { display: none !important }
  html, body { overflow: hidden !important }
  .page-head { position: fixed !important; inset: 0; z-index: 99; max-width: none !important; margin: 0 !important;
    border-radius: 0 !important; box-sizing: border-box; display: grid }
  .page-panel { display: grid !important; grid-template-columns: 1.15fr 1fr !important; align-items: center }
  .page-title { font-size: 62px !important; line-height: 1.08 !important; margin: 20px 0 28px !important; text-wrap: balance }
  .page-head .label { font-size: 16px !important; white-space: nowrap }
  .og-by { font-size: 26px; font-weight: 600; margin: 0 }
'''

OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for kind, folder in (('projects', 'projetos'), ('publications', 'publicacoes')):
        for source in sorted((ROOT / 'src/content' / kind).glob('*.md*')):
            page = browser.new_page(viewport=SIZE, reduced_motion='reduce', color_scheme='light')
            if not page.goto(f'{SITE}/{folder}/{source.stem}/').ok:
                print('no page, skipped:', source.stem)
                continue
            page.add_style_tag(content=CSS)
            page.evaluate('''() => {
              const [title, name] = document.title.split(' · ');
              const h1 = document.querySelector('.page-title');
              h1.textContent = title;
              h1.insertAdjacentHTML('afterend', `<p class="og-by">${name} · thejohn01.github.io</p>`);
            }''')
            page.wait_for_timeout(1500)
            page.screenshot(path=OUT / f'{source.stem}.png')
            print(source.stem)
            page.close()
    browser.close()
