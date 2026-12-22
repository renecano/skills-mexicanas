// Lectura y validación local de CFDI 3.3 y 4.0.
import { leerXml } from './xml.mjs';
import { validarRfc } from './rfc.mjs';
import { dec, abs, redondear, texto, limites } from './decimales.mjs';
import * as cat from './catalogos.mjs';

const NS = {
  'http://www.sat.gob.mx/cfd/4': '4.0',
  'http://www.sat.gob.mx/cfd/3': '3.3',
};
const NS_TIMBRE = 'http://www.sat.gob.mx/TimbreFiscalDigital';
const NS_LOCALES = 'http://www.sat.gob.mx/implocal';
const NS_PAGOS = { 'http://www.sat.gob.mx/Pagos20': '2.0', 'http://www.sat.gob.mx/Pagos': '1.0' };

const hijo = (n, nombre, ns = n?.ns) => n?.hijos.find((h) => h.nombre === nombre && h.ns === ns);
const hijos = (n, nombre, ns = n?.ns) => n?.hijos.filter((h) => h.nombre === nombre && h.ns === ns) ?? [];
const suma = (lista) => lista.reduce((s, v) => s + v, 0n);
const conNombre = (clave, catalogo) => {
  if (clave === undefined) return null;
  const v = Object.hasOwn(catalogo, clave) ? catalogo[clave] : null;
  return { clave, descripcion: typeof v === 'object' && v ? v.nombre : v };
};

const leerImpuestos = (nodo) => ({
  traslados: hijos(hijo(nodo, 'Traslados'), 'Traslado').map((t) => t.atributos),
  retenciones: hijos(hijo(nodo, 'Retenciones'), 'Retencion').map((t) => t.atributos),
});

function abrir(xml) {
  const raiz = leerXml(xml);
  const version = NS[raiz.ns];
  if (raiz.nombre !== 'Comprobante' || !version) {
    throw new Error('El XML no es un CFDI 3.3 ni 4.0: el elemento raíz no es un Comprobante del SAT.');
  }
  const declarada = raiz.atributos.Version ?? raiz.atributos.version;
  if (declarada !== version) throw new Error(`Versión de CFDI no admitida: ${declarada ?? 'sin indicar'}. Esta skill lee 3.3 y 4.0.`);
  const conceptos = hijos(hijo(raiz, 'Conceptos'), 'Concepto');
  const complementos = hijos(raiz, 'Complemento').flatMap((c) => c.hijos);
  return {
    c: raiz.atributos,
    version,
    raiz,
    emisor: hijo(raiz, 'Emisor')?.atributos ?? {},
    receptor: hijo(raiz, 'Receptor')?.atributos ?? {},
    conceptos: conceptos.map((n) => ({ ...n.atributos, impuestos: hijo(n, 'Impuestos') ? leerImpuestos(hijo(n, 'Impuestos')) : null })),
    nodoImpuestos: hijo(raiz, 'Impuestos'),
    impuestos: leerImpuestos(hijo(raiz, 'Impuestos')),
    global: hijo(raiz, 'InformacionGlobal')?.atributos ?? null,
    complementos,
    timbres: complementos.filter((n) => n.nombre === 'TimbreFiscalDigital' && n.ns === NS_TIMBRE).map((n) => n.atributos),
    locales: complementos.filter((n) => n.nombre === 'ImpuestosLocales' && n.ns === NS_LOCALES),
    pagos: complementos.find((n) => n.nombre === 'Pagos' && NS_PAGOS[n.ns]),
  };
}

