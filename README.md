# Skills mexicanas (Mexican skills)

Five skills that let an AI agent work with Mexican data and paperwork. They follow the open [Agent Skills](https://agentskills.io/specification) format, so they work in Claude and in other agents that support it. They only need Node.js 20 or later and install no dependencies. The skills themselves are written in Spanish.

| Skill | What it does | What it needs |
| --- | --- | --- |
| [leer-cfdi](skills/leer-cfdi/SKILL.md) | Reads and validates CFDI 3.3 and 4.0 electronic invoices, and checks with the SAT (Mexico's tax authority) whether they are still valid | Nothing; the status check uses the network |
| [tipo-de-cambio-banxico](skills/tipo-de-cambio-banxico/SKILL.md) | Official exchange rate, history and conversion | A free token from Banxico (Mexico's central bank) |
| [validar-curp-rfc](skills/validar-curp-rfc/SKILL.md) | Validates CURP (population registry) and RFC (taxpayer) IDs and explains what is wrong | Nothing |
| [rastrear-paquetes](skills/rastrear-paquetes/SKILL.md) | Recognizes the carrier of a tracking number and gives the official link | Nothing; the shipment status needs DHL or FedEx credentials |
| [dias-inhabiles-mexico](skills/dias-inhabiles-mexico/SKILL.md) | Non-business days and deadlines under the labor, banking or SAT calendar | Nothing |

## Install

Each folder in `skills/` is independent. Copy the ones you want into your agent's skills folder. In Claude Code:

```bash
mkdir -p ~/.claude/skills
cp -r skills/validar-curp-rfc ~/.claude/skills/
```

Then ask naturally: "is this CURP written correctly?" or "when do 10 business days before the SAT expire?".

You can also run the scripts without an agent:

```bash
node skills/leer-cfdi/scripts/leer.mjs tests/datos/factura-con-errores.xml
node skills/dias-inhabiles-mexico/scripts/inhabiles.mjs listar 2027 --calendario bancario
```

## Credentials

They go in environment variables. Without them, the skills say so and carry on with what they can still do.

| Variable | Where to get it | Without it |
| --- | --- | --- |
| `BANXICO_TOKEN` | [Banxico](https://www.banxico.org.mx/SieAPIRest/service/v1/token), free | Only converts with an exchange rate you provide |
| `DHL_API_KEY` | [developer.dhl.com](https://developer.dhl.com) | Recognizes the tracking number and gives the link |
| `FEDEX_CLIENT_ID` and `FEDEX_CLIENT_SECRET` | [developer.fedex.com](https://developer.fedex.com) | Recognizes the tracking number and gives the link |

If your network goes out through a proxy, set `NODE_USE_ENV_PROXY=1` (Node 22.21, 24 or later) so that Node respects `HTTPS_PROXY`.

## Demo

**https://skills-mexicanas.vercel.app**

The page in `web/` uses the same modules as the skills. Everything is computed in the browser except the status of a CFDI, which goes through `api/` because the SAT does not accept requests from a browser. The demo does not query Banxico: it converts with the exchange rate you type.

```bash
npm run dev    # http://localhost:3000
```

### Deploy to Vercel

Import the repository at [vercel.com/new](https://vercel.com/new). `vercel.json` already has the configuration and no environment variables are needed.

The published page includes the code of the skills, even if the repository is private.

## Tests

```bash
npm test
```

They use fictional data and do not touch the network: the responses from the SAT, Banxico, DHL and FedEx are simulated.

## Limits

- A well-formed ID may not exist. The CURP and RFC validation does not query RENAPO (the population registry) or the SAT.
- `leer-cfdi` does not cryptographically verify the digital seals and does not replace a PAC (authorized invoice certifier).
- The 2027 tax calendar is incomplete until the SAT publishes its days. The calendars are updated every year: [how to do it](skills/dias-inhabiles-mexico/references/fuentes.md).
- This is not tax or legal advice.

## Contributing

A skill cannot import code from another one, so that it can be copied on its own. That is why `rfc.mjs` is in two folders, and a test checks that both copies are identical.

The SAT catalogs come from [phpcfdi/resources-sat-catalogs](https://github.com/phpcfdi/resources-sat-catalogs), and the tracking number formats from [tracking_number_data](https://github.com/jkeen/tracking_number_data).

## License

[MIT](LICENSE)
