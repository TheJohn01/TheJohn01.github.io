// Vidro líquido e gotas-lente do Dewpoint (adaptado do script do Poster).
// 1. No Chromium, cada elemento .lens ganha um filtro SVG de deslocamento dentro do backdrop-filter:
//    o vidro (.glass) curva para dentro a faixa junto à margem; as gotas (.drop) ampliam o que está por baixo.
//    Safari e Firefox ficam com o desfoque, a saturação e o rebordo do CSS, que continuam a ler-se como vidro.
// 2. O rebordo especular do vidro vira-se para o ponteiro.

const SVG_NS = 'http://www.w3.org/2000/svg';

function isChromium(): boolean {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData
    ?.brands;
  // Atalho: os filtros SVG no backdrop-filter só aparecem no Chromium.
  return brands?.some((b) => /Chromium/.test(b.brand)) ?? /Chrome\//.test(navigator.userAgent);
}

/** O mapa é suave: calculá-lo a metade da resolução (o feImage estica-o) custa 4 vezes menos. */
const MAP_SCALE = 2;

/**
 * Mapa de deslocamento (R e G = 128 + vetor × 127), com a geometria em píxeis do elemento (w × h).
 * 'rect' curva para dentro a faixa junto à margem; 'sphere' amostra mais perto do centro, o que amplia.
 */
function displacementMap(w: number, h: number, kind: 'rect' | 'sphere', radius: number): string {
  const cw = Math.ceil(w / MAP_SCALE);
  const ch = Math.ceil(h / MAP_SCALE);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const image = ctx.createImageData(cw, ch);
  const d = image.data;
  const band = Math.max(1, Math.min(radius * 0.9, Math.min(w, h) / 2));
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const px = ((x + 0.5) * w) / cw - w / 2;
      const py = ((y + 0.5) * h) / ch - h / 2;
      let vx = 0;
      let vy = 0;
      if (kind === 'sphere') {
        const R = w / 2;
        const rho = Math.hypot(px, py) / R;
        if (rho < 1) {
          const k = 0.45 * (1 - rho * rho);
          vx = (-px / R) * k;
          vy = (-py / R) * k;
        }
      } else {
        const qx = Math.abs(px) - (w / 2 - radius);
        const qy = Math.abs(py) - (h / 2 - radius);
        const inside = -(Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - radius);
        if (inside > 0 && inside < band) {
          let nx: number;
          let ny: number;
          if (qx > 0 && qy > 0) {
            const l = Math.hypot(qx, qy);
            nx = (qx / l) * Math.sign(px);
            ny = (qy / l) * Math.sign(py);
          } else if (qx > qy) {
            nx = Math.sign(px);
            ny = 0;
          } else {
            nx = 0;
            ny = Math.sign(py);
          }
          const s = (1 - inside / band) ** 2;
          vx = -nx * s;
          vy = -ny * s;
        }
      }
      const i = (y * cw + x) * 4;
      d[i] = 128 + vx * 127;
      d[i + 1] = 128 + vy * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  return el;
}

export function initLiquidGlass(): void {
  const lenses = [...document.querySelectorAll<HTMLElement>('.lens')];
  const glasses = [...document.querySelectorAll<HTMLElement>('.glass')];

  if (lenses.length > 0 && isChromium()) {
    const svg = svgEl('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
    svg.style.position = 'absolute';
    const defs = svgEl('defs', {});
    svg.append(defs);
    document.body.append(svg);

    const css = getComputedStyle(document.documentElement);
    const blur = css.getPropertyValue('--glass-blur').trim() || '14px';
    const refraction = parseFloat(css.getPropertyValue('--glass-refraction')) || 32;
    let count = 0;
    const filters = new Map<HTMLElement, SVGFilterElement>();
    const sizes = new Map<HTMLElement, string>();

    const build = (el: HTMLElement): void => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (!w || !h || sizes.get(el) === `${w}x${h}`) return;
      sizes.set(el, `${w}x${h}`);
      const sphere = el.classList.contains('drop');
      const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      const id = `lens${count++}`;
      const filter = svgEl('filter', {
        id,
        x: 0,
        y: 0,
        width: w,
        height: h,
        filterUnits: 'userSpaceOnUse',
        'color-interpolation-filters': 'sRGB',
      });
      filter.append(
        svgEl('feImage', {
          href: displacementMap(w, h, sphere ? 'sphere' : 'rect', radius),
          x: 0,
          y: 0,
          width: w,
          height: h,
          result: 'm',
          preserveAspectRatio: 'none',
        }),
        svgEl('feDisplacementMap', {
          in: 'SourceGraphic',
          in2: 'm',
          scale: sphere ? w / 2 : refraction,
          xChannelSelector: 'R',
          yChannelSelector: 'G',
        }),
      );
      filters.get(el)?.remove();
      filters.set(el, filter);
      defs.append(filter);
      el.style.backdropFilter = sphere ? `url(#${id}) brightness(1.12)` : `url(#${id}) blur(${blur}) saturate(1.8)`;
    };

    lenses.forEach(build);
    // O painel muda de tamanho com o ecrã: o mapa acompanha quando o redimensionamento pára
    // (refazê-lo a cada frame, com cerca de um milhão de píxeis, engasgava o arrastar da janela).
    let timer = 0;
    new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => lenses.forEach(build), 150);
    }).observe(document.body);
  }

  // O rebordo especular vira-se para o ponteiro; sem ponteiro, deriva sozinho (CSS).
  if (glasses.length > 0) {
    addEventListener(
      'pointermove',
      (event) => {
        for (const el of glasses) {
          const box = el.getBoundingClientRect();
          el.style.setProperty('--lx', `${(((event.clientX - box.left) / box.width) * 100).toFixed(1)}%`);
          el.style.setProperty('--ly', `${(((event.clientY - box.top) / box.height) * 100).toFixed(1)}%`);
          el.classList.add('lit');
        }
      },
      { passive: true },
    );
  }
}
