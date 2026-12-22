// Catálogos del CFDI 4.0 que caben en la skill. Generado a partir de phpcfdi/resources-sat-catalogs
// (versión 10.26.20261218), que los extrae de los publicados por el SAT.

export const TIPOS = {
  'I': 'Ingreso',
  'E': 'Egreso',
  'T': 'Traslado',
  'N': 'Nómina',
  'P': 'Pago',
};

export const FORMAS_PAGO = {
  '01': 'Efectivo',
  '02': 'Cheque nominativo',
  '03': 'Transferencia electrónica de fondos',
  '04': 'Tarjeta de crédito',
  '05': 'Monedero electrónico',
  '06': 'Dinero electrónico',
  '08': 'Vales de despensa',
  '12': 'Dación en pago',
  '13': 'Pago por subrogación',
  '14': 'Pago por consignación',
  '15': 'Condonación',
  '17': 'Compensación',
  '23': 'Novación',
  '24': 'Confusión',
  '25': 'Remisión de deuda',
  '26': 'Prescripción o caducidad',
  '27': 'A satisfacción del acreedor',
  '28': 'Tarjeta de débito',
  '29': 'Tarjeta de servicios',
  '30': 'Aplicación de anticipos',
  '31': 'Intermediario pagos',
  '99': 'Por definir',
};

export const METODOS_PAGO = {
  'PUE': 'Pago en una sola exhibición',
  'PPD': 'Pago en parcialidades o diferido',
};

export const IMPUESTOS = {
  '001': 'ISR',
  '002': 'IVA',
  '003': 'IEPS',
};

export const RELACIONES = {
  '01': 'Nota de crédito de los documentos relacionados',
  '02': 'Nota de débito de los documentos relacionados',
  '03': 'Devolución de mercancía sobre facturas o traslados previos',
  '04': 'Sustitución de los CFDI previos',
  '05': 'Traslados de mercancías facturados previamente',
  '06': 'Factura generada por los traslados previos',
  '07': 'CFDI por aplicación de anticipo',
};

export const EXPORTACION = {
  '01': 'No aplica',
  '02': 'Definitiva con clave A1',
  '03': 'Temporal',
  '04': 'Definitiva con clave distinta a A1 o cuando no existe enajenación en términos del CFF',
};

export const OBJETO_IMPUESTO = {
  '01': 'No objeto de impuesto',
  '02': 'Sí objeto de impuesto',
  '03': 'Sí objeto del impuesto y no obligado al desglose',
  '04': 'Sí objeto del impuesto y no causa impuesto',
  '05': 'Sí objeto del impuesto, IVA crédito PODEBI',
  '06': 'Sí objeto del IVA, No traslado IVA',
  '07': 'No traslado del IVA, Sí desglose IEPS',
  '08': 'No traslado del IVA, No desglose IEPS',
};

// fisica y moral dicen a qué tipo de persona aplica.
export const REGIMENES = {
  '601': { nombre: 'General de Ley Personas Morales', fisica: false, moral: true },
  '603': { nombre: 'Personas Morales con Fines no Lucrativos', fisica: false, moral: true },
  '605': { nombre: 'Sueldos y Salarios e Ingresos Asimilados a Salarios', fisica: true, moral: false },
  '606': { nombre: 'Arrendamiento', fisica: true, moral: false },
  '607': { nombre: 'Régimen de Enajenación o Adquisición de Bienes', fisica: true, moral: false },
  '608': { nombre: 'Demás ingresos', fisica: true, moral: false },
  '610': { nombre: 'Residentes en el Extranjero sin Establecimiento Permanente en México', fisica: true, moral: true },
  '611': { nombre: 'Ingresos por Dividendos (socios y accionistas)', fisica: true, moral: false },
  '612': { nombre: 'Personas Físicas con Actividades Empresariales y Profesionales', fisica: true, moral: false },
  '614': { nombre: 'Ingresos por intereses', fisica: true, moral: false },
  '615': { nombre: 'Régimen de los ingresos por obtención de premios', fisica: true, moral: false },
  '616': { nombre: 'Sin obligaciones fiscales', fisica: true, moral: false },
  '620': { nombre: 'Sociedades Cooperativas de Producción que optan por diferir sus ingresos', fisica: false, moral: true },
  '621': { nombre: 'Incorporación Fiscal', fisica: true, moral: false },
  '622': { nombre: 'Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras', fisica: false, moral: true },
  '623': { nombre: 'Opcional para Grupos de Sociedades', fisica: false, moral: true },
  '624': { nombre: 'Coordinados', fisica: false, moral: true },
  '625': { nombre: 'Régimen de las Actividades Empresariales con ingresos a través de Plataformas Tecnológicas', fisica: true, moral: false },
  '626': { nombre: 'Régimen Simplificado de Confianza', fisica: true, moral: true },
};

