// Prueba la app de punta a punta, usándola como una persona: abre la versión web
// en un navegador invisible con tamaño de móvil, entra con la cuenta de
// demostración, reserva una clase, la busca en «Mis reservas», la cancela, abre
// «Mi plan» y llega hasta la página de pago, mira el perfil y cierra sesión.
// De paso guarda capturas en herramientas/capturas/.
//
// Uso (con la app arrancada en modo web: npx expo start --web):
//   node herramientas/probar-app.mjs
//   node herramientas/probar-app.mjs http://localhost:8081

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = (process.argv[2] ?? "http://localhost:8081").replace(/\/+$/, "");
const CAPTURAS = fileURLToPath(new URL("./capturas/", import.meta.url));
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(existsSync);
const PUERTO = 9399;
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

let fallos = 0;
function comprobar(texto, ok, detalle = "") {
  if (!ok) fallos += 1;
  console.log(`${ok ? "  bien " : "  MAL  "} ${texto}${ok || !detalle ? "" : ` → ${detalle}`}`);
}

// --- Navegador invisible con tamaño de móvil ---
mkdirSync(CAPTURAS, { recursive: true });
const perfil = join(tmpdir(), `edge-app-${Date.now()}`);
const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, "--lang=es-ES", "about:blank"], { stdio: "ignore" });
let pagina;
for (let i = 0; i < 40 && !pagina; i += 1) {
  await esperar(250);
  try {
    pagina = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((p) => p.type === "page");
  } catch {}
}
const ws = new WebSocket(pagina.webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener("open", ok));
let numero = 0;
const pendientes = new Map();
const errores = [];
ws.addEventListener("message", (m) => {
  const dato = JSON.parse(m.data);
  if (dato.id && pendientes.has(dato.id)) {
    const { ok, mal } = pendientes.get(dato.id);
    pendientes.delete(dato.id);
    dato.error ? mal(new Error(dato.error.message)) : ok(dato.result);
  }
  if (dato.method === "Runtime.exceptionThrown") errores.push(dato.params.exceptionDetails.exception?.description ?? dato.params.exceptionDetails.text);
  if (dato.method === "Runtime.consoleAPICalled" && dato.params.type === "error") errores.push(dato.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
});
const cdp = (method, params = {}) =>
  new Promise((ok, mal) => {
    numero += 1;
    pendientes.set(numero, { ok, mal });
    ws.send(JSON.stringify({ id: numero, method, params }));
  });
async function js(expresion) {
  const r = await cdp("Runtime.evaluate", { expression: expresion, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "error en la página");
  return r.result.value;
}
async function hasta(condicion, queEs, segundos = 40) {
  for (let i = 0; i < segundos * 5; i += 1) {
    try {
      if (await js(`Boolean(${condicion})`)) return true;
    } catch {}
    await esperar(200);
  }
  comprobar(queEs, false, "no ha llegado a tiempo");
  return false;
}
const hay = (texto) => `document.body.innerText.includes(${JSON.stringify(texto)})`;
/** El primer botón (o pestaña) visible con ese texto exacto. */
// (En las pestañas el texto lleva delante el nombre del icono, por eso también vale que acabe así.)
const boton = (texto) =>
  `[...document.querySelectorAll('[role="button"], [role="tab"], a, button')].find((b) => b.offsetParent !== null && (b.innerText.trim() === ${JSON.stringify(texto)} || b.innerText.trim().endsWith(String.fromCharCode(10) + ${JSON.stringify(texto)})))`;
const pulsar = (texto) => js(`${boton(texto)}.click()`);
async function captura(nombre) {
  await esperar(500);
  const { data } = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(CAPTURAS, `${nombre}.png`), Buffer.from(data, "base64"));
}

try {
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: true });
  await cdp("Emulation.setTimezoneOverride", { timezoneId: "Europe/Madrid" });

  console.log("\nEntrar");
  await cdp("Page.navigate", { url: APP });
  comprobar("sin sesión, la app enseña la pantalla de entrar", await hasta(hay("Probar la demo"), "la pantalla de entrar", 90));
  await captura("1-entrar");

  await pulsar("Entrar");
  await hasta(hay("Escribe tu email"), "el aviso de campos vacíos", 10);
  comprobar("si no escribes nada, lo dice", await js(hay("Escribe tu email y tu contraseña.")));

  await pulsar("Probar la demo");
  comprobar("«Probar la demo» abre la sesión y lleva a las clases", await hasta(`${hay("Las clases de los próximos 7 días")} && ${boton("Reservar")}`, "la lista de clases"));
  await captura("2-clases");

  console.log("\nReservar y cancelar");
  const antes = await js(`document.body.innerText.split("Tienes plaza").length - 1`);
  await pulsar("Reservar");
  comprobar("al reservar sale «Plaza reservada.»", await hasta(hay("Plaza reservada."), "el mensaje de reserva"));
  comprobar("la clase queda marcada con «Tienes plaza»", (await js(`document.body.innerText.split("Tienes plaza").length - 1`)) === antes + 1);
  await captura("3-reservada");

  await pulsar("Mis reservas");
  comprobar("la reserva aparece en «Mis reservas»", await hasta(`${hay("Puedes cancelar hasta que empiece la clase")} && ${boton("Cancelar reserva")}`, "la reserva en la otra pestaña"));
  await captura("4-mis-reservas");

  const cuantas = await js(`[...document.querySelectorAll('[role="button"]')].filter((b) => b.offsetParent !== null && b.innerText.trim() === "Cancelar reserva").length`);
  // Si la reserva no ha salido no hay nada que cancelar: se sigue con el resto.
  if (cuantas > 0) await pulsar("Cancelar reserva");
  comprobar("al cancelar sale «Reserva cancelada.»", await hasta(hay("Reserva cancelada."), "el mensaje de cancelación", cuantas > 0 ? 40 : 1));
  comprobar(
    "y desaparece de la lista",
    (await js(`[...document.querySelectorAll('[role="button"]')].filter((b) => b.offsetParent !== null && b.innerText.trim() === "Cancelar reserva").length`)) === cuantas - 1,
  );

  console.log("\nMi plan");
  await pulsar("Mi plan");
  comprobar("«Mi plan» enseña el plan, el aviso de modo de prueba y el historial", await hasta(`${hay("TU PLAN")} && ${hay("4242 4242 4242 4242")} && ${hay("HISTORIAL DE PAGOS")}`, "la pantalla del plan"));
  await captura("5-plan");
  if (await js(`Boolean(${boton("Suscribirme")})`)) {
    // Sin suscripción: el botón tiene que llevar a la página de pago de Stripe.
    await js(`[...document.querySelectorAll('[role="button"]')].filter((b) => b.offsetParent !== null && b.innerText.trim() === "Suscribirme").at(-1).click()`);
    comprobar("«Suscribirme» lleva a la página de pago de Stripe", await hasta(`location.hostname === "checkout.stripe.com"`, "la página de Stripe", 60));
    // Se vuelve como volvería quien sale del pago sin terminar.
    await cdp("Page.navigate", { url: `${APP}/plan?aviso=cancelado` });
    comprobar("al volver sin pagar, la app lo dice y sigue dentro", await hasta(`${hay("Has salido del pago sin terminar")} && ${hay("TU PLAN")}`, "el aviso de vuelta"));
  } else {
    await pulsar("Gestionar suscripción");
    comprobar("«Gestionar suscripción» lleva al portal de Stripe", await hasta(`location.hostname === "billing.stripe.com"`, "el portal de Stripe", 60));
    await cdp("Page.navigate", { url: `${APP}/plan?aviso=actualizado` });
    comprobar("al volver del portal, la app lo dice y sigue dentro", await hasta(`${hay("Tu suscripción está al día")} && ${hay("TU PLAN")}`, "el aviso de vuelta"));
  }

  console.log("\nPerfil y salir");
  await pulsar("Perfil");
  comprobar("el perfil avisa de que es una cuenta de demostración y explica los recordatorios", await hasta(`${hay("Cuenta de demostración.")} && ${hay("Socio desde")} && ${hay("Recordatorios")}`, "el perfil"));
  await captura("6-perfil");

  await cdp("Page.reload");
  comprobar("al recargar sigue dentro y en la misma pantalla (la sesión se guarda)", await hasta(`${hay("Socio desde")} && ${boton("Cerrar sesión")}`, "la sesión guardada"));

  await pulsar("Cerrar sesión");
  comprobar("«Cerrar sesión» vuelve a la pantalla de entrar", await hasta(hay("Probar la demo"), "la pantalla de entrar otra vez"));

  const graves = errores.filter((e) => !/favicon|DevTools|Download the React DevTools|shadow\*|pointerEvents is deprecated|useNativeDriver/i.test(e));
  comprobar("sin errores en la consola del navegador", graves.length === 0, graves.slice(0, 3).join(" | ").slice(0, 400));
} finally {
  ws.close();
  edge.kill();
  await esperar(500);
  rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
}

console.log(fallos === 0 ? "\nTodo bien." : `\nHay ${fallos} comprobaciones que fallan.`);
process.exit(fallos === 0 ? 0 : 1);
