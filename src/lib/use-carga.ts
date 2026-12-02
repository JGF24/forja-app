import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Pide unos datos y lleva la cuenta de en qué punto está: cargando, con error o
 * con los datos. Los vuelve a pedir cada vez que la pantalla pasa a primer
 * plano, así lo que reserves en una pestaña se ve al cambiar a la otra.
 *
 * «cargar» tiene que ser siempre la misma función (definida fuera del
 * componente o con useCallback); si no, se pediría una y otra vez.
 */
export function useCarga<T>(cargar: () => Promise<T>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);

  const recargar = useCallback(
    async (aMano = false) => {
      if (aMano) setRefrescando(true);
      try {
        setDatos(await cargar());
        setError(false);
      } catch {
        setError(true);
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [cargar],
  );

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar]),
  );

  return { datos, error, cargando, refrescando, recargar };
}
