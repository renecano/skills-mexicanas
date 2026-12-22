#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { listar, consultar, sumarHabiles, contarHabiles, hoyEnMexico } from './calendario.mjs';

const AYUDA = `Uso: node inhabiles.mjs <orden> [opciones]

  listar <año>              Días inhábiles del año, sin fines de semana
  consultar [fecha]         ¿Es hábil? Sin fecha usa hoy en Ciudad de México
  sumar <fecha> <n>         Fecha en que se cumplen n días hábiles
  contar <desde> <hasta>    Días hábiles entre dos fechas (sin la primera, con la última)

  --calendario laboral|bancario|fiscal   (laboral si no se indica)
  --sabado-habil                         cuenta el sábado como hábil
Las fechas van como AAAA-MM-DD.`;

try {
  const { values, positionals: [orden, a, b] } = parseArgs({
    allowPositionals: true,
    options: { calendario: { type: 'string', default: 'laboral' }, 'sabado-habil': { type: 'boolean', default: false }, ayuda: { type: 'boolean' }, help: { type: 'boolean' } },
  });
  if (values.ayuda || values.help) { console.log(AYUDA); process.exit(0); }
  const cal = values.calendario;
  const op = { sabadoHabil: values['sabado-habil'] };
  let r;
  if (orden === 'listar') r = listar(cal, Number(a ?? hoyEnMexico().slice(0, 4)));
  else if (orden === 'consultar') r = consultar(cal, a ?? hoyEnMexico(), op);
  else if (orden === 'sumar') r = sumarHabiles(cal, a, Number(b), op);
  else if (orden === 'contar') r = contarHabiles(cal, a, b, op);
  else throw new Error(`Falta la orden o no existe.\n\n${AYUDA}`);
  console.log(JSON.stringify(r, null, 2));
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
