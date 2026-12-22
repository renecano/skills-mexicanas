// Servidor local para probar la página y las funciones de api/ sin instalar la CLI de Vercel.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.md': 'text/plain', '.svg': 'image/svg+xml' };
const cabeceras = Object.fromEntries(JSON.parse(await readFile('vercel.json', 'utf8')).headers[0].headers.map((h) => [h.key, h.value]));
const puerto = Number(process.env.PORT ?? 3000);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${puerto}`);
  try {
    const api = /^\/api\/([a-z-]+)$/.exec(url.pathname);
    if (api) {
      const modulo = await import(pathToFileURL(`api/${api[1]}.js`));
      const metodo = modulo[req.method];
      if (!metodo) return res.writeHead(405).end();
      const partes = [];
      for await (const p of req) partes.push(p);
      const r = await metodo(new Request(url, { method: req.method, body: partes.length ? Buffer.concat(partes) : undefined }));
      return res.writeHead(r.status, { ...cabeceras, ...Object.fromEntries(r.headers) }).end(Buffer.from(await r.arrayBuffer()));
    }
    const ruta = join('public', normalize(url.pathname === '/' ? '/index.html' : url.pathname));
    const datos = await readFile(ruta);
    res.writeHead(200, { ...cabeceras, 'Content-Type': `${TIPOS[extname(ruta)] ?? 'application/octet-stream'}; charset=utf-8` }).end(datos);
  } catch {
    res.writeHead(404).end('No encontrado');
  }
}).listen(puerto, '127.0.0.1', () => console.log(`http://localhost:${puerto}`));
