# Paqueterías

## Formatos

| Paquetería | Formato | Dígito de control |
| --- | --- | --- |
| Estafeta | Guía de 22 caracteres o código de rastreo de 10 dígitos | No publicado |
| DHL Express | 10 dígitos, o identificador JJD o JVGL | Módulo 7 |
| FedEx | 12 dígitos (Express) o 15 (Ground) | Módulo 11 y módulo 10 |
| UPS | 1Z y 16 caracteres | Módulo 10 |
| Correos de México | Postal internacional S10, terminado en MX | Módulo 11 |
| J&T Express | JMX y dígitos | No publicado |

Un dígito de control correcto no prueba que la guía exista. En las de 10 dígitos, además, una de cada siete guías ajenas pasa la prueba de DHL por casualidad: por eso el script no elige solo entre DHL y Estafeta.

## Credenciales

- **DHL**: crea una cuenta en https://developer.dhl.com, registra una aplicación y suscríbela a "Shipment Tracking - Unified". La clave va en `DHL_API_KEY`.
- **FedEx**: crea un proyecto con la API Track en https://developer.fedex.com. Las claves de producción van en `FEDEX_CLIENT_ID` y `FEDEX_CLIENT_SECRET`. FedEx pide una cuenta de cliente para pasar a producción.
- **Estafeta**: su servicio web se contrata con un ejecutivo. No está integrado.

La lectura de las respuestas de DHL y FedEx está probada con respuestas simuladas, todavía no con credenciales reales.

## Fuentes

- [tracking_number_data](https://github.com/jkeen/tracking_number_data): patrones y dígitos de control de DHL, FedEx, UPS y S10
- [Soporte a rastreos de Estafeta](https://wwwqa.estafeta.com/soporte-a-rastreos)
- [Cómo rastrear un envío en México](https://www.enviosmexico.com.mx/como-rastrear-un-envio-en-mexico): enlaces de Correos de México, J&T y Paquetexpress