function resumir(d) {
  const { c, emisor, receptor, timbres: [timbre] } = d;
  const impuesto = (t) => ({ impuesto: cat.IMPUESTOS[t.Impuesto] ?? t.Impuesto, tipo: t.TipoFactor ?? null, tasa_o_cuota: t.TasaOCuota ?? null, base: t.Base ?? null, importe: t.Importe ?? null });
  const r = {
    version: d.version,
    tipo: conNombre(c.TipoDeComprobante, cat.TIPOS),
    serie: c.Serie ?? null,
    folio: c.Folio ?? null,
    fecha: c.Fecha ?? null,
    uuid: timbre?.UUID?.toLowerCase() ?? null,
    fecha_timbrado: timbre?.FechaTimbrado ?? null,
    lugar_expedicion: c.LugarExpedicion ?? null,
    emisor: { rfc: emisor.Rfc ?? null, nombre: emisor.Nombre ?? null, regimen: conNombre(emisor.RegimenFiscal, cat.REGIMENES) },
    receptor: {
      rfc: receptor.Rfc ?? null, nombre: receptor.Nombre ?? null, uso_cfdi: conNombre(receptor.UsoCFDI, cat.USOS),
      regimen: conNombre(receptor.RegimenFiscalReceptor, cat.REGIMENES), codigo_postal: receptor.DomicilioFiscalReceptor ?? null,
    },
    moneda: c.Moneda ?? null,
    tipo_cambio: c.TipoCambio ?? null,
    subtotal: c.SubTotal ?? null,
    descuento: c.Descuento ?? null,
    total: c.Total ?? null,
    metodo_pago: conNombre(c.MetodoPago, cat.METODOS_PAGO),
    forma_pago: conNombre(c.FormaPago, cat.FORMAS_PAGO),
    conceptos: d.conceptos.map((k) => ({ clave: k.ClaveProdServ ?? null, descripcion: k.Descripcion ?? null, cantidad: k.Cantidad ?? null, unidad: k.ClaveUnidad ?? null, valor_unitario: k.ValorUnitario ?? null, importe: k.Importe ?? null, descuento: k.Descuento ?? null })),
    impuestos: { traslados: d.impuestos.traslados.map(impuesto), retenciones: d.impuestos.retenciones.map(impuesto) },
    relacionados: hijos(d.raiz, 'CfdiRelacionados').map((n) => ({ relacion: conNombre(n.atributos.TipoRelacion, cat.RELACIONES), uuids: hijos(n, 'CfdiRelacionado').map((x) => x.atributos.UUID) })),
    complementos: d.complementos.map((n) => n.nombre),
  };
  if (d.pagos) {
    r.pagos = hijos(d.pagos, 'Pago').map((p) => ({
      fecha: p.atributos.FechaPago, forma: conNombre(p.atributos.FormaDePagoP, cat.FORMAS_PAGO), moneda: p.atributos.MonedaP, monto: p.atributos.Monto,
      documentos: hijos(p, 'DoctoRelacionado').map(({ atributos: x }) => ({ uuid: x.IdDocumento, parcialidad: x.NumParcialidad, saldo_anterior: x.ImpSaldoAnt, pagado: x.ImpPagado, saldo_insoluto: x.ImpSaldoInsoluto })),
    }));
  }
  return r;
}

