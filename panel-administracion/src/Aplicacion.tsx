/* =====================================================================
   PANTALLAS DEL PANEL Y QUIÉN PUEDE ENTRAR A CADA UNA
   ---------------------------------------------------------------------
   Sin sesión: solo la pantalla de ingreso.
   Al entrar, cada rol va a su pantalla principal:
     médico      -> Mi agenda
     secretaría  -> Turnos del día
     admin       -> Turnos del día (o Mi agenda si también atiende)
   Recepción (admin y secretaría) recibe en cualquier pantalla el aviso de
   que un médico terminó con un paciente (AvisosDelConsultorio).
   ===================================================================== */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { NotificacionesDelPanel } from './componentes/Notificaciones';
import { ProveedorSesion, useSesion, esAdmin, esRecepcion, tieneAgenda } from './sesion/ContextoSesion';
import Membrete from './componentes/Membrete';
import Asistente from './componentes/Asistente';
import AvisosDelConsultorio from './componentes/AvisosDelConsultorio';
import { Cargando } from './componentes/Basicos';
import Ingreso from './paginas/Ingreso';
import MiAgenda from './paginas/MiAgenda';
import Turnos from './paginas/Turnos';
import Pacientes from './paginas/Pacientes';
import FichaPaciente from './paginas/FichaPaciente';
import Medicos from './paginas/Medicos';
import FichaMedico from './paginas/FichaMedico';
import Empleados from './paginas/Empleados';
import ObrasSociales from './paginas/ObrasSociales';
import Feriados from './paginas/Feriados';
import Usuarios from './paginas/Usuarios';
import PerfilUsuario from './paginas/PerfilUsuario';
import MiCuenta from './paginas/MiCuenta';

function Pantallas() {
  const { usuario, cargando } = useSesion();
  if (cargando) return <Cargando texto="Abriendo el panel…" />;
  if (!usuario) return <Ingreso />;

  const inicio = esRecepcion(usuario) ? '/turnos' : '/mi-agenda';
  const solo = (permitido: boolean, pantalla: ReactNode) => (permitido ? pantalla : <Navigate to="/" replace />);

  return (
    <>
      <Membrete />
      <Routes>
        <Route path="/" element={<Navigate to={inicio} replace />} />
        <Route path="/mi-agenda" element={solo(tieneAgenda(usuario), <MiAgenda />)} />
        <Route path="/turnos" element={solo(esRecepcion(usuario), <Turnos />)} />
        <Route path="/pacientes" element={<Pacientes />} />
        <Route path="/pacientes/:id" element={<FichaPaciente />} />
        <Route path="/medicos" element={solo(esRecepcion(usuario), <Medicos />)} />
        <Route path="/medicos/:id" element={solo(esRecepcion(usuario), <FichaMedico />)} />
        <Route path="/empleados" element={solo(esAdmin(usuario), <Empleados />)} />
        <Route path="/obras-sociales" element={solo(esAdmin(usuario), <ObrasSociales />)} />
        <Route path="/feriados" element={solo(esAdmin(usuario), <Feriados />)} />
        <Route path="/usuarios" element={solo(esAdmin(usuario), <Usuarios />)} />
        <Route path="/usuarios/:id" element={solo(esAdmin(usuario), <PerfilUsuario />)} />
        <Route path="/mi-cuenta" element={<MiCuenta />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Asistente />
      {esRecepcion(usuario) && <AvisosDelConsultorio />}
    </>
  );
}

export default function Aplicacion() {
  return (
    <BrowserRouter basename="/administracion">
      <ProveedorSesion>
        <Pantallas />
        <NotificacionesDelPanel />
      </ProveedorSesion>
    </BrowserRouter>
  );
}
