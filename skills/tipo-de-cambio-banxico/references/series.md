# Series del SIE

| Moneda | Serie | Contenido |
| --- | --- | --- |
| `USD` | SF60653 | Dólar para solventar obligaciones, por fecha de liquidación |
| `FIX` | SF43718 | Dólar FIX, por fecha de determinación |
| `EUR` | SF46410 | Euro |
| `JPY` | SF46406 | Yen japonés |
| `GBP` | SF46407 | Libra esterlina |
| `CAD` | SF60632 | Dólar canadiense |

El script compara el título que devuelve Banxico con la moneda pedida y se detiene si no coinciden, así que nunca entrega una serie equivocada.

## La API

- `GET /SieAPIRest/service/v1/series/{serie}/datos/oportuno`: último valor.
- `GET /SieAPIRest/service/v1/series/{serie}/datos/{desde}/{hasta}`: rango con fechas AAAA-MM-DD.
- El token va en la cabecera `Bmx-Token`.
- Las fechas de la respuesta vienen como dd/mm/aaaa. `N/E` significa que no hay dato.
- Límites publicados: 80 consultas por minuto y 40,000 por día.

Fuente: [documentación del SIE API](https://www.banxico.org.mx/SieAPIRest/service/v1/doc/consultaSeries).
