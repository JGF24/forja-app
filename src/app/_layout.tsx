import { Oswald_700Bold, useFonts } from '@expo-google-fonts/oswald';
import { DarkTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { Color } from '@/lib/tema';

// La pantalla de bienvenida (el logo al abrir la app) se queda puesta hasta que
// se sepa si hay sesión y haya cargado la tipografía. Así no parpadea el login.
SplashScreen.preventAutoHideAsync();

const TEMA = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: Color.fondo, card: Color.panel, border: Color.borde, primary: Color.forja, text: Color.texto },
};

export default function Raiz() {
  return (
    <ThemeProvider value={TEMA}>
      <ProveedorSesion>
        <StatusBar style="light" />
        <Navegacion />
      </ProveedorSesion>
    </ThemeProvider>
  );
}

/**
 * Las dos zonas de la app. Cada una tiene un «guardia»: con sesión solo existe
 * la zona privada, y sin sesión solo existe la pantalla de entrar. Al entrar o
 * salir, Expo Router cambia de una a otra él solo.
 *
 * Ojo: esto solo decide qué pantallas se enseñan. Los datos los protege la
 * base de datos, que comprueba la sesión en cada consulta.
 */
function Navegacion() {
  const { sesion, cargando } = useSesion();
  const [fuentes, errorFuentes] = useFonts({ Oswald_700Bold });
  const lista = !cargando && (fuentes || errorFuentes !== null);

  useEffect(() => {
    if (lista) SplashScreen.hide();
  }, [lista]);

  if (!lista) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Color.fondo } }}>
      <Stack.Protected guard={sesion !== null}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={sesion === null}>
        <Stack.Screen name="entrar" />
      </Stack.Protected>
    </Stack>
  );
}
