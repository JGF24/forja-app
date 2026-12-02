/**
 * La versión web de la app no tiene recordatorios: los navegadores no dejan
 * programar avisos para más tarde. Este archivo tiene las mismas funciones que
 * recordatorios.ts, pero vacías, para que el resto de la app no tenga que
 * preguntar dónde está. (Expo elige solo el archivo «.web.ts» al compilar para web.)
 */
export const HAY_RECORDATORIOS = false;

export function preferencia(): 'si' | 'no' | null {
  return 'no';
}

export async function activarRecordatorios(_activar: boolean): Promise<boolean> {
  return false;
}

export async function ponerAlDia(): Promise<void> {}

export async function quitarRecordatorios(): Promise<void> {}

export function alTocarUnAviso(_ir: (ruta: string) => void): () => void {
  return () => {};
}

export async function avisoDePrueba(): Promise<void> {}
