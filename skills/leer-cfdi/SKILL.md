---
name: leer-cfdi
description: Lee y valida facturas electrónicas mexicanas (CFDI 3.3 y 4.0) a partir de su XML, revisa importes, impuestos, claves y timbre, y consulta en el SAT si siguen vigentes. Úsala cuando haya un XML de factura mexicana, o cuando alguien mencione CFDI, folio fiscal, UUID, timbrado, complemento de pago, factura cancelada o el SAT.
license: MIT
compatibility: Requiere Node.js 20 o posterior. Sólo --estado necesita acceso a consultaqr.facturaelectronica.sat.gob.mx.
metadata:
  version: "0.1.0"
---

# Leer y validar un CFDI

```bash
node scripts/leer.mjs factura.xml            # lee y valida, sin salir del equipo
node scripts/leer.mjs factura.xml --estado   # además pregunta al SAT si está vigente
```

Escribe un JSON. Sale con 0 si no hay errores, con 1 si los hay y con 2 si el archivo no se pudo leer.

## Cómo usarla

1. Ejecuta el script sobre el XML. Si sólo hay un PDF, pide el XML: el PDF no es el comprobante.
2. Lee `correcto` y `hallazgos`. Cada hallazgo trae `nivel` (`error` o `advertencia`), `codigo` y `mensaje`.
3. Los datos están en `comprobante`: emisor, receptor, conceptos, impuestos, total, folio fiscal y pagos.
4. Usa `--estado` si importa la vigencia: una factura bien hecha puede estar cancelada. Esa opción envía al SAT el folio fiscal, los dos RFC, el total y los últimos 8 caracteres del sello. Si la persona no pidió consultar al SAT, avísale antes.

## Cómo explicar el resultado

- `estado_sat.estado` vale `Vigente`, `Cancelado` o `No Encontrado`. Un CFDI recién timbrado puede tardar en aparecer.
- `estado_sat.emisor_en_lista_69b` en `true` significa que el emisor figura en la lista del SAT de operaciones simuladas. Es un aviso serio: sugiere consultarlo con un contador.
- `SIN_TIMBRE` quiere decir que el XML es un borrador, no una factura.
- `RFC_DIGITO` es sólo una advertencia, porque el SAT ha emitido RFC que no cumplen su propio algoritmo.

## Lo que no hace

- No verifica criptográficamente los sellos. Comprueba que el sello del timbre sea el del comprobante, y que el certificado corresponda al emisor y estuviera vigente. Para saber si la factura es auténtica, usa `--estado`.
- No valida contra el XSD ni sustituye la revisión de un PAC. Que `correcto` sea `true` no garantiza que el gasto sea deducible.
- De los complementos, lee Pagos, Impuestos Locales y el Timbre. De los demás sólo da el nombre.

La lista de validaciones y sus fuentes está en [references/validaciones.md](references/validaciones.md).
