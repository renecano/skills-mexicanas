# Skills mexicanas

Cinco habilidades para que un agente de IA trabaje con datos y trámites de México. Siguen el formato abierto [Agent Skills](https://agentskills.io/specification), así que funcionan en Claude y en otros agentes que lo admiten. Sólo necesitan Node.js 20 o posterior y no instalan dependencias.

| Skill | Qué hace | Qué necesita |
| --- | --- | --- |
| [leer-cfdi](skills/leer-cfdi/SKILL.md) | Lee y valida facturas CFDI 3.3 y 4.0, y consulta en el SAT si siguen vigentes | Nada; la vigencia usa la red |
| [tipo-de-cambio-banxico](skills/tipo-de-cambio-banxico/SKILL.md) | Tipo de cambio oficial, histórico y conversión | Token gratuito de Banxico |
| [validar-curp-rfc](skills/validar-curp-rfc/SKILL.md) | Valida CURP y RFC y explica qué está mal | Nada |
| [rastrear-paquetes](skills/rastrear-paquetes/SKILL.md) | Reconoce la paquetería de una guía y da el enlace oficial | Nada; el estado del envío pide credenciales de DHL o FedEx |
| [dias-inhabiles-mexico](skills/dias-inhabiles-mexico/SKILL.md) | Días inhábiles y plazos según el calendario laboral, bancario o del SAT | Nada |

## Instalar

Cada carpeta de `skills/` es independiente. Copia las que quieras a la carpeta de skills de tu agente. En Claude Code:

```bash
mkdir -p ~/.claude/skills
cp -r skills/validar-curp-rfc ~/.claude/skills/
```

Después pregunta con naturalidad: "¿esta CURP está bien escrita?" o "¿cuándo vencen 10 días hábiles ante el SAT?".

También puedes ejecutar los scripts sin un agente:

```bash
node skills/leer-cfdi/scripts/leer.mjs tests/datos/factura-con-errores.xml
node skills/dias-inhabiles-mexico/scripts/inhabiles.mjs listar 2027 --calendario bancario
```

## Credenciales

Van en variables de entorno. Sin ellas, las skills lo dicen y siguen con lo que sí pueden hacer.

| Variable | Dónde se obtiene | Sin ella |
| --- | --- | --- |
| `BANXICO_TOKEN` | [Banxico](https://www.banxico.org.mx/SieAPIRest/service/v1/token), gratis | Sólo convierte con un tipo de cambio que tú indiques |
| `DHL_API_KEY` | [developer.dhl.com](https://developer.dhl.com) | Reconoce la guía y da el enlace |
| `FEDEX_CLIENT_ID` y `FEDEX_CLIENT_SECRET` | [developer.fedex.com](https://developer.fedex.com) | Reconoce la guía y da el enlace |

Si tu red sale por un proxy, define `NODE_USE_ENV_PROXY=1` (Node 22.21, 24 o posterior) para que Node respete `HTTPS_PROXY`.

## Demo

La página de `web/` usa los mismos módulos que las skills. Todo se calcula en el navegador, salvo dos consultas que pasan por `api/`: el tipo de cambio, para no exponer el token, y la vigencia de un CFDI, porque el SAT no admite peticiones desde un navegador.

```bash
npm run dev    # http://localhost:3000
```

### Desplegar en Vercel

1. Importa el repositorio en [vercel.com/new](https://vercel.com/new). `vercel.json` ya trae la configuración.
2. Agrega `BANXICO_TOKEN` en Settings, Environment Variables. Sin ese token la demo funciona, menos la consulta a Banxico.

La página publicada incluye el código de las skills, aunque el repositorio sea privado.

## Pruebas

```bash
npm test
```

Usan datos ficticios y no salen a la red: las respuestas del SAT, Banxico, DHL y FedEx están simuladas.

## Límites

- Un dato bien formado puede no existir. La validación de CURP y RFC no consulta a RENAPO ni al SAT.
- `leer-cfdi` no verifica criptográficamente los sellos ni sustituye a un PAC.
- El calendario fiscal de 2027 está incompleto hasta que el SAT publique sus días. Los calendarios se actualizan cada año: [cómo hacerlo](skills/dias-inhabiles-mexico/references/fuentes.md).
- No es asesoría fiscal ni legal.

## Contribuir

Una skill no puede importar código de otra, para que se pueda copiar sola. Por eso `rfc.mjs` está en dos carpetas, y una prueba comprueba que ambas copias sean iguales.

Los catálogos del SAT vienen de [phpcfdi/resources-sat-catalogs](https://github.com/phpcfdi/resources-sat-catalogs), y los formatos de guías, de [tracking_number_data](https://github.com/jkeen/tracking_number_data).

## Licencia

[MIT](LICENSE)
