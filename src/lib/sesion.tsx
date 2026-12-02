import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { quitarRecordatorios } from './recordatorios';
import { supabase, supabaseConfigurado } from './supabase';

/**
 * Quién ha iniciado sesión. Se guarda en un «contexto» de React para que
 * cualquier pantalla pueda preguntarlo con useSesion() sin ir pasándolo de
 * una a otra.
 */
type Valor = {
  sesion: Session | null;
  /** true mientras se comprueba si había una sesión guardada en el móvil */
  cargando: boolean;
  entrar: (email: string, clave: string) => Promise<string | null>;
  entrarDemo: () => Promise<string | null>;
  salir: () => Promise<void>;
};

const Contexto = createContext<Valor | null>(null);

const WEB = (process.env.EXPO_PUBLIC_WEB_URL ?? '').replace(/\/+$/, '');
const SIN_CONFIGURAR = 'Falta configurar la app: copia .env.example como .env.local y rellénalo.';
const SIN_CONEXION = 'No se ha podido conectar. Comprueba tu conexión e inténtalo de nuevo.';

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    // Al arrancar: ¿había una sesión guardada?
    supabase.auth
      .getSession()
      .then(({ data }) => setSesion(data.session))
      .finally(() => setCargando(false));
    // Y a partir de ahí, enterarse de cada entrada, salida o renovación.
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva));
    return () => data.subscription.unsubscribe();
  }, []);

  /** Devuelve null si ha ido bien, o el mensaje de error para enseñar. */
  async function entrar(email: string, clave: string): Promise<string | null> {
    if (!supabaseConfigurado) return SIN_CONFIGURAR;
    if (!email.trim() || !clave) return 'Escribe tu email y tu contraseña.';
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: clave });
    if (!error) return null;
    if (error.code === 'email_not_confirmed') return 'Aún no has confirmado tu email. Abre el enlace que te enviamos al registrarte.';
    if (error.code === 'invalid_credentials') return 'Email o contraseña incorrectos.';
    return SIN_CONEXION;
  }

  /**
   * La cuenta de demostración no tiene contraseña: la web de Forja Gestión abre
   * la sesión y se la entrega a la app, que solo tiene que guardarla.
   */
  async function entrarDemo(): Promise<string | null> {
    if (!supabaseConfigurado || !WEB) return SIN_CONFIGURAR;
    try {
      const respuesta = await fetch(`${WEB}/api/demo/sesion`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cuenta: 'socio' }),
      });
      if (!respuesta.ok) return 'La demostración no está disponible ahora mismo.';
      const { access_token, refresh_token } = await respuesta.json();
      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      return error ? SIN_CONEXION : null;
    } catch {
      return SIN_CONEXION;
    }
  }

  async function salir() {
    // «local»: cierra la sesión solo en este móvil, no en los demás sitios
    // donde esté abierta la misma cuenta (la de demostración la usa más gente).
    await quitarRecordatorios();
    await supabase.auth.signOut({ scope: 'local' });
  }

  return <Contexto value={{ sesion, cargando, entrar, entrarDemo, salir }}>{children}</Contexto>;
}

export function useSesion(): Valor {
  const valor = use(Contexto);
  if (!valor) throw new Error('useSesion() solo funciona dentro de <ProveedorSesion>');
  return valor;
}
