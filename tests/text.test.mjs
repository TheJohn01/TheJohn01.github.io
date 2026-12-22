// Corre com `node --test "tests/*.test.mjs"` (o Node 22 lê o TypeScript sem compilar), antes do build.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstSentence, hasBody, inlineItalic, keepUnits } from '../src/lib/text.ts';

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
