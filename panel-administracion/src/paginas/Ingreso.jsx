/* Pantalla de ingreso: correo y contraseña. */
import { useState } from 'react';
import { useSesion } from '../sesion/ContextoSesion';
import { AvisoError, Campo } from '../componentes/Basicos';

export default function Ingreso() {
  const { ingresar } = useSesion();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await ingresar(correo, clave);
    } catch (err) {
      setError(err.message);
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
          <Campo etiqueta="Correo" id="correo">
            <input id="correo" className="entrada" type="email" autoComplete="username" required autoFocus
              value={correo} onChange={(e) => setCorreo(e.target.value)} />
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
          <button className="boton" type="submit" disabled={enviando || !correo || !clave}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p className="apoyo chico">¿Olvidaste la contraseña? Pedile a administración que te asigne una nueva.</p>
        </form>
      </main>
    </div>
  );
}
