#!/usr/bin/env node
// Uso: node validar.mjs <CURP o RFC> [otro...]
import { validarRfc, normalizarRfc } from './rfc.mjs';
import { validarCurp, compararCurpRfc } from './curp.mjs';

const args = process.argv.slice(2);
if (!args.length || args.includes('--ayuda') || args.includes('--help')) {
  console.log('Uso: node validar.mjs <CURP o RFC> [otro...]\nEscribe un JSON. Sale con 0 si todos son válidos y con 1 si alguno no lo es.');
  process.exit(args.length ? 0 : 2);
}

const resultados = args.map((a) => (normalizarRfc(a).length > 13 ? validarCurp(a) : validarRfc(a)));
const salida = { resultados };
const curps = resultados.filter((r) => r.tipo_dato === 'CURP' && r.valido);
const fisicas = resultados.filter((r) => r.tipo_dato === 'RFC' && r.valido && r.persona === 'fisica');
if (resultados.length === 2 && curps.length === 1 && fisicas.length === 1) {
  salida.comparacion = compararCurpRfc(curps[0].valor, fisicas[0].valor);
}
console.log(JSON.stringify(salida, null, 2));
process.exitCode = resultados.every((r) => r.valido) ? 0 : 1;
