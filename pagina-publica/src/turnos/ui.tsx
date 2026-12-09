import { useState } from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode, SyntheticEvent } from 'react';
import type { MedicoWeb } from '../api/turnos';

type ConHijos = { children?: ReactNode; className?: string };

/* Piezas de pantalla que se repiten en los pasos del asistente */

// Ícono redondo y título de cada paso
export const CabeceraPaso = ({ icono, titulo, activo, className = '', children }: ConHijos & { icono: string; titulo: string; activo: boolean }) => (
  <>
    <div className={`${className} mx-auto mb-2.5 flex size-[60px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-azul to-acento text-[26px] text-white shadow-[0_8px_20px_rgba(0,58,135,0.25)] ${activo ? 'animate-icono' : ''}`}>
      <i className={`bi ${icono}`} />
    </div>
    <Titulo>{titulo}</Titulo>
    {children && <p className="mb-4">{children}</p>}
  </>
);

export const Titulo = ({ className = '', children }: ConHijos) => (
  <h2 className={`mb-2 text-[calc(1.325rem+0.9vw)] xl:text-[2rem] font-medium leading-[1.2] ${className}`}>{children}</h2>
);

// Mensaje de error en rojo (con ícono)
export const Error = ({ children }: ConHijos) => (
  <span aria-live="polite" className="block min-h-[18px] mb-2.5 text-center text-[13px] text-[#dc3545]">{children}</span>
);

// Botones de abajo: quedan fijos al pie del recuadro, así "Atrás" siempre se ve
export const Botonera = ({ columnaEnCelular = false, children }: ConHijos & { columnaEnCelular?: boolean }) => (
  <div className={`sticky bottom-0 z-[5] mt-auto flex w-full shrink-0 justify-between gap-5 bg-[linear-gradient(to_bottom,rgba(255,255,255,0),#fff_18px)] pt-[15px] ${columnaEnCelular ? 'max-[481px]:flex-col' : ''}`}>
    {children}
  </div>
);

const estiloBoton = 'flex h-[60px] flex-1 items-center justify-center gap-2 rounded-[14px] p-3.5 text-[15px] font-semibold transition max-[481px]:p-2.5 max-[481px]:text-sm';

export const BotonAtras = ({ onClick, icono = 'bi-arrow-left', children = 'Atrás' }: ConHijos & { onClick: () => void; icono?: string }) => (
  <button type="button" onClick={onClick} className={`${estiloBoton} bg-[#f1f3f5] text-black hover:bg-borde hover:-translate-y-px`}>
    <i className={`bi ${icono}`} /> {children}
  </button>
);

// Botón de color (azul o verde)
export const BotonColor = ({ verde = false, className = '', children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { verde?: boolean }) => (
  <button type="button" {...props}
    className={`${estiloBoton} text-white hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-75 disabled:translate-y-0 disabled:shadow-none ${verde
      ? 'bg-gradient-to-br from-[#28a745] to-[#20c997] hover:shadow-[0_8px_25px_rgba(40,167,69,0.3)]'
      : 'bg-gradient-to-br from-azul to-acento hover:shadow-[0_8px_25px_rgba(0,58,135,0.3)]'} ${className}`}>
    {children}
  </button>
);

// Foto del médico; si no tiene o no carga, un círculo con su inicial
export function FotoMedico({ medico }: { medico: MedicoWeb }) {
  const [fallo, setFallo] = useState(false);
  if (medico.foto && !fallo) {
    return <img src={medico.foto} alt={medico.nombre} loading="lazy" onError={() => setFallo(true)}
      className="size-16 shrink-0 rounded-full border-2 border-white bg-borde object-cover object-top shadow-[0_4px_10px_rgba(0,58,135,0.18)]" />;
  }
  return <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-azul to-acento font-semibold text-white">{medico.inicial}</div>;
}

// Opción que se elige con clic o con el teclado (Enter / Espacio)
// (la acción recibe el evento: sirve, por ejemplo, para sacudir el elemento tocado)
export const accesibleConTeclado = (accion: (e: SyntheticEvent<HTMLElement>) => void) => ({
  role: 'button',
  tabIndex: 0,
  onClick: accion,
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); accion(e); }
  },
});

// Sacudida corta para marcar un error
export function sacudir(elemento: HTMLElement | null) {
  if (!elemento) return;
  elemento.classList.remove('animate-sacudir');
  void elemento.offsetWidth; // reinicia la animación
  elemento.classList.add('animate-sacudir');
}
