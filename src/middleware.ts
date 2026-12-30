// Corre no build, em cada página: impede que "92 %" se parta entre duas linhas (keepUnits)
// e prepara as tabelas largas para ecrãs estreitos (labelWideTables).
import { defineMiddleware } from 'astro:middleware';
import { keepUnits, labelWideTables } from './lib/text';

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  return new Response(labelWideTables(keepUnits(await response.text())), response);
});
