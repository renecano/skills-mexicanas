// Arma public/ con la página y los mismos módulos que usan las skills.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('public', { recursive: true, force: true });
mkdirSync('public/ejemplos', { recursive: true });
cpSync('web', 'public', { recursive: true });
cpSync('skills', 'public/skills', { recursive: true });
for (const f of ['factura-ficticia.xml', 'factura-con-errores.xml']) cpSync(`tests/datos/${f}`, `public/ejemplos/${f}`);
console.log('Página lista en public/');
