// Funções partilhadas pelos gráficos (src/components/charts).

const NUMBER = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2 });

/** Número em português (vírgula decimal, espaço nos milhares). */
export function fmt(value: number): string {
  return NUMBER.format(value);
}

/** Marcas "redondas" para um eixo linear, entre min e max (ex.: 0, 20, 40…). */
export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-9; t += step) {
    ticks.push(Number(t.toFixed(10)));
  }
  return ticks;
}

/** Potências de 10 entre min e max, para um eixo logarítmico. */
export function logTicks(min: number, max: number): number[] {
  const ticks: number[] = [];
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) ticks.push(10 ** e);
  return ticks;
}

const ELEMENT = /<(\w+)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/g;
const bodyOf = (svg: string) => svg.replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, '');
const heightOf = (svg: string) => {
  const height = svg.match(/viewBox="0 0 [\d.]+ ([\d.]+)"/)?.[1];
  if (!height) throw new Error('SVG sem viewBox "0 0 largura altura".');
  return Number(height);
};

/** Separa um SVG com painéis lado a lado num SVG por painel. `starts`: o x onde começa cada um; `width`: a largura total. */
export function splitPanels(svg: string, starts: readonly number[], width = 976): string[] {
  const height = heightOf(svg);
  const panels = starts.map(() => '');
  for (const [element] of bodyOf(svg).matchAll(ELEMENT)) {
    const x = Number(element.match(/ (?:x1?|cx|points|d)="M?\s*([\d.]+)/)?.[1]);
    const panel = starts.findLastIndex((start) => x >= start);
    if (panel < 0) throw new Error(`Elemento do SVG sem painel: ${element.slice(0, 80)}`);
    panels[panel] += element;
  }
  return panels.map((body, i) => {
    const start = starts[i] ?? 0;
    return `<svg class="ch" viewBox="${start} 0 ${(starts[i + 1] ?? width) - start} ${height}" aria-hidden="true">${body}</svg>`;
  });
}

/** Versão estreita de um gráfico largo: aperta só o eixo x, a partir de `from`; o texto não se deforma. */
export function squeeze(svg: string, from: number, width = 976, narrow = 476): string {
  const factor = (narrow - 24 - from) / (width - 24 - from);
  const move = (x: string) => (Number(x) <= from ? x : (from + (Number(x) - from) * factor).toFixed(1));
  return svg
    .replace(`viewBox="0 0 ${width} `, `viewBox="0 0 ${narrow} `)
    .replace(/ (x1?|x2|cx)="([\d.]+)"/g, (_, name, x) => ` ${name}="${move(x)}"`)
    .replace(/ points="([^"]*)"/g, (_, points: string) => ` points="${points.replace(/([\d.]+),([\d.]+)/g, (_p, x, y) => `${move(x)},${y}`)}"`);
}