function validar(d) {
  const hallazgos = [];
  const error = (codigo, mensaje) => hallazgos.push({ nivel: 'error', codigo, mensaje });
  const aviso = (codigo, mensaje) => hallazgos.push({ nivel: 'advertencia', codigo, mensaje });
  const { c, version, emisor, receptor, conceptos } = d;
  const v4 = version === '4.0';
  const tipo = c.TipoDeComprobante;

  // Un número ilegible se reporta una vez y después cuenta como cero, para no repetir el mismo fallo.
  const num = (valor, nombre, obligatorio = false) => {
    if (valor === undefined) {
      if (obligatorio) error('FALTA_ATRIBUTO', `Falta ${nombre}.`);
      return 0n;
    }
    const v = dec(valor);
    if (v === null || v < 0n) {
      error('NUMERO_INVALIDO', `${nombre} no es un número válido: "${valor}".`);
      return 0n;
    }
    return v;
  };
  const exigir = (objeto, nombres, donde) => {
    for (const n of nombres) if (!objeto[n]) error('FALTA_ATRIBUTO', `Falta ${n} en ${donde}.`);
  };
  const enCatalogo = (clave, catalogo, nombre) => {
    if (clave !== undefined && !Object.hasOwn(catalogo, clave)) error('CLAVE_DESCONOCIDA', `${nombre} "${clave}" no está en el catálogo del SAT.`);
  };

  // Estructura
  exigir(c, ['Fecha', 'TipoDeComprobante', 'LugarExpedicion', 'Moneda', 'Sello', 'NoCertificado', 'Certificado', ...(v4 ? ['Exportacion'] : [])], 'el comprobante');
  exigir(emisor, ['Rfc', 'RegimenFiscal', ...(v4 ? ['Nombre'] : [])], 'el emisor');
  exigir(receptor, ['Rfc', 'UsoCFDI', ...(v4 ? ['Nombre', 'DomicilioFiscalReceptor', 'RegimenFiscalReceptor'] : [])], 'el receptor');
  if (!conceptos.length) error('SIN_CONCEPTOS', 'El comprobante no tiene conceptos.');

  // Catálogos. Los de esta skill son del CFDI 4.0, así que en 3.3 no se comprueba el uso (P01 ya no existe).
  enCatalogo(tipo, cat.TIPOS, 'TipoDeComprobante');
  enCatalogo(c.FormaPago, cat.FORMAS_PAGO, 'FormaPago');
  enCatalogo(c.MetodoPago, cat.METODOS_PAGO, 'MetodoPago');
  enCatalogo(c.Moneda, cat.MONEDAS, 'Moneda');
  enCatalogo(emisor.RegimenFiscal, cat.REGIMENES, 'El régimen del emisor');
  if (v4) {
    enCatalogo(c.Exportacion, cat.EXPORTACION, 'Exportacion');
    enCatalogo(receptor.UsoCFDI, cat.USOS, 'UsoCFDI');
    enCatalogo(receptor.RegimenFiscalReceptor, cat.REGIMENES, 'El régimen del receptor');
  }

  // RFC y su relación con el régimen y el uso
  const personas = {};
  for (const [quien, rfc] of [['emisor', emisor.Rfc], ['receptor', receptor.Rfc]]) {
    if (!rfc) continue;
    const r = validarRfc(rfc);
    personas[quien] = r;
    if (rfc !== r.valor) error('RFC_INVALIDO', `El RFC del ${quien} trae espacios, guiones o minúsculas: "${rfc}".`);
    r.errores.forEach((m) => error('RFC_INVALIDO', `RFC del ${quien} (${rfc}): ${m}`));
    r.advertencias.forEach((m) => aviso('RFC_DIGITO', `RFC del ${quien} (${rfc}): ${m}`));
  }
  const aplica = (entrada, r) => !entrada || !r?.persona || entrada[r.persona];
  if (!aplica(cat.REGIMENES[emisor.RegimenFiscal], personas.emisor)) {
    error('REGIMEN_PERSONA', `El régimen ${emisor.RegimenFiscal} no aplica a una persona ${personas.emisor.persona} (emisor).`);
  }
  if (v4) {
    const regimen = receptor.RegimenFiscalReceptor;
    const uso = cat.USOS[receptor.UsoCFDI];
    if (!aplica(cat.REGIMENES[regimen], personas.receptor)) error('REGIMEN_PERSONA', `El régimen ${regimen} no aplica a una persona ${personas.receptor.persona} (receptor).`);
    if (uso && regimen && !uso.regimenes.split(' ').includes(regimen)) error('USO_REGIMEN', `El uso ${receptor.UsoCFDI} no corresponde al régimen ${regimen} del receptor.`);
    if (receptor.Rfc === 'XAXX010101000' || receptor.Rfc === 'XEXX010101000') {
      if (regimen !== '616') error('RFC_GENERICO', 'Con RFC genérico, el régimen del receptor debe ser 616.');
      if (receptor.DomicilioFiscalReceptor !== c.LugarExpedicion) error('RFC_GENERICO', 'Con RFC genérico, el código postal del receptor debe ser igual a LugarExpedicion.');
    }
    if (receptor.Rfc === 'XAXX010101000' && receptor.Nombre?.toUpperCase() === 'PUBLICO EN GENERAL' && !d.global && tipo === 'I') {
      error('FACTURA_GLOBAL', 'Una factura a PUBLICO EN GENERAL debe incluir InformacionGlobal.');
    }
  }
  for (const [nombre, cp] of [['LugarExpedicion', c.LugarExpedicion], ['DomicilioFiscalReceptor', receptor.DomicilioFiscalReceptor]]) {
    if (cp !== undefined && !/^\d{5}$/.test(cp)) error('CODIGO_POSTAL', `${nombre} debe tener 5 dígitos: "${cp}".`);
  }

  // Moneda y forma de pago
  if (c.Moneda === 'XXX' && c.TipoCambio !== undefined) error('TIPO_CAMBIO', 'Con moneda XXX no debe existir TipoCambio.');
  else if (c.Moneda === 'MXN' && c.TipoCambio !== undefined && dec(c.TipoCambio) !== dec('1')) error('TIPO_CAMBIO', 'Con moneda MXN, TipoCambio sólo puede ser 1.');
  else if (c.Moneda && !['MXN', 'XXX'].includes(c.Moneda) && c.TipoCambio === undefined) error('TIPO_CAMBIO', `Con moneda ${c.Moneda} falta TipoCambio.`);
  if (c.MetodoPago === 'PPD' && c.FormaPago !== '99') error('FORMA_PAGO', 'Con método PPD, la forma de pago debe ser 99 (por definir).');
  if (c.MetodoPago === 'PUE' && c.FormaPago === '99') aviso('FORMA_PAGO', 'Con método PUE se espera la forma en que se pagó, no 99 (por definir).');

  // Importes
  const decimales = cat.MONEDAS[c.Moneda] ?? 2;
  const unidad = 10n ** BigInt(12 - decimales);
  const m = (v) => texto(v, decimales);
  const comparar = (codigo, nombre, declarado, calculado) => {
    const diferencia = abs(declarado - redondear(calculado, decimales));
    if (diferencia === 0n) return;
    const mensaje = `${nombre}: el comprobante dice ${m(declarado)} y el cálculo da ${m(calculado)}.`;
    if (diferencia <= unidad) aviso(codigo, `${mensaje} Puede ser redondeo.`);
    else error(codigo, mensaje);
  };
  const subtotal = num(c.SubTotal, 'SubTotal', true);
  const descuento = num(c.Descuento, 'Descuento');
  const total = num(c.Total, 'Total', true);

  if (tipo === 'T' || tipo === 'P') {
    if (subtotal !== 0n || total !== 0n) error('TOTAL_CERO', `En un comprobante de ${cat.TIPOS[tipo].toLowerCase()}, SubTotal y Total deben ser 0.`);
    if (tipo === 'P') {
      if (c.Moneda !== 'XXX') error('PAGO', 'En un comprobante de pago, la moneda debe ser XXX.');
      if (c.FormaPago || c.MetodoPago) error('PAGO', 'En un comprobante de pago no deben existir FormaPago ni MetodoPago.');
      if (v4 && receptor.UsoCFDI !== 'CP01') error('PAGO', 'En un comprobante de pago, UsoCFDI debe ser CP01.');
      if (!d.pagos) error('PAGO', 'Falta el complemento de Pagos.');
    }
  } else {
    const calculados = { traslados: new Map(), retenciones: new Map() };
    const acumular = (mapa, clave, valor) => mapa.set(clave, (mapa.get(clave) ?? 0n) + valor);
    const claveTraslado = (t) => `${cat.IMPUESTOS[t.Impuesto] ?? t.Impuesto} ${t.TipoFactor} ${t.TasaOCuota !== undefined && dec(t.TasaOCuota) !== null ? texto(dec(t.TasaOCuota), 6) : ''}`.trim();
    const claveRetencion = (t) => cat.IMPUESTOS[t.Impuesto] ?? String(t.Impuesto);
    const importes = [];
    const descuentos = [];

    conceptos.forEach((k, i) => {
      const donde = `Concepto ${i + 1}`;
      const importe = num(k.Importe, `Importe del concepto ${i + 1}`, true);
      num(k.Cantidad, `Cantidad del concepto ${i + 1}`, true);
      num(k.ValorUnitario, `ValorUnitario del concepto ${i + 1}`, true);
      const rebaja = num(k.Descuento, `Descuento del concepto ${i + 1}`);
      importes.push(importe);
      descuentos.push(rebaja);
      if (rebaja > importe) error('DESCUENTO', `${donde}: el descuento es mayor que el importe.`);
      if ([k.Cantidad, k.ValorUnitario, k.Importe].every((x) => dec(x) !== null)) {
        const l = limites(k.Cantidad, k.ValorUnitario, decimales);
        if (importe < l.inferior || importe > l.superior) {
          error('IMPORTE_CONCEPTO', `${donde}: ${k.Cantidad} × ${k.ValorUnitario} no da ${k.Importe} (se admite de ${m(l.inferior)} a ${m(l.superior)}).`);
        }
      }
      if (v4) {
        if (!k.ObjetoImp) error('FALTA_ATRIBUTO', `Falta ObjetoImp en el concepto ${i + 1}.`);
        enCatalogo(k.ObjetoImp, cat.OBJETO_IMPUESTO, 'ObjetoImp');
        if (k.ObjetoImp === '02' && !k.impuestos) error('OBJETO_IMPUESTO', `${donde}: es objeto de impuesto (02) y no desglosa impuestos.`);
        if (k.ObjetoImp === '01' && k.impuestos) error('OBJETO_IMPUESTO', `${donde}: no es objeto de impuesto (01) y desglosa impuestos.`);
      }
      for (const [clase, lista] of Object.entries(k.impuestos ?? {})) {
        for (const t of lista) {
          enCatalogo(t.Impuesto, cat.IMPUESTOS, 'Impuesto');
          num(t.Base, `Base de un impuesto del concepto ${i + 1}`, true);
          if (t.TipoFactor === 'Exento') continue;
          const valor = num(t.Importe, `Importe de un impuesto del concepto ${i + 1}`, true);
          num(t.TasaOCuota, `TasaOCuota de un impuesto del concepto ${i + 1}`, true);
          if ([t.Base, t.TasaOCuota, t.Importe].every((x) => dec(x) !== null)) {
            const l = limites(t.Base, t.TasaOCuota, decimales, true);
            if (valor < l.inferior || valor > l.superior) {
              error('IMPORTE_IMPUESTO', `${donde}: ${t.Base} × ${t.TasaOCuota} no da ${t.Importe} (se admite de ${m(l.inferior)} a ${m(l.superior)}).`);
            }
          }
          if (clase === 'traslados') acumular(calculados.traslados, claveTraslado(t), valor);
          else acumular(calculados.retenciones, claveRetencion(t), valor);
        }
      }
    });

    comparar('SUBTOTAL', 'SubTotal', subtotal, suma(importes));
    comparar('DESCUENTO', 'Descuento', descuento, suma(descuentos));
    if (descuento > subtotal) error('DESCUENTO', 'El descuento es mayor que el subtotal.');

    const resumen = {
      traslados: d.impuestos.traslados.filter((t) => t.TipoFactor !== 'Exento').map((t) => [claveTraslado(t), num(t.Importe, 'Importe de un traslado', true)]),
      retenciones: d.impuestos.retenciones.map((t) => [claveRetencion(t), num(t.Importe, 'Importe de una retención', true)]),
    };
    const sumaDe = {};
    for (const [clase, singular, atributo] of [['traslados', 'traslado', 'TotalImpuestosTrasladados'], ['retenciones', 'retención', 'TotalImpuestosRetenidos']]) {
      const declarados = new Map();
      for (const [clave, v] of resumen[clase]) acumular(declarados, clave, v);
      for (const clave of new Set([...declarados.keys(), ...calculados[clase].keys()])) {
        if (!declarados.has(clave)) error('IMPUESTOS', `Los conceptos tienen un ${singular} de ${clave} que falta en el resumen de impuestos.`.replace('un retención', 'una retención'));
        else if (!calculados[clase].has(clave)) error('IMPUESTOS', `El resumen de impuestos incluye ${clave} (${singular}), que no aparece en ningún concepto.`);
        else comparar('IMPUESTOS', `${singular[0].toUpperCase()}${singular.slice(1)} de ${clave}`, declarados.get(clave), calculados[clase].get(clave));
      }
      sumaDe[clase] = suma([...declarados.values()]);
      const declarado = d.nodoImpuestos?.atributos[atributo];
      if (declarado !== undefined) comparar('IMPUESTOS', atributo, num(declarado, atributo), sumaDe[clase]);
      else if (declarados.size) error('FALTA_ATRIBUTO', `Falta ${atributo}.`);
    }
    const locales = d.locales.map(({ atributos: x }) => num(x.TotaldeTraslados, 'TotaldeTraslados') - num(x.TotaldeRetenciones, 'TotaldeRetenciones'));
    comparar('TOTAL', 'Total', total, subtotal - descuento + sumaDe.traslados - sumaDe.retenciones + suma(locales));
  }

  // Complemento de pagos 2.0
  if (d.pagos && NS_PAGOS[d.pagos.ns] === '2.0') {
    const pagos = hijos(d.pagos, 'Pago');
    if (!pagos.length) error('PAGO', 'El complemento de Pagos no tiene ningún pago.');
    const montos = pagos.map(({ atributos: p }) => (num(p.Monto, 'Monto de un pago', true) * (p.MonedaP === 'MXN' ? dec('1') : num(p.TipoCambioP, 'TipoCambioP de un pago', true))) / dec('1'));
    const declarado = hijo(d.pagos, 'Totales')?.atributos.MontoTotalPagos;
    const calculado = redondear(suma(montos), 2);
    const v = num(declarado, 'MontoTotalPagos', true);
    if (abs(v - calculado) > dec('0.01')) error('PAGO', `MontoTotalPagos dice ${texto(v)} y los pagos suman ${texto(calculado)}.`);
    for (const { atributos: x } of pagos.flatMap((p) => hijos(p, 'DoctoRelacionado'))) {
      const [antes, pagado, queda] = ['ImpSaldoAnt', 'ImpPagado', 'ImpSaldoInsoluto'].map((a) => num(x[a], `${a} de un documento relacionado`, true));
      if (antes - pagado !== queda) error('PAGO', `Documento ${x.IdDocumento}: ${texto(antes)} menos ${texto(pagado)} no da ${texto(queda)}.`);
    }
  }

  // Timbre
  if (d.timbres.length > 1) error('TIMBRE', 'El comprobante tiene más de un timbre fiscal.');
  const [t] = d.timbres;
  if (!t) {
    error('SIN_TIMBRE', 'No tiene Timbre Fiscal Digital: sin timbre no es un comprobante fiscal, sólo un borrador.');
  } else {
    if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(t.UUID ?? '')) error('TIMBRE', `El folio fiscal (UUID) no tiene un formato válido: "${t.UUID ?? ''}".`);
    if (c.Sello && t.SelloCFD !== c.Sello) error('TIMBRE', 'El sello del timbre no coincide con el del comprobante: el XML fue modificado o el timbre es de otro CFDI.');
    const horas = (Date.parse(`${t.FechaTimbrado}Z`) - Date.parse(`${c.Fecha}Z`)) / 3_600_000;
    if (Number.isNaN(horas)) error('FECHA', 'La fecha del comprobante o la del timbre no es válida.');
    // Fecha usa la hora local del emisor; se dejan 3 horas de margen por los husos del país.
    else if (horas > 75 || horas < -3) aviso('FECHA', `Pasaron ${Math.round(horas)} horas entre la emisión y el timbrado; el límite es de 72.`);
  }
  return hallazgos;
}

