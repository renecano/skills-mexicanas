---
name: dias-inhabiles-mexico
description: Dice si una fecha es hábil en México, lista los días inhábiles y calcula plazos en días hábiles según tres calendarios distintos (laboral, bancario y del SAT). Úsala cuando alguien pregunte por días festivos, puentes, descanso obligatorio, si abren los bancos, vacaciones del SAT, o cuándo vence un plazo en días hábiles en México.
license: MIT
compatibility: Requiere Node.js 20 o posterior. No usa la red.
metadata:
  version: "0.1.0"
---

# Días inhábiles en México

```bash
node scripts/inhabiles.mjs listar 2027 --calendario bancario
node scripts/inhabiles.mjs consultar 2026-12-28 --calendario fiscal
node scripts/inhabiles.mjs sumar 2026-12-15 10 --calendario fiscal
node scripts/inhabiles.mjs contar 2026-12-01 2026-12-31
```

## Elige el calendario correcto

En México no hay un solo calendario, y la respuesta cambia según cuál se use:

| Calendario | Para qué | Años |
| --- | --- | --- |
| `laboral` | Descanso obligatorio de quienes trabajan (LFT, artículo 74) | 2025 a 2035 |
| `bancario` | Días en que cierran los bancos (CNBV) | 2026 y 2027 |
| `fiscal` | Plazos ante el SAT (CFF, artículo 12, y regla 2.1.6) | 2026, y 2027 incompleto |

Por ejemplo, el 2 de noviembre cierran los bancos, pero no es descanso obligatorio. Si no está claro cuál necesita la persona, pregunta o di cuál usaste.

## Al calcular un plazo

- `sumar` empieza a contar el día siguiente a la fecha que le des. Si la notificación surte efectos al día hábil siguiente, da esa fecha y no la de la notificación.
- `contar` excluye la primera fecha e incluye la última.
- Con `--sabado-habil` el sábado cuenta como hábil. En ese caso, ignora el aviso sobre la semana de lunes a viernes.
- Repite siempre los `avisos`. El de 2027 fiscal es importante: el SAT aún no publica todos los días de ese año, así que un plazo podría vencer más tarde.
- Las vacaciones del SAT no mueven las fechas para presentar declaraciones ni para pagar.
- Los juzgados, los estados, los municipios y las escuelas tienen sus propios calendarios, que esta skill no cubre.

Es una ayuda para calcular, no asesoría legal. Fuentes y forma de actualizar cada año: [references/fuentes.md](references/fuentes.md).
