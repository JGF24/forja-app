// Las clases son en el gimnasio, así que las horas se enseñan siempre en la hora
// de Madrid, esté donde esté el móvil.
const ZONA = 'Europe/Madrid';

const formatoHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: ZONA });
const formatoDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONA });
const formatoFecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA });
// «en-CA» da la fecha como 2026-12-02: sirve para agrupar las clases por día.
const formatoClave = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA });

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export const hora = (iso: string) => formatoHora.format(new Date(iso));
export const fecha = (iso: string) => formatoFecha.format(new Date(iso));
export const claveDeDia = (iso: string) => formatoClave.format(new Date(iso));

/** «Hoy», «Mañana» o «Viernes, 4 de diciembre». */
export function nombreDeDia(iso: string, ahora = new Date()): string {
  const clave = claveDeDia(iso);
  if (clave === formatoClave.format(ahora)) return 'Hoy';
  if (clave === formatoClave.format(new Date(ahora.getTime() + 86_400_000))) return 'Mañana';
  return mayuscula(formatoDia.format(new Date(iso)));
}

export const euros = (cantidad: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cantidad);
