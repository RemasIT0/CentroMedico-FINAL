/* =====================================================================
   SESIÓN DEL USUARIO
   ---------------------------------------------------------------------
   Guarda quién está usando el panel y lo comparte con todas las pantallas.
     const { usuario, ingresar, salir } = useSesion();

   usuario = { id, usuario, correo, rol, nombre, medico_id }  (o null si no ingresó)
     rol: 'admin' | 'medico' | 'secretaria'
     medico_id: si tiene agenda propia (médicos, o un admin que también atiende)

   IMPORTANTE: ocultar un botón acá es solo comodidad visual. Quien
   realmente decide qué puede hacer cada rol es el servidor.
   ===================================================================== */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { api, cuandoVenzaLaSesion } from '../servicios/api';
import type { Usuario } from '../tipos';

type Sesion = {
  usuario: Usuario | null;
  cargando: boolean;
  ingresar: (nombreUsuario: string, clave: string) => Promise<void>;
  salir: () => Promise<void>;
};

const ContextoSesion = createContext<Sesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir el panel: ¿ya había una sesión abierta?
  useEffect(() => {
    api.get<Usuario>('/sesion/yo')
      .then(setUsuario)
      .catch(() => setUsuario(null))
      .finally(() => setCargando(false));
    cuandoVenzaLaSesion(() => setUsuario(null));
  }, []);

  const ingresar = useCallback(async (nombreUsuario: string, clave: string) => {
    setUsuario(await api.post<Usuario>('/sesion/ingresar', { usuario: nombreUsuario.trim(), clave }));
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

export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion);
  if (!sesion) throw new Error('useSesion se usa dentro de <ProveedorSesion>');
  return sesion;
}

// Las pantallas del panel solo se muestran con sesión abierta: ahí el usuario siempre existe
export function useUsuario(): Usuario {
  const { usuario } = useSesion();
  if (!usuario) throw new Error('No hay sesión abierta');
  return usuario;
}

// Ayudas para decidir qué mostrar según el rol
type QuizasUsuario = Usuario | null | undefined;
export const esAdmin = (usuario: QuizasUsuario) => usuario?.rol === 'admin';
export const esRecepcion = (usuario: QuizasUsuario) => usuario?.rol === 'admin' || usuario?.rol === 'secretaria';
export const tieneAgenda = (usuario: QuizasUsuario) => Boolean(usuario?.medico_id);
