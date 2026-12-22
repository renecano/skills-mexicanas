import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { analizar, datosCertificado, expresionSat } from '../skills/leer-cfdi/scripts/cfdi.mjs';
import { leerXml, decodificarBytes } from '../skills/leer-cfdi/scripts/xml.mjs';
import { limites, texto, dec } from '../skills/leer-cfdi/scripts/decimales.mjs';
import { revisarCertificado } from '../skills/leer-cfdi/scripts/certificado.mjs';
import { consultarEstado, interpretar } from '../skills/leer-cfdi/scripts/sat.mjs';

const leer = (n) => readFileSync(new URL(`./datos/${n}`, import.meta.url), 'utf8');
const BUENA = leer('factura-ficticia.xml');
const PAGO = leer('pago-ficticio.xml');
const codigos = (xml, nivel = 'error') => analizar(xml).hallazgos.filter((h) => h.nivel === nivel).map((h) => h.codigo);
/** Cambia un fragmento y falla si no estaba, para que ninguna prueba pase por no haber cambiado nada. */
const cambiar = (xml, ...pares) => pares.reduce((x, [a, b]) => {
  assert.ok(x.includes(a), `no está: ${a}`);
  return x.replace(a, b);
}, xml);

test('una factura correcta no tiene hallazgos y se resume', () => {
  const r = analizar(BUENA);
  assert.deepEqual(r.hallazgos, []);
  assert.equal(r.correcto, true);
  assert.equal(r.comprobante.total, '1740.00');
  assert.equal(r.comprobante.uuid, '00000000-0000-4000-8000-000000001024');
  assert.equal(r.comprobante.receptor.uso_cfdi.descripcion, 'Gastos en general');
  assert.equal(r.comprobante.conceptos[1].descripcion, 'Bolígrafo azul, caja con 12 & repuesto');
});

test('la factura con errores reporta los tres sembrados', () => {
  assert.deepEqual(codigos(leer('factura-con-errores.xml')).sort(), ['FORMA_PAGO', 'TOTAL', 'USO_REGIMEN']);
});

const casos = [
  ['total alterado', [['Total="1740.00"', 'Total="1741.00"']], 'TOTAL'],
  ['subtotal alterado', [['SubTotal="1580.00"', 'SubTotal="1590.00"']], 'SUBTOTAL'],
  ['importe que no es cantidad por precio', [['Importe="1180.00"', 'Importe="1290.00"']], 'IMPORTE_CONCEPTO'],
  ['IVA mal calculado', [['Importe="176.00"', 'Importe="170.00"']], 'IMPORTE_IMPUESTO'],
  ['sello distinto al del timbre', [['SelloCFD="', 'SelloCFD="X']], 'TIMBRE'],
  ['uuid mal formado', [['UUID="00000000-', 'UUID="0000-']], 'TIMBRE'],
  ['régimen que no aplica a la persona', [['RegimenFiscal="601"', 'RegimenFiscal="612"']], 'REGIMEN_PERSONA'],
  ['clave fuera de catálogo', [['FormaPago="03"', 'FormaPago="77"']], 'CLAVE_DESCONOCIDA'],
  ['clave con nombre de propiedad heredada', [['FormaPago="03"', 'FormaPago="constructor"']], 'CLAVE_DESCONOCIDA'],
  ['dólares sin tipo de cambio', [['Moneda="MXN"', 'Moneda="USD"']], 'TIPO_CAMBIO'],
  ['número con comas', [['Total="1740.00"', 'Total="1,740.00"']], 'NUMERO_INVALIDO'],
  ['objeto de impuesto sin desglose', [['ObjetoImp="02"', 'ObjetoImp="01"']], 'OBJETO_IMPUESTO'],
  ['RFC en minúsculas', [['Rfc="PFI200115AB4"', 'Rfc="pfi200115ab4"']], 'RFC_INVALIDO'],
];
for (const [nombre, cambios, codigo] of casos) {
  test(`detecta ${nombre}`, () => assert.ok(codigos(cambiar(BUENA, ...cambios)).includes(codigo)));
}

