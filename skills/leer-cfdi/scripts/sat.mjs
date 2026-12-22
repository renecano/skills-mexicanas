// Consulta del estado de un CFDI en el servicio público del SAT. No pide credenciales.
import { leerXml } from './xml.mjs';

const SERVICIO = 'https://consultaqr.facturaelectronica.sat.gob.mx/ConsultaCFDIService.svc';
const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function buscar(nodo, nombre) {
  if (nodo.nombre === nombre) return nodo;
  for (const h of nodo.hijos) {
    const r = buscar(h, nombre);
    if (r) return r;
  }
  return null;
}

export function interpretar(xml) {
  const resultado = buscar(leerXml(xml), 'ConsultaResult');
  if (!resultado) throw new Error('El SAT respondió con un formato inesperado.');
  const campo = (n) => resultado.hijos.find((h) => h.nombre === n)?.texto.trim() || null;
  const codigo = campo('CodigoEstatus') ?? '';
  const efos = campo('ValidacionEFOS');
  return {
    encontrado: codigo.startsWith('S'),
    estado: campo('Estado'),
    es_cancelable: campo('EsCancelable'),
    estatus_cancelacion: campo('EstatusCancelacion'),
    // 200 y 201 significan que no hay coincidencias en la lista del artículo 69-B.
    emisor_en_lista_69b: efos === null ? null : !['200', '201'].includes(efos),
    codigo_sat: codigo,
    codigo_efos: efos,
  };
}

export async function consultarEstado(expresion, { fetch: f = globalThis.fetch } = {}) {
  const cuerpo = `<?xml version="1.0" encoding="UTF-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><t:Consulta xmlns:t="http://tempuri.org/"><t:expresionImpresa>${escapar(expresion)}</t:expresionImpresa></t:Consulta></s:Body></s:Envelope>`;
  let res;
  try {
    res = await f(SERVICIO, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: 'http://tempuri.org/IConsultaCFDIService/Consulta' },
      body: cuerpo,
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    throw new Error(`No se pudo conectar con el SAT: ${e.message}`);
  }
  if (!res.ok) throw new Error(`El servicio del SAT respondió ${res.status}.`);
  return interpretar(await res.text());
}
