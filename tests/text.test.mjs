// Corre com `node --test "tests/*.test.mjs"` (o Node 22 lê o TypeScript sem compilar), antes do build.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasBody, inlineItalic } from '../src/lib/text.ts';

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
