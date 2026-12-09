/* =====================================================================
   ACCESO AL PANEL de una persona (empleado o médico). Solo lo ve el admin.
   ---------------------------------------------------------------------
   - Si ya tiene usuario: con qué nombre entra (y si está bloqueado),
     con un enlace a su perfil.
   - Si no tiene: "Sin usuario" y el botón "Darle acceso", que crea el
     usuario ahí mismo, ya vinculado a esa persona.
   ===================================================================== */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ventana, Icono } from './Basicos';
import { FormularioUsuario } from '../paginas/Usuarios';

export type Acceso = { id: number; usuario: string; activo: boolean };
export type Persona = { nombre: string; apellido: string; medico_id?: number; empleado_id?: number };

// acceso = { id, usuario, activo } o null
// persona = { nombre, apellido } + { medico_id } o { empleado_id }
type Props = { acceso: Acceso | null; persona: Persona; alCambiar: () => void; compacto?: boolean };

export default function AccesoAlPanel({ acceso, persona, alCambiar, compacto = false }: Props) {
  const [abierta, setAbierta] = useState(false);
  const rol = persona.medico_id ? 'medico' as const : 'secretaria' as const;

  return (
    <span className={`acceso-panel${compacto ? ' compacto' : ''}`}>
      {acceso
        ? (
          <Link to={`/usuarios/${acceso.id}`} className={acceso.activo ? 'acceso-si' : 'acceso-bloqueado'}>
            <i className={`bi ${acceso.activo ? 'bi-person-check' : 'bi-person-lock'}`} aria-hidden="true" />
            {compacto ? '' : 'Entra al panel como '}<b>{acceso.usuario}</b>{acceso.activo ? '' : ' (bloqueado)'}
          </Link>
        )
        : (
          <>
            <span className="acceso-no"><i className="bi bi-person-dash" aria-hidden="true" /> Sin usuario{compacto ? '' : ' para el panel'}</span>
            <button type="button" className="boton boton-borde boton-chico" onClick={() => setAbierta(true)}><Icono nombre="person-plus" /> Darle acceso</button>
          </>
        )}
      <Ventana abierta={abierta} titulo="Darle acceso al panel" alCerrar={() => setAbierta(false)}>
        {abierta && <FormularioUsuario para={{ ...persona, rol }} alTerminar={() => { setAbierta(false); alCambiar(); }} />}
      </Ventana>
    </span>
  );
}
