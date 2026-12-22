// Revisa el certificado que viene dentro del CFDI. Sólo funciona en Node, no en el navegador.
import { X509Certificate } from 'node:crypto';

export function revisarCertificado({ certificado, noCertificado, fecha, rfc }) {
  let x;
  try {
    x = new X509Certificate(Buffer.from(certificado, 'base64'));
  } catch {
    return [{ nivel: 'advertencia', codigo: 'CERTIFICADO', mensaje: 'El certificado incluido no se puede leer; no se revisó.' }];
  }
  const hallazgos = [];
  const error = (mensaje) => hallazgos.push({ nivel: 'error', codigo: 'CERTIFICADO', mensaje });
  // El SAT guarda el número de serie como dígitos ASCII: 3330 en hexadecimal es "30".
  const serie = Buffer.from(x.serialNumber, 'hex').toString('latin1');
  if (serie !== noCertificado) error(`NoCertificado (${noCertificado}) no coincide con el certificado incluido (${serie}).`);
  const emision = Date.parse(`${fecha}-06:00`);
  if (emision < Date.parse(x.validFrom) || emision > Date.parse(x.validTo)) error('El certificado no estaba vigente en la fecha de emisión.');
  if (!x.subject.split(/[\s=/]+/).includes(rfc)) error(`El certificado no pertenece al RFC del emisor (${rfc}).`);
  return hallazgos;
}
