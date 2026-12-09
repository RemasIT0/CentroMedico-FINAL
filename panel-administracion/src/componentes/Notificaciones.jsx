/* =====================================================================
   NOTIFICACIONES Y PREGUNTAS DEL PANEL
   ---------------------------------------------------------------------
   Reemplazan a las ventanitas del navegador (alert, confirm, prompt),
   que no se pueden diseñar, por piezas con el estilo del panel.

   Uso desde cualquier pantalla:
     avisarListo('Turno guardado.')            → cartelito con sello LISTO
     avisarError('No se pudo guardar.')         → cartelito rojo
     if (await confirmar({ titulo, mensaje })) …  → ventana Sí / No
     const nombre = await pedirTexto({ titulo, etiqueta, valor })  → null si cancela

   <NotificacionesDelPanel /> se pone una sola vez (en Aplicacion.jsx).
   Los cartelitos usan la librería react-toastify.
   ===================================================================== */
import { useEffect, useRef, useState } from 'react';
import { ToastContainer, toast, Slide } from 'react-toastify';
import { Ventana, Campo } from './Basicos';

// ---------- Cartelitos (toasts) ----------
export function avisarListo(texto) {
  toast(<div className="nota"><span className="sello sello-listo">Listo</span><span>{texto}</span></div>, { className: 'nota-ok' });
}
export function avisarError(texto) {
  toast(<div className="nota"><i className="bi bi-exclamation-triangle" aria-hidden="true" /><span>{texto}</span></div>, { className: 'nota-error', autoClose: 7000 });
}

// ---------- Preguntas (confirmar y pedir texto) ----------
let abrirPregunta = null;   // lo registra <NotificacionesDelPanel /> al montarse

export function confirmar({ titulo, mensaje, aceptar = 'Sí, continuar', peligro = false }) {
  return new Promise((responder) => abrirPregunta({ tipo: 'confirmar', titulo, mensaje, aceptar, peligro, responder }));
}
// Explica algo y solo se puede cerrar (reemplaza a alert())
export function avisar({ titulo, mensaje, aceptar = 'Entendido' }) {
  return new Promise((responder) => abrirPregunta({ tipo: 'aviso', titulo, mensaje, aceptar, responder }));
}
export function pedirTexto({ titulo, etiqueta, valor = '', aceptar = 'Guardar', tipoCampo = 'text', minimo = 1 }) {
  return new Promise((responder) => abrirPregunta({ tipo: 'texto', titulo, etiqueta, valor, aceptar, tipoCampo, minimo, responder }));
}

function Pregunta({ pregunta, alResponder }) {
  const [texto, setTexto] = useState(pregunta.valor || '');
  const aceptarRef = useRef(null);
  // En "confirmar" el foco va al botón de aceptar (Enter confirma, Esc cancela)
  useEffect(() => { if (pregunta.tipo !== 'texto') aceptarRef.current?.focus(); }, [pregunta]);

  const valido = pregunta.tipo !== 'texto' || texto.trim().length >= pregunta.minimo;
  const responder = (e) => {
    e.preventDefault();
    if (valido) alResponder(pregunta.tipo === 'texto' ? texto.trim() : true);
  };

  return (
    <form className="formulario pregunta" onSubmit={responder}>
      {pregunta.mensaje && <p>{pregunta.mensaje}</p>}
      {pregunta.tipo === 'texto' && (
        <Campo etiqueta={pregunta.etiqueta} id="pregunta-texto">
          <input id="pregunta-texto" className="entrada" type={pregunta.tipoCampo} value={texto}
            onChange={(e) => setTexto(e.target.value)} autoFocus onFocus={(e) => e.target.select()} autoComplete={pregunta.tipoCampo === 'password' ? 'new-password' : 'off'} />
        </Campo>
      )}
      <div className="botonera">
        <button ref={aceptarRef} type="submit" className={`boton${pregunta.peligro ? ' boton-peligro-lleno' : ''}`} disabled={!valido}>{pregunta.aceptar}</button>
        {pregunta.tipo !== 'aviso' && <button type="button" className="boton boton-texto" onClick={() => alResponder(null)}>Cancelar</button>}
      </div>
    </form>
  );
}

export function NotificacionesDelPanel() {
  const [pregunta, setPregunta] = useState(null);
  useEffect(() => { abrirPregunta = setPregunta; return () => { abrirPregunta = null; }; }, []);

  const cerrar = (respuesta) => {
    pregunta?.responder(pregunta.tipo === 'confirmar' ? Boolean(respuesta) : respuesta);
    setPregunta(null);
  };

  return (
    <>
      <ToastContainer position="bottom-right" autoClose={3500} hideProgressBar closeButton={false}
        transition={Slide} icon={false} newestOnTop pauseOnFocusLoss={false} />
      <Ventana abierta={Boolean(pregunta)} titulo={pregunta?.titulo || ''} alCerrar={() => cerrar(null)} chica>
        {pregunta && <Pregunta pregunta={pregunta} alResponder={cerrar} />}
      </Ventana>
    </>
  );
}
