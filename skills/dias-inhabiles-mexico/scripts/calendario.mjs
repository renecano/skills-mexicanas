// Días inhábiles en México según tres calendarios distintos. Las fechas son cadenas AAAA-MM-DD.

const MS_DIA = 86_400_000;

export function aFecha(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto ?? '');
  const ms = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  if (Number.isNaN(ms) || aTexto(ms) !== texto) throw new Error(`"${texto}" no es una fecha válida; usa AAAA-MM-DD.`);
  return ms;
}

const aTexto = (ms) => new Date(ms).toISOString().slice(0, 10);

export function hoyEnMexico(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}

/** n-ésimo lunes de un mes (mes de 1 a 12). */
function lunes(anio, mes, n) {
  const primero = new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay();
  const dia = 1 + ((8 - primero) % 7) + (n - 1) * 7;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function rango(desde, hasta, motivo) {
  const dias = [];
  for (let t = aFecha(desde); t <= aFecha(hasta); t += MS_DIA) {
    if (new Date(t).getUTCDay() % 6 !== 0) dias.push([aTexto(t), motivo]); // los fines de semana ya son inhábiles
  }
  return dias;
}

const comunes = (a) => [
  [`${a}-01-01`, 'Año Nuevo'],
  [lunes(a, 2, 1), 'Conmemoración del 5 de febrero (Constitución)'],
  [lunes(a, 3, 3), 'Conmemoración del 21 de marzo (Benito Juárez)'],
  [`${a}-05-01`, 'Día del Trabajo'],
  [`${a}-09-16`, 'Independencia de México'],
  [lunes(a, 11, 3), 'Conmemoración del 20 de noviembre (Revolución)'],
  [`${a}-12-25`, 'Navidad'],
];

// Semana Santa y demás cierres que la CNBV publica año por año.
const CNBV = {
  2026: [['2026-04-02', 'Jueves Santo'], ['2026-04-03', 'Viernes Santo']],
  2027: [['2027-03-25', 'Jueves Santo'], ['2027-03-26', 'Viernes Santo']],
};

// Días adicionales de la regla 2.1.6 de la Resolución Miscelánea Fiscal.
const SAT = {
  2026: {
    completo: true,
    dias: [
      ['2026-01-02', 'Vacaciones generales del SAT'],
      ['2026-04-02', 'Regla 2.1.6 de la RMF 2026'],
      ['2026-04-03', 'Regla 2.1.6 de la RMF 2026'],
      ...rango('2026-07-20', '2026-07-31', 'Vacaciones generales del SAT'),
      ['2026-11-02', 'Regla 2.1.6 de la RMF 2026'],
      ...rango('2026-12-18', '2026-12-31', 'Vacaciones generales del SAT'),
    ],
  },
  2027: {
    completo: false,
    dias: rango('2027-01-01', '2027-01-04', 'Vacaciones generales del SAT'),
  },
};

export const CALENDARIOS = {
  laboral: {
    nombre: 'Descanso obligatorio',
    fuente: 'Ley Federal del Trabajo, artículo 74',
    desde: 2025,
    hasta: 2035,
    dias: (a) => [
      ...comunes(a),
      ...((a - 2024) % 6 === 0 ? [[`${a}-10-01`, 'Transmisión del Poder Ejecutivo Federal']] : []),
    ],
    aviso: (a) => [
      'La LFT fija descansos obligatorios, no fines de semana. Este cálculo supone una semana de lunes a viernes; si trabajas los sábados, el plazo se cumple antes.',
      ...((a - 2024) % 3 === 0 ? [`En ${a} hay elecciones federales ordinarias: la jornada electoral también es descanso obligatorio y cae en domingo.`] : []),
    ],
  },
  bancario: {
    nombre: 'Bancos',
    fuente: 'Disposiciones de la CNBV publicadas en el DOF para cada año',
    desde: 2026,
    hasta: 2027,
    dias: (a) => [
      ...comunes(a),
      ...CNBV[a],
      [`${a}-11-02`, 'Día de Muertos'],
      [`${a}-12-12`, 'Día del Empleado Bancario'],
    ],
    aviso: () => ['Algunas sucursales abren en días de cierre si dieron aviso a la CNBV. Cajeros, tarjetas y SPEI siguen operando.'],
  },
  fiscal: {
    nombre: 'Plazos ante el SAT',
    fuente: 'Código Fiscal de la Federación, artículo 12, y regla 2.1.6 de la Resolución Miscelánea Fiscal',
    desde: 2026,
    hasta: 2027,
    dias: (a) => [...comunes(a), [`${a}-05-05`, 'Batalla de Puebla'], ...SAT[a].dias],
    aviso: (a) => [
      'Las vacaciones del SAT no mueven la fecha para presentar declaraciones ni para pagar contribuciones.',
      ...(SAT[a].completo ? [] : [`El calendario fiscal de ${a} está incompleto: faltan los días y vacaciones que el SAT publique en la Resolución Miscelánea de ${a}.`]),
    ],
  },
};

function calendario(id) {
  if (!Object.hasOwn(CALENDARIOS, id)) throw new Error(`Calendario "${id}" desconocido. Usa: ${Object.keys(CALENDARIOS).join(', ')}.`);
  return CALENDARIOS[id];
}

function exigirAnio(id, anio) {
  const c = calendario(id);
  if (anio < c.desde || anio > c.hasta) {
    throw new Error(`El calendario ${id} cubre de ${c.desde} a ${c.hasta}; no hay datos para ${anio}.`);
  }
  return c;
}

const memoria = new Map();
function mapa(id, anio) {
  const clave = `${id}-${anio}`;
  if (!memoria.has(clave)) {
    const dias = new Map();
    // Si dos motivos caen el mismo día se conserva el primero, que es el feriado.
    for (const [f, motivo] of exigirAnio(id, anio).dias(anio)) if (!dias.has(f)) dias.set(f, motivo);
    memoria.set(clave, dias);
  }
  return memoria.get(clave);
}

const anioDe = (fecha) => Number(fecha.slice(0, 4));

export function listar(id, anio) {
  const c = exigirAnio(id, anio);
  return {
    calendario: id,
    anio,
    fuente: c.fuente,
    completo: !(id === 'fiscal' && !SAT[anio].completo),
    dias: [...mapa(id, anio)].sort(([a], [b]) => (a < b ? -1 : 1)).map(([fecha, motivo]) => ({ fecha, dia: diaSemana(fecha), motivo })),
    avisos: c.aviso(anio),
  };
}

export function diaSemana(fecha) {
  return ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][new Date(aFecha(fecha)).getUTCDay()];
}

