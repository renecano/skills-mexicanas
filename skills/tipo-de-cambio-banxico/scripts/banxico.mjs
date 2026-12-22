// Cliente del SIE API de Banxico. Requiere un token gratuito.

const BASE = 'https://www.banxico.org.mx/SieAPIRest/service/v1/series';
export const URL_TOKEN = 'https://www.banxico.org.mx/SieAPIRest/service/v1/token';

// "titulo" se compara con el que devuelve Banxico, para no entregar nunca la serie equivocada.
export const SERIES = {
  USD: { id: 'SF60653', titulo: /d[oó]lar/i, descripcion: 'Dólar para solventar obligaciones, por fecha de liquidación' },
  FIX: { id: 'SF43718', titulo: /FIX/i, descripcion: 'Dólar FIX, por fecha de determinación' },
  EUR: { id: 'SF46410', titulo: /euro/i, descripcion: 'Euro' },
  JPY: { id: 'SF46406', titulo: /yen/i, descripcion: 'Yen japonés' },
  GBP: { id: 'SF46407', titulo: /libra/i, descripcion: 'Libra esterlina' },
  CAD: { id: 'SF60632', titulo: /canad/i, descripcion: 'Dólar canadiense' },
};

export class ErrorBanxico extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}

function serieDe(moneda) {
  const clave = String(moneda ?? 'USD').toUpperCase();
  if (!Object.hasOwn(SERIES, clave)) throw new ErrorBanxico('MONEDA', `No conozco "${moneda}". Usa: ${Object.keys(SERIES).join(', ')}.`);
  return { clave, ...SERIES[clave] };
}

function validarFecha(f) {
  const d = new Date(`${f}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f ?? '') || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== f) {
    throw new ErrorBanxico('FECHA', `"${f}" no es una fecha válida; usa AAAA-MM-DD.`);
  }
  return f;
}

async function pedir(serie, ruta, { token, fetch: f = globalThis.fetch }) {
  if (!token) {
    throw new ErrorBanxico('SIN_TOKEN', `Falta BANXICO_TOKEN. Es gratuito y se obtiene en ${URL_TOKEN}`);
  }
  let res;
  try {
    res = await f(`${BASE}/${serie.id}/${ruta}`, { headers: { 'Bmx-Token': token, Accept: 'application/json' }, signal: AbortSignal.timeout(15_000) });
  } catch (e) {
    throw new ErrorBanxico('RED', `No se pudo conectar con Banxico: ${e.message}`);
  }
  if (!res.ok) {
    const detalle = (await res.text().catch(() => '')).slice(0, 200);
    if (res.status === 429) throw new ErrorBanxico('LIMITE', 'Banxico rechazó la consulta por exceso de peticiones. Espera un minuto.');
    throw new ErrorBanxico('HTTP', `Banxico respondió ${res.status}. Revisa que el token sea correcto. ${detalle}`.trim());
  }
  const cuerpo = await res.json().catch(() => null);
  const datos = cuerpo?.bmx?.series?.[0];
  if (!datos) throw new ErrorBanxico('RESPUESTA', 'La respuesta de Banxico no tiene el formato esperado.');
  if (!serie.titulo.test(datos.titulo ?? '')) {
    throw new ErrorBanxico('SERIE', `La serie ${serie.id} devolvió "${datos.titulo}", que no corresponde a ${serie.clave}.`);
  }
  return {
    serie: serie.id,
    titulo: datos.titulo.replace(/\s+/g, ' ').trim(),
    // Banxico usa dd/mm/aaaa y escribe "N/E" cuando no hay dato.
    datos: (datos.datos ?? [])
      .filter((d) => /^[\d,]+(\.\d+)?$/.test(d.dato))
      .map((d) => ({ fecha: d.fecha.split('/').reverse().join('-'), valor: d.dato.replaceAll(',', '') })),
  };
}

export async function actual(moneda, opciones) {
  const serie = serieDe(moneda);
  const r = await pedir(serie, 'datos/oportuno', opciones);
  if (!r.datos.length) throw new ErrorBanxico('SIN_DATO', 'Banxico no devolvió ningún valor.');
  return { moneda: serie.clave, serie: r.serie, titulo: r.titulo, ...r.datos.at(-1), unidad: 'pesos mexicanos' };
}

export async function rango(moneda, desde, hasta, opciones) {
  const serie = serieDe(moneda);
  if (validarFecha(hasta) < validarFecha(desde)) throw new ErrorBanxico('FECHA', 'La fecha final es anterior a la inicial.');
  const r = await pedir(serie, `datos/${desde}/${hasta}`, opciones);
  return { moneda: serie.clave, serie: r.serie, titulo: r.titulo, desde, hasta, unidad: 'pesos mexicanos', datos: r.datos };
}

/** Valor de una fecha. Si ese día no hubo publicación, devuelve el último anterior y lo dice. */
export async function enFecha(moneda, fecha, opciones) {
  validarFecha(fecha);
  const inicio = new Date(Date.parse(`${fecha}T00:00:00Z`) - 15 * 86_400_000).toISOString().slice(0, 10);
  const r = await rango(moneda, inicio, fecha, opciones);
  if (!r.datos.length) throw new ErrorBanxico('SIN_DATO', `No hay valores publicados entre ${inicio} y ${fecha}.`);
  const dato = r.datos.reduce((a, b) => (b.fecha > a.fecha ? b : a));
  return {
    moneda: r.moneda, serie: r.serie, titulo: r.titulo, fecha_pedida: fecha, ...dato, unidad: 'pesos mexicanos',
    aviso: dato.fecha === fecha ? null : `No hay dato para ${fecha}; se usa el último anterior, del ${dato.fecha}.`,
  };
}

/** Multiplica o divide con aritmética entera y redondea a centavos (mitades hacia arriba). */
export function convertir(monto, valor, haciaPesos = true) {
  const entero = (t) => {
    const m = /^(\d{1,15})(?:\.(\d{1,8}))?$/.exec(String(t));
    if (!m) throw new ErrorBanxico('MONTO', `"${t}" no es un monto válido; usa algo como 1500.50, sin comas.`);
    return BigInt(m[1] + (m[2] ?? '').padEnd(8, '0'));
  };
  const [m, v] = [entero(monto), entero(valor)];
  if (v === 0n) throw new ErrorBanxico('MONTO', 'El tipo de cambio no puede ser cero.');
  const [num, den] = haciaPesos ? [m * v, 10n ** 14n] : [m * 100n, v];
  const centavos = (2n * num + den) / (2n * den);
  const t = String(centavos).padStart(3, '0');
  return `${t.slice(0, -2)}.${t.slice(-2)}`;
}
