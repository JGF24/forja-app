/**
 * La «cuenta» de los recordatorios, separada de todo lo que toca el móvil para
 * poder probarla sola (herramientas/probar-recordatorios.mjs).
 *
 * Idea: los avisos que hay programados en el móvil tienen que ser exactamente
 * uno por cada clase reservada, una hora antes. En vez de ir apuntando «añade
 * este», «quita aquel» cada vez que se pulsa un botón, se compara lo que
 * debería haber con lo que hay y se corrige la diferencia. Así también queda
 * bien si la reserva se hizo desde la web o desde WhatsApp.
 */

export const ANTELACION_MIN = 60;
const PREFIJO = 'clase-';

export type Reserva = { id: number; clase: string; empieza: string };
/** Un aviso que ya está programado en el móvil. */
export type Programado = { identificador: string; cuando: number | null };
export type Aviso = { identificador: string; sesion: number; clase: string; empieza: string; cuando: number };

export const identificadorDe = (sesion: number) => `${PREFIJO}${sesion}`;
export const esNuestro = (identificador: string) => identificador.startsWith(PREFIJO);

/**
 * Qué avisos hay que crear y cuáles hay que cancelar.
 * «ahora» y «cuando» son instantes en milisegundos.
 */
export function planificar(reservas: Reserva[], programados: Programado[], ahora: number, antelacionMin = ANTELACION_MIN) {
  const deseados = new Map<string, Aviso>();
  for (const reserva of reservas) {
    const cuando = Date.parse(reserva.empieza) - antelacionMin * 60_000;
    // Si ya falta menos de una hora, el aviso llegaría tarde: no se pone.
    if (Number.isNaN(cuando) || cuando <= ahora) continue;
    const identificador = identificadorDe(reserva.id);
    deseados.set(identificador, { identificador, sesion: reserva.id, clase: reserva.clase, empieza: reserva.empieza, cuando });
  }

  const cancelar: string[] = [];
  const yaEstan = new Set<string>();
  for (const programado of programados) {
    if (!esNuestro(programado.identificador)) continue; // avisos de otra cosa: no se tocan
    const deseado = deseados.get(programado.identificador);
    // Sobra si ya no hay reserva, o si la clase ha cambiado de hora (se vuelve a crear bien).
    if (!deseado || programado.cuando === null || Math.abs(programado.cuando - deseado.cuando) > 60_000 || yaEstan.has(programado.identificador)) {
      cancelar.push(programado.identificador);
    } else {
      yaEstan.add(programado.identificador);
    }
  }

  const crear = [...deseados.values()].filter((aviso) => !yaEstan.has(aviso.identificador));
  return { crear, cancelar };
}
