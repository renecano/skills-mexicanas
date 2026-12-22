import { analizar } from './skills/leer-cfdi/scripts/cfdi.mjs';
import { decodificarBytes } from './skills/leer-cfdi/scripts/xml.mjs';
import { convertir } from './skills/tipo-de-cambio-banxico/scripts/banxico.mjs';
import { validarRfc, normalizarRfc } from './skills/validar-curp-rfc/scripts/rfc.mjs';
import { validarCurp } from './skills/validar-curp-rfc/scripts/curp.mjs';
import { detectar } from './skills/rastrear-paquetes/scripts/paqueterias.mjs';
import { sumarHabiles, hoyEnMexico } from './skills/dias-inhabiles-mexico/scripts/calendario.mjs';

const $ = (s) => document.querySelector(s);

/** Crea un elemento. Todo el texto entra como texto, nunca como HTML. */
function el(etiqueta, props = {}, ...hijos) {
  const n = Object.assign(document.createElement(etiqueta), props);
  n.append(...hijos.filter((h) => h !== null && h !== undefined));
  return n;
}
const veredicto = (texto, clase = '') => el('p', { className: `veredicto ${clase}` }, texto);
const nota = (texto) => el('p', { className: 'nota' }, texto);
const datos = (pares) => el('dl', {}, ...pares.filter(([, v]) => v).flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
const mostrar = (id, ...nodos) => $(`#${id}-resultado`).replaceChildren(...nodos.filter(Boolean));
const fechaLarga = (f) => new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${f}T00:00:00Z`));
const dinero = (t) => t.replace(/\B(?=(\d{3})+(?!\d)(?=\.|$))/g, ',');

// ---------- Navegación
const secciones = [...document.querySelectorAll('main section')];
function activar() {
  const actual = secciones.find((s) => `#${s.id}` === location.hash) ?? secciones[0];
  secciones.forEach((s) => s.classList.toggle('activa', s === actual));
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === `#${actual.id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
}
for (const s of secciones) {
  const ruta = `skills/${s.dataset.skill}`;
  s.append(el('div', { className: 'agente' },
    el('p', {}, 'Lo que ejecuta el agente, según ', el('a', { href: `${ruta}/SKILL.md` }, `${ruta}/SKILL.md`)),
    el('pre', {}, s.dataset.comando)));
}
document.documentElement.classList.add('con-js');
addEventListener('hashchange', activar);
activar();

// ---------- CFDI
function pintarCfdi(xml) {
  let r;
  try {
    r = analizar(xml);
  } catch (e) {
    mostrar('cfdi', veredicto('No se pudo leer', 'mal'), nota(e.message));
    return;
  }
  const c = r.comprobante;
  const titulo = r.errores ? `${r.errores} ${r.errores === 1 ? 'error' : 'errores'} en el comprobante` : r.advertencias ? 'Sin errores, con advertencias' : 'Sin errores';
  const estado = el('div');
  const consultar = r.consulta_sat && el('button', { type: 'button', className: 'secundario' }, 'Consultar vigencia en el SAT');
  if (consultar) consultar.onclick = () => consultarSat(r.consulta_sat, consultar, estado);
  mostrar('cfdi',
    veredicto(titulo, r.errores ? 'mal' : r.advertencias ? 'cuidado' : 'bien'),
    r.hallazgos.length ? el('ul', { className: 'lista' }, ...r.hallazgos.map((h) => el('li', {},
      el('strong', { className: h.nivel === 'error' ? 'mal' : 'cuidado' }, h.nivel === 'error' ? 'Error' : 'Advertencia'), h.mensaje))) : null,
    datos([
      ['Tipo', c.tipo?.descripcion],
      ['Emisor', [c.emisor.nombre, c.emisor.rfc].filter(Boolean).join(', ')],
      ['Receptor', [c.receptor.nombre, c.receptor.rfc].filter(Boolean).join(', ')],
      ['Total', c.total && `${dinero(c.total)} ${c.moneda ?? ''}`],
      ['Uso', c.receptor.uso_cfdi?.descripcion ?? c.receptor.uso_cfdi?.clave],
      ['Conceptos', c.conceptos.map((k) => k.descripcion).join('; ')],
      ['Fecha', c.fecha?.replace('T', ' ')],
      ['Folio fiscal', c.uuid],
    ]),
    consultar && el('div', {}, consultar, nota('Envía al SAT, a través de esta página, el folio fiscal, los RFC, el total y el final del sello.')),
    estado);
}

async function consultarSat(expresion, boton, destino) {
  boton.disabled = true;
  destino.replaceChildren(nota('Consultando al SAT…'));
  try {
    const res = await fetch('api/estado-cfdi', { method: 'POST', body: JSON.stringify({ expresion }) });
    const r = await res.json();
    if (!res.ok) throw new Error(r.error);
    destino.replaceChildren(datos([
      ['Estado en el SAT', r.estado ?? 'Sin respuesta'],
      ['Cancelación', r.estatus_cancelacion ?? r.es_cancelable],
      ['Lista 69-B', r.encontrado && r.emisor_en_lista_69b !== null ? (r.emisor_en_lista_69b ? 'El emisor aparece en la lista de operaciones simuladas' : 'El emisor no aparece') : null],
    ]));
  } catch (e) {
    destino.replaceChildren(nota(e instanceof SyntaxError || e instanceof TypeError ? 'No se pudo hacer la consulta. Intenta de nuevo.' : e.message));
  } finally {
    boton.disabled = false;
  }
}

$('#cfdi-archivo').addEventListener('change', async (e) => {
  const [archivo] = e.target.files;
  if (!archivo) return;
  try {
    pintarCfdi(decodificarBytes(new Uint8Array(await archivo.arrayBuffer())));
  } catch (error) {
    mostrar('cfdi', veredicto('No se pudo leer', 'mal'), nota(error.message));
  }
  e.target.value = '';
});
for (const b of document.querySelectorAll('[data-ejemplo]')) {
  b.addEventListener('click', async () => {
    const res = await fetch(`ejemplos/${b.dataset.ejemplo}`);
    if (res.ok) pintarCfdi(await res.text());
    else mostrar('cfdi', nota('No se pudo cargar el ejemplo.'));
  });
}

// ---------- Banxico
$('#banxico-forma').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const monto = f.get('monto').replace(/[\s,$]/g, '');
  const manual = f.get('valor').replace(/[\s,$]/g, '');
  const moneda = f.get('moneda') === 'FIX' ? 'USD' : f.get('moneda');
  try {
    let tc = { valor: manual };
    convertir(monto, manual || '1');
    if (!manual) {
      mostrar('banxico', nota('Consultando a Banxico…'));
      const res = await fetch(`api/tipo-cambio?moneda=${f.get('moneda')}`);
      tc = await res.json().catch(() => ({ error: 'La consulta a Banxico falló.' }));
      if (!res.ok) {
        mostrar('banxico', veredicto('Sin dato de Banxico', 'cuidado'), nota(`${tc.error} Puedes escribir tú el tipo de cambio para convertir.`));
        return;
      }
    }
    mostrar('banxico',
      veredicto(`${dinero(convertir(monto, tc.valor))} pesos`),
      nota(`${dinero(monto)} ${moneda} a ${tc.valor} pesos.`),
      tc.titulo && datos([['Fecha del dato', fechaLarga(tc.fecha)], ['Serie', `${tc.serie}, ${tc.titulo}`]]));
  } catch (error) {
    mostrar('banxico', veredicto('Revisa los datos', 'mal'), nota(error.codigo ? error.message : 'No se pudo hacer la consulta. Intenta de nuevo.'));
  }
});

// ---------- CURP y RFC
function identidad() {
  const texto = $('#identidad-forma').elements.valor.value;
  if (!texto.trim()) return mostrar('identidad');
  const r = normalizarRfc(texto).length > 13 ? validarCurp(texto) : validarRfc(texto);
  const persona = { fisica: 'Persona física', moral: 'Persona moral' }[r.persona];
  const clase = !r.valido ? 'mal' : r.advertencias.length ? 'cuidado' : 'bien';
  mostrar('identidad',
    veredicto(!r.valido ? `${r.tipo_dato} con errores` : r.advertencias.length ? `${r.tipo_dato} por confirmar` : `${r.tipo_dato} bien formado`.replace('CURP bien formado', 'CURP bien formada'), clase),
    ...[...r.errores, ...r.advertencias, r.descripcion].filter(Boolean).map(nota),
    datos([
      ['Tipo', persona],
      ['Nacimiento', r.fecha_nacimiento && fechaLarga(r.fecha_nacimiento)],
      ['Sexo', r.sexo],
      ['Entidad', r.entidad?.nombre],
      ['Homoclave', r.partes?.homoclave],
    ]));
}

// ---------- Paquetes
function paquetes() {
  const texto = $('#paquetes-forma').elements.guia.value;
  if (!texto.trim()) return mostrar('paquetes');
  const r = detectar(texto);
  mostrar('paquetes',
    veredicto(r.candidatas.length === 1 ? r.candidatas[0].paqueteria : r.candidatas.length ? `Puede ser ${r.candidatas.map((c) => c.paqueteria).join(' o ')}` : 'No la reconozco', r.candidatas.length ? '' : 'cuidado'),
    r.nota && nota(r.nota),
    r.candidatas.length ? el('ul', { className: 'lista' }, ...r.candidatas.map((c) => el('li', {},
      el('strong', {}, `${c.paqueteria}, ${c.formato}`),
      `Dígito de control ${c.digito_de_control}. `,
      el('a', { href: c.enlace, target: '_blank', rel: 'noopener noreferrer' }, `Rastrear en ${c.paqueteria}`)))) : null);
}

// ---------- Días inhábiles
function inhabiles() {
  const f = new FormData($('#inhabiles-forma'));
  if (!f.get('desde') || !f.get('dias')) return mostrar('inhabiles');
  try {
    const r = sumarHabiles(f.get('calendario'), f.get('desde'), Number(f.get('dias')));
    mostrar('inhabiles',
      veredicto(`${r.dia[0].toUpperCase()}${r.dia.slice(1)} ${fechaLarga(r.vence)}`),
      nota(`Se cumplen ${r.dias_habiles} ${r.dias_habiles === 1 ? 'día hábil' : 'días hábiles'} contados desde el día siguiente al ${fechaLarga(r.desde)}.`),
      r.feriados_saltados.length ? el('ul', { className: 'lista' }, ...agrupar(r.feriados_saltados).map((g) => el('li', {}, el('strong', {}, g.motivo), g.desde === g.hasta ? fechaLarga(g.desde) : `Del ${fechaLarga(g.desde)} al ${fechaLarga(g.hasta)}`))) : null,
      ...r.avisos.map(nota),
      nota(`Fuente: ${r.fuente}.`));
  } catch (e) {
    mostrar('inhabiles', veredicto('No se puede calcular', 'cuidado'), nota(e.message));
  }
}
/** Junta días seguidos con el mismo motivo, para no repetir uno por uno las vacaciones. */
function agrupar(dias) {
  const grupos = [];
  for (const d of dias) {
    const g = grupos.find((x) => x.motivo === d.motivo && x.hasta.slice(0, 4) === d.fecha.slice(0, 4) && (Date.parse(d.fecha) - Date.parse(x.hasta)) / 86_400_000 <= 4);
    if (g) g.hasta = d.fecha;
    else grupos.push({ motivo: d.motivo, desde: d.fecha, hasta: d.fecha });
  }
  return grupos;
}

$('#inhabiles-forma').elements.desde.value = hoyEnMexico();
for (const [id, f] of [['identidad', identidad], ['paquetes', paquetes], ['inhabiles', inhabiles]]) {
  const forma = $(`#${id}-forma`);
  forma.addEventListener('input', f);
  forma.addEventListener('submit', (e) => e.preventDefault());
  f();
}
