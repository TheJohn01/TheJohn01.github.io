// Corre com `node --test "tests/*.test.mjs"` (o Node 22 lê o TypeScript sem compilar), antes do build.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitPanels, squeeze } from '../src/lib/chart.ts';
import { firstSentence, hasBody, inlineItalic, keepUnits, labelWideTables } from '../src/lib/text.ts';

// inlineItalic vai para a página como HTML (set:html): tem de escapar tudo, exceto o *itálico*.
test('escapa o HTML e só converte *itálico*', () => {
  assert.equal(inlineItalic('<b>*Eucalyptus* & "vinho"'), '&lt;b&gt;<i>Eucalyptus</i> &amp; &quot;vinho&quot;');
});

// hasBody decide se um projeto tem página e ligação "Ler mais": um corpo só com comentários não conta.
test('ignora comentários de .md e de .mdx', () => {
  assert.equal(hasBody('\n<!-- texto em breve -->\n'), false);
  assert.equal(hasBody('\n{/* Texto longo para a futura página. */}\n'), false);
  assert.equal(hasBody('{/* nota */}\n\n## Resultados'), true);
  assert.equal(hasBody(undefined), false);
});

// keepUnits corre sobre o HTML de todas as páginas: não pode mexer em etiquetas, scripts nem arte ASCII.
test('junta números e unidades só no texto', () => {
  assert.equal(keepUnits('<p title="92 %">corta 92 % e 29 786 t</p>'), '<p title="92 %">corta 92\u00a0% e 29\u00a0786\u00a0t</p>');
  assert.equal(keepUnits('<pre>5 % 3 m</pre><script>a = 5 % 3</script>'), '<pre>5 % 3 m</pre><script>a = 5 % 3</script>');
  assert.equal(keepUnits('em 2026 tem 3 testes, 6 em 6 meses'), 'em 2026 tem 3 testes, 6 em 6\u00a0meses');
});

test('fica com a primeira frase', () => {
  assert.equal(firstSentence('Custa 4,3 M€ no total. Depois paga-se.'), 'Custa 4,3 M€ no total.');
});

// As tabelas largas viram blocos no telemóvel: cada célula tem de levar o nome da sua coluna, em todas as linhas.
test('dá o nome da coluna a cada célula das tabelas largas', () => {
  const row = (tag, cells) => `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
  const table = (n) => {
    const cols = [...Array(n).keys()];
    return `<table>\n<thead>${row('th', cols.map((c) => `<b>C${c}</b> "x"`))}</thead><tbody>${row('td', cols)}${row('td', cols)}</tbody></table>`;
  };
  const wide = labelWideTables(table(6));
  assert.equal(wide.match(/<td data-label="C0 &quot;x&quot;">0</g)?.length, 2);
  assert.equal(wide.match(/<td data-label="C5 &quot;x&quot;">5</g)?.length, 2);
  assert.equal(labelWideTables(table(5)), table(5));
  assert.equal(labelWideTables('<table><tr><th>Item</th></tr></table>'), '<table><tr><th>Item</th></tr></table>');
});

// Os gráficos largos: nenhum elemento se pode perder nem ficar no painel errado.
test('separa painéis e aperta o eixo x', () => {
  const svg =
    '<svg class="ch" viewBox="0 0 976 300"><text x="52" y="1">a</text><line x1="100" x2="900" y1="0" y2="0"></line><circle cx="600" cy="1" r="2"><title>p</title></circle><path d="M700.5 2h0"/><polyline points="72.0,1 952.0,2"/></svg>';
  const [left, right] = splitPanels(svg, [0, 500]);
  assert.ok(left.includes('viewBox="0 0 500 300"') && left.includes('<text') && left.includes('<polyline') && !left.includes('<circle'));
  assert.ok(right.includes('viewBox="500 0 476 300"') && right.includes('<title>p</title></circle>') && right.includes('<path'));
  assert.throws(() => splitPanels(svg, [60, 500]), /sem painel/);
  const tight = squeeze(svg, 72);
  assert.ok(tight.includes('viewBox="0 0 476 300"') && tight.includes('x="52"') && tight.includes('points="72.0,1 452.0,2"'));
});