test('un centavo de diferencia es advertencia, no error', () => {
  const xml = cambiar(BUENA, ['Total="1740.00"', 'Total="1740.01"']);
  assert.deepEqual(codigos(xml), []);
  assert.deepEqual(codigos(xml, 'advertencia'), ['TOTAL']);
});

test('sin timbre avisa que es un borrador', () => {
  assert.deepEqual(codigos(BUENA.replace(/<cfdi:Complemento>[\s\S]*<\/cfdi:Complemento>/, '')), ['SIN_TIMBRE']);
});

test('las retenciones y los impuestos locales entran en el total', () => {
  // ISR 10 % sobre 1100 = 110; impuesto local trasladado de 30. 1740 - 110 + 30 = 1660.
  const xml = cambiar(BUENA,
    ['Importe="176.00"/>\n        </cfdi:Traslados>', 'Importe="176.00"/>\n        </cfdi:Traslados><cfdi:Retenciones><cfdi:Retencion Base="1100.00" Impuesto="001" TipoFactor="Tasa" TasaOCuota="0.100000" Importe="110.00"/></cfdi:Retenciones>'],
    ['<cfdi:Impuestos TotalImpuestosTrasladados="240.00">', '<cfdi:Impuestos TotalImpuestosTrasladados="240.00" TotalImpuestosRetenidos="110.00"><cfdi:Retenciones><cfdi:Retencion Impuesto="001" Importe="110.00"/></cfdi:Retenciones>'],
    ['<cfdi:Complemento>', '<cfdi:Complemento><implocal:ImpuestosLocales xmlns:implocal="http://www.sat.gob.mx/implocal" version="1.0" TotaldeRetenciones="0.00" TotaldeTraslados="30.00"/>'],
    ['Total="1740.00"', 'Total="1660.00"']);
  assert.deepEqual(analizar(xml).hallazgos, []);
});

test('factura global: exige InformacionGlobal, régimen 616 y mismo código postal', () => {
  const xml = cambiar(BUENA, ['Rfc="PEFA900520QX4" Nombre="ANA PEREZ FICTICIA"', 'Rfc="XAXX010101000" Nombre="PUBLICO EN GENERAL"'], ['UsoCFDI="G03"', 'UsoCFDI="S01"']);
  assert.deepEqual(codigos(xml).sort(), ['FACTURA_GLOBAL', 'RFC_GENERICO', 'RFC_GENERICO']);
});

test('comprobante de pago: suma, saldos y borrador', () => {
  assert.deepEqual(codigos(PAGO), ['SIN_TIMBRE']);
  assert.equal(analizar(PAGO).comprobante.pagos[0].documentos[0].saldo_insoluto, '1500.00');
  assert.ok(codigos(cambiar(PAGO, ['ImpSaldoInsoluto="1500.00"', 'ImpSaldoInsoluto="1400.00"'])).includes('PAGO'));
  assert.ok(codigos(cambiar(PAGO, ['MontoTotalPagos="1000.00"', 'MontoTotalPagos="900.00"'])).includes('PAGO'));
});

test('rechaza lo que no es un CFDI 3.3 o 4.0', () => {
  assert.throws(() => analizar('<a/>'), /no es un CFDI/);
  assert.throws(() => analizar(cambiar(BUENA, ['Version="4.0"', 'Version="4.1"'])), /no admitida/);
});

test('el lector de XML rechaza DOCTYPE y XML mal formado', () => {
  assert.throws(() => leerXml('<!DOCTYPE a [<!ENTITY x SYSTEM "file:///etc/passwd">]><a>&x;</a>'), /DOCTYPE/);
  for (const malo of ['', '<a><b></a></b>', '<a>', '<a/><b/>', '<a x="1" x="2"/>', '<a>&nada;</a>', '<p:a/>', '<a x=1/>', 'hola']) assert.throws(() => leerXml(malo), undefined, malo);
  assert.throws(() => leerXml('<a>'.repeat(101) + '</a>'.repeat(101)), /niveles/);
  assert.equal(leerXml('<a x="&#241;&#xF1;&amp;"/>').atributos.x, 'ññ&');
});

