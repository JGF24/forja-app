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

// ---------------------------------------------------------------------------
// Planes, suscripción y pagos
// ---------------------------------------------------------------------------

export type PlanDePago = {
  id: number;
  nombre: string;
  precio_mensual: number;
  descripcion: string;
  incluye_clases: boolean;
  /** false en los planes que solo se contratan en recepción */
  se_puede_pagar: boolean;
};

/** La copia que guarda el gimnasio de la suscripción de Stripe del socio. */
export type Suscripcion = {
  /** Estado tal como lo da Stripe: active, past_due, canceled... */
  estado: string;
  periodo_fin: string | null;
  cancela_al_final: boolean;
};

export type Pago = { id: number; importe: number; estado: string; fecha: string; url_factura: string | null };

const EN_MARCHA = ['active', 'trialing', 'past_due'];
export const suscripcionEnMarcha = (suscripcion: Suscripcion | null) => Boolean(suscripcion && EN_MARCHA.includes(suscripcion.estado));

export async function listarPlanes(): Promise<PlanDePago[]> {
  const { data, error } = await supabase
    .from('planes')
    .select('id, nombre, precio_mensual, descripcion, incluye_clases, stripe_price_id')
    .eq('activo', true)
    .order('precio_mensual');
  if (error) throw error;
  return data.map(({ stripe_price_id, ...plan }) => ({ ...plan, precio_mensual: Number(plan.precio_mensual), se_puede_pagar: Boolean(stripe_price_id) })) as PlanDePago[];
}

/** La base de datos solo deja ver la suscripción a su dueño (y al equipo del gimnasio). */
export async function obtenerSuscripcion(socioId: string): Promise<Suscripcion | null> {
  const { data, error } = await supabase.from('suscripciones').select('estado, periodo_fin, cancela_al_final').eq('socio_id', socioId).maybeSingle();
  if (error) throw error;
  return data as Suscripcion | null;
}

export async function listarPagos(socioId: string): Promise<Pago[]> {
  const { data, error } = await supabase
    .from('pagos')
    .select('id, importe, estado, fecha, url_factura')
    .eq('socio_id', socioId)
    .order('fecha', { ascending: false })
    .limit(12);
  if (error) throw error;
  return (data as Pago[]).map((pago) => ({ ...pago, importe: Number(pago.importe) }));
}
