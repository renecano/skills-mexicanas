// GET /api/tipo-cambio?moneda=USD. El token se queda en el servidor.
import { actual, SERIES } from '../skills/tipo-de-cambio-banxico/scripts/banxico.mjs';

export async function GET(peticion) {
  const moneda = (new URL(peticion.url).searchParams.get('moneda') ?? 'USD').toUpperCase();
  if (!Object.hasOwn(SERIES, moneda)) return Response.json({ error: 'Moneda no disponible.', codigo: 'MONEDA' }, { status: 400 });
  try {
    const r = await actual(moneda, { token: process.env.BANXICO_TOKEN });
    // Banxico publica una vez al día; media hora de caché evita gastar la cuota.
    return Response.json(r, { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } });
  } catch (e) {
    const sinToken = e.codigo === 'SIN_TOKEN';
    if (!sinToken) console.error(e.codigo, e.message);
    return Response.json(
      { error: sinToken ? 'Esta demo no tiene configurado el token de Banxico.' : 'Banxico no respondió como se esperaba. Intenta más tarde.', codigo: e.codigo ?? 'ERROR' },
      { status: sinToken ? 503 : 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
