/* Piezas chicas que se usan en todas las pantallas. */
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ESTADOS } from '../utilidades/formato';

// Sello con el estado del turno. "nuevo" lo hace estampar con animación.
export function Sello({ estado, grande = false, nuevo = false }) {
  return (
    <span className={`sello sello-${estado}${grande ? ' sello-grande' : ''}${nuevo ? ' sello-nuevo' : ''}`}>
      {ESTADOS[estado] || estado}
    </span>
  );
}

export function Aviso({ tipo = '', icono = 'info-circle', children }) {
  if (!children) return null;
  return (
    <div className={`aviso ${tipo ? `aviso-${tipo}` : ''}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <i className={`bi bi-${icono}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export const AvisoError = ({ children }) => <Aviso tipo="error" icono="exclamation-triangle">{children}</Aviso>;

export const Cargando = ({ texto = 'Cargando…' }) => <p className="cargando" role="status">{texto}</p>;

export function Vacio({ icono = 'inbox', children }) {
  return (
    <div className="vacio">
      <i className={`bi bi-${icono}`} aria-hidden="true" />
      {children}
    </div>
  );
}

// Ventana (diálogo). Se cierra con Esc, con la X o tocando afuera.
export function Ventana({ abierta, titulo, alCerrar, chica = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialogo = ref.current;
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

// Campo de formulario con su etiqueta
export function Campo({ etiqueta, id, ancho = false, children }) {
  return (
    <div className={`campo${ancho ? ' campo-ancho' : ''}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {children}
    </div>
  );
}

// Botón para volver a la lista (arriba de cada ficha)
export function Volver({ a, children }) {
  return (
    <Link to={a} className="volver">
      <i className="bi bi-chevron-left" aria-hidden="true" />
      <span>{children}</span>
    </Link>
  );
}
