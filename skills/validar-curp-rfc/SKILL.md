---
name: validar-curp-rfc
description: Valida la CURP y el RFC de México sin conexión, comprobando estructura, fecha, entidad y dígito verificador, y explica qué parte está mal. Úsala al revisar formularios, padrones, nóminas o facturas con CURP o RFC, al buscar errores de captura en esos datos, o cuando alguien pregunte si una CURP o un RFC es válido.
license: MIT
compatibility: Requiere Node.js 20 o posterior. No usa la red.
metadata:
  version: "0.1.0"
---

# Validar CURP y RFC

```bash
node scripts/validar.mjs PEFA900520MMCRCN04
node scripts/validar.mjs PFI200115AB4 PEFA900520QX4        # varios a la vez
node scripts/validar.mjs PEFA900520MMCRCN04 PEFA900520QX4  # compara CURP y RFC de una persona
```

Distingue solo cuál es cuál. Acepta minúsculas, espacios y guiones. Sale con 0 si todos son válidos y con 1 si alguno no lo es.

## Cómo explicar el resultado

- **Válido no significa que exista.** El script comprueba que el dato esté bien formado. Para confirmar que está registrado, la persona debe consultarlo en https://www.gob.mx/curp/ (CURP) o en el validador de RFC del portal del SAT.
- En un RFC, un dígito verificador distinto es una advertencia y no un error, porque el SAT ha emitido algunos que no cumplen el algoritmo. En una CURP sí es un error.
- Si la CURP y el RFC no comparten los primeros 10 caracteres, puede haber un error o ser legítimo. No afirmes que son de personas distintas.
- `XAXX010101000` y `XEXX010101000` son RFC genéricos: público en general y extranjeros.

## Privacidad

La CURP y el RFC son datos personales. Todo se procesa en el equipo. No los copies en mensajes, archivos o servicios que la persona no haya pedido.

El significado de cada posición está en [references/estructura.md](references/estructura.md).
