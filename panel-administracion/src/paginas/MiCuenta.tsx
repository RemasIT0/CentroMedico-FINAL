// Mi cuenta: cambiar la contraseña (y las indicaciones si es médico)
import { useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useUsuario, tieneAgenda } from '../sesion/ContextoSesion';
import { useDatos } from '../utilidades/useDatos';
import { ROLES } from '../utilidades/formato';
import { AvisoError, Campo, Icono } from '../componentes/Basicos';
import { Indicaciones } from './FichaMedico';
import { avisarListo } from '../componentes/Notificaciones';
import type { FormEvent } from 'react';
import type { CambioDeCampo, FichaMedico } from '../tipos';

// Pantalla de mi cuenta
export default function MiCuenta() {
  const usuario = useUsuario();
  const [claves, setClaves] = useState({ claveActual: '', claveNueva: '', repetida: '' });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const medico = useDatos<FichaMedico>(tieneAgenda(usuario) ? `/medicos/${usuario.medico_id}` : null);
  const cambiar = (campo: string) => (e: CambioDeCampo) => setClaves({ ...claves, [campo]: e.target.value });

  // Cambia la contraseña
  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (claves.claveNueva !== claves.repetida) return setError('Las dos contraseñas nuevas no coinciden.');
    if (guardando) return;
    setGuardando(true);
    try {
      await api.post('/sesion/cambiar-clave', claves);
      avisarListo('Contraseña cambiada.');
      setClaves({ claveActual: '', claveNueva: '', repetida: '' });
    } catch (err) { setError(mensajeDe(err)); }
    setGuardando(false);
  }

  return (
    <main className="pagina">
      <div className="pagina-encabezado">
        <div><h1>Mi cuenta</h1><p className="resumen">{usuario.nombre} · entrás como <b>{usuario.usuario}</b> · {ROLES[usuario.rol]}</p></div>
      </div>
      <section>
        <h2 style={{ marginBottom: 14 }}>Cambiar mi contraseña</h2>
        <form className="formulario" onSubmit={guardar} style={{ maxWidth: 460 }}>
          <Campo etiqueta="Contraseña actual" id="c-actual"><input id="c-actual" type="password" className="entrada" autoComplete="current-password" value={claves.claveActual} onChange={cambiar('claveActual')} /></Campo>
          <Campo etiqueta="Contraseña nueva (mínimo 8)" id="c-nueva"><input id="c-nueva" type="password" className="entrada" autoComplete="new-password" value={claves.claveNueva} onChange={cambiar('claveNueva')} /></Campo>
          <Campo etiqueta="Repetí la contraseña nueva" id="c-repetida"><input id="c-repetida" type="password" className="entrada" autoComplete="new-password" value={claves.repetida} onChange={cambiar('repetida')} /></Campo>
          <AvisoError>{error}</AvisoError>
          <div className="botonera"><button className="boton" type="submit" disabled={guardando}><Icono nombre="key" /> {guardando ? 'Guardando…' : 'Cambiar contraseña'}</button></div>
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
