// Hook para traer datos del servidor: const { datos, cargando, recargar } = useDatos('/turnos')
// Con cadaSegundos vuelve a pedir solo (así recepción y consultorio se ven al día)
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, mensajeDe } from '../servicios/api';

type Respuesta<T> = { ruta: string | null; datos: T | null; error: string };

// Trae datos de una ruta y avisa si está cargando o hubo error
export function useDatos<T = any>(ruta: string | null, { cadaSegundos = 0 } = {}) {
  // se guarda la ruta para no mostrar datos viejos al cambiar de día o médico
  const [respuesta, setRespuesta] = useState<Respuesta<T>>({ ruta: null, datos: null, error: '' });
  const rutaActual = useRef(ruta);
  rutaActual.current = ruta;

  const recargar = useCallback(async () => {
    if (!ruta) return;
    try {
      const datos = await api.get<T>(ruta);
      if (rutaActual.current === ruta) setRespuesta({ ruta, datos, error: '' });
    } catch (e) {
      if (rutaActual.current === ruta) setRespuesta((antes) => ({ ruta, datos: antes.ruta === ruta ? antes.datos : null, error: mensajeDe(e) }));
    }
  }, [ruta]);

  useEffect(() => {
    recargar();
    if (!cadaSegundos || !ruta) return undefined;
    const intervalo = setInterval(recargar, cadaSegundos * 1000);
    return () => clearInterval(intervalo);
  }, [ruta, cadaSegundos, recargar]);

  const alDia = respuesta.ruta === ruta;
  return {
    datos: alDia ? respuesta.datos : null,
    error: alDia ? respuesta.error : '',
    cargando: Boolean(ruta) && !alDia,
    recargar,
  };
}
