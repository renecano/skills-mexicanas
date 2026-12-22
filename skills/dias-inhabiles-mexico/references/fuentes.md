# Fuentes y actualización

Revisado el 21 de diciembre de 2026.

## Laboral

[Artículo 74 de la Ley Federal del Trabajo](https://mley.mx/LFT/articulo/74/). Las fechas se calculan. El 1 de octubre de cada seis años (2024, 2030) viene de la [reforma del 30 de septiembre de 2024](https://gaceta.diputados.gob.mx/PDF/66/2024/sep/DOF30sep2024-Art74LeyFedTrabajo.pdf). La reforma del 1 de mayo de 2026 sobre la jornada de 40 horas no cambió este artículo.

No se incluyen las elecciones locales, que dependen de cada estado.

## Bancario

- 2026: [disposiciones de la CNBV](https://sidof.segob.gob.mx/notas/docFuente/5775684)
- 2027: [disposiciones de la CNBV](https://sidof.segob.gob.mx/notas/docFuente/5805364)

La CNBV publica las del año siguiente entre noviembre y diciembre.

## Fiscal

- [Artículo 12 del Código Fiscal de la Federación](https://mley.mx/CFF/articulo/12/)
- Regla 2.1.6 de la Resolución Miscelánea Fiscal 2026 y sus modificaciones, según el [resumen de Siempre al Día](https://siemprealdia.co/mexico/fiscal/dias-inhabiles-del-sat/). El periodo del 20 al 31 de julio se confirmó en el [DOF](https://sidof.segob.gob.mx/notas/docFuente/5793101).
- Vacaciones del 18 de diciembre de 2026 al 4 de enero de 2027: [resumen de El Conta](https://elconta.mx/vacaciones-sat-2026-2027-plazos-fiscales/), Quinta Resolución de Modificaciones, DOF del 17 de diciembre de 2026.

## Cómo agregar un año

1. En `scripts/calendario.mjs`, agrega el año a `CNBV` o a `SAT`.
2. Sube el valor `hasta` del calendario.
3. Para el SAT, deja `completo: false` mientras falte publicar algún periodo de vacaciones.
4. Agrega el año a `tests/inhabiles.test.mjs` y ejecuta `npm test`.
