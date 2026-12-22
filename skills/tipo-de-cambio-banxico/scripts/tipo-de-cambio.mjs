#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { actual, enFecha, rango, convertir, SERIES } from './banxico.mjs';

const AYUDA = `Uso: node tipo-de-cambio.mjs <orden> [opciones]

  actual                      Último valor publicado
  fecha <AAAA-MM-DD>          Valor de un día, o el último anterior si no hubo publicación
  rango <desde> <hasta>       Serie entre dos fechas
  convertir <monto>           Convierte a pesos; con --desde-pesos, de pesos a la moneda

  --moneda ${Object.keys(SERIES).join('|')}   (USD si no se indica)
  --fecha AAAA-MM-DD          Sólo para convertir
  --valor 17.1234             Convierte con ese tipo de cambio, sin consultar a Banxico
  --desde-pesos

Necesita BANXICO_TOKEN en el entorno, salvo al convertir con --valor.`;

try {
  const { values: v, positionals: [orden, a, b] } = parseArgs({
    allowPositionals: true,
    options: { moneda: { type: 'string', default: 'USD' }, fecha: { type: 'string' }, valor: { type: 'string' }, 'desde-pesos': { type: 'boolean', default: false }, ayuda: { type: 'boolean' }, help: { type: 'boolean' } },
  });
  if (v.ayuda || v.help) { console.log(AYUDA); process.exit(0); }
  const op = { token: process.env.BANXICO_TOKEN };
  let r;
  if (orden === 'actual') r = await actual(v.moneda, op);
  else if (orden === 'fecha') r = await enFecha(v.moneda, a, op);
  else if (orden === 'rango') r = await rango(v.moneda, a, b, op);
  else if (orden === 'convertir') {
    const tc = v.valor ? { valor: v.valor, origen: 'indicado por quien consulta' } : v.fecha ? await enFecha(v.moneda, v.fecha, op) : await actual(v.moneda, op);
    const extranjera = v.moneda.toUpperCase() === 'FIX' ? 'USD' : v.moneda.toUpperCase();
    const aPesos = !v['desde-pesos'];
    r = { monto: a, de: aPesos ? extranjera : 'MXN', a: aPesos ? 'MXN' : extranjera, resultado: convertir(a, tc.valor, aPesos), tipo_de_cambio: tc };
  } else throw new Error(`Falta la orden o no existe.\n\n${AYUDA}`);
  console.log(JSON.stringify(r, null, 2));
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
