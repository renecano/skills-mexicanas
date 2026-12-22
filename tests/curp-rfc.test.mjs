import test from 'node:test';
import assert from 'node:assert/strict';
import { validarRfc } from '../skills/validar-curp-rfc/scripts/rfc.mjs';
import { validarCurp, compararCurpRfc, digitoCurp } from '../skills/validar-curp-rfc/scripts/curp.mjs';

test('RFC de persona moral y física', () => {
  const m = validarRfc('pfi-200115-ab4');
  assert.deepEqual([m.valido, m.persona, m.digito_coincide], [true, 'moral', true]);
  assert.equal(validarRfc('PEFA900520QX4').persona, 'fisica');
});

test('RFC con dígito distinto es válido con advertencia, porque el SAT los ha emitido', () => {
  const r = validarRfc('PFI200115AB5');
  assert.deepEqual([r.valido, r.digito_esperado, r.advertencias.length], [true, '4', 1]);
});

test('RFC con Ñ y &, aunque la Ñ venga descompuesta', () => {
  assert.equal(validarRfc('Ñ&A200115AB4').valido, true);
  assert.equal(validarRfc('N\u0303&A200115AB4').valor.length, 12);
});

test('RFC inválidos', () => {
  for (const malo of ['', 'ABC', 'PFI201315AB4', 'PFI200230AB4', '1FI200115AB4', 'PFI200115ABZ', null]) assert.equal(validarRfc(malo).valido, false, String(malo));
  assert.equal(validarRfc('PFI000229AB4').valido, true, '2000 fue bisiesto');
});

test('RFC genéricos', () => {
  assert.equal(validarRfc('XAXX010101000').generico, true);
  assert.equal(validarRfc('XEXX010101000').valido, true);
});

test('CURP ficticia válida', () => {
  const r = validarCurp('PEFA900520MMCRCN04');
  assert.deepEqual([r.valido, r.fecha_nacimiento, r.sexo, r.entidad.nombre], [true, '1990-05-20', 'mujer', 'Estado de México']);
});

test('CURP: la posición 17 decide el siglo', () => {
  assert.equal(validarCurp('PEFX040229XJCRCNA5').fecha_nacimiento, '2004-02-29');
  assert.equal(validarCurp('PEFX040229XJCRCNA5').sexo, 'no binario');
  const base = 'PEFX050229XJCRCNA';
  assert.match(validarCurp(base + digitoCurp(`${base}0`)).errores[0], /no existe en 2005/);
});

test('CURP inválidas', () => {
  const conDigito = (b) => b + digitoCurp(`${b}0`);
  assert.match(validarCurp('PEFA900520MMCRCN05').errores[0], /debería ser 4/);
  assert.match(validarCurp(conDigito('PEFA900520MZZRCN0')).errores[0], /entidad/);
  assert.match(validarCurp(conDigito('PEFA900520AMCRCN0')).errores[0], /sexo/);
  assert.match(validarCurp(conDigito('PEFA990520MMCRCNA')).errores[0], /futuro/);
  assert.equal(validarCurp('PEFA900520').valido, false);
});

test('compara CURP y RFC', () => {
  assert.equal(compararCurpRfc('PEFA900520MMCRCN04', 'PEFA900520QX4').coincide, true);
  assert.equal(compararCurpRfc('PEFA900520MMCRCN04', 'PEFB900520QX4').coincide, false);
});
