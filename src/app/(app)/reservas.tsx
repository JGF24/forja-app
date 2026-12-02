import { router } from 'expo-router';

import { PantallaSesiones } from '@/components/lista-sesiones';
import { Boton, Texto } from '@/components/ui';
import { misReservas } from '@/lib/datos';

export default function Reservas() {
  return (
    <PantallaSesiones
      titulo="Mis reservas"
      sub="Puedes cancelar hasta que empiece la clase."
      cargar={misReservas}
      vacio={
        <>
          <Texto tono="suave">Todavía no tienes ninguna clase reservada.</Texto>
          <Boton texto="Ver las clases" alPulsar={() => router.navigate('/')} />
        </>
      }
    />
  );
}