test('respeta la codificación declarada', () => {
  assert.match(decodificarBytes(Buffer.from('<?xml version="1.0" encoding="ISO-8859-1"?><a x="ñ"/>', 'latin1')), /ñ/);
  assert.throws(() => decodificarBytes(Buffer.from('<a x="ñ"/>', 'latin1')), /utf-8/);
});

test('límites de redondeo según el Anexo 20', () => {
  // 1.5 pudo ser desde 1.45 hasta casi 1.55; 10.33 desde 10.325 hasta casi 10.335.
  const l = limites('1.5', '10.33', 2);
  assert.equal(texto(l.inferior), '14.97');
  assert.equal(texto(l.superior), '16.02');
  assert.equal(texto(dec('-1.005')), '-1.01');
});

test('el certificado debe ser el del emisor y estar vigente', () => {
  const d = datosCertificado(BUENA);
  assert.deepEqual(revisarCertificado(d), []);
  assert.equal(revisarCertificado({ ...d, rfc: 'PEFA900520QX4' }).length, 1);
  assert.equal(revisarCertificado({ ...d, fecha: '2030-01-01T00:00:00' }).length, 1);
  assert.equal(revisarCertificado({ ...d, noCertificado: '1' }).length, 1);
  assert.equal(revisarCertificado({ ...d, certificado: 'AAAA' })[0].nivel, 'advertencia');
});

test('la expresión para el SAT lleva el total sin ceros sobrantes y el final del sello', () => {
  const base = { uuid: 'U', emisor: 'A&B010101AB1', receptor: 'R', sello: '123456789==' };
  assert.match(expresionSat({ ...base, total: '1740.00' }), /re=A&B010101AB1&rr=R&tt=1740\.0&fe=456789==$/);
  assert.match(expresionSat({ ...base, total: '0.123456' }), /tt=0\.123456&/);
  assert.equal(expresionSat({ ...base, uuid: undefined, total: '1' }), null);
});

const SOBRE = (codigo, estado, efos) => `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><ConsultaResponse xmlns="http://tempuri.org/"><ConsultaResult xmlns:a="http://schemas.datacontract.org/2004/07/Sat.Cfdi.Negocio.ConsultaCfdi.Servicio"><a:CodigoEstatus>${codigo}</a:CodigoEstatus><a:EsCancelable>Cancelable sin aceptación</a:EsCancelable><a:Estado>${estado}</a:Estado><a:EstatusCancelacion/><a:ValidacionEFOS>${efos}</a:ValidacionEFOS></ConsultaResult></ConsultaResponse></s:Body></s:Envelope>`;

test('interpreta las respuestas del SAT', async () => {
  let enviado;
  const fetch = async (_, o) => { enviado = o.body; return new Response(SOBRE('S - Comprobante obtenido satisfactoriamente.', 'Vigente', '200')); };
  const r = await consultarEstado('https://x/?id=1&re=A&B', { fetch });
  assert.match(enviado, /id=1&amp;re=A&amp;B</);
  assert.deepEqual([r.encontrado, r.estado, r.emisor_en_lista_69b, r.estatus_cancelacion], [true, 'Vigente', false, null]);
  assert.equal(interpretar(SOBRE('S - ok', 'Vigente', '100')).emisor_en_lista_69b, true);
  assert.equal(interpretar(SOBRE('N - 602: Comprobante no encontrado.', 'No Encontrado', '')).encontrado, false);
  await assert.rejects(consultarEstado('x', { fetch: async () => new Response('', { status: 500 }) }), /500/);
});

test('la línea de comandos usa códigos de salida distintos', () => {
  const correr = (...a) => spawnSync(process.execPath, ['skills/leer-cfdi/scripts/leer.mjs', ...a], { encoding: 'utf8' });
  assert.equal(correr('tests/datos/factura-ficticia.xml').status, 0);
  assert.equal(correr('tests/datos/factura-con-errores.xml').status, 1);
  assert.equal(correr('no-existe.xml').status, 2);
});
