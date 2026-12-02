// Sirve en local la versión web ya compilada de la app (la carpeta dist/).
// Sirve para comprobar el resultado de «npx expo export --platform web» antes de publicarlo.
//
// Uso:  node herramientas/servir-web.mjs        → http://localhost:8082
//       node herramientas/servir-web.mjs 9000   → otro puerto

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const PUERTO = Number(process.argv[2] ?? 8082);
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".ttf": "font/ttf", ".woff2": "font/woff2", ".map": "application/json" };

if (!existsSync(join(DIST, "index.html"))) {
  console.error("No existe dist/index.html. Compila antes: npx expo export --platform web");
  process.exit(1);
}

createServer((peticion, respuesta) => {
  // La ruta pedida, sin las barras del principio.
  const ruta = normalize(decodeURIComponent(new URL(peticion.url, "http://x").pathname)).replace(new RegExp("^[/" + String.fromCharCode(92, 92) + "]+"), "");
  let archivo = join(DIST, ruta);
  // La app es de una sola página: cualquier dirección que no sea un archivo devuelve index.html
  // y es la propia app la que decide qué pantalla enseñar.
  if (!archivo.startsWith(DIST) || !existsSync(archivo) || statSync(archivo).isDirectory()) archivo = join(DIST, "index.html");
  respuesta.writeHead(200, { "content-type": TIPOS[extname(archivo)] ?? "application/octet-stream" });
  createReadStream(archivo).pipe(respuesta);
}).listen(PUERTO, () => console.log(`App web en http://localhost:${PUERTO}`));
