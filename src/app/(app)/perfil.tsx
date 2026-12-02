import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { Aviso, Boton, Etiqueta, Pantalla, Tarjeta, Texto, Titulo } from '@/components/ui';
import { obtenerPerfil } from '@/lib/datos';
import { euros, fecha } from '@/lib/fechas';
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

            <Tarjeta estilo={{ gap: 2 }}>
              <Texto pequeno tono="suave" negrita style={estilos.rotulo}>TU PLAN</Texto>
              <Titulo tamano={30}>{perfil.plan?.nombre ?? 'Sin plan'}</Titulo>
              {perfil.plan ? (
                <>
                  <Texto tono="forja">{euros(Number(perfil.plan.precio_mensual))} al mes</Texto>
                  <Texto pequeno tono={perfil.plan.incluye_clases ? 'bien' : 'suave'} style={{ marginTop: 6 }}>
                    {perfil.plan.incluye_clases ? 'Incluye clases colectivas' : 'No incluye clases colectivas'}
                  </Texto>
                </>
              ) : (
                <Texto tono="suave">Pasa por recepción para elegir uno.</Texto>
              )}
            </Tarjeta>

            <Tarjeta estilo={{ gap: Espacio.s }}>
              <Dato nombre="Estado">
                <Etiqueta tono={perfil.estado === 'activo' ? 'bien' : 'aviso'}>{ESTADO[perfil.estado]}</Etiqueta>
              </Dato>
              <Dato nombre="Socio desde">
                <Texto>{fecha(perfil.fecha_alta)}</Texto>
              </Dato>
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
  rotulo: { letterSpacing: 1 },
  dato: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
