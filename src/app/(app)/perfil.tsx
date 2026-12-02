import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Aviso, Boton, Etiqueta, Pantalla, Tarjeta, Texto } from '@/components/ui';
import { obtenerPerfil } from '@/lib/datos';
import { fecha } from '@/lib/fechas';
import { activarRecordatorios, avisoDePrueba, HAY_RECORDATORIOS, preferencia } from '@/lib/recordatorios';
import { useSesion } from '@/lib/sesion';
import { Color, Espacio } from '@/lib/tema';
import { useCarga } from '@/lib/use-carga';

const ESTADO = { activo: 'Activo', pausado: 'En pausa', baja: 'De baja' } as const;

export default function PerfilDeSocio() {
  const { sesion, salir } = useSesion();
  const id = sesion?.user.id ?? '';
  const cargar = useCallback(() => obtenerPerfil(id), [id]);
  const { datos: perfil, cargando, error } = useCarga(cargar);
  const [saliendo, setSaliendo] = useState(false);
  const [recordatorios, setRecordatorios] = useState(() => preferencia() === 'si');
  const [permisoDenegado, setPermisoDenegado] = useState(false);

  async function cambiarRecordatorios(activar: boolean) {
    setRecordatorios(activar); // se mueve al momento; si no hay permiso, vuelve atrás
    const activos = await activarRecordatorios(activar);
    setRecordatorios(activos);
    setPermisoDenegado(activar && !activos);
  }

  async function cerrar() {
    setSaliendo(true);
    await salir();
  }

  return (
    <Pantalla titulo="Perfil">
      <ScrollView contentContainerStyle={estilos.contenido}>
        {cargando ? (
          <ActivityIndicator color={Color.forja} size="large" style={{ marginTop: Espacio.xl }} />
        ) : error || !perfil ? (
          <Aviso ok={false}>No se han podido cargar tus datos. Inténtalo de nuevo en un momento.</Aviso>
        ) : (
          <>
            {perfil.demo ? (
              <Tarjeta estilo={estilos.demo}>
                <Texto pequeno tono="suave">
                  <Texto pequeno negrita>Cuenta de demostración.</Texto> Los datos son inventados y cada noche se deja todo como al principio. Prueba lo
                  que quieras.
                </Texto>
              </Tarjeta>
            ) : null}

            <Tarjeta>
              <Texto negrita style={{ fontSize: 20 }}>{perfil.nombre || 'Sin nombre'}</Texto>
              <Texto tono="suave">{perfil.email}</Texto>
            </Tarjeta>

            <Tarjeta estilo={{ gap: Espacio.s }}>
              <Dato nombre="Estado">
                <Etiqueta tono={perfil.estado === 'activo' ? 'bien' : 'aviso'}>{ESTADO[perfil.estado]}</Etiqueta>
              </Dato>
              <Dato nombre="Plan">
                <Texto>{perfil.plan?.nombre ?? 'Sin plan'}</Texto>
              </Dato>
              <Dato nombre="Socio desde">
                <Texto>{fecha(perfil.fecha_alta)}</Texto>
              </Dato>
            </Tarjeta>

            <Tarjeta estilo={{ gap: Espacio.s }}>
              <View style={estilos.dato}>
                <View style={{ flex: 1 }}>
                  <Texto negrita>Recordatorios</Texto>
                  <Texto pequeno tono="suave">
                    {HAY_RECORDATORIOS ? 'Un aviso en el móvil una hora antes de cada clase reservada.' : 'Los avisos antes de cada clase solo funcionan en la app del móvil.'}
                  </Texto>
                </View>
                {HAY_RECORDATORIOS ? (
                  <Switch
                    value={recordatorios}
                    onValueChange={cambiarRecordatorios}
                    trackColor={{ false: Color.borde, true: Color.forja }}
                    thumbColor={Color.texto}
                    accessibilityLabel="Recordatorios de clases"
                  />
                ) : null}
              </View>
              {recordatorios ? <Boton texto="Enviar un aviso de prueba" variante="secundario" alPulsar={avisoDePrueba} /> : null}
              {recordatorios ? <Texto pequeno tono="suave">Llega a los cinco segundos. Si la app está abierta, sale arriba.</Texto> : null}
              {permisoDenegado ? (
                <Texto pequeno tono="aviso">El móvil no deja enseñar avisos de esta app. Actívalos en los ajustes del teléfono y vuelve a probar.</Texto>
              ) : null}
            </Tarjeta>
          </>
        )}

        <Boton texto="Cerrar sesión" variante="secundario" alPulsar={cerrar} cargando={saliendo} estilo={{ marginTop: Espacio.s }} />
      </ScrollView>
    </Pantalla>
  );
}

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <View style={estilos.dato}>
      <Texto tono="suave">{nombre}</Texto>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: Espacio.m, gap: Espacio.m, paddingBottom: Espacio.xl },
  demo: { borderColor: Color.forja + '66', backgroundColor: Color.forja + '0d' },
  dato: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Espacio.m },
});
