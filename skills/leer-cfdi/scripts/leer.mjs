#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { analizar, datosCertificado } from './cfdi.mjs';
import { revisarCertificado } from './certificado.mjs';
import { decodificarBytes } from './xml.mjs';
import { consultarEstado } from './sat.mjs';

const AYUDA = `Uso: node leer.mjs <archivo.xml> [--estado]

Lee un CFDI 3.3 o 4.0 y revisa su estructura, sus importes y su certificado.
  --estado   Pregunta además al SAT si está vigente. Envía al SAT el folio fiscal, los RFC, el total
             y los últimos 8 caracteres del sello.
Sale con 0 si no hay errores, con 1 si los hay y con 2 si no se pudo leer.`;

try {
  const { values: v, positionals: [archivo] } = parseArgs({ allowPositionals: true, options: { estado: { type: 'boolean' }, ayuda: { type: 'boolean' }, help: { type: 'boolean' } } });
  if (v.ayuda || v.help) { console.log(AYUDA); process.exit(0); }
  if (!archivo) throw new Error(AYUDA);
  const xml = decodificarBytes(readFileSync(archivo));
  const r = analizar(xml);
  const cert = datosCertificado(xml);
  if (cert.certificado) {
    r.hallazgos.push(...revisarCertificado(cert));
    r.errores = r.hallazgos.filter((h) => h.nivel === 'error').length;
    r.advertencias = r.hallazgos.length - r.errores;
    r.correcto = r.errores === 0;
  }
  if (v.estado) {
    if (!r.consulta_sat) r.estado_sat = { error: 'Sin timbre no hay folio que consultar.' };
    else r.estado_sat = await consultarEstado(r.consulta_sat).catch((e) => ({ error: e.message }));
  }
  console.log(JSON.stringify(r, null, 2));
  process.exitCode = r.correcto ? 0 : 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
