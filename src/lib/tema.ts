/**
 * Colores, tipografías y medidas de la app. Son los mismos colores que la web
 * de Forja Gestión, para que web y app se vean de la misma casa.
 */
export const Color = {
  fondo: '#0d0d0f',
  panel: '#17171b',
  panel2: '#1f1f25',
  borde: '#2c2c34',
  texto: '#f3f1ec',
  suave: '#a4a4ad',
  forja: '#ff5a1f',
  forjaOscuro: '#e04a12',
  bien: '#34d399',
  aviso: '#fbbf24',
  mal: '#f87171',
} as const;

/** La tipografía de los títulos (se carga al arrancar, en src/app/_layout.tsx). */
export const Fuente = {
  titulo: 'Oswald_700Bold',
} as const;

export const Espacio = { xs: 4, s: 8, m: 16, l: 24, xl: 32 } as const;

/** En pantallas anchas (la versión web) el contenido no pasa de este ancho. */
export const ANCHO_MAXIMO = 560;
