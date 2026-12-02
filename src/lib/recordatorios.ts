import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';

import { misReservas } from './datos';
import { hora } from './fechas';
import { esNuestro, planificar, type Programado } from './recordatorios-plan';

/**
 * Recordatorios: un aviso en el móvil una hora antes de cada clase reservada.
 *
 * Son avisos «locales»: los programa el propio móvil, como una alarma, y saltan
 * aunque la app esté cerrada y sin internet. No hace falta ningún servidor.
 * (Los avisos que manda un servidor, tipo «se ha cancelado tu clase», son otra
 * cosa y llegan en la fase 3.)
 *
 * En la versión web no existen: ver recordatorios.web.ts.
 */

export const HAY_RECORDATORIOS = true;
const CLAVE = 'recordatorios';
const CANAL = 'clases';

// Qué hacer si el aviso salta con la app abierta: enseñarlo igual.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** 'si' / 'no' según lo que eligió la persona; null si aún no se le ha preguntado. */
export function preferencia(): 'si' | 'no' | null {
  const valor = localStorage.getItem(CLAVE);
  return valor === 'si' || valor === 'no' ? valor : null;
}

/** Pide permiso al sistema para enseñar avisos. Devuelve si lo ha dado. */
async function pedirPermiso(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // En Android los avisos van por «canales»; sin canal, ni siquiera pregunta.
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Recordatorios de clases', importance: AndroidImportance.HIGH });
  }
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const pedido = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return pedido.granted;
}

/**
 * Activa o desactiva los recordatorios. Al activar, pide permiso; si la persona
 * dice que no, se quedan desactivados. Devuelve cómo han quedado.
 */
export async function activarRecordatorios(activar: boolean): Promise<boolean> {
  const activos = activar ? await pedirPermiso() : false;
  localStorage.setItem(CLAVE, activos ? 'si' : 'no');
  await ponerAlDia();
  return activos;
}

/**
 * Deja los avisos programados igual que las reservas: uno por clase, una hora
 * antes. Se llama al abrir la app y después de reservar o cancelar.
 */
export async function ponerAlDia(): Promise<void> {
  try {
    const existentes = await Notifications.getAllScheduledNotificationsAsync();
    const programados: Programado[] = existentes.map((aviso) => ({
      identificador: aviso.identifier,
      cuando: typeof aviso.content.data?.cuando === 'number' ? aviso.content.data.cuando : null,
    }));

    // Con los recordatorios desactivados no debe quedar ninguno.
    const reservas = preferencia() === 'si' ? await misReservas() : [];
    const { crear, cancelar } = planificar(reservas, programados, Date.now());

    for (const identificador of cancelar) await Notifications.cancelScheduledNotificationAsync(identificador);
    for (const aviso of crear) {
      await Notifications.scheduleNotificationAsync({
        identifier: aviso.identificador,
        content: {
          title: `${aviso.clase} empieza en una hora`,
          body: `Tienes plaza a las ${hora(aviso.empieza)}. Si no puedes ir, cancela para dejar el sitio a otra persona.`,
          sound: 'default',
          // «url»: a dónde lleva tocar el aviso. «cuando»: para saber si sigue siendo el correcto.
          data: { url: '/reservas', sesion: aviso.sesion, cuando: aviso.cuando },
        },
        trigger: { type: SchedulableTriggerInputTypes.DATE, date: new Date(aviso.cuando), channelId: CANAL },
      });
    }
  } catch (error) {
    // Un fallo aquí no debe estropear la reserva: se apunta y se sigue.
    console.warn('No se han podido poner al día los recordatorios:', error);
  }
}

/** Al cerrar sesión: fuera los avisos de esta persona. */
export async function quitarRecordatorios(): Promise<void> {
  try {
    const existentes = await Notifications.getAllScheduledNotificationsAsync();
    for (const aviso of existentes) if (esNuestro(aviso.identifier)) await Notifications.cancelScheduledNotificationAsync(aviso.identifier);
  } catch {}
}

/**
 * Avisa cuando la persona toca un recordatorio, para llevarla a su pantalla.
 * Devuelve la función que deja de escuchar.
 */
export function alTocarUnAviso(ir: (ruta: string) => void): () => void {
  const abrir = (respuesta: Notifications.NotificationResponse | null) => {
    const url = respuesta?.notification.request.content.data?.url;
    if (typeof url === 'string') {
      ir(url);
      Notifications.clearLastNotificationResponse();
    }
  };
  // Si la app se abrió precisamente tocando un aviso:
  abrir(Notifications.getLastNotificationResponse());
  const escucha = Notifications.addNotificationResponseReceivedListener(abrir);
  return () => escucha.remove();
}

/** Un aviso de prueba que salta a los cinco segundos, para comprobar que llegan. */
export async function avisoDePrueba(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Así te avisaremos', body: 'Una hora antes de cada clase que tengas reservada.', sound: 'default', data: { url: '/reservas' } },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CANAL },
  });
}
