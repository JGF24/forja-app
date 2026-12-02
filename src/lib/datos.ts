import { supabase } from './supabase';

/** Una clase con día y hora, tal como la devuelve la vista «sesiones_con_plazas». */
export type Sesion = {
  id: number;
  empieza: string;
  duracion_min: number;
  aforo: number;
  cancelada: boolean;
  clase: string;
  descripcion: string;
  entrenador: string;
  ocupadas: number;
  /** true si quien consulta tiene plaza en esta sesión */
  reservada: boolean;
};

export type Perfil = {
  id: string;
  nombre: string;
  email: string;
  rol: 'socio' | 'entrenador' | 'admin';
  estado: 'activo' | 'pausado' | 'baja';
  fecha_alta: string;
  /** Cuenta de demostración: sus datos son inventados y no se pueden cambiar. */
  demo: boolean;
  plan: { nombre: string; precio_mensual: number; incluye_clases: boolean } | null;
};

const CAMPOS_SESION = 'id, empieza, duracion_min, aforo, cancelada, clase, descripcion, entrenador, ocupadas, reservada';
const DIA_MS = 86_400_000;

/** Las clases desde ahora hasta dentro de `dias` días, con sus plazas. */
export async function listarSesiones(dias = 7): Promise<Sesion[]> {
  const ahora = Date.now();
  const { data, error } = await supabase
    .from('sesiones_con_plazas')
    .select(CAMPOS_SESION)
    .eq('cancelada', false)
    .gte('empieza', new Date(ahora).toISOString())
    .lt('empieza', new Date(ahora + dias * DIA_MS).toISOString())
    .order('empieza');
  if (error) throw error;
  return data as Sesion[];
}

/** Las próximas clases en las que el usuario tiene plaza. */
export async function misReservas(): Promise<Sesion[]> {
  const { data, error } = await supabase
    .from('sesiones_con_plazas')
    .select(CAMPOS_SESION)
    .eq('reservada', true)
    .gte('empieza', new Date().toISOString())
    .order('empieza');
  if (error) throw error;
  return data as Sesion[];
}

export async function obtenerPerfil(id: string): Promise<Perfil | null> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, email, rol, estado, fecha_alta, demo, plan:planes(nombre, precio_mensual, incluye_clases)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as Perfil | null;
}

// La base de datos responde con un código; aquí se traduce a un mensaje para la persona.
const MENSAJES: Record<string, string> = {
  sin_sesion: 'Tu sesión ha caducado. Vuelve a entrar.',
  no_activo: 'Tu cuenta no está activa. Pasa por recepción para reactivarla.',
  plan_sin_clases: 'Tu plan no incluye clases colectivas.',
  no_existe: 'Esa clase ya no existe.',
  cancelada: 'Esta clase se ha cancelado.',
  pasada: 'Esta clase ya ha empezado.',
  ya_reservada: 'Ya tenías plaza en esta clase.',
  completa: 'Se acaba de ocupar la última plaza. La clase está completa.',
  sin_reserva: 'No tenías reserva en esta clase.',
};
const ERROR_GENERAL = 'No se ha podido completar. Comprueba tu conexión e inténtalo de nuevo.';

export type Resultado = { ok: boolean; mensaje: string };

/**
 * Reserva o cancela llamando a la misma función de la base de datos que usa la
 * web («reservar» / «cancelar_reserva»). El aforo y las normas se comprueban
 * allí, así que da igual que dos personas pulsen a la vez desde sitios distintos.
 */
async function llamar(funcion: 'reservar' | 'cancelar_reserva', sesion: number, exito: string): Promise<Resultado> {
  const { data: codigo, error } = await supabase.rpc(funcion, { p_sesion: sesion });
  if (error) return { ok: false, mensaje: ERROR_GENERAL };
  if (codigo !== 'ok') return { ok: false, mensaje: MENSAJES[String(codigo)] ?? ERROR_GENERAL };
  return { ok: true, mensaje: exito };
}

export const reservar = (sesion: number) => llamar('reservar', sesion, 'Plaza reservada.');
export const cancelarReserva = (sesion: number) => llamar('cancelar_reserva', sesion, 'Reserva cancelada.');
