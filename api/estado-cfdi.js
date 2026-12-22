// POST /api/estado-cfdi con { expresion }. Reenvía la consulta al SAT, que no admite peticiones desde el navegador.
import { consultarEstado } from '../skills/leer-cfdi/scripts/sat.mjs';

const EXPRESION = /^https:\/\/verificacfdi\.facturaelectronica\.sat\.gob\.mx\/default\.aspx\?id=[\da-f-]{36}&re=[A-ZÑ&\d]{12,13}&rr=[A-ZÑ&\d]{12,13}&tt=\d{1,18}\.\d{1,6}&fe=[\w+/=]{8}$/i;
const sinCache = { headers: { 'Cache-Control': 'no-store' } };

export async function POST(peticion) {
  const cuerpo = await peticion.text();
  let expresion;
  try {
    expresion = cuerpo.length < 2000 ? JSON.parse(cuerpo).expresion : null;
  } catch {
    expresion = null;
  }
  if (typeof expresion !== 'string' || !EXPRESION.test(expresion)) {
    return Response.json({ error: 'La consulta no tiene el formato que pide el SAT.' }, { status: 400, ...sinCache });
  }
  try {
    return Response.json(await consultarEstado(expresion), sinCache);
  } catch {
    // Sin registrar la expresión: contiene los RFC.
    return Response.json({ error: 'El SAT no respondió. Intenta más tarde.' }, { status: 502, ...sinCache });
  }
}
