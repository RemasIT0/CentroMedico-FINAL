/* Carga datos del servidor para una pantalla.

     const { datos, error, cargando, recargar } = useDatos('/turnos?fecha=2026-12-10');

   - Si la ruta es null, no pide nada (útil cuando falta elegir algo).
   - cadaSegundos: vuelve a pedir solo cada tantos segundos, para que la
     recepción y el consultorio vean los cambios del otro sin recargar. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../servicios/api';

export function useDatos(ruta, { cadaSegundos = 0 } = {}) {
  // "respuesta" recuerda para qué ruta son los datos: si la pantalla cambia de
  // ruta (otro médico, otro día), mientras llega lo nuevo se informa "cargando"
  // en vez de mostrar los datos de la ruta anterior (o ninguno).
  const [respuesta, setRespuesta] = useState({ ruta: null, datos: null, error: '' });
  const rutaActual = useRef(ruta);
  rutaActual.current = ruta;

  const recargar = useCallback(async () => {
    if (!ruta) return;
    try {
      const datos = await api.get(ruta);
      if (rutaActual.current === ruta) setRespuesta({ ruta, datos, error: '' });
    } catch (e) {
      if (rutaActual.current === ruta) setRespuesta((antes) => ({ ruta, datos: antes.ruta === ruta ? antes.datos : null, error: e.message }));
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
