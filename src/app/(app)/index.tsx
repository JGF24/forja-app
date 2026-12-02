import { PantallaSesiones } from '@/components/lista-sesiones';
import { Texto } from '@/components/ui';
import { listarSesiones } from '@/lib/datos';

const cargarSemana = () => listarSesiones(7);

export default function Clases() {
  return (
    <PantallaSesiones
      titulo="Clases"
      sub="Las clases de los próximos 7 días."
      cargar={cargarSemana}
      vacio={<Texto tono="suave">No hay clases programadas esta semana.</Texto>}
    />
  );
}
