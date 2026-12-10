// Sesión: quién está usando el panel, compartido con todas las pantallas.
// Ocultar botones acá es solo visual, los permisos de verdad los controla el servidor.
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

// Guarda la sesión y la reparte a las pantallas
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  // al abrir, se fija si ya había sesión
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

// Usuario, ingresar y salir
export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion);
  if (!sesion) throw new Error('useSesion se usa dentro de <ProveedorSesion>');
  return sesion;
}

// El usuario logueado (adentro del panel siempre existe)
export function useUsuario(): Usuario {
  const { usuario } = useSesion();
  if (!usuario) throw new Error('No hay sesión abierta');
  return usuario;
}

// según el rol
type QuizasUsuario = Usuario | null | undefined;
export const esAdmin = (usuario: QuizasUsuario) => usuario?.rol === 'admin';
export const esRecepcion = (usuario: QuizasUsuario) => usuario?.rol === 'admin' || usuario?.rol === 'secretaria';
export const tieneAgenda = (usuario: QuizasUsuario) => Boolean(usuario?.medico_id);
