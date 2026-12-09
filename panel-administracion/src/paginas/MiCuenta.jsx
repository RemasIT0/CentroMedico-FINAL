/* MI CUENTA: cambiar la propia contraseña y, si es médico, sus indicaciones para pacientes. */
import { useState } from 'react';
import { api } from '../servicios/api';
import { useSesion, tieneAgenda } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { ROLES } from '../utilidades/formato';
import { AvisoError, Campo } from '../componentes/Basicos';
import { Indicaciones } from './FichaMedico';
import { avisarListo } from '../componentes/Notificaciones';

export default function MiCuenta() {
  const { usuario } = useSesion();
  const [claves, setClaves] = useState({ claveActual: '', claveNueva: '', repetida: '' });
  const [error, setError] = useState('');
  const medico = useDatos(tieneAgenda(usuario) ? `/medicos/${usuario.medico_id}` : null);
  const cambiar = (campo) => (e) => setClaves({ ...claves, [campo]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError('');
    if (claves.claveNueva !== claves.repetida) return setError('Las dos contraseñas nuevas no coinciden.');
    try {
      await api.post('/sesion/cambiar-clave', claves);
      avisarListo('Contraseña cambiada.');
      setClaves({ claveActual: '', claveNueva: '', repetida: '' });
    } catch (err) { setError(err.message); }
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div><h1>Mi cuenta</h1><p className="resumen">{usuario.nombre} · {usuario.correo} · {ROLES[usuario.rol]}</p></div>
      </div>
      <section>
        <h2 style={{ marginBottom: 14 }}>Cambiar mi contraseña</h2>
        <form className="formulario" onSubmit={guardar} style={{ maxWidth: 460 }}>
          <Campo etiqueta="Contraseña actual" id="c-actual"><input id="c-actual" type="password" className="entrada" autoComplete="current-password" value={claves.claveActual} onChange={cambiar('claveActual')} /></Campo>
          <Campo etiqueta="Contraseña nueva (mínimo 8)" id="c-nueva"><input id="c-nueva" type="password" className="entrada" autoComplete="new-password" value={claves.claveNueva} onChange={cambiar('claveNueva')} /></Campo>
          <Campo etiqueta="Repetí la contraseña nueva" id="c-repetida"><input id="c-repetida" type="password" className="entrada" autoComplete="new-password" value={claves.repetida} onChange={cambiar('repetida')} /></Campo>
          <AvisoError>{error}</AvisoError>
          <div className="botonera"><button className="boton" type="submit">Cambiar contraseña</button></div>
        </form>
      </section>
      {medico.datos && (
        <section className="seccion">
          <h2 style={{ marginBottom: 14 }}>Indicaciones para tus pacientes</h2>
          <Indicaciones medico={medico.datos} />
        </section>
      )}
    </main>
  );
}
