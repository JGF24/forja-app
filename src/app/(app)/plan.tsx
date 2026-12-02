import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Aviso, Boton, Etiqueta, Pantalla, Tarjeta, Texto, Titulo } from '@/components/ui';
import { listarPagos, listarPlanes, obtenerPerfil, obtenerSuscripcion, suscripcionEnMarcha, type Pago, type Resultado, type Suscripcion } from '@/lib/datos';
import { euros, fecha } from '@/lib/fechas';
import { gestionarSuscripcion, mensajeDeAviso, pagarPlan, sincronizar } from '@/lib/pagos';
import { useSesion } from '@/lib/sesion';
import { Color, Espacio } from '@/lib/tema';
import { useCarga } from '@/lib/use-carga';

/** Mi plan: la suscripción, los planes para suscribirse y los pagos hechos. */
export default function Plan() {
  const { sesion } = useSesion();
  const id = sesion?.user.id ?? '';
  const cargar = useCallback(
    async () => {
      const [perfil, planes, suscripcion, pagos] = await Promise.all([obtenerPerfil(id), listarPlanes(), obtenerSuscripcion(id), listarPagos(id)]);
      return { perfil, planes, suscripcion, pagos };
    },
    [id],
  );
  const { datos, error, cargando, refrescando, recargar } = useCarga(cargar);
  const [aviso, setAviso] = useState<Resultado | null>(null);
  /** Qué botón está trabajando: el id de un plan, 'portal', o null. */
  const [enCurso, setEnCurso] = useState<number | 'portal' | null>(null);

  // Cuando se vuelve de Stripe por la dirección (/plan?aviso=pagado), como pasa
  // en la versión web: se pone al día la suscripción y se enseña el mensaje.
  const { aviso: avisoDeVuelta } = useLocalSearchParams<{ aviso?: string }>();
  useEffect(() => {
    const mensaje = mensajeDeAviso(avisoDeVuelta);
    if (!mensaje) return;
    router.setParams({ aviso: undefined });
    sincronizar().then(() => recargar()).then(() => setAviso(mensaje));
  }, [avisoDeVuelta, recargar]);

  /** Abre Stripe, espera a que la persona vuelva y recarga la pantalla. */
  async function irAStripe(cual: number | 'portal') {
    setAviso(null);
    setEnCurso(cual);
    const resultado = await (cual === 'portal' ? gestionarSuscripcion() : pagarPlan(cual));
    await recargar();
    if (resultado) setAviso(resultado);
    setEnCurso(null);
  }

  const { perfil, planes = [], suscripcion = null, pagos = [] } = datos ?? {};
  const enMarcha = suscripcionEnMarcha(suscripcion);

  return (
    <Pantalla titulo="Mi plan" sub="Tu suscripción al gimnasio y tus pagos.">
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={() => recargar(true)} tintColor={Color.forja} colors={[Color.forja]} />}>
        {aviso ? <Aviso ok={aviso.ok}>{aviso.mensaje}</Aviso> : null}

        {cargando ? (
          <ActivityIndicator color={Color.forja} size="large" style={{ marginTop: Espacio.xl }} />
        ) : error || !perfil ? (
          <Aviso ok={false}>No se ha podido cargar tu plan. Desliza hacia abajo para reintentar.</Aviso>
        ) : (
          <>
            {perfil.demo ? (
              <Tarjeta estilo={estilos.nota}>
                <Texto pequeno tono="suave">
                  <Texto pequeno negrita>Modo de prueba:</Texto> no se cobra dinero real. Para pagar usa la tarjeta{' '}
                  <Texto pequeno negrita>4242 4242 4242 4242</Texto>, con cualquier fecha futura y cualquier CVC.
                  {suscripcion ? null : ' Cuando te suscribas, aparecerá el botón para cambiar de plan o cancelar.'}
                </Texto>
              </Tarjeta>
            ) : null}

            <Tarjeta estilo={{ gap: 2 }}>
              <Texto pequeno tono="suave" negrita style={estilos.rotulo}>TU PLAN</Texto>
              <Titulo tamano={30}>{perfil.plan?.nombre ?? 'Sin plan'}</Titulo>
              {perfil.plan ? <Texto tono="forja">{euros(Number(perfil.plan.precio_mensual))} al mes</Texto> : null}
              <View style={{ marginTop: Espacio.s }}>
                {perfil.plan && !suscripcion ? (
                  <Texto pequeno tono="suave">Este plan te lo activaron en recepción. Si te suscribes aquí, el pago será automático cada mes.</Texto>
                ) : (
                  <EstadoDeSuscripcion suscripcion={suscripcion} />
                )}
              </View>
              {suscripcion ? (
                <>
                  <Boton
                    texto="Gestionar suscripción"
                    variante="secundario"
                    alPulsar={() => irAStripe('portal')}
                    cargando={enCurso === 'portal'}
                    desactivado={enCurso !== null}
                    estilo={{ marginTop: Espacio.m }}
                  />
                  <Texto pequeno tono="suave" style={{ marginTop: Espacio.s }}>
                    {enMarcha && suscripcion.cancela_al_final
                      ? 'Ya está cancelada. Si cambias de idea, desde ahí puedes reactivarla.'
                      : 'Desde ahí puedes cambiar de plan o de tarjeta, y cancelar.'}
                  </Texto>
                </>
              ) : null}
            </Tarjeta>

            {enMarcha ? null : (
              <View style={{ gap: Espacio.s }}>
                <Text style={estilos.seccion}>Elige tu plan</Text>
                {planes.map((plan) => (
                  <Tarjeta key={plan.id} estilo={{ gap: 2 }}>
                    <View style={estilos.fila}>
                      <Titulo tamano={24}>{plan.nombre}</Titulo>
                      <Texto negrita tono="forja" style={{ fontSize: 20 }}>
                        {euros(plan.precio_mensual)}
                        <Texto tono="suave" pequeno> /mes</Texto>
                      </Texto>
                    </View>
                    <Texto pequeno tono="suave">{plan.descripcion}</Texto>
                    <Texto pequeno tono={plan.incluye_clases ? 'bien' : 'suave'}>
                      {plan.incluye_clases ? 'Incluye clases colectivas' : 'No incluye clases colectivas'}
                    </Texto>
                    {plan.se_puede_pagar ? (
                      <Boton
                        texto="Suscribirme"
                        variante={plan.nombre === 'Premium' ? 'principal' : 'secundario'}
                        alPulsar={() => irAStripe(plan.id)}
                        cargando={enCurso === plan.id}
                        desactivado={enCurso !== null}
                        estilo={{ marginTop: Espacio.m }}
                      />
                    ) : (
                      <Texto pequeno tono="suave" negrita style={{ marginTop: Espacio.m }}>Solo en recepción</Texto>
                    )}
                  </Tarjeta>
                ))}
                <Texto pequeno tono="suave">El pago se hace en una página segura de Stripe. La app nunca ve los datos de tu tarjeta.</Texto>
              </View>
            )}

            <View style={{ gap: Espacio.s }}>
              <Text style={estilos.seccion}>Historial de pagos</Text>
              <Tarjeta estilo={{ gap: Espacio.m }}>
                {pagos.length === 0 ? <Texto tono="suave">Todavía no hay ningún pago.</Texto> : pagos.map((pago) => <FilaDePago key={pago.id} pago={pago} />)}
              </Tarjeta>
            </View>
          </>
        )}
      </ScrollView>
    </Pantalla>
  );
}

