// Reconoce la paquetería de una guía por su formato y su dígito de control.

const digitos = (t) => [...t].map(Number);
const pesos = (t, p) => digitos(t).reduce((s, d, i) => s + d * p[i], 0);

const mod7 = (g) => Number(BigInt(g.slice(0, -1)) % 7n) === Number(g.at(-1));

function mod10(cuerpo, control, pares, nones) {
  const suma = [...cuerpo].reduce((s, c, i) => {
    const v = /\d/.test(c) ? Number(c) : (c.charCodeAt(0) - 3) % 10;
    return s + v * (i % 2 ? nones : pares);
  }, 0);
  return (10 - (suma % 10)) % 10 === Number(control);
}

function s10(g) {
  const resto = pesos(g.slice(2, 10), [8, 6, 4, 2, 3, 5, 9, 7]) % 11;
  const control = resto === 0 ? 5 : resto === 1 ? 0 : 11 - resto;
  return control === Number(g[10]);
}

export const PAQUETERIAS = {
  estafeta: { nombre: 'Estafeta', url: () => 'https://www.estafeta.com/rastrear-envio', api: 'Sólo con contrato y credenciales de Estafeta; no está integrada.' },
  dhl: { nombre: 'DHL Express', url: (g) => `https://www.dhl.com/mx-es/home/rastreo.html?tracking-id=${g}`, api: 'DHL_API_KEY, gratuita en developer.dhl.com' },
  fedex: { nombre: 'FedEx', url: (g) => `https://www.fedex.com/fedextrack/?trknbr=${g}`, api: 'FEDEX_CLIENT_ID y FEDEX_CLIENT_SECRET, de developer.fedex.com' },
  ups: { nombre: 'UPS', url: (g) => `https://www.ups.com/track?loc=es_MX&tracknum=${g}`, api: 'No está integrada.' },
  correos: { nombre: 'Correos de México', url: () => 'https://www.correosdemexico.gob.mx/sslservicios/seguimientoenvio/Seguimiento.aspx?confirmacion=si', api: 'No ofrece una API pública.' },
  jt: { nombre: 'J&T Express', url: () => 'https://www.jtexpress.mx/trajectoryQuery/', api: 'No está integrada.' },
  paquetexpress: { nombre: 'Paquetexpress', url: () => 'https://www.paquetexpress.com.mx/rastreo', api: 'No está integrada.' },
  redpack: { nombre: 'Redpack', url: () => 'https://www.redpack.com.mx/es/inicio/', api: 'No está integrada.' },
  '99minutos': { nombre: '99minutos', url: () => 'https://www.99minutos.com/', api: 'No está integrada.' },
};

// control: función que comprueba el dígito; null si el formato no tiene uno que se pueda verificar.
const REGLAS = [
  { id: 'ups', patron: /^1Z[A-Z\d]{15}\d$/, control: (g) => mod10(g.slice(2, -1), g.at(-1), 1, 2), formato: '1Z y 16 caracteres' },
  { id: 'correos', patron: /^[A-Z]{2}\d{9}MX$/, control: s10, formato: 'postal internacional S10 terminado en MX' },
  { id: 'jt', patron: /^JMX\d{9,15}$/, control: null, formato: 'JMX y dígitos' },
  { id: 'dhl', patron: /^\d{10}$/, control: mod7, formato: '10 dígitos' },
  { id: 'dhl', patron: /^(?:JJD|JVGL)\d{9,20}$/, control: null, formato: 'identificador de pieza JJD o JVGL' },
  { id: 'fedex', patron: /^\d{12}$/, control: (g) => (pesos(g.slice(0, 11), [3, 1, 7, 3, 1, 7, 3, 1, 7, 3, 1]) % 11) % 10 === Number(g[11]), formato: '12 dígitos' },
  { id: 'fedex', patron: /^\d{15}$/, control: (g) => mod10(g.slice(0, 14), g[14], 1, 3), formato: '15 dígitos (Ground)' },
  { id: 'estafeta', patron: /^(?=.*\d)[A-Z\d]{22}$/, control: null, formato: 'guía de 22 caracteres' },
  { id: 'estafeta', patron: /^\d{10}$/, control: null, formato: 'código de rastreo de 10 dígitos' },
];

export const normalizarGuia = (t) => String(t ?? '').toUpperCase().replace(/[\s\-.]/g, '');

export function enlace(id, guia) {
  return PAQUETERIAS[id].url(encodeURIComponent(guia));
}

export function detectar(texto) {
  const guia = normalizarGuia(texto);
  if (!/^[A-Z\d]{6,40}$/.test(guia)) {
    return { guia, candidatas: [], nota: 'No parece un número de guía: se esperan de 6 a 40 letras y dígitos.' };
  }
  const candidatas = [];
  for (const r of REGLAS) {
    if (!r.patron.test(guia)) continue;
    const coincide = r.control ? r.control(guia) : null;
    if (coincide === false) continue;
    candidatas.push({
      id: r.id,
      paqueteria: PAQUETERIAS[r.id].nombre,
      formato: r.formato,
      confianza: coincide ? 'alta' : 'media',
      digito_de_control: coincide ? 'correcto' : 'sin verificar',
      enlace: enlace(r.id, guia),
    });
  }
  candidatas.sort((a, b) => (a.confianza === b.confianza ? 0 : a.confianza === 'alta' ? -1 : 1));

  let nota = null;
  if (candidatas.length > 1) nota = 'Más de una paquetería usa este formato. Confirma con quién se hizo el envío.';
  else if (!candidatas.length) {
    const parecida = REGLAS.find((r) => r.control && r.patron.test(guia));
    nota = parecida
      ? `Tiene el formato de ${PAQUETERIAS[parecida.id].nombre}, pero el dígito de control no coincide. Revisa si hay un error de captura.`
      : 'El formato no identifica a ninguna paquetería. Paquetexpress, Redpack y 99minutos no publican el suyo: pregunta con quién se envió.';
  }
  return { guia, candidatas, nota };
}
