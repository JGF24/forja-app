# Forja Gym · la app del móvil

> **English:** Mobile app for the members of a gym (Forja Gym, fictional), built with Expo / React Native and TypeScript. Members book and cancel classes with live seat counts, pay their monthly fee with Stripe (test mode) and get a reminder before each class. It shares its Supabase database with the web management app ([forja-gestion](https://github.com/JGF24/forja-gestion)), so a booking made on the phone shows up in the staff panel straight away. The rest of this README is in Spanish.

La app para los socios de Forja Gym (gimnasio ficticio): reservar clases desde el móvil. Usa la misma base de datos que la web de gestión ([forja-gestion](https://github.com/JGF24/forja-gestion)), así que lo que se reserva en la app aparece en la web y al revés.

Es el proyecto para aprender lo que piden los encargos de apps móviles. Está hecha con Expo (React Native): el mismo código sirve para iPhone, Android y web.

## Fases

1. **Entrar, ver las clases y reservar** (hecha).
2. **Pagar la cuota y recibir avisos en el móvil** («tu clase empieza en una hora») (hecha).
3. **Dejarla lista para enseñar** (hecha): icono propio y demo en la web. La versión instalable de Android está preparada pero sin lanzar, y los avisos enviados por el servidor se han dejado fuera (más abajo se explica por qué).

**Demo en la web:** https://forja-app.julian-dev-es.workers.dev (botón «Probar la demo»).

## Qué hace ahora

- **Entrar** con email y contraseña (las mismas cuentas que la web), o con el botón **«Probar la demo»**, sin registrarse.
- **Clases:** las de los próximos 7 días, agrupadas por día, con las plazas que quedan. Un botón para reservar o cancelar.
- **Mis reservas:** las clases en las que tienes plaza.
- **Mi plan:** tu suscripción, los planes para suscribirte (se paga en una página de Stripe, en modo prueba), gestionar la suscripción y el historial de pagos.
- **Recordatorios:** un aviso en el móvil una hora antes de cada clase reservada. Se activan al hacer la primera reserva y se cambian en Perfil.
- **Perfil:** tus datos, los recordatorios y cerrar sesión.
- **La sesión se guarda:** al volver a abrir la app sigues dentro.

## Probarla

### En el navegador (lo más rápido)

```powershell
npx.cmd expo start --web
```

Se abre en `http://localhost:8081`. Para verla con forma de móvil: F12 y el icono de móvil/tableta.

### En tu móvil

1. Instala **Expo Go** desde la tienda de aplicaciones (es gratis).
2. En el ordenador, desde esta carpeta: `npx.cmd expo start`
3. Sale un código QR en la terminal. En Android se escanea desde Expo Go; en iPhone, con la cámara.
4. El móvil y el ordenador tienen que estar en la misma wifi. Si no conecta: `npx.cmd expo start --tunnel`.

## Cómo está hecho

| Dónde | Qué hay |
|---|---|
| `src/app/_layout.tsx` | El arranque: carga la tipografía, mira si hay sesión y decide qué zona enseñar. |
| `src/app/entrar.tsx` | La pantalla de entrar. |
| `src/app/(app)/` | La zona privada, con sus cuatro pestañas: `index.tsx` (Clases), `reservas.tsx`, `plan.tsx` y `perfil.tsx`. |
| `src/components/lista-sesiones.tsx` | La lista de clases con el botón de reservar; la usan Clases y Mis reservas. |
| `src/components/ui.tsx` | Las piezas que se repiten: textos, botones, tarjetas y avisos. |
| `src/lib/supabase.ts` | La conexión con la base de datos. |
| `src/lib/sesion.tsx` | Quién ha entrado: entrar, entrar con la demo y salir. |
| `src/lib/datos.ts` | Las consultas: clases, reservas, perfil, planes, suscripción y pagos. |
| `src/lib/pagos.ts` | Pide la página de pago a la web, la abre y espera a que vuelvas. |
| `src/lib/recordatorios.ts` | Los avisos del móvil. `recordatorios.web.ts` es su versión vacía para la web. |
| `src/lib/recordatorios-plan.ts` | La «cuenta» de qué avisos crear y cuáles quitar, separada para poder probarla. |
| `src/lib/tema.ts` | Colores y medidas (los mismos colores que la web). |
| `herramientas/probar-app.mjs` | Prueba la app de punta a punta, usándola como una persona (15 comprobaciones). |
| `herramientas/probar-recordatorios.mjs` | Prueba la cuenta de los recordatorios (10 casos). |
| `herramientas/servir-web.mjs` | Sirve en local la versión web compilada. |
| `herramientas/crear-iconos.py` | Dibuja los iconos de la app (necesita Python con Pillow). |
| `wrangler.jsonc` | Cómo se publica la demo web en Cloudflare. |
| `eas.json` | Cómo se compila la versión instalable de Android. |

### Las ideas que conviene entender

- **Una carpeta = la navegación.** Cada archivo de `src/app/` es una pantalla. La carpeta `(app)` es la zona privada y su `_layout.tsx` pone las pestañas.
- **Los «guardias».** En `src/app/_layout.tsx` hay dos zonas con guardia: con sesión solo existe la zona privada; sin sesión, solo la pantalla de entrar. Al entrar o salir, la app cambia sola de una a otra.
- **La seguridad no está en la app.** La app lleva dentro la clave *pública* de Supabase, que puede ver cualquiera. Lo que cada persona puede leer o cambiar lo decide la base de datos según quién ha entrado: son las mismas reglas que protegen la web. Por eso nunca se mete aquí una clave secreta.
- **Reservar es llamar a la base de datos.** El botón llama a la función `reservar` de la base de datos, la misma que usa la web. El aforo se comprueba allí, así que no importa que dos personas pulsen a la vez desde sitios distintos.
- **La app no cobra: abre una página de pago.** La clave secreta de Stripe no puede ir dentro de una app, porque se podría sacar. Por eso la app le pide a la web (`/api/app/pago`) una página de pago de Stripe y la abre en un navegador encima de la app. Al terminar, Stripe vuelve a la web y la web reenvía a la app (`/api/app/vuelta`), porque Stripe solo sabe volver a direcciones de internet. Ya de vuelta, la app pide que se ponga al día la suscripción (`/api/app/sincronizar`).
- **Cómo sabe la web quién llama.** La web reconoce a la gente por una cookie; una app no tiene cookies. La app manda en cada llamada su «llave de acceso» de Supabase y la web comprueba con Supabase que es buena y de quién es.
- **Las tiendas y los pagos.** Apple y Google obligan a usar su propio sistema de cobro para lo que se disfruta *dentro* de la app (monedas de un juego, funciones extra). La cuota de un gimnasio se disfruta fuera, así que se puede cobrar con Stripe.
- **Recordatorios «locales».** Los programa el propio móvil, como una alarma: saltan aunque la app esté cerrada y sin internet, y no hace falta servidor. Para no descuadrarse, no se apunta «añade este, quita aquel»: cada vez se compara lo que debería haber (una por reserva) con lo que hay, y se corrige la diferencia. Así también valen las reservas hechas desde la web o por WhatsApp. Los avisos que manda un servidor («se ha cancelado tu clase») son otra cosa y quedan para la fase 3.
- **La demo no tiene contraseña.** El botón «Probar la demo» le pide la sesión a la web de Forja Gestión (`/api/demo/sesion`), que la abre con su clave secreta y se la entrega a la app. La app solo la guarda.

## Publicar la demo en la web

```powershell
npm.cmd run deploy
```

Compila la versión web (carpeta `dist`) y la sube a Cloudflare. La app es de «una sola página»: `wrangler.jsonc` le dice a Cloudflare que cualquier dirección (`/plan`, `/reservas`…) sirva el mismo `index.html`.

Para que el pago pueda volver a la demo, la web de Forja Gestión tiene que conocer su dirección: va en su `APP_WEB_ORIGENES`.

## Versión instalable (Android)

`eas.json` tiene un perfil `preview` que genera un archivo `.apk`, que se instala en cualquier Android sin pasar por la tienda:

```powershell
npx.cmd eas-cli@latest build -p android --profile preview
```

Se compila en los servidores de Expo (hace falta tener la sesión abierta: `npx.cmd expo login`). Como `.env.local` no se sube, los valores públicos van también en `eas.json`.

En iPhone no hay equivalente gratuito: instalar una app fuera de Expo Go exige la cuenta de desarrollador de Apple (99 $ al año).

No se ha lanzado todavía: sin un Android donde abrirla no se puede comprobar, y no conviene enseñar algo que nadie ha probado.

### Avisos enviados por el servidor

Los avisos que manda el gimnasio («se ha cancelado tu clase») no están hechos. No funcionan en Expo Go: necesitan la versión instalable y, además, la cuenta de pago de Apple en iPhone o un proyecto de Firebase en Android. Los recordatorios de una hora antes sí funcionan, porque los programa el propio móvil.

## Variables

Copia `.env.example` como `.env.local`. Todo lo que empieza por `EXPO_PUBLIC_` acaba dentro de la app, a la vista de cualquiera: solo van valores públicos.

## Comprobaciones

```powershell
npx.cmd tsc --noEmit     # los tipos
npx.cmd expo lint        # el estilo del código
npx.cmd expo-doctor      # que las versiones encajan
```

Y la prueba de punta a punta, con la app arrancada en modo web:

```powershell
node herramientas/probar-app.mjs
```

Abre la app en un navegador invisible con tamaño de móvil, entra con la demo, reserva una clase, la busca en «Mis reservas», la cancela, abre «Mi plan» y llega hasta la página de pago de Stripe, mira el perfil, recarga y cierra sesión. Deja capturas en `herramientas/capturas/`.

La cuenta de los recordatorios se prueba aparte, sin móvil:

```powershell
node --test herramientas/probar-recordatorios.mjs
```

Esta prueba usa la versión web de la app. Lo que es propio del móvil (teclado, gestos, la barra de abajo en cada modelo, el navegador de pago que se abre encima y los avisos) hay que mirarlo en un móvil de verdad con Expo Go.

## Nota sobre Expo

Esta versión de Expo (58) cambia cosas respecto a las anteriores. Antes de tocar algo de Expo, mira su documentación: `AGENTS.md` dice dónde.
