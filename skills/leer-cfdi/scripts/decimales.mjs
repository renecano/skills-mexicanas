// Aritmética decimal exacta con enteros. Un importe se guarda con 12 decimales: 1.5 es 1500000000000n.

const E12 = 10n ** 12n;

export function dec(texto) {
  const m = /^(-?)(\d{1,18})(?:\.(\d{1,12}))?$/.exec(texto ?? '');
  if (!m) return null;
  const v = BigInt(m[2] + (m[3] ?? '').padEnd(12, '0'));
  return m[1] ? -v : v;
}

export const abs = (v) => (v < 0n ? -v : v);

export function redondear(v, decimales) {
  const u = 10n ** BigInt(12 - decimales);
  const r = ((abs(v) + u / 2n) / u) * u;
  return v < 0n ? -r : r;
}

export function texto(v, decimales = 2) {
  const r = abs(redondear(v, decimales));
  const entero = r / E12;
  const fraccion = String(r % E12).padStart(12, '0').slice(0, decimales);
  return `${v < 0n && r ? '-' : ''}${entero}${decimales ? `.${fraccion}` : ''}`;
}

const cifras = (t) => (t.split('.')[1] ?? '').length;
const medio = (t) => 10n ** BigInt(12 - cifras(t)) / 2n;

/**
 * Límites que el Anexo 20 admite para un producto redondeado, dados los decimales con que se
 * escribió cada factor. Si exactoB es verdadero, sólo el primer factor tiene incertidumbre.
 */
export function limites(a, b, decimales, exactoB = false) {
  const [va, vb] = [dec(a), dec(b)];
  const [ma, mb] = [medio(a), exactoB ? 0n : medio(b)];
  const u = 10n ** BigInt(24 - decimales);
  const alza = exactoB ? 0n : 1n;
  const bajo = (va > ma ? va - ma : 0n) * (vb > mb ? vb - mb : 0n);
  const alto = (va + ma - 1n) * (vb + mb - alza);
  return { inferior: ((bajo / u) * u) / E12, superior: (((alto + u - 1n) / u) * u) / E12 };
}
