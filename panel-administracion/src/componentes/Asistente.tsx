// Asistente de ayuda: botón "Ayuda" con preguntas armadas (preguntasAsistente.ts)
import { Fragment, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUsuario } from '../sesion/ContextoSesion';
import { ROLES } from '../utilidades/formato';
import { preguntasPara, sugeridasAlEmpezar } from '../utilidades/preguntasAsistente';
import type { Pregunta } from '../utilidades/preguntasAsistente';
import { Icono } from './Basicos';

// pausa antes de contestar
const PAUSA_MS = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 450;

// títulos de los grupos
const GRUPOS: [Pregunta['para'], string][] = [
  ['agenda', 'Atención de pacientes'],
  ['recepcion', 'Recepción'],
  ['secretaria', 'Recepción'],
  ['admin', 'Administración'],
  ['todos', 'Mi cuenta'],
];

// Pasa **texto** a negrita
function ConNegritas({ texto }: { texto: string }) {
  return texto.split(/\*\*(.+?)\*\*/g).map((parte, i) => (i % 2 ? <b key={i}>{parte}</b> : <Fragment key={i}>{parte}</Fragment>));
}

// Muestra una respuesta (párrafos, pasos y botón para ir)
function Respuesta({ pregunta, alIr }: { pregunta: Pregunta; alIr: (ruta: string) => void }) {
  return (
    <>
      {pregunta.respuesta.map((bloque, i) => (Array.isArray(bloque)
        ? <ol key={i}>{bloque.map((paso, j) => <li key={j}><ConNegritas texto={paso} /></li>)}</ol>
        : <p key={i}><ConNegritas texto={bloque} /></p>))}
      {pregunta.ir && (
        <button type="button" className="asistente-ir" onClick={() => alIr(pregunta.ir![0])}>
          {pregunta.ir[1]} <Icono nombre="arrow-right" />
        </button>
      )}
    </>
  );
}

