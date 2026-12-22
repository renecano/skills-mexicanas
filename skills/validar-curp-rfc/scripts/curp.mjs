// Validación local de CURP. No consulta a RENAPO: una CURP bien formada puede no existir.
import { fechaExiste } from './rfc.mjs';

// La Ñ ocupa el valor 24 en el algoritmo aunque no aparezca en ninguna CURP.
const VALORES = '0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';

export const ENTIDADES = {
  AS: 'Aguascalientes', BC: 'Baja California', BS: 'Baja California Sur', CC: 'Campeche',
  CL: 'Coahuila', CM: 'Colima', CS: 'Chiapas', CH: 'Chihuahua', DF: 'Ciudad de México',
  DG: 'Durango', GT: 'Guanajuato', GR: 'Guerrero', HG: 'Hidalgo', JC: 'Jalisco',
  MC: 'Estado de México', MN: 'Michoacán', MS: 'Morelos', NT: 'Nayarit', NL: 'Nuevo León',
  OC: 'Oaxaca', PL: 'Puebla', QT: 'Querétaro', QR: 'Quintana Roo', SP: 'San Luis Potosí',
  SL: 'Sinaloa', SR: 'Sonora', TC: 'Tabasco', TS: 'Tamaulipas', TL: 'Tlaxcala',
  VZ: 'Veracruz', YN: 'Yucatán', ZS: 'Zacatecas', NE: 'Nacido en el extranjero',
};

const SEXOS = { H: 'hombre', M: 'mujer', X: 'no binario' };

export function normalizarCurp(texto) {
  return String(texto ?? '').normalize('NFC').toUpperCase().replace(/[\s\-_.]/g, '');
}

export function digitoCurp(curp) {
  let suma = 0;
  for (let i = 0; i < 17; i++) suma += VALORES.indexOf(curp[i]) * (18 - i);
  return String((10 - (suma % 10)) % 10);
}

export function validarCurp(texto) {
  const curp = normalizarCurp(texto);
  const r = { tipo_dato: 'CURP', valor: curp, valido: false, errores: [], advertencias: [] };

  if (curp.length !== 18) {
    r.errores.push(`Debe tener 18 caracteres; tiene ${curp.length}.`);
    return r;
  }
  if (!/^[A-Z]{4}\d{6}[A-Z]{6}[A-Z\d]\d$/.test(curp)) {
    r.errores.push('La estructura no corresponde a una CURP: 4 letras, 6 dígitos de fecha, 6 letras, un carácter y un dígito.');
    return r;
  }

  const sexo = SEXOS[curp[10]];
  if (!sexo) r.errores.push(`La posición 11 (sexo) debe ser H, M o X; es "${curp[10]}".`);

  const clave = curp.slice(11, 13);
  if (!ENTIDADES[clave]) r.errores.push(`"${clave}" no es una clave de entidad de nacimiento.`);

  // La posición 17 distingue el siglo: dígito hasta 1999, letra desde 2000.
  const siglo = /\d/.test(curp[16]) ? 1900 : 2000;
  const anio = siglo + Number(curp.slice(4, 6));
  const mes = Number(curp.slice(6, 8));
  const dia = Number(curp.slice(8, 10));
  let fecha = null;
  if (!fechaExiste(anio, mes, dia)) {
    r.errores.push(`La fecha de nacimiento ${curp.slice(4, 10)} (AAMMDD) no existe en ${anio}.`);
  } else {
    fecha = `${anio}-${curp.slice(6, 8)}-${curp.slice(8, 10)}`;
    if (fecha > new Date().toISOString().slice(0, 10)) r.errores.push(`La fecha de nacimiento ${fecha} está en el futuro.`);
  }

  const esperado = digitoCurp(curp);
  if (esperado !== curp[17]) r.errores.push(`El dígito verificador debería ser ${esperado} y es ${curp[17]}.`);

  r.fecha_nacimiento = fecha;
  r.sexo = sexo ?? null;
  r.entidad = ENTIDADES[clave] ? { clave, nombre: ENTIDADES[clave] } : null;
  r.digito_esperado = esperado;
  r.valido = r.errores.length === 0;
  return r;
}

/** Compara la raíz de 10 caracteres que comparten la CURP y el RFC de una persona física. */
export function compararCurpRfc(curp, rfc) {
  const coincide = curp.slice(0, 10) === rfc.slice(0, 10);
  return {
    coincide,
    detalle: coincide
      ? 'Las primeras 10 posiciones coinciden.'
      : `Las primeras 10 posiciones no coinciden (${curp.slice(0, 10)} y ${rfc.slice(0, 10)}). Puede ser legítimo: el SAT y RENAPO no aplican exactamente las mismas reglas a nombres compuestos o palabras inconvenientes.`,
  };
}