function motivoInhabil(id, fecha, opciones) {
  const feriado = mapa(id, anioDe(fecha)).get(fecha);
  if (feriado) return feriado;
  const dia = new Date(aFecha(fecha)).getUTCDay();
  if (dia === 0) return 'Domingo';
  if (dia === 6 && !opciones.sabadoHabil) return 'Sábado';
  return null;
}

export function consultar(id, fecha, opciones = {}) {
  aFecha(fecha);
  const c = exigirAnio(id, anioDe(fecha));
  const motivo = motivoInhabil(id, fecha, opciones);
  return { calendario: id, fecha, dia: diaSemana(fecha), habil: motivo === null, motivo, fuente: c.fuente, avisos: c.aviso(anioDe(fecha)) };
}

const avisosDe = (id, desde, hasta) => {
  const avisos = new Set();
  for (let a = anioDe(desde); a <= anioDe(hasta); a++) CALENDARIOS[id].aviso(a).forEach((x) => avisos.add(x));
  return [...avisos];
};

/** Suma n días hábiles. El conteo empieza al día siguiente de la fecha inicial. */
export function sumarHabiles(id, desde, n, opciones = {}) {
  if (!Number.isInteger(n) || n < 1 || n > 2000) throw new Error('El número de días hábiles debe ser un entero entre 1 y 2000.');
  let t = aFecha(desde);
  exigirAnio(id, anioDe(desde));
  const saltados = [];
  for (let faltan = n; faltan > 0; ) {
    t += MS_DIA;
    const fecha = aTexto(t);
    const motivo = motivoInhabil(id, fecha, opciones);
    if (motivo === null) faltan--;
    else if (motivo !== 'Sábado' && motivo !== 'Domingo') saltados.push({ fecha, motivo });
  }
  const vence = aTexto(t);
  return { calendario: id, desde, dias_habiles: n, vence, dia: diaSemana(vence), feriados_saltados: saltados, fuente: CALENDARIOS[id].fuente, avisos: avisosDe(id, desde, vence) };
}

/** Cuenta los días hábiles entre dos fechas, sin la inicial y con la final. */
export function contarHabiles(id, desde, hasta, opciones = {}) {
  const [a, b] = [aFecha(desde), aFecha(hasta)];
  if (b < a) throw new Error('La fecha final es anterior a la inicial.');
  exigirAnio(id, anioDe(desde));
  exigirAnio(id, anioDe(hasta));
  let habiles = 0;
  for (let t = a + MS_DIA; t <= b; t += MS_DIA) if (motivoInhabil(id, aTexto(t), opciones) === null) habiles++;
  return { calendario: id, desde, hasta, dias_habiles: habiles, dias_naturales: Math.round((b - a) / MS_DIA), fuente: CALENDARIOS[id].fuente, avisos: avisosDe(id, desde, hasta) };
}
