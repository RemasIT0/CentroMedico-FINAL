// Avisos del panel: cartelitos (toasts) y ventanas para confirmar o pedir un texto
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ToastContainer, toast, Slide } from 'react-toastify';
import { Ventana, Campo } from './Basicos';

// pregunta abierta
type DatosPregunta = {
  tipo: 'confirmar' | 'aviso' | 'texto';
  titulo: string;
  mensaje?: string;
  aceptar: string;
  peligro?: boolean;
  etiqueta?: string;
  valor?: string;
  tipoCampo?: string;
  minimo?: number;
  responder: (respuesta: any) => void;
};

// Cartelito de "listo" (con deshacer opcional)
export function avisarListo(texto: string, deshacer?: () => void) {
  const id = toast(
    <div className="nota">
      <span className="sello sello-listo">Listo</span><span>{texto}</span>
      {deshacer && <button type="button" className="boton boton-borde boton-chico nota-deshacer" onClick={() => { toast.dismiss(id); deshacer(); }}>Deshacer</button>}
    </div>,
    { className: 'nota-ok', ...(deshacer && { autoClose: 10000, closeOnClick: false }) },
  );
}
// Aviso grande cuando el médico termina con un paciente
export function avisarConsultorio(titulo: string, texto: string) {
  toast(<div className="nota" role="status"><i className="bi bi-person-check" aria-hidden="true" /><span><strong>{titulo}</strong>{texto}</span></div>,
    { className: 'nota-consultorio', autoClose: 20000, closeOnClick: true });
}
// Cartelito de error
export function avisarError(texto: string) {
  toast(<div className="nota"><i className="bi bi-exclamation-triangle" aria-hidden="true" /><span>{texto}</span></div>, { className: 'nota-error', autoClose: 7000 });
}

let abrirPregunta: (pregunta: DatosPregunta) => void = () => {};

// Pregunta sí o no (reemplaza al confirm)
export function confirmar({ titulo, mensaje, aceptar = 'Sí, continuar', peligro = false }: { titulo: string; mensaje?: string; aceptar?: string; peligro?: boolean }) {
  return new Promise<boolean>((responder) => abrirPregunta({ tipo: 'confirmar', titulo, mensaje, aceptar, peligro, responder }));
}
// Mensaje con un solo botón (reemplaza al alert)
export function avisar({ titulo, mensaje, aceptar = 'Entendido' }: { titulo: string; mensaje?: string; aceptar?: string }) {
  return new Promise<true | null>((responder) => abrirPregunta({ tipo: 'aviso', titulo, mensaje, aceptar, responder }));
}
// Pide un texto (ej: el motivo)
export function pedirTexto(
  { titulo, mensaje, etiqueta, valor = '', aceptar = 'Guardar', tipoCampo = 'text', minimo = 1, peligro = false }:
    { titulo: string; mensaje?: string; etiqueta: string; valor?: string; aceptar?: string; tipoCampo?: string; minimo?: number; peligro?: boolean },
) {
  return new Promise<string | null>((responder) => abrirPregunta({ tipo: 'texto', titulo, mensaje, etiqueta, valor, aceptar, tipoCampo, minimo, peligro, responder }));
}

// Ventana de la pregunta
function Pregunta({ pregunta, alResponder }: { pregunta: DatosPregunta; alResponder: (respuesta: string | true | null) => void }) {
  const [texto, setTexto] = useState(pregunta.valor || '');
  const aceptarRef = useRef<HTMLButtonElement>(null);
  // foco en aceptar
  useEffect(() => { if (pregunta.tipo !== 'texto') aceptarRef.current?.focus(); }, [pregunta]);

  const valido = pregunta.tipo !== 'texto' || texto.trim().length >= (pregunta.minimo ?? 1);
  const responder = (e: FormEvent) => {
    e.preventDefault();
    if (valido) alResponder(pregunta.tipo === 'texto' ? texto.trim() : true);
  };

  return (
    <form className="formulario pregunta" onSubmit={responder}>
      {pregunta.mensaje && <p>{pregunta.mensaje}</p>}
      {pregunta.tipo === 'texto' && (
        <Campo etiqueta={pregunta.etiqueta ?? ''} id="pregunta-texto">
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

// Va una vez en el panel y muestra las preguntas
export function NotificacionesDelPanel() {
  const [pregunta, setPregunta] = useState<DatosPregunta | null>(null);
  useEffect(() => { abrirPregunta = setPregunta; return () => { abrirPregunta = () => {}; }; }, []);

  const cerrar = (respuesta: string | true | null) => {
    pregunta?.responder(pregunta.tipo === 'confirmar' ? Boolean(respuesta) : respuesta);
    setPregunta(null);
  };

  return (
    <>
      <ToastContainer position="bottom-center" limit={3} autoClose={3500} hideProgressBar closeButton={false}
        transition={Slide} icon={false} newestOnTop pauseOnFocusLoss={false} />
      <Ventana abierta={Boolean(pregunta)} titulo={pregunta?.titulo || ''} alCerrar={() => cerrar(null)} chica>
        {pregunta && <Pregunta pregunta={pregunta} alResponder={cerrar} />}
      </Ventana>
    </>
  );
}
