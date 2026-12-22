# Validaciones de leer-cfdi

Los códigos son propios de esta skill. No son los de la matriz de errores del SAT.

| Código | Qué revisa |
| --- | --- |
| `FALTA_ATRIBUTO`, `SIN_CONCEPTOS` | Atributos y nodos obligatorios |
| `CLAVE_DESCONOCIDA` | Claves de tipo, forma y método de pago, moneda, régimen, uso, exportación, objeto de impuesto e impuesto |
| `RFC_INVALIDO`, `RFC_DIGITO` | Estructura, fecha y dígito verificador de los RFC |
| `REGIMEN_PERSONA` | Que el régimen aplique a persona física o moral según el RFC |
| `USO_REGIMEN` | Que el uso del CFDI corresponda al régimen del receptor |
| `RFC_GENERICO`, `FACTURA_GLOBAL` | Régimen 616, código postal e InformacionGlobal en ventas al público en general |
| `CODIGO_POSTAL` | Cinco dígitos. No se comprueba que el código exista |
| `TIPO_CAMBIO`, `FORMA_PAGO` | Tipo de cambio según la moneda; PPD con forma de pago 99 |
| `NUMERO_INVALIDO` | Importes que no son números positivos con punto decimal |
| `IMPORTE_CONCEPTO`, `IMPORTE_IMPUESTO` | Cantidad × valor unitario y base × tasa, dentro de los límites de redondeo del Anexo 20 |
| `SUBTOTAL`, `DESCUENTO`, `IMPUESTOS`, `TOTAL` | Sumas. Una diferencia de una unidad mínima de la moneda es advertencia; una mayor es error |
| `TOTAL_CERO`, `PAGO` | Reglas de comprobantes de traslado y de pago, y saldos del complemento de Pagos 2.0 |
| `SIN_TIMBRE`, `TIMBRE`, `FECHA` | Existencia del timbre, UUID, sello y plazo de 72 horas |
| `CERTIFICADO` | Número de serie, vigencia y RFC del certificado incluido |

En un CFDI 3.3 no se revisan el uso ni los datos que sólo existen en 4.0. Los demás catálogos son los de 4.0.

## Límites de redondeo

Con cantidad `C` de `n` decimales y valor unitario `V` de `m` decimales:

- Inferior: `(C − 10⁻ⁿ/2) × (V − 10⁻ᵐ/2)`, truncado a los decimales de la moneda.
- Superior: `(C + 10⁻ⁿ/2 − 10⁻¹²) × (V + 10⁻ᵐ/2 − 10⁻¹²)`, redondeado hacia arriba.

Con cantidades sin decimales el margen es amplio: es lo que admite el Anexo 20, no un descuido.

## Fuentes

- SAT, [servicio de consulta de CFDI](https://www.sat.gob.mx/minisitio/Factura/documentos/cancelacion/consulta_cfdi.pdf)
- Anexo 20 de la Resolución Miscelánea Fiscal y su guía de llenado
- Catálogos: [phpcfdi/resources-sat-catalogs](https://github.com/phpcfdi/resources-sat-catalogs), dominio público, versión 10.26.20261218
