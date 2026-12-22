import test from 'node:test';
import assert from 'node:assert/strict';
import { listar, consultar, sumarHabiles, contarHabiles, hoyEnMexico } from '../skills/dias-inhabiles-mexico/scripts/calendario.mjs';

const fechas = (id, anio) => listar(id, anio).dias.map((d) => d.fecha);

test('descansos obligatorios de 2026 y 2027 (LFT, art. 74)', () => {
  assert.deepEqual(fechas('laboral', 2026), ['2026-01-01', '2026-02-02', '2026-03-16', '2026-05-01', '2026-09-16', '2026-11-16', '2026-12-25']);
  assert.deepEqual(fechas('laboral', 2027), ['2027-01-01', '2027-02-01', '2027-03-15', '2027-05-01', '2027-09-16', '2027-11-15', '2027-12-25']);
});

test('el cambio de gobierno federal es descanso cada seis años', () => {
  assert.ok(fechas('laboral', 2030).includes('2030-10-01'));
  assert.ok(!fechas('laboral', 2029).includes('2029-10-01'));
});

test('cierres bancarios publicados por la CNBV', () => {
  assert.deepEqual(fechas('bancario', 2026), ['2026-01-01', '2026-02-02', '2026-03-16', '2026-04-02', '2026-04-03', '2026-05-01', '2026-09-16', '2026-11-02', '2026-11-16', '2026-12-12', '2026-12-25']);
  assert.deepEqual(fechas('bancario', 2027), ['2027-01-01', '2027-02-01', '2027-03-15', '2027-03-25', '2027-03-26', '2027-05-01', '2027-09-16', '2027-11-02', '2027-11-15', '2027-12-12', '2027-12-25']);
});

test('el calendario fiscal incluye vacaciones y marca 2027 como incompleto', () => {
  assert.equal(consultar('fiscal', '2026-07-24').habil, false);
  assert.equal(consultar('fiscal', '2026-08-03').habil, true);
  assert.equal(consultar('fiscal', '2026-05-05').habil, false);
  assert.equal(consultar('fiscal', '2027-01-04').habil, false);
  assert.equal(consultar('fiscal', '2027-01-05').habil, true);
  assert.equal(listar('fiscal', 2026).completo, true);
  assert.equal(listar('fiscal', 2027).completo, false);
  assert.match(listar('fiscal', 2027).avisos.join(), /incompleto/);
});

test('sumar cruza feriados, fines de semana y el año', () => {
  assert.equal(sumarHabiles('laboral', '2026-12-24', 1).vence, '2026-12-28');
  assert.equal(sumarHabiles('laboral', '2026-12-30', 2).vence, '2027-01-04');
  assert.equal(sumarHabiles('fiscal', '2026-12-15', 5).vence, '2027-01-07');
  assert.equal(sumarHabiles('laboral', '2026-12-18', 1, { sabadoHabil: true }).vence, '2026-12-19');
});

test('contar es el inverso de sumar', () => {
  for (const id of ['laboral', 'bancario', 'fiscal']) {
    for (const n of [1, 7, 60]) assert.equal(contarHabiles(id, '2026-10-01', sumarHabiles(id, '2026-10-01', n).vence).dias_habiles, n);
  }
  assert.equal(contarHabiles('laboral', '2026-12-21', '2026-12-21').dias_habiles, 0);
});

test('no inventa datos fuera de los años cubiertos', () => {
  assert.throws(() => listar('bancario', 2028), /no hay datos para 2028/);
  assert.throws(() => sumarHabiles('fiscal', '2027-12-20', 30), /2028/);
});

test('rechaza entradas inválidas', () => {
  for (const f of ['2026-02-30', '2026-2-3', '', undefined]) assert.throws(() => consultar('laboral', f), /fecha válida/);
  assert.throws(() => consultar('toString', '2026-01-01'), /desconocido/);
  assert.throws(() => sumarHabiles('laboral', '2026-01-01', 1.5), /entero/);
  assert.throws(() => contarHabiles('laboral', '2026-02-01', '2026-01-01'), /anterior/);
});

test('hoy se calcula en hora de Ciudad de México', () => {
  assert.equal(hoyEnMexico(new Date('2026-12-22T03:00:00Z')), '2026-12-21');
});
