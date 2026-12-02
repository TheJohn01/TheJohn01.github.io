// inlineItalic vai para a página como HTML (set:html): tem de escapar tudo, exceto o *itálico*.
// Corre com `node --test "tests/*.test.mjs"` (o Node 22 lê o TypeScript sem compilar), antes do build.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inlineItalic } from '../src/lib/text.ts';

test('escapa o HTML e só converte *itálico*', () => {
  assert.equal(inlineItalic('<b>*Eucalyptus* & "vinho"'), '&lt;b&gt;<i>Eucalyptus</i> &amp; &quot;vinho&quot;');
});
