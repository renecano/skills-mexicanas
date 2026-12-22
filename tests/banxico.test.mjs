import test from 'node:test';
import assert from 'node:assert/strict';
import { actual, enFecha, rango, convertir } from '../skills/tipo-de-cambio-banxico/scripts/banxico.mjs';

// Valores inventados con el formato real de la respuesta del SIE.
const respuesta = (datos, titulo = 'Tipo de cambio pesos por dólar E.U.A.  Fecha de liquidación') =>
  Response.json({ bmx: { series: [{ idSerie: 'SF60653', titulo, datos }] } });
const con = (r) => {
  const llamadas = [];
  return { token: 'token-de-prueba', llamadas, fetch: async (url, o) => { llamadas.push({ url, ...o }); return r(); } };
};

test('último valor, con el token en la cabecera y no en la URL', async () => {
  const op = con(() => respuesta([{ fecha: '18/12/2026', dato: '17.1234' }]));
  const r = await actual('usd', op);
  assert.deepEqual([r.fecha, r.valor, r.serie], ['2026-12-18', '17.1234', 'SF60653']);
  assert.match(op.llamadas[0].url, /SF60653\/datos\/oportuno$/);
  assert.equal(op.llamadas[0].headers['Bmx-Token'], 'token-de-prueba');
});

test('un día sin dato usa el anterior y lo dice', async () => {
  const op = con(() => respuesta([{ fecha: '17/12/2026', dato: '17.1' }, { fecha: '18/12/2026', dato: '17.2' }, { fecha: '20/12/2026', dato: 'N/E' }]));
  const r = await enFecha('USD', '2026-12-20', op);
  assert.deepEqual([r.fecha, r.valor], ['2026-12-18', '17.2']);
  assert.match(r.aviso, /2026-12-18/);
  assert.match(op.llamadas[0].url, /2026-12-05\/2026-12-20$/);
});

test('no entrega una serie que no corresponde a la moneda', async () => {
  await assert.rejects(actual('EUR', con(() => respuesta([{ fecha: '18/12/2026', dato: '1' }]))), { codigo: 'SERIE' });
});

test('errores claros', async () => {
  const nunca = { fetch: () => assert.fail('no debe llamar') };
  await assert.rejects(actual('USD', nunca), { codigo: 'SIN_TOKEN' });
  await assert.rejects(actual('ZZZ', { ...nunca, token: 'x' }), { codigo: 'MONEDA' });
  await assert.rejects(rango('USD', '2026-02-30', '2026-03-01', { ...nunca, token: 'x' }), { codigo: 'FECHA' });
  await assert.rejects(rango('USD', '2026-03-02', '2026-03-01', { ...nunca, token: 'x' }), { codigo: 'FECHA' });
  await assert.rejects(actual('USD', con(() => new Response('', { status: 429 }))), { codigo: 'LIMITE' });
  await assert.rejects(actual('USD', con(() => new Response('no', { status: 401 }))), { codigo: 'HTTP' });
  await assert.rejects(actual('USD', con(() => Response.json({}))), { codigo: 'RESPUESTA' });
  await assert.rejects(enFecha('USD', '2026-12-20', con(() => respuesta([]))), { codigo: 'SIN_DATO' });
});

test('convierte sin errores de punto flotante', () => {
  assert.equal(convertir('100', '17.12345'), '1712.35');
  assert.equal(convertir('1.005', '1'), '1.01');
  assert.equal(convertir('1712.35', '17.1235', false), '100.00');
  assert.equal(convertir('0', '17'), '0.00');
  for (const malo of ['1,500', '-5', 'abc', '']) assert.throws(() => convertir(malo, '17'), { codigo: 'MONTO' });
  assert.throws(() => convertir('1', '0'), { codigo: 'MONTO' });
});
