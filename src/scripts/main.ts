// Ponto de entrada do JavaScript do site (incluído em Base.astro).
import { initAscii } from './ascii-condense';
import { initDials } from './dials';
import { initLiquidGlass } from './liquid-glass';
import { initMotionToggle } from './motion-toggle';
import { currentTheme, initThemeToggle } from './theme-toggle';

// A refração é um extra sobre o vidro do CSS: espera que a página esteja pronta, para não atrasar a leitura.
if ('requestIdleCallback' in window) requestIdleCallback(initLiquidGlass, { timeout: 2000 });
else setTimeout(initLiquidGlass, 200);
initDials();
initMotionToggle();

const ascii = initAscii(currentTheme);

const root = document.documentElement;

/** Cor da barra do browser no telemóvel, igual ao fundo da página. */
function syncThemeColor(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--ground').trim();
}
syncThemeColor();

initThemeToggle(() => {
  syncThemeColor();
  ascii.repaint();
  ascii.replayVisible();
});

// Imprimir ou guardar em PDF: sempre no modo claro e com a arte completa.
addEventListener('beforeprint', () => {
  const dusk = root.classList.contains('dusk');
  root.classList.remove('dusk');
  ascii.finish();
  addEventListener(
    'afterprint',
    () => {
      root.classList.toggle('dusk', dusk);
      ascii.repaint();
    },
    { once: true },
  );
});

// O menu do telemóvel fecha ao escolher uma secção (fora dele, o browser já o fecha sozinho).
const menu = document.getElementById('menu');
menu?.addEventListener('click', (event) => {
  if ((event.target as Element).closest('a')) menu.hidePopover();
});

// Tabelas e gráficos mais largos do que o ecrã: chega-se lá com o teclado, mas só quando há o que deslocar.
const scrollers = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    if (target.scrollWidth > target.clientWidth + 1) target.setAttribute('tabindex', '0');
    else target.removeAttribute('tabindex');
  }
});
for (const el of document.querySelectorAll('.svg-scroll, .prose table:not(.sr-only table)')) scrollers.observe(el);

// Linha de progresso por baixo do cabeçalho. O CSS trata dela com linhas do tempo de scroll;
// onde isso não existe (ou com movimento reduzido), acompanha o scroll aqui.
const cssDrivesProgress =
  CSS.supports('animation-timeline: scroll()') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!cssDrivesProgress) {
  let queued = false;
  const update = (): void => {
    queued = false;
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', String(max > 0 ? Math.min(1, scrollY / max) : 0));
  };
  root.classList.add('js-progress');
  update();
  addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  addEventListener('resize', update);
}
