---
name: rastrear-paquetes
description: Reconoce a qué paquetería pertenece un número de guía en México (Estafeta, DHL, FedEx, UPS, Correos de México, J&T y otras), detecta errores de captura y da el enlace oficial de rastreo; con credenciales consulta el estado en DHL y FedEx. Úsala cuando alguien comparta una guía, pregunte dónde está su paquete o no sepa con qué paquetería se envió.
license: MIT
compatibility: Requiere Node.js 20 o posterior. Consultar el estado requiere DHL_API_KEY, o FEDEX_CLIENT_ID y FEDEX_CLIENT_SECRET, y acceso a la red.
metadata:
  version: "0.1.0"
---

# Rastrear paquetes

```bash
node scripts/rastrear.mjs 1Z5R89390357567127
node scripts/rastrear.mjs 3318810025 --paqueteria estafeta
node scripts/rastrear.mjs 986578788855 --solo-detectar
```

## Cómo usarla

1. Ejecuta el script con la guía. Si reconoce una sola paquetería, intenta consultar el estado.
2. Si devuelve varias `candidatas`, pregunta con quién se envió y repite con `--paqueteria`. Un número de 10 dígitos puede ser de DHL o de Estafeta.
3. Si `consultado` es `false`, no hay estado que contar. Da el `enlace` oficial y la guía. No inventes ubicaciones ni fechas de entrega.
4. Si `nota` dice que el dígito de control no coincide, pide que revisen la guía antes de culpar a la paquetería.

## Qué funciona sin credenciales

| Paquetería | Reconoce la guía | Consulta el estado |
| --- | --- | --- |
| DHL Express | Sí | Con `DHL_API_KEY` |
| FedEx | Sí | Con `FEDEX_CLIENT_ID` y `FEDEX_CLIENT_SECRET` |
| Estafeta, UPS, Correos de México, J&T | Sí | No; da el enlace |
| Paquetexpress, Redpack, 99minutos | No; no publican su formato | No; da el enlace con `--paqueteria` |

Las credenciales van en variables de entorno, nunca en el chat. Cómo obtenerlas y qué formatos se reconocen: [references/paqueterias.md](references/paqueterias.md).

Si un mensaje no solicitado pide pagar para liberar un paquete, advierte que es un fraude frecuente y usa sólo los enlaces que da el script.