export const USOS = {
  'G01': { nombre: 'Adquisición de mercancías', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'G02': { nombre: 'Devoluciones, descuentos o bonificaciones', fisica: true, moral: true, regimenes: '601 603 606 612 616 620 621 622 623 624 625 626' },
  'G03': { nombre: 'Gastos en general', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I01': { nombre: 'Construcciones', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I02': { nombre: 'Mobiliario y equipo de oficina por inversiones', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I03': { nombre: 'Equipo de transporte', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I04': { nombre: 'Equipo de computo y accesorios', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I05': { nombre: 'Dados, troqueles, moldes, matrices y herramental', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I06': { nombre: 'Comunicaciones telefónicas', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I07': { nombre: 'Comunicaciones satelitales', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'I08': { nombre: 'Otra maquinaria y equipo', fisica: true, moral: true, regimenes: '601 603 606 612 620 621 622 623 624 625 626' },
  'D01': { nombre: 'Honorarios médicos, dentales y gastos hospitalarios', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D02': { nombre: 'Gastos médicos por incapacidad o discapacidad', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D03': { nombre: 'Gastos funerales', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D04': { nombre: 'Donativos', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D05': { nombre: 'Intereses reales efectivamente pagados por créditos hipotecarios (casa habitación)', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D06': { nombre: 'Aportaciones voluntarias al SAR', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D07': { nombre: 'Primas por seguros de gastos médicos', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D08': { nombre: 'Gastos de transportación escolar obligatoria', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D09': { nombre: 'Depósitos en cuentas para el ahorro, primas que tengan como base planes de pensiones', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'D10': { nombre: 'Pagos por servicios educativos (colegiaturas)', fisica: true, moral: false, regimenes: '605 606 608 611 612 614 607 615 625' },
  'S01': { nombre: 'Sin efectos fiscales', fisica: true, moral: true, regimenes: '601 603 605 606 608 610 611 612 614 616 620 621 622 623 624 607 615 625 626' },
  'CP01': { nombre: 'Pagos', fisica: true, moral: true, regimenes: '601 603 605 606 608 610 611 612 614 616 620 621 622 623 624 607 615 625 626' },
  'CN01': { nombre: 'Nómina', fisica: true, moral: false, regimenes: '605' },
};

const MONEDAS_POR_DECIMALES = {
  0: 'BIF BYR CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XAG XAU XBA XBB XBC XBD XDR XOF XPD XPF XPT XSU XTS XUA XXX',
  2: 'AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BMD BND BOB BOV BRL BSD BTN BWP BZD CAD CDF CHE CHF CHW CNH CNY COP COU CRC CUC CUP CVE CZK DKK DOP DZD EGP ERN ESD ETB EUR FJD FKP GBP GEL GHS GIP GMD GTQ GYD HKD HNL HRK HTG HUF IDR ILS INR IRR JMD KES KGS KHR KPW KYD KZT LAK LBP LKR LRD LSL MAD MDL MGA MKD MMK MNT MOP MRO MUR MVR MWK MXN MXV MYR MZN NAD NGN NIC NIO NOK NPR NZD PAB PEN PGK PHP PKR PLN QAR RON RSD RUB SAR SBD SCR SDG SEK SGD SHP SLL SOS SRD SSP STD SVC SYP SZL THB TJS TMT TOP TRY TTD TWD TZS UAH USD USN UYP UYU UZS VEF VES WST XCD YER ZAR ZMW ZWL',
  3: 'BHD IQD JOD KWD LYD OMR TND',
  4: 'CLF',
};

/** Clave de moneda -> número de decimales. */
export const MONEDAS = Object.fromEntries(
  Object.entries(MONEDAS_POR_DECIMALES).flatMap(([n, claves]) => claves.split(' ').map((c) => [c, Number(n)])),
);
