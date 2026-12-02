import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso, Boton, Tarjeta, Texto } from '@/components/ui';
import { useSesion } from '@/lib/sesion';
import { ANCHO_MAXIMO, Color, Espacio, Fuente } from '@/lib/tema';

const HAY_DEMO = Boolean(process.env.EXPO_PUBLIC_WEB_URL);

export default function Entrar() {
  const { entrar, entrarDemo } = useSesion();
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<'clave' | 'demo' | null>(null);

  // No hace falta mandar a ninguna pantalla al terminar: en cuanto hay sesión,
  // el guardia de src/app/_layout.tsx cambia solo a la zona privada.
  async function intentar(modo: 'clave' | 'demo') {
    setError(null);
    setEnviando(modo);
    const fallo = modo === 'demo' ? await entrarDemo() : await entrar(email, clave);
    if (fallo) {
      setError(fallo);
      setEnviando(null);
    }
  }

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView style={{ flex: 1, width: '100%' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          <View style={estilos.columna}>
            <Text style={estilos.marca} accessibilityRole="header">
              FORJA<Text style={{ color: Color.forja }}>GYM</Text>
            </Text>
            <Texto tono="suave" style={{ textAlign: 'center', marginBottom: Espacio.l }}>
              Reserva tus clases desde el móvil.
            </Texto>

            <Tarjeta estilo={{ gap: Espacio.m }}>
              {error ? <Aviso ok={false}>{error}</Aviso> : null}
              <Campo etiqueta="Email">
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  style={estilos.caja}
                  placeholder="tu@email.com"
                  placeholderTextColor={Color.suave + '99'}
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  inputMode="email"
                  returnKeyType="next"
                  accessibilityLabel="Email"
                />
              </Campo>
              <Campo etiqueta="Contraseña">
                <TextInput
                  value={clave}
                  onChangeText={setClave}
                  style={estilos.caja}
                  secureTextEntry
                  autoComplete="current-password"
                  returnKeyType="go"
                  onSubmitEditing={() => intentar('clave')}
                  accessibilityLabel="Contraseña"
                />
              </Campo>
              <Boton texto="Entrar" alPulsar={() => intentar('clave')} cargando={enviando === 'clave'} desactivado={enviando !== null} />
            </Tarjeta>

            {HAY_DEMO ? (
              <Tarjeta estilo={estilos.demo}>
                <Texto negrita>¿Solo quieres probarla?</Texto>
                <Texto tono="suave" pequeno>
                  Entra con una cuenta de demostración, sin registrarte. Todos los datos son inventados.
                </Texto>
                <Boton texto="Probar la demo" variante="secundario" alPulsar={() => intentar('demo')} cargando={enviando === 'demo'} desactivado={enviando !== null} />
              </Tarjeta>
            ) : null}

            <Texto tono="suave" pequeno style={{ textAlign: 'center', marginTop: Espacio.l }}>
              Forja Gym es un gimnasio ficticio. Proyecto de demostración.
            </Texto>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Texto pequeno negrita>{etiqueta}</Texto>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Color.fondo },
  contenido: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: Espacio.m },
  columna: { width: '100%', maxWidth: Math.min(ANCHO_MAXIMO, 440) },
  marca: { color: Color.texto, fontFamily: Fuente.titulo, fontSize: 46, textAlign: 'center', letterSpacing: 1 },
  caja: { backgroundColor: Color.fondo, borderColor: Color.borde, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, color: Color.texto, fontSize: 16 },
  demo: { marginTop: Espacio.m, gap: Espacio.s, borderColor: Color.forja + '66', backgroundColor: Color.forja + '0d' },
});
