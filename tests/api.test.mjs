import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GET } from '../api/tipo-cambio.js';
import { POST } from '../api/estado-cfdi.js';
import { analizar } from '../skills/leer-cfdi/scripts/cfdi.mjs';

const consulta = (expresion) => POST(new Request('http://x/api/estado-cfdi', { method: 'POST', body: JSON.stringify({ expresion }) }));

test('tipo de cambio: sin token avisa y no se guarda en caché', async () => {
  delete process.env.BANXICO_TOKEN;
  const r = await GET(new Request('http://x/api/tipo-cambio'));
  assert.equal(r.status, 503);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal((await GET(new Request('http://x/api/tipo-cambio?moneda=ZZZ'))).status, 400);
});

test('estado de CFDI: sólo reenvía consultas con el formato del SAT', async (t) => {
  const llamada = t.mock.method(globalThis, 'fetch', async () => { throw new Error('sin red'); });
  for (const mala of ['', 'https://otro.sitio/', null, 'x'.repeat(3000)]) assert.equal((await consulta(mala)).status, 400);
  assert.equal((await POST(new Request('http://x', { method: 'POST', body: '{' }))).status, 400);
  assert.equal(llamada.mock.callCount(), 0);
  const { consulta_sat } = analizar(readFileSync('tests/datos/factura-ficticia.xml', 'utf8'));
  assert.equal((await consulta(consulta_sat)).status, 502);
  assert.equal(llamada.mock.callCount(), 1);
});
