---
name: tipo-de-cambio-banxico
description: Consulta el tipo de cambio oficial del Banco de México (dólar FIX, dólar para solventar obligaciones, euro, yen, libra y dólar canadiense) y convierte montos a pesos o desde pesos. Úsala cuando alguien pregunte a cuánto está el dólar en México, pida el FIX, el tipo de cambio del DOF o el de una fecha, o necesite convertir a pesos mexicanos.
license: MIT
compatibility: Requiere Node.js 20 o posterior, acceso a www.banxico.org.mx y un token gratuito en la variable BANXICO_TOKEN.
metadata:
  version: "0.1.0"
---

# Tipo de cambio de Banxico

```bash
node scripts/tipo-de-cambio.mjs actual
node scripts/tipo-de-cambio.mjs fecha 2026-12-15
node scripts/tipo-de-cambio.mjs rango 2026-12-01 2026-12-15 --moneda EUR
node scripts/tipo-de-cambio.mjs convertir 1500.50 --fecha 2026-12-15
node scripts/tipo-de-cambio.mjs convertir 25000 --desde-pesos --valor 17.1234   # sin token
```

## El token

Banxico exige un token, que es gratuito y se obtiene en https://www.banxico.org.mx/SieAPIRest/service/v1/token. Debe estar en la variable de entorno `BANXICO_TOKEN`. No pidas a la persona que lo escriba en el chat. Si falta, dilo y no sustituyas el dato con uno de memoria.

## Qué dólar usar

- `USD`, serie SF60653 (el que se usa si no indicas moneda): el tipo de cambio para solventar obligaciones pagaderas en México, ordenado por **fecha de liquidación**. Sirve para saber qué valor rige un pago en una fecha.
- `FIX`, serie SF43718: el mismo tipo de cambio ordenado por el día en que Banxico lo **determinó**. Sirve cuando un contrato dice "el FIX del día".

Un mismo valor aparece en fechas distintas en cada serie. Al responder, di siempre cuál usaste y su fecha.

## Cuida estos casos

- En fines de semana y días inhábiles no hay dato. `fecha` devuelve el último anterior y lo explica en `aviso`; repítelo a la persona.
- Es un tipo de cambio de referencia. Un banco o una casa de cambio ofrecen otro.
- Para efectos fiscales, la regla de qué día corresponde está en el artículo 20 del Código Fiscal de la Federación. Si la respuesta afecta una declaración, sugiere confirmarla con un contador.

Más sobre las series y los límites de uso en [references/series.md](references/series.md).
