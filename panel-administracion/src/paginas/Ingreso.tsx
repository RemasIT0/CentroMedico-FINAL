// Pantalla de ingreso
import { useState } from 'react';
import { useSesion } from '../sesion/ContextoSesion';
import { mensajeDe } from '../servicios/api';
import { AvisoError, Campo, Icono } from '../componentes/Basicos';
import type { FormEvent } from 'react';

// Formulario de usuario y contraseña
export default function Ingreso() {
  const { ingresar } = useSesion();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Intenta entrar
  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await ingresar(usuario, clave);
    } catch (err) {
      setError(mensajeDe(err));
      setEnviando(false);
    }
  }

  return (
    <div className="ingreso">
      <header className="membrete">
        <div className="membrete-fila"><span className="marca">Centro Médico Palacio<span>Administración</span></span></div>
      </header>
      <main className="ingreso-centro">
        <form className="ingreso-hoja formulario" onSubmit={enviar} noValidate>
          <div>
            <h1>Ingresar al panel</h1>
            <p className="apoyo">Para médicos, recepción y administración del centro.</p>
          </div>
          <Campo etiqueta="Usuario" id="usuario">
            <input id="usuario" className="entrada" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus
              placeholder="Tu nombre de usuario o tu correo" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
          </Campo>
          <Campo etiqueta="Contraseña" id="clave">
            <div className="campo-clave">
              <input id="clave" className="entrada" type={verClave ? 'text' : 'password'} autoComplete="current-password" required
                value={clave} onChange={(e) => setClave(e.target.value)} />
              <button type="button" onClick={() => setVerClave(!verClave)} aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                <i className={`bi bi-${verClave ? 'eye-slash' : 'eye'}`} />
              </button>
            </div>
          </Campo>
          <AvisoError>{error}</AvisoError>
          <button className="boton" type="submit" disabled={enviando || !usuario.trim() || !clave}>
            <Icono nombre="box-arrow-in-right" /> {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p className="apoyo chico">¿Olvidaste tu usuario o la contraseña? Pedile a administración que te los pase.</p>
        </form>
      </main>
    </div>
  );
}