// Ventana del asistente
export default function Asistente() {
  const usuario = useUsuario();
  const navegar = useNavigate();
  const clave = `asistente-${usuario.id}`;
  const [abierto, setAbierto] = useState(false);
  // preguntas ya hechas
  const [preguntados, setPreguntados] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem(clave) ?? '[]') || []; } catch { return []; }
  });
  const [escribiendo, setEscribiendo] = useState(false);
  const [verTodas, setVerTodas] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const lanzador = useRef<HTMLButtonElement>(null);
  const ventana = useRef<HTMLElement>(null);

  const mias = preguntasPara(usuario);
  const porId: Record<string, Pregunta | undefined> = Object.fromEntries(mias.map((p) => [p.id, p]));
  const conversacion = preguntados.map((id) => porId[id]).filter((p) => p !== undefined);
  const ultima = conversacion[conversacion.length - 1];
  const primerNombre = usuario.nombre.replace(/^(Dra?\.|Lic\.)\s+/i, '').split(/\s+/)[0];

  // qué ofrecer abajo
  const sugeridas = (ultima?.siguen || []).map((id) => porId[id]).filter((p) => p !== undefined);
  const ofrecer = sugeridas.length ? sugeridas : sugeridasAlEmpezar(usuario).filter((p) => p.id !== ultima?.id);

  useEffect(() => { sessionStorage.setItem(clave, JSON.stringify(preguntados)); }, [clave, preguntados]);

  // baja hasta el último mensaje
  useEffect(() => {
    const el = lista.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [preguntados, escribiendo, abierto]);

  // Esc cierra
  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); lanzador.current?.focus(); } };
    document.addEventListener('keydown', alTeclear);
    ventana.current?.querySelector<HTMLButtonElement>('.asistente-opciones button')?.focus();
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  // Agrega la pregunta y su respuesta
  function preguntar(id: string) {
    if (escribiendo) return;
    setVerTodas(false);
    setPreguntados((antes) => [...antes, id]);
    setEscribiendo(true);
    setTimeout(() => setEscribiendo(false), PAUSA_MS);
  }

  // Borra la conversación
  function limpiar() {
    setPreguntados([]);
    setVerTodas(false);
    setEscribiendo(false);
  }

  // Lleva a la pantalla que dice la respuesta
  function ir(ruta: string) {
    navegar(ruta);
    // en el celu se cierra para ver la pantalla
    if (window.innerWidth < 700) setAbierto(false);
  }

  const grupos = GRUPOS
    .map(([para, titulo]): [string, Pregunta[]] => [titulo, mias.filter((p) => p.para === para)])
    .filter(([, preguntas]) => preguntas.length)
    // recepción y secretaría van juntas
    .reduce((juntos, [titulo, preguntas]) => {
      const ya = juntos.find(([t]) => t === titulo);
      if (ya) ya[1] = [...ya[1], ...preguntas]; else juntos.push([titulo, preguntas]);
      return juntos;
    }, [] as [string, Pregunta[]][]);

  return (
    <>
      {abierto && (
        <section className="asistente" ref={ventana} role="dialog" aria-labelledby="asistente-titulo">
          <header className="asistente-cabecera">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="asistente-logo" />
            <div className="asistente-quien">
              <h2 id="asistente-titulo">Asistente<span className="asistente-del"> del panel</span></h2>
              <p>Ayuda para {ROLES[usuario.rol]}</p>
            </div>
            <button type="button" className="asistente-accion" onClick={limpiar} disabled={!preguntados.length}
              title="Borrar la conversación">
              <Icono nombre="eraser" /> <span>Limpiar</span>
            </button>
            <button type="button" className="asistente-accion asistente-cerrar" onClick={() => { setAbierto(false); lanzador.current?.focus(); }}
              aria-label="Cerrar el asistente">
              <Icono nombre="x-lg" />
            </button>
          </header>

          <div className="asistente-mensajes" ref={lista} role="log" aria-live="polite">
            <div className="burbuja burbuja-asistente">
              <p>Hola, <b>{primerNombre}</b>. Soy el asistente del panel.</p>
              <p>Elegí una de las preguntas de abajo y te explico cómo hacerlo, paso a paso.</p>
            </div>

            {conversacion.map((p, i) => {
              const esLaUltima = i === conversacion.length - 1;
              return (
                <Fragment key={i}>
                  <div className="burbuja burbuja-usuario">{p.pregunta}</div>
                  {!(esLaUltima && escribiendo) && (
                    <div className="burbuja burbuja-asistente"><Respuesta pregunta={p} alIr={ir} /></div>
                  )}
                </Fragment>
              );
            })}

            {escribiendo && (
              <div className="burbuja burbuja-asistente burbuja-escribiendo" aria-label="El asistente está respondiendo">
                <span /><span /><span />
              </div>
            )}
          </div>

          <footer className="asistente-pie">
            {verTodas ? (
              <div className="asistente-todas">
                <div className="asistente-pie-titulo">
                  <span>Todas las preguntas</span>
                  <button type="button" className="asistente-volver" onClick={() => setVerTodas(false)}>
                    <Icono nombre="chevron-down" /> Menos
                  </button>
                </div>
                {grupos.map(([titulo, preguntas]) => (
                  <div key={titulo} className="asistente-grupo">
                    <h3>{titulo}</h3>
                    <div className="asistente-opciones">
                      {preguntas.map((p) => (
                        <button key={p.id} type="button" onClick={() => preguntar(p.id)} disabled={escribiendo}>{p.pregunta}</button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="asistente-pie-titulo"><span>{sugeridas.length ? 'También te puede servir' : 'Preguntas frecuentes'}</span></div>
                <div className="asistente-opciones">
                  {ofrecer.map((p) => (
                    <button key={p.id} type="button" onClick={() => preguntar(p.id)} disabled={escribiendo}>{p.pregunta}</button>
                  ))}
                  <button type="button" className="asistente-ver-todas" onClick={() => setVerTodas(true)}>
                    <Icono nombre="list-ul" /> Ver todas ({mias.length})
                  </button>
                </div>
              </>
            )}
          </footer>
        </section>
      )}

      <button type="button" ref={lanzador} className={`asistente-lanzador${abierto ? ' abierto' : ''}`}
        onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label={abierto ? 'Cerrar la ayuda' : 'Abrir la ayuda del panel'}>
        <Icono nombre={abierto ? 'chevron-down' : 'chat-dots'} />
        <span>Ayuda</span>
      </button>
    </>
  );
}
