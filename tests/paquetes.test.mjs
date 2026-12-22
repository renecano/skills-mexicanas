import test from 'node:test';
import assert from 'node:assert/strict';
import { detectar } from '../skills/rastrear-paquetes/scripts/paqueterias.mjs';
import { rastrear } from '../skills/rastrear-paquetes/scripts/apis.mjs';

const ids = (g) => detectar(g).candidatas.map((c) => c.id);

test('reconoce cada formato (guías de ejemplo de tracking_number_data o inventadas)', () => {
  assert.deepEqual(ids('1Z5R89390357567127'), ['ups']);
  assert.deepEqual(ids('9865 7878 8855'), ['fedex']);
  assert.deepEqual(ids('041441760228964'), ['fedex']);
  assert.deepEqual(ids('RB123456785MX'), ['correos']);
  assert.deepEqual(ids('1234567890123456789012'), ['estafeta']);
  assert.deepEqual(ids('JMX123456789012'), ['jt']);
});

test('10 dígitos pueden ser de DHL o de Estafeta y no elige', () => {
  assert.deepEqual(ids('3318810025'), ['dhl', 'estafeta']);
  assert.match(detectar('3318810025').nota, /Más de una/);
  assert.deepEqual(ids('3318810026'), ['estafeta']);
});

test('avisa si el dígito de control no coincide', () => {
  assert.deepEqual(ids('986578788856'), []);
  assert.match(detectar('986578788856').nota, /FedEx.*dígito de control/);
  assert.match(detectar('1Z5R89390357567128').nota, /UPS/);
});

test('rechaza lo que no es una guía', () => {
  for (const x of ['', 'abc', '<script>alert(1)</script>', null]) assert.deepEqual(ids(x), []);
});

test('sin credenciales entrega el enlace y no llama a nadie', async () => {
  const fetch = () => assert.fail('no debe llamar');
  const r = await rastrear('dhl', '3318810025', { fetch });
  assert.equal(r.consultado, false);
  assert.match(r.motivo, /DHL_API_KEY/);
  assert.match((await rastrear('estafeta', '1234567890123456789012', { fetch })).enlace, /^https:\/\/www\.estafeta\.com/);
  await assert.rejects(rastrear('nadie', '123456', { fetch }), /desconocida/);
});

test('DHL: traduce la respuesta', async () => {
  const fetch = async (url, o) => {
    assert.equal(o.headers['DHL-API-Key'], 'k');
    return Response.json({ shipments: [{ status: { statusCode: 'transit', description: 'En tránsito' }, events: [{ timestamp: '2026-12-18T10:00:00', description: 'Recolectado', location: { address: { addressLocality: 'TOLUCA - MEXICO' } } }] }] });
  };
  const r = await rastrear('dhl', '3318810025', { env: { DHL_API_KEY: 'k' }, fetch });
  assert.deepEqual([r.encontrado, r.entregado, r.estado, r.eventos[0].lugar], [true, false, 'En tránsito', 'TOLUCA - MEXICO']);
  const nada = await rastrear('dhl', '3318810025', { env: { DHL_API_KEY: 'k' }, fetch: async () => new Response('{}', { status: 404 }) });
  assert.deepEqual([nada.consultado, nada.encontrado], [true, false]);
  await assert.rejects(rastrear('dhl', '3318810025', { env: { DHL_API_KEY: 'k' }, fetch: async () => new Response('', { status: 401 }) }), /credenciales/);
});

test('FedEx: pide un token, consulta y reconoce la guía no encontrada', async () => {
  const env = { FEDEX_CLIENT_ID: 'i', FEDEX_CLIENT_SECRET: 's' };
  const fetch = (envio) => async (url, o) => {
    if (url.endsWith('/oauth/token')) return Response.json({ access_token: 't' });
    assert.equal(o.headers.Authorization, 'Bearer t');
    assert.equal(JSON.parse(o.body).includeDetailedScans, true);
    return Response.json({ output: { completeTrackResults: [{ trackResults: [envio] }] } });
  };
  const r = await rastrear('fedex', '986578788855', { env, fetch: fetch({ latestStatusDetail: { code: 'DL', description: 'Entregado' }, scanEvents: [] }) });
  assert.deepEqual([r.encontrado, r.entregado], [true, true]);
  assert.equal((await rastrear('fedex', '986578788855', { env, fetch: fetch({ error: { code: 'X' } }) })).encontrado, false);
});
