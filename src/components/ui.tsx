import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ANCHO_MAXIMO, Color, Espacio, Fuente } from '@/lib/tema';

/** Las piezas que se repiten en todas las pantallas: textos, botones, tarjetas y avisos. */

type Tono = 'texto' | 'suave' | 'forja' | 'bien' | 'aviso' | 'mal';

export function Texto({ tono = 'texto', negrita, pequeno, style, ...resto }: TextProps & { tono?: Tono; negrita?: boolean; pequeno?: boolean }) {
  return (
    <Text
      style={[{ color: Color[tono], fontSize: pequeno ? 14 : 16, lineHeight: pequeno ? 20 : 23, fontWeight: negrita ? '700' : '400' }, style]}
      {...resto}
    />
  );
}

export function Titulo({ children, tamano = 34 }: { children: ReactNode; tamano?: number }) {
  return <Text style={{ color: Color.texto, fontFamily: Fuente.titulo, fontSize: tamano, lineHeight: tamano * 1.1, textTransform: 'uppercase', letterSpacing: 0.5 }}>{children}</Text>;
}

/** El marco de cada pantalla: respeta la muesca del móvil y pone el título arriba. */
export function Pantalla({ titulo, sub, children }: { titulo: string; sub?: string; children: ReactNode }) {
  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.columna}>
        <View style={estilos.cabecera}>
          <Titulo>{titulo}</Titulo>
          {sub ? <Texto tono="suave" style={{ marginTop: 4 }}>{sub}</Texto> : null}
        </View>
        {children}
      </View>
    </SafeAreaView>
  );
}

type PropsBoton = {
  texto: string;
  alPulsar: () => void;
  variante?: 'principal' | 'secundario';
  cargando?: boolean;
  desactivado?: boolean;
  estilo?: StyleProp<ViewStyle>;
};

export function Boton({ texto, alPulsar, variante = 'principal', cargando, desactivado, estilo }: PropsBoton) {
  const principal = variante === 'principal';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desactivado || cargando, busy: cargando }}
      disabled={desactivado || cargando}
      onPress={alPulsar}
      style={({ pressed }) => [
        estilos.boton,
        principal ? { backgroundColor: pressed ? Color.forjaOscuro : Color.forja } : { borderWidth: 1, borderColor: pressed ? Color.forja : Color.borde },
        (desactivado || cargando) && { opacity: 0.6 },
        estilo,
      ]}>
      {cargando ? <ActivityIndicator color={principal ? '#fff' : Color.texto} /> : <Text style={[estilos.textoBoton, { color: principal ? '#fff' : Color.texto }]}>{texto}</Text>}
    </Pressable>
  );
}

export function Tarjeta({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  return <View style={[estilos.tarjeta, estilo]}>{children}</View>;
}

/** Mensaje de resultado: verde si ha ido bien, rojo si no. */
export function Aviso({ ok, children }: { ok: boolean; children: ReactNode }) {
  const color = ok ? Color.bien : Color.mal;
  return (
    <View accessibilityRole="alert" style={[estilos.aviso, { borderColor: color + '66', backgroundColor: color + '1a' }]}>
      <Texto pequeno style={{ color }}>{children}</Texto>
    </View>
  );
}

export function Etiqueta({ children, tono = 'bien' }: { children: ReactNode; tono?: 'bien' | 'aviso' | 'suave' }) {
  return (
    <View style={[estilos.etiqueta, { backgroundColor: Color[tono] + '26' }]}>
      <Text style={{ color: Color[tono], fontSize: 12, fontWeight: '700' }}>{children}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Color.fondo, alignItems: 'center' },
  columna: { flex: 1, width: '100%', maxWidth: ANCHO_MAXIMO },
  cabecera: { paddingHorizontal: Espacio.m, paddingTop: Espacio.m, paddingBottom: Espacio.s },
  boton: { minHeight: 48, paddingHorizontal: Espacio.l, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  textoBoton: { fontSize: 16, fontWeight: '700' },
  tarjeta: { backgroundColor: Color.panel, borderColor: Color.borde, borderWidth: 1, borderRadius: 16, padding: Espacio.m },
  aviso: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Espacio.m, paddingVertical: 12 },
  etiqueta: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
