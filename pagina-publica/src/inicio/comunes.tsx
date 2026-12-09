import Revelar from '../componentes/Revelar';
import type { ReactNode } from 'react';

// Título grande de cada sección del inicio
export const TituloSeccion = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <Revelar as="h2" className={`text-[32px] font-semibold tracking-[-0.5px] text-center ${className}`}>{children}</Revelar>
);

// Aviso que solo se ve en celulares, arriba de los carruseles
export const DeslizaParaVerMas = () => (
  <p aria-hidden="true" className="md:hidden text-center text-[13px] text-gris -mt-2 mb-2.5">
    <i className="bi bi-arrow-left-right text-acento mr-1" /> Deslizá para ver más
  </p>
);

// Baja suavemente hasta una sección
export const irASeccion = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
