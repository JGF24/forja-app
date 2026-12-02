import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';

import { Aviso, Boton, Etiqueta, Pantalla, Texto } from '@/components/ui';
import { cancelarReserva, reservar, type Resultado, type Sesion } from '@/lib/datos';
import { claveDeDia, hora, nombreDeDia } from '@/lib/fechas';
import { activarRecordatorios, HAY_RECORDATORIOS, ponerAlDia, preferencia } from '@/lib/recordatorios';
import { Color, Espacio, Fuente } from '@/lib/tema';
import { useCarga } from '@/lib/use-carga';

/**
 * Una pantalla con una lista de clases agrupadas por día, cada una con su botón
 * de reservar o cancelar. La usan «Clases» (todas las de la semana) y
 * «Mis reservas» (solo las que tienes): cambia qué se pide y qué se enseña
 * cuando no hay nada.
 */
type Props = {
  titulo: string;
  sub: string;
  /** La función que trae las clases. Tiene que ser siempre la misma (ver useCarga). */
  cargar: () => Promise<Sesion[]>;
  vacio: ReactNode;
};

export function PantallaSesiones({ titulo, sub, cargar, vacio }: Props) {
  const { datos, error, cargando, refrescando, recargar } = useCarga(cargar);
  const [aviso, setAviso] = useState<Resultado | null>(null);
  const [enCurso, setEnCurso] = useState<number | null>(null);

  // El mensaje de «Plaza reservada» se quita solo a los cuatro segundos.
  // Los de error se quedan hasta la siguiente acción, para que dé tiempo a leerlos.
  useEffect(() => {
    if (!aviso?.ok) return;
    const reloj = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  async function cambiar(sesion: Sesion) {
    setEnCurso(sesion.id);
    setAviso(null);
    const resultado = await (sesion.reservada ? cancelarReserva(sesion.id) : reservar(sesion.id));
    // Pase lo que pase se vuelve a pedir la lista: si la clase se llenó
    // mientras mirabas, verás las plazas reales.
    await recargar();
    setEnCurso(null);
    if (!resultado.ok) return setAviso(resultado);

    // Los recordatorios siguen a las reservas. La primera vez que alguien
    // reserva se le pregunta si quiere que el móvil le avise (el sistema enseña
    // su propia ventana de permiso); después se respeta lo que eligió.
    if (HAY_RECORDATORIOS && !sesion.reservada && preferencia() === null) {
      const activos = await activarRecordatorios(true);
      return setAviso({ ok: true, mensaje: activos ? 'Plaza reservada. Te avisaremos una hora antes.' : resultado.mensaje });
    }
    setAviso(resultado);
    ponerAlDia();
  }

  // Una sección por día: [{ title: 'Hoy', data: [clases…] }, …]
  const secciones: { title: string; data: Sesion[] }[] = [];
  for (const sesion of datos ?? []) {
    const ultima = secciones.at(-1);
    if (ultima && claveDeDia(ultima.data[0].empieza) === claveDeDia(sesion.empieza)) ultima.data.push(sesion);
    else secciones.push({ title: nombreDeDia(sesion.empieza), data: [sesion] });
  }

  return (
    <Pantalla titulo={titulo} sub={sub}>
      {cargando ? (
        <View style={estilos.centro}>
          <ActivityIndicator color={Color.forja} size="large" />
        </View>
      ) : (
        <SectionList
          sections={secciones}
          keyExtractor={(sesion) => String(sesion.id)}
          contentContainerStyle={estilos.lista}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refrescando} onRefresh={() => recargar(true)} tintColor={Color.forja} colors={[Color.forja]} />}
          ListHeaderComponent={
            <View style={{ gap: Espacio.s }}>
              {aviso ? <Aviso ok={aviso.ok}>{aviso.mensaje}</Aviso> : null}
              {error ? <Aviso ok={false}>No se han podido cargar las clases. Desliza hacia abajo para reintentar.</Aviso> : null}
            </View>
          }
          ListEmptyComponent={error ? undefined : <View style={estilos.vacio}>{vacio}</View>}
          renderSectionHeader={({ section }) => <Text style={estilos.dia}>{section.title}</Text>}
          renderItem={({ item }) => <TarjetaSesion sesion={item} ocupada={enCurso === item.id} bloqueada={enCurso !== null} alPulsar={() => cambiar(item)} />}
          ItemSeparatorComponent={() => <View style={{ height: Espacio.s }} />}
        />
      )}
    </Pantalla>
  );
}

function TarjetaSesion({ sesion, ocupada, bloqueada, alPulsar }: { sesion: Sesion; ocupada: boolean; bloqueada: boolean; alPulsar: () => void }) {
  const libres = Math.max(0, sesion.aforo - sesion.ocupadas);
  const completa = libres === 0 && !sesion.reservada;

  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.fila}>
        <Text style={estilos.hora}>{hora(sesion.empieza)}</Text>
        <View style={{ flex: 1 }}>
          <View style={estilos.nombre}>
            <Texto negrita style={{ fontSize: 17 }}>{sesion.clase}</Texto>
            {sesion.reservada ? <Etiqueta>Tienes plaza</Etiqueta> : null}
          </View>
          <Texto tono="suave" pequeno>
            {sesion.duracion_min} min{sesion.entrenador ? ` · con ${sesion.entrenador}` : ''}
          </Texto>
          <Texto pequeno tono={libres === 0 ? 'mal' : libres <= 2 ? 'aviso' : 'suave'} negrita={libres <= 2}>
            {libres === 0 ? 'Completa' : libres === 1 ? `Queda 1 plaza de ${sesion.aforo}` : `Quedan ${libres} plazas de ${sesion.aforo}`}
          </Texto>
        </View>
      </View>
      {completa ? null : (
        <Boton
          texto={sesion.reservada ? 'Cancelar reserva' : 'Reservar'}
          variante={sesion.reservada ? 'secundario' : 'principal'}
          cargando={ocupada}
          desactivado={bloqueada && !ocupada}
          alPulsar={alPulsar}
          estilo={{ marginTop: Espacio.m }}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lista: { paddingHorizontal: Espacio.m, paddingBottom: Espacio.xl },
  vacio: { paddingTop: Espacio.xl, alignItems: 'center', gap: Espacio.m },
  dia: { color: Color.texto, fontFamily: Fuente.titulo, fontSize: 20, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: Espacio.l, marginBottom: Espacio.s },
  tarjeta: { backgroundColor: Color.panel, borderColor: Color.borde, borderWidth: 1, borderRadius: 16, padding: Espacio.m },
  fila: { flexDirection: 'row', gap: Espacio.m },
  hora: { color: Color.forja, fontFamily: Fuente.titulo, fontSize: 26, lineHeight: 30, minWidth: 68 },
  nombre: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Espacio.s },
});
