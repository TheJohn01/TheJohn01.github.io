// Pequenas funções de texto partilhadas pelos componentes.

/** Etiquetas em maiúsculas, com as regras do português. */
export function caps(text: string): string {
  return text.toLocaleUpperCase('pt-PT');
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);
}

/**
 * Converte *itálico* em <i>itálico</i> e escapa o resto.
 * Serve para nomes científicos em textos curtos (ex.: *Eucalyptus globulus*).
 */
export function inlineItalic(text: string): string {
  return escapeHtml(text).replace(/\*([^*]+)\*/g, '<i>$1</i>');
}

/**
 * Diz se o corpo de um ficheiro Markdown tem texto, ignorando comentários:
 * <!-- --> no .md e {/* *\/} no .mdx (o MDX não aceita <!-- -->).
 * Só os projetos e publicações com texto têm página própria e ligação "Ler mais".
 */
export function hasBody(body: string | undefined): boolean {
  return (body ?? '').replace(/<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/g, '').trim().length > 0;
}

const UNITS =
  '%|€|M€|kW|kWh|MJ|W|V|°C|K|bar|nm|µm|mm|cm|m|m²|m³|km|Nm³|µg|mg|g|kg|t|mL|L|ppm|ppb|mol|kmol|cSt|h|min|s|dias|anos|meses';
const BEFORE_UNIT = new RegExp(`(\\d) (?=(?:${UNITS})(?![\\p{L}\\d²³]))`, 'gu');
const THOUSANDS = /(?<![\d,])(\d{1,3}) (?=\d{3}(?!\d))/g;

/** Espaço que não quebra entre o número e a unidade ("92 %") e nos milhares, em todo o texto de uma página HTML. */
export function keepUnits(html: string): string {
  return html.replace(/<(script|style|pre)\b[\s\S]*?<\/\1>|<[^>]*>|[^<]+/g, (part) =>
    part.startsWith('<') ? part : part.replace(BEFORE_UNIT, '$1\u00a0').replace(THOUSANDS, '$1\u00a0'),
  );
}

/**
 * Tabelas do Markdown com 6 ou mais colunas não cabem num telemóvel: marca-as com class="wide" e dá a cada célula
 * o nome da coluna (data-label), para o CSS as mostrar em blocos. As dos gráficos (sem <thead>) ficam como estão.
 */
export function labelWideTables(html: string): string {
  return html.replace(/<table>(\s*<thead>[\s\S]*?<\/table>)/g, (table, rest: string) => {
    const labels = [...rest.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map(([, th = '']) =>
      th.replace(/<[^>]*>/g, '').replace(/"/g, '&quot;').trim(),
    );
    if (labels.length < 6) return table;
    let cell = 0;
    return `<table class="wide">${rest.replace(/<td\b/g, () => `<td data-label="${labels[cell++ % labels.length]}"`)}`;
  });
}

/** Primeira frase de um resumo, para a descrição nos motores de busca (cerca de 160 caracteres). */
export function firstSentence(text: string): string {
  return text.split(/(?<=[.!?])\s/)[0] ?? text;
}
