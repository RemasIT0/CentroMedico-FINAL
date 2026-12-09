/* =====================================================================
   SESIÓN DEL USUARIO
   ---------------------------------------------------------------------
   Guarda quién está usando el panel y lo comparte con todas las pantallas.
     const { usuario, ingresar, salir } = useSesion();

   usuario = { id, correo, rol, nombre, medico_id }  (o null si no ingresó)
     rol: 'admin' | 'medico' | 'secretaria'
     medico_id: si tiene agenda propia (médicos, o un admin que también atiende)

   IMPORTANTE: ocultar un botón acá es solo comodidad visual. Quien
   realmente decide qué puede hacer cada rol es el servidor.
   ===================================================================== */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, cuandoVenzaLaSesion } from '../servicios/api';

const ContextoSesion = createContext(null);

export function ProveedorSesion({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir el panel: ¿ya había una sesión abierta?
  useEffect(() => {
    api.get('/sesion/yo')
      .then(setUsuario)
      .catch(() => setUsuario(null))
      .finally(() => setCargando(false));
    cuandoVenzaLaSesion(() => setUsuario(null));
  }, []);

  const ingresar = useCallback(async (correo, clave) => {
    setUsuario(await api.post('/sesion/ingresar', { correo, clave }));
  }, []);

  const salir = useCallback(async () => {
    await api.post('/sesion/salir').catch(() => {});
    setUsuario(null);
  }, []);

  return (
    <ContextoSesion.Provider value={{ usuario, cargando, ingresar, salir }}>
      {children}
    </ContextoSesion.Provider>
  );
}

export const useSesion = () => useContext(ContextoSesion);

// Ayudas para decidir qué mostrar según el rol
export const esAdmin = (usuario) => usuario?.rol === 'admin';
export const esRecepcion = (usuario) => usuario?.rol === 'admin' || usuario?.rol === 'secretaria';
export const tieneAgenda = (usuario) => Boolean(usuario?.medico_id);
