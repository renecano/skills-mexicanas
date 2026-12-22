import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const skills = readdirSync('skills');

for (const s of skills) {
  test(`${s} cumple la especificación de Agent Skills`, () => {
    const md = readFileSync(`skills/${s}/SKILL.md`, 'utf8');
    const cabecera = /^---\n([\s\S]*?)\n---\n/.exec(md)?.[1];
    assert.ok(cabecera, 'falta la cabecera YAML');
    const campo = (n) => new RegExp(`^${n}: (.*)$`, 'm').exec(cabecera)?.[1];
    assert.equal(campo('name'), s);
    assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(campo('description').length > 50 && campo('description').length <= 1024);
    assert.ok(md.split('\n').length < 500);
    for (const [, ruta] of md.matchAll(/((?:scripts|references)\/[\w.-]+)/g)) assert.ok(existsSync(`skills/${s}/${ruta}`), `no existe ${ruta}`);
  });

  test(`${s} no depende de nada fuera de su carpeta`, () => {
    for (const f of readdirSync(`skills/${s}/scripts`)) {
      const codigo = readFileSync(`skills/${s}/scripts/${f}`, 'utf8');
      for (const [, origen] of codigo.matchAll(/^import .* from '([^']+)'/gm)) assert.match(origen, /^(\.\/|node:)/, `${f} importa ${origen}`);
    }
  });
}

test('la copia de rfc.mjs en leer-cfdi es idéntica a la original', () => {
  assert.equal(readFileSync('skills/leer-cfdi/scripts/rfc.mjs', 'utf8'), readFileSync('skills/validar-curp-rfc/scripts/rfc.mjs', 'utf8'));
});
