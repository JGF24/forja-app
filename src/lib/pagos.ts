import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import type { Resultado } from './datos';
import { supabase } from './supabase';

/**
 * Pagos. La app no cobra nada ni toca ninguna tarjeta: le pide a la web de
 * Forja Gestión una página de pago de Stripe y la abre en un navegador.
 *
 * Por qué así: la clave secreta de Stripe no puede ir dentro de una app (se
 * podría sacar), así que quien habla con Stripe es el servidor. Y las tiendas
 * de aplicaciones permiten cobrar con un sistema propio cuando lo que se vende
 * se disfruta fuera de la app, como la cuota de un gimnasio.
 */

const WEB = (process.env.EXPO_PUBLIC_WEB_URL ?? '').replace(/\/+$/, '');
const SIN_CONEXION = 'No se ha podido conectar con el sistema de pagos. Inténtalo de nuevo.';

const AVISOS: Record<string, Resultado> = {
  pagado: { ok: true, mensaje: 'Pago recibido. Tu plan ya está activo.' },
  cancelado: { ok: false, mensaje: 'Has salido del pago sin terminar. No se te ha cobrado nada.' },
  actualizado: { ok: true, mensaje: 'Tu suscripción está al día.' },
};

/** El mensaje que corresponde al «aviso» con el que se vuelve de Stripe. */
export const mensajeDeAviso = (aviso: unknown): Resultado | null => (typeof aviso === 'string' ? (AVISOS[aviso] ?? null) : null);

/** Llama a una puerta de la web con la llave de acceso de quien ha entrado. */
async function llamar(ruta: 'pago' | 'portal' | 'sincronizar', cuerpo: object = {}): Promise<{ url?: string; error?: string }> {
  try {
    const { data } = await supabase.auth.getSession();
    const respuesta = await fetch(`${WEB}/api/app/${ruta}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify(cuerpo),
    });
    const datos = await respuesta.json().catch(() => ({}));
    return respuesta.ok ? datos : { error: datos.error ?? SIN_CONEXION };
  } catch {
    return { error: SIN_CONEXION };
  }
}

/** Le pide a la web que pregunte a Stripe cómo está la suscripción y lo apunte. */
export async function sincronizar(): Promise<void> {
  await llamar('sincronizar');
}

/**
 * Abre una página de Stripe y espera a que la persona vuelva.
 * Devuelve el mensaje para enseñar, o null si no hay nada que decir.
 */
async function abrir(ruta: 'pago' | 'portal', cuerpo: object): Promise<Resultado | null> {
  // La dirección de esta misma pantalla, para volver: forjaapp://plan en la app
  // instalada, exp://…/--/plan con Expo Go, o https://…/plan en la versión web.
  const vuelta = Linking.createURL('/plan');
  const { url, error } = await llamar(ruta, { ...cuerpo, vuelta });
  if (!url) return { ok: false, mensaje: error ?? SIN_CONEXION };

  if (Platform.OS === 'web') {
    // En la web no hay «navegador dentro de la app»: la página entera se va a
    // Stripe y, al volver, la pantalla del plan lee el aviso de la dirección.
    window.location.assign(url);
    return null;
  }

  // En el móvil se abre un navegador encima de la app, que se cierra solo
  // cuando Stripe manda de vuelta a la dirección «vuelta».
  const resultado = await WebBrowser.openAuthSessionAsync(url, vuelta);
  // Haya vuelto como haya vuelto (también si cerró la ventana a mano después
  // de pagar), se pregunta a Stripe cómo ha quedado.
  await sincronizar();
  if (resultado.type !== 'success') return null;
  return mensajeDeAviso(Linking.parse(resultado.url).queryParams?.aviso);
}

export const pagarPlan = (plan: number) => abrir('pago', { plan });
export const gestionarSuscripcion = () => abrir('portal', {});
