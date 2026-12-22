// Consulta del estado real, sólo en las paqueterías con API y con credenciales en el entorno.
import { normalizarGuia, enlace, PAQUETERIAS } from './paqueterias.mjs';

async function pedir(f, url, opciones, quien) {
  let res;
  try {
    res = await f(url, { ...opciones, signal: AbortSignal.timeout(20_000) });
  } catch (e) {
    throw new Error(`No se pudo conectar con ${quien}: ${e.message}`);
  }
  if (res.status === 404) return null;
  if (res.status === 401 || res.status === 403) throw new Error(`${quien} rechazó las credenciales (${res.status}).`);
  if (res.status === 429) throw new Error(`${quien} rechazó la consulta por exceso de peticiones.`);
  if (!res.ok) throw new Error(`${quien} respondió ${res.status}.`);
  return res.json();
}

const lugar = (...partes) => partes.filter(Boolean).join(', ') || null;

async function dhl(guia, env, f) {
  const r = await pedir(f, `https://api-eu.dhl.com/track/shipments?trackingNumber=${encodeURIComponent(guia)}&language=es`, { headers: { 'DHL-API-Key': env.DHL_API_KEY } }, 'DHL');
  const envio = r?.shipments?.[0];
  if (!envio) return null;
  return {
    estado: envio.status?.description ?? envio.status?.status ?? null,
    entregado: envio.status?.statusCode === 'delivered',
    entrega_estimada: envio.estimatedTimeOfDelivery ?? null,
    eventos: (envio.events ?? []).map((e) => ({ fecha: e.timestamp ?? null, descripcion: e.description ?? e.status ?? null, lugar: lugar(e.location?.address?.addressLocality) })),
  };
}

async function fedex(guia, env, f) {
  const base = 'https://apis.fedex.com';
  const acceso = await pedir(f, `${base}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env.FEDEX_CLIENT_ID, client_secret: env.FEDEX_CLIENT_SECRET }).toString(),
  }, 'FedEx');
  if (!acceso?.access_token) throw new Error('FedEx no entregó un token de acceso.');
  const r = await pedir(f, `${base}/track/v1/trackingnumbers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${acceso.access_token}`, 'X-locale': 'es_MX' },
    body: JSON.stringify({ includeDetailedScans: true, trackingInfo: [{ trackingNumberInfo: { trackingNumber: guia } }] }),
  }, 'FedEx');
  const envio = r?.output?.completeTrackResults?.[0]?.trackResults?.[0];
  // FedEx responde 200 aunque no encuentre la guía; el aviso viene dentro.
  if (!envio || envio.error) return null;
  return {
    estado: envio.latestStatusDetail?.description ?? null,
    entregado: envio.latestStatusDetail?.code === 'DL',
    entrega_estimada: envio.estimatedDeliveryTimeWindow?.window?.ends ?? null,
    eventos: (envio.scanEvents ?? []).map((e) => ({ fecha: e.date ?? null, descripcion: e.eventDescription ?? null, lugar: lugar(e.scanLocation?.city, e.scanLocation?.stateOrProvinceCode) })),
  };
}

const APIS = {
  dhl: { requiere: ['DHL_API_KEY'], consultar: dhl },
  fedex: { requiere: ['FEDEX_CLIENT_ID', 'FEDEX_CLIENT_SECRET'], consultar: fedex },
};

export async function rastrear(id, texto, { env = {}, fetch: f = globalThis.fetch } = {}) {
  if (!Object.hasOwn(PAQUETERIAS, id)) throw new Error(`Paquetería "${id}" desconocida. Usa: ${Object.keys(PAQUETERIAS).join(', ')}.`);
  const guia = normalizarGuia(texto);
  if (!/^[A-Z\d]{6,40}$/.test(guia)) throw new Error('El número de guía debe tener de 6 a 40 letras y dígitos.');
  const base = { guia, paqueteria: PAQUETERIAS[id].nombre, enlace: enlace(id, guia) };
  const api = APIS[id];
  if (!api) return { ...base, consultado: false, motivo: `Sin consulta automática. ${PAQUETERIAS[id].api}` };
  const faltan = api.requiere.filter((k) => !env[k]);
  if (faltan.length) return { ...base, consultado: false, motivo: `Falta ${faltan.join(' y ')} en el entorno.` };
  const r = await api.consultar(guia, env, f);
  return r ? { ...base, consultado: true, encontrado: true, ...r } : { ...base, consultado: true, encontrado: false };
}
