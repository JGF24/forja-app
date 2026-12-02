// La sesión se guarda en el móvil para no tener que entrar cada vez que se abre
// la app. Esta línea prepara ese almacén en iOS y Android (en la web ya existe).
import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const URL_SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const CLAVE_PUBLICA = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** Falso si falta el archivo .env.local: la app lo avisa en vez de fallar. */
export const supabaseConfigurado = Boolean(URL_SUPABASE && CLAVE_PUBLICA);

/**
 * La conexión con la base de datos. Usa la clave pública: lo que cada persona
 * puede ver o cambiar no lo decide la app, lo decide la base de datos según
 * quién haya iniciado sesión (las mismas reglas que protegen la web).
 */
export const supabase = createClient(URL_SUPABASE || 'https://sin-configurar.invalid', CLAVE_PUBLICA || 'sin-clave', {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// La sesión caduca cada hora y se renueva sola, pero solo hace falta mientras
// la app está en pantalla: en segundo plano se para, y al volver se reanuda.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
