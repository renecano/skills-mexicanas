#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { detectar, PAQUETERIAS } from './paqueterias.mjs';
import { rastrear } from './apis.mjs';

const AYUDA = `Uso: node rastrear.mjs <guía> [--paqueteria id] [--solo-detectar]

Paqueterías: ${Object.keys(PAQUETERIAS).join(', ')}
Sin --paqueteria, la reconoce por el formato. El estado del envío se consulta sólo con
DHL_API_KEY, o con FEDEX_CLIENT_ID y FEDEX_CLIENT_SECRET. En los demás casos entrega el enlace oficial.`;

try {
  const { values: v, positionals: [guia] } = parseArgs({
    allowPositionals: true,
    options: { paqueteria: { type: 'string' }, 'solo-detectar': { type: 'boolean' }, ayuda: { type: 'boolean' }, help: { type: 'boolean' } },
  });
  if (v.ayuda || v.help) { console.log(AYUDA); process.exit(0); }
  if (!guia) throw new Error(AYUDA);
  const deteccion = v.paqueteria ? null : detectar(guia);
  const id = v.paqueteria ?? (deteccion.candidatas.length === 1 ? deteccion.candidatas[0].id : null);
  const salida = v['solo-detectar'] || !id
    ? (deteccion ?? detectar(guia))
    : await rastrear(id, guia, { env: process.env });
  console.log(JSON.stringify(salida, null, 2));
  if (!v.paqueteria && !deteccion.candidatas.length) process.exitCode = 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
