// Validación local de RFC. No consulta al SAT: un RFC bien formado puede no existir.

const VALORES = '0123456789ABCDEFGHIJKLMN&OPQRSTUVWXYZ Ñ';

const GENERICOS = {
  XAXX010101000: 'RFC genérico para operaciones con el público en general',
  XEXX010101000: 'RFC genérico para residentes en el extranjero sin RFC',
};

export function normalizarRfc(texto) {
  return String(texto ?? '').normalize('NFC').toUpperCase().replace(/[\s\-_.]/g, '');
}

/** El RFC sólo trae dos dígitos de año, así que basta con que la fecha exista en 19xx o en 20xx. */
export function fechaDosDigitosExiste(aammdd) {
  const [aa, mm, dd] = [aammdd.slice(0, 2), aammdd.slice(2, 4), aammdd.slice(4, 6)].map(Number);
  return [1900 + aa, 2000 + aa].some((anio) => fechaExiste(anio, mm, dd));
}

export function fechaExiste(anio, mes, dia) {
  const f = new Date(Date.UTC(anio, mes - 1, dia));
  return f.getUTCFullYear() === anio && f.getUTCMonth() === mes - 1 && f.getUTCDate() === dia;
}

export function digitoRfc(rfc) {
  const base = rfc.slice(0, -1).padStart(12, ' ');
  let suma = 0;
  for (let i = 0; i < 12; i++) suma += VALORES.indexOf(base[i]) * (13 - i);
  const digito = (11 - (suma % 11)) % 11;
  return digito === 10 ? 'A' : String(digito);
}

export function validarRfc(texto) {
  const rfc = normalizarRfc(texto);
  const r = { tipo_dato: 'RFC', valor: rfc, valido: false, errores: [], advertencias: [] };

  if (GENERICOS[rfc]) {
    return { ...r, valido: true, generico: true, persona: null, descripcion: GENERICOS[rfc] };
  }
  if (rfc.length !== 12 && rfc.length !== 13) {
    r.errores.push(`Debe tener 12 caracteres (persona moral) o 13 (persona física); tiene ${rfc.length}.`);
    return r;
  }
  const partes = /^([A-ZÑ&]{3,4})(\d{6})([A-Z\d]{2}[\dA])$/.exec(rfc);
  if (!partes) {
    r.errores.push('La estructura no corresponde a un RFC: letras iniciales, fecha AAMMDD y homoclave de 3 caracteres.');
    return r;
  }
  r.persona = rfc.length === 13 ? 'fisica' : 'moral';
  r.generico = false;
  r.partes = { siglas: partes[1], fecha_aammdd: partes[2], homoclave: partes[3] };
  if (!fechaDosDigitosExiste(partes[2])) {
    r.errores.push(`La fecha ${partes[2]} (AAMMDD) no existe.`);
    return r;
  }
  r.valido = true;
  r.digito_esperado = digitoRfc(rfc);
  r.digito_coincide = r.digito_esperado === rfc.at(-1);
  if (!r.digito_coincide) {
    r.advertencias.push(
      `El dígito verificador es "${rfc.at(-1)}" y el algoritmo da "${r.digito_esperado}". Suele ser un error de captura, ` +
        'aunque el SAT ha emitido algunos RFC que no cumplen el algoritmo. Confírmalo en el validador del SAT.',
    );
  }
  return r;
}