/** La frase que explica en qué punto está la suscripción. */
function EstadoDeSuscripcion({ suscripcion }: { suscripcion: Suscripcion | null }) {
  if (!suscripcion) return <Texto pequeno tono="suave">Sin suscripción</Texto>;
  const hasta = suscripcion.periodo_fin ? fecha(suscripcion.periodo_fin) : '';
  if (suscripcion.estado === 'past_due') return <Texto pequeno negrita tono="aviso">El último pago ha fallado. Revisa tu tarjeta para no perder el plan.</Texto>;
  if (suscripcionEnMarcha(suscripcion)) {
    return suscripcion.cancela_al_final ? (
      <Texto pequeno negrita tono="aviso">Cancelada. No se te volverá a cobrar y conservas el plan hasta el {hasta}.</Texto>
    ) : (
      <Texto pequeno tono="bien">Activa. Se renueva el {hasta}.</Texto>
    );
  }
  if (suscripcion.estado === 'incomplete') return <Texto pequeno tono="aviso">El primer pago está a medias. Termínalo o vuelve a suscribirte.</Texto>;
  return <Texto pequeno tono="suave">Terminada. Puedes volver a suscribirte cuando quieras.</Texto>;
}

const ESTADO_DE_PAGO: Record<string, { texto: string; tono: 'bien' | 'aviso' | 'suave' }> = {
  paid: { texto: 'Pagado', tono: 'bien' },
  open: { texto: 'Pendiente', tono: 'aviso' },
  uncollectible: { texto: 'No cobrado', tono: 'aviso' },
  void: { texto: 'Anulado', tono: 'suave' },
};

function FilaDePago({ pago }: { pago: Pago }) {
  const estado = ESTADO_DE_PAGO[pago.estado] ?? { texto: pago.estado, tono: 'suave' as const };
  return (
    <View style={estilos.fila}>
      <View>
        <Texto negrita>{euros(pago.importe)}</Texto>
        <Texto pequeno tono="suave">{fecha(pago.fecha)}</Texto>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta>
        {pago.url_factura ? (
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(pago.url_factura!)} hitSlop={8}>
            <Texto pequeno negrita tono="forja">Ver factura</Texto>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: Espacio.m, gap: Espacio.m, paddingBottom: Espacio.xl },
  nota: { borderColor: Color.borde, backgroundColor: Color.panel2 },
  rotulo: { letterSpacing: 1 },
  seccion: { color: Color.texto, fontFamily: 'Oswald_700Bold', fontSize: 20, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: Espacio.s },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Espacio.m },
});
