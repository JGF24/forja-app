import { router, Tabs, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { alTocarUnAviso, ponerAlDia } from '@/lib/recordatorios';
import { Color } from '@/lib/tema';

type Icono = React.ComponentProps<typeof SymbolView>['name'];

// Cada sistema tiene sus propios iconos: se dice cuál usar en iPhone y cuál en Android y web.
const ICONOS = {
  clases: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  reservas: { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  plan: { ios: 'creditcard', android: 'credit_card', web: 'credit_card' },
  perfil: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
} satisfies Record<string, Icono>;

const icono = (nombre: Icono) =>
  function IconoDePestana({ color, size }: { color: ColorValue; size: number }) {
    return <SymbolView name={nombre} tintColor={color} size={Math.min(size, 26)} />;
  };

/** La zona privada: tres pestañas abajo, como en cualquier app de móvil. */
export default function Pestanas() {
  // Lo que ocupa por abajo la barra de gestos del móvil: la barra de pestañas se sube esa altura.
  const { bottom } = useSafeAreaInsets();

  // Al entrar en la zona privada: se repasan los recordatorios (por si se reservó
  // algo desde la web) y se escucha por si la persona toca uno.
  useEffect(() => {
    ponerAlDia();
    return alTocarUnAviso((ruta) => router.navigate(ruta as Href));
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Color.forja,
        tabBarInactiveTintColor: Color.suave,
        tabBarStyle: { backgroundColor: Color.panel, borderTopColor: Color.borde, height: 72 + bottom, paddingTop: 8, paddingBottom: 10 + bottom },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 16, fontWeight: '600', marginTop: 2 },
        tabBarIconStyle: { width: 28, height: 28 },
        sceneStyle: { backgroundColor: Color.fondo },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Clases', tabBarIcon: icono(ICONOS.clases) }} />
      <Tabs.Screen name="reservas" options={{ title: 'Mis reservas', tabBarIcon: icono(ICONOS.reservas) }} />
      <Tabs.Screen name="plan" options={{ title: 'Mi plan', tabBarIcon: icono(ICONOS.plan) }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icono(ICONOS.perfil) }} />
    </Tabs>
  );
}
