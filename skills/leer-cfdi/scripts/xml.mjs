// Lector de XML pequeño y estricto. Rechaza DOCTYPE, así que no hay entidades externas ni expansión.

const ENTIDADES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const MAX_CARACTERES = 10_000_000;
const MAX_PROFUNDIDAD = 100;

function decodificar(t) {
  return t.replace(/&([^;&\s]*);?/g, (todo, e) => {
    if (todo.endsWith(';')) {
      if (Object.hasOwn(ENTIDADES, e)) return ENTIDADES[e];
      const n = /^#x([\da-f]{1,6})$/i.exec(e) ? parseInt(e.slice(2), 16) : /^#\d{1,7}$/.test(e) ? Number(e.slice(1)) : NaN;
      if (n > 0 && n <= 0x10ffff) return String.fromCodePoint(n);
    }
    throw new Error(`El XML tiene una entidad que no es válida: ${todo.slice(0, 20)}`);
  });
}

const NOMBRE = '[\\p{L}_][\\p{L}\\p{N}_.\\-]*(?::[\\p{L}_][\\p{L}\\p{N}_.\\-]*)?';
const APERTURA = new RegExp(`<(${NOMBRE})((?:\\s+${NOMBRE}\\s*=\\s*(?:"[^"<]*"|'[^'<]*'))*)\\s*(/?)>`, 'uy');
const CIERRE = new RegExp(`</(${NOMBRE})\\s*>`, 'uy');
const ATRIBUTO = new RegExp(`(${NOMBRE})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'gu');

/** Devuelve el nodo raíz: { nombre, ns, atributos, hijos, texto }. Los atributos con prefijo se omiten. */
export function leerXml(texto) {
  if (texto.length > MAX_CARACTERES) throw new Error('El XML es demasiado grande.');
  const s = texto.replace(/^\uFEFF/, '').trim();
  const pila = [];
  let raiz = null;
  let i = 0;

  const saltarHasta = (fin, que) => {
    const j = s.indexOf(fin, i);
    if (j < 0) throw new Error(`El XML tiene ${que} sin cerrar.`);
    i = j + fin.length;
  };

  while (i < s.length) {
    if (s[i] !== '<') {
      const j = s.indexOf('<', i);
      const tramo = s.slice(i, j < 0 ? s.length : j);
      if (!pila.length && tramo.trim()) throw new Error('El XML tiene texto fuera del elemento raíz.');
      const contenido = decodificar(tramo);
      if (pila.length) pila.at(-1).texto += contenido;
      i += tramo.length;
    } else if (s.startsWith('<?', i)) saltarHasta('?>', 'una instrucción');
    else if (s.startsWith('<!--', i)) saltarHasta('-->', 'un comentario');
    else if (s.startsWith('<![CDATA[', i) && pila.length) saltarHasta(']]>', 'una sección CDATA');
    else if (s.startsWith('<!', i)) throw new Error('El XML declara un DOCTYPE; por seguridad no se procesa.');
    else if (s[i + 1] === '/') {
      CIERRE.lastIndex = i;
      const m = CIERRE.exec(s);
      const abierto = pila.pop();
      if (!m || !abierto || abierto.qname !== m[1]) throw new Error('El XML está mal formado: las etiquetas no cierran en orden.');
      i = CIERRE.lastIndex;
    } else {
      APERTURA.lastIndex = i;
      const m = APERTURA.exec(s);
      if (!m) throw new Error(`El XML está mal formado cerca de: ${s.slice(i, i + 40)}`);
      if (raiz && !pila.length) throw new Error('El XML tiene más de un elemento raíz.');
      if (pila.length >= MAX_PROFUNDIDAD) throw new Error('El XML tiene demasiados niveles.');
      const padre = pila.at(-1);
      const espacios = Object.create(padre?.espacios ?? { xml: 'http://www.w3.org/XML/1998/namespace' });
      const atributos = Object.create(null);
      const vistos = new Set();
      for (const a of m[2].matchAll(ATRIBUTO)) {
        if (vistos.has(a[1])) throw new Error(`El XML repite el atributo ${a[1]}.`);
        vistos.add(a[1]);
        const valor = decodificar((a[2] ?? a[3]).replace(/[\t\r\n]/g, ' '));
        if (a[1] === 'xmlns') espacios[''] = valor;
        else if (a[1].startsWith('xmlns:')) espacios[a[1].slice(6)] = valor;
        else if (!a[1].includes(':')) atributos[a[1]] = valor;
      }
      const [prefijo, local] = m[1].includes(':') ? m[1].split(':') : ['', m[1]];
      if (prefijo && !(prefijo in espacios)) throw new Error(`El XML usa el prefijo "${prefijo}" sin declararlo.`);
      const nodo = { qname: m[1], nombre: local, ns: espacios[prefijo] ?? '', atributos, hijos: [], texto: '', espacios };
      if (padre) padre.hijos.push(nodo);
      else raiz = nodo;
      if (!m[3]) pila.push(nodo);
      i = APERTURA.lastIndex;
    }
  }
  if (!raiz) throw new Error('El archivo no contiene XML.');
  if (pila.length) throw new Error(`El XML está incompleto: falta cerrar ${pila.at(-1).qname}.`);
  return raiz;
}

/** Convierte bytes a texto con la codificación que declara el propio XML. */
export function decodificarBytes(bytes) {
  const cabecera = new TextDecoder('latin1').decode(bytes.subarray(0, 200));
  const codificacion = /^[^<]*<\?xml[^>]*encoding=["']([\w-]+)["']/.exec(cabecera)?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(codificacion, { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`El archivo no se puede leer como ${codificacion}.`);
  }
}
