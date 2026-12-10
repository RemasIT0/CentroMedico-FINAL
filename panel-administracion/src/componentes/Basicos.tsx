// Piezas chicas que se usan en todo el panel
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ESTADOS } from '../utilidades/formato';
import type { EstadoTurno } from '../tipos';

// lo de adentro del componente
type ConHijos = { children?: ReactNode };

// Sello del estado del turno
export function Sello({ estado, grande = false, nuevo = false }: { estado: EstadoTurno; grande?: boolean; nuevo?: boolean }) {
  return (
    <span className={`sello sello-${estado}${grande ? ' sello-grande' : ''}${nuevo ? ' sello-nuevo' : ''}`}>
      {ESTADOS[estado] || estado}
    </span>
  );
}

// Cartel de aviso
export function Aviso({ tipo = '', icono = 'info-circle', children }: ConHijos & { tipo?: '' | 'error' | 'ok' | 'sello'; icono?: string }) {
  if (!children) return null;
  return (
    <div className={`aviso ${tipo ? `aviso-${tipo}` : ''}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <i className={`bi bi-${icono}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

// Cartel de error
export const AvisoError = ({ children }: ConHijos) => <Aviso tipo="error" icono="exclamation-triangle">{children}</Aviso>;

// Texto de "Cargando…"
export const Cargando = ({ texto = 'Cargando…' }: { texto?: string }) => <p className="cargando" role="status">{texto}</p>;

// Lo que se muestra cuando no hay nada
export function Vacio({ icono = 'inbox', children }: ConHijos & { icono?: string }) {
  return (
    <div className="vacio">
      <i className={`bi bi-${icono}`} aria-hidden="true" />
      {children}
    </div>
  );
}

// Ícono de Bootstrap Icons
export const Icono = ({ nombre }: { nombre: string }) => <i className={`bi bi-${nombre}`} aria-hidden="true" />;

// Ventana emergente (se cierra con Esc, la X o tocando afuera)
type PropsVentana = ConHijos & { abierta: boolean; titulo: string; alCerrar: () => void; chica?: boolean };

export function Ventana({ abierta, titulo, alCerrar, chica = false, children }: PropsVentana) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierta && !dialogo.open) dialogo.showModal();
    if (!abierta && dialogo.open) dialogo.close();
  }, [abierta]);

  return (
    <dialog
      ref={ref}
      className={`ventana${chica ? ' ventana-chica' : ''}`}
      aria-label={titulo}
      onClose={alCerrar}
      onClick={(e) => e.target === ref.current && alCerrar()}
    >
      {abierta && (
        <>
          <div className="ventana-cabecera">
            <h2>{titulo}</h2>
            <button type="button" onClick={alCerrar} aria-label="Cerrar"><i className="bi bi-x-lg" /></button>
          </div>
          <div className="ventana-cuerpo">{children}</div>
        </>
      )}
    </dialog>
  );
}

// Campo con su etiqueta
export function Campo({ etiqueta, id, ancho = false, children }: ConHijos & { etiqueta: ReactNode; id: string; ancho?: boolean }) {
  return (
    <div className={`campo${ancho ? ' campo-ancho' : ''}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {children}
    </div>
  );
}

// Botón para volver a la lista
export function Volver({ a, children }: ConHijos & { a: string }) {
  return (
    <Link to={a} className="volver">
      <i className="bi bi-chevron-left" aria-hidden="true" />
      <span>{children}</span>
    </Link>
  );
}