/** Datos que pide el servicio de estado del SAT. Devuelve null si el CFDI no está timbrado. */
export function expresionSat({ uuid, emisor, receptor, total, sello = '' }) {
  if (!uuid) return null;
  const t = texto(dec(total) ?? 0n, 6).replace(/0+$/, '').replace(/\.$/, '.0');
  return `https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?id=${uuid}&re=${emisor}&rr=${receptor}&tt=${t}&fe=${sello.slice(-8)}`;
}

export function analizar(xml) {
  const d = abrir(xml);
  const hallazgos = validar(d);
  const errores = hallazgos.filter((h) => h.nivel === 'error').length;
  return {
    correcto: errores === 0,
    errores,
    advertencias: hallazgos.length - errores,
    hallazgos,
    comprobante: resumir(d),
    consulta_sat: expresionSat({ uuid: d.timbres[0]?.UUID, emisor: d.emisor.Rfc, receptor: d.receptor.Rfc, total: d.c.Total, sello: d.c.Sello }),
  };
}

/** Sólo los atributos necesarios para revisar el certificado. */
export function datosCertificado(xml) {
  const { c, emisor } = abrir(xml);
  return { certificado: c.Certificado, noCertificado: c.NoCertificado, fecha: c.Fecha, rfc: emisor.Rfc };
}
