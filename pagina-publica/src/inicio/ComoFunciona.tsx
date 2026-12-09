import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import Revelar from '../componentes/Revelar';
import { TituloSeccion } from './comunes';

/* "¿Cómo funciona?": demostración animada de los 5 pasos para sacar turno.
   - Avanza sola cada DURACION_PASO ms, solo mientras la sección está en pantalla.
   - Al tocar un paso se muestra esa escena.
   - Si el sistema pide "reducir movimiento", no avanza sola. */
const DURACION_PASO = 4000;

const PASOS = [
  { icono: 'bi-person-vcard', titulo: '1. Ingresá tu DNI', texto: 'Te reconocemos y vemos tu nombre.' },
  { icono: 'bi-heart-pulse', titulo: '2. Elegí la especialidad', texto: 'Todas las áreas del centro en un solo lugar.' },
  { icono: 'bi-person-badge', titulo: '3. Seleccioná el profesional', texto: 'Con su foto, horarios y cobertura.' },
  { icono: 'bi-calendar-check', titulo: '4. Elegí día y horario', texto: 'Solo ves los turnos realmente disponibles.' },
  { icono: 'bi-check2-circle', titulo: '5. Confirmá tu turno', texto: 'Y descargá el comprobante en PDF.' },
];

export default function ComoFunciona() {
  const [actual, setActual] = useState(0);
  const [vuelta, setVuelta] = useState(0); // cambia para que la escena se repita desde el principio
  const [visible, setVisible] = useState(false);
  const demo = useRef<HTMLDivElement>(null);
  const avanzarSolo = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mostrarPaso = (indice: number) => {
    setActual(indice);
    setVuelta((v) => v + 1);
  };

  // Arranca cuando la sección aparece en pantalla y se detiene cuando sale
  useEffect(() => {
    const observador = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    if (demo.current) observador.observe(demo.current);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    if (visible) setVuelta((v) => v + 1);
  }, [visible]);

  useEffect(() => {
    if (!visible || !avanzarSolo) return;
    const temporizador = setTimeout(() => mostrarPaso((actual + 1) % PASOS.length), DURACION_PASO);
    return () => clearTimeout(temporizador);
  }, [actual, vuelta, visible, avanzarSolo]);

  return (
    <section id="como-funciona" className="py-20">
      <div className="contenedor">
        <TituloSeccion className="mb-3">¿Cómo funciona?</TituloSeccion>
        <Revelar as="p" retraso={0.1} className="text-center mb-6 md:mb-12">Sacá tu turno online en 5 pasos simples</Revelar>

        <Revelar>
          <div ref={demo} className="mx-auto grid max-w-[960px] items-center gap-6 md:grid-cols-[minmax(0,1fr)_260px] md:gap-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
          <div>
            <div role="tablist" aria-label="Pasos para sacar un turno" className="flex flex-col gap-2.5">
              {PASOS.map((paso, i) => (
                <BotonPaso key={paso.titulo} {...paso} activo={i === actual} hecho={i < actual} vuelta={vuelta} onClick={() => mostrarPaso(i)} />
              ))}
            </div>
            <a href="especialidadesturnos.html" className="mt-4 inline-block rounded-xl bg-gradient-to-br from-bootstrap to-celeste px-5 py-2.5 font-semibold text-white transition hover:-translate-y-0.5">
              Sacar mi turno <i className="bi bi-arrow-right" />
            </a>
          </div>
          <Celular actual={actual} vuelta={vuelta} />
          </div>
        </Revelar>
      </div>
    </section>
  );
}

type PropsBoton = { icono: string; titulo: string; texto: string; activo: boolean; hecho: boolean; vuelta: number; onClick: () => void };

function BotonPaso({ icono, titulo, texto, activo, hecho, vuelta, onClick }: PropsBoton) {
  return (
    <button type="button" role="tab" aria-selected={activo} onClick={onClick}
      className={`relative flex w-full items-center gap-3.5 overflow-hidden rounded-[14px] border bg-white px-3 py-2.5 md:px-4 md:py-3.5 text-left transition-[border-color,box-shadow,transform] duration-400 ease-[var(--ease-suave)]
        ${activo ? 'border-acento shadow-[0_10px_24px_rgba(31,78,121,0.12)] md:translate-x-1.5' : 'border-[#e3eaf3] hover:border-[#bcd3ec]'}`}>
      <span className={`flex size-[38px] md:size-11 shrink-0 items-center justify-center rounded-xl text-[17px] md:text-xl transition
        ${activo ? 'bg-gradient-to-tr from-[#003a8f] to-[#43adff] text-white' : hecho ? 'bg-[#e8f8ee] text-[#1e7e34]' : 'bg-[#eef4fb] text-gris'}`}>
        <i className={`bi ${icono}`} />
      </span>
      <span className="flex flex-col">
        <strong className="text-[15.5px] text-tinta">{titulo}</strong>
        <small className={`text-[13.5px] text-gris ${activo ? '' : 'max-md:hidden'}`}>{texto}</small>
      </span>
      {/* Barra que se llena mientras dura el paso */}
      {activo && <span key={vuelta} className="absolute bottom-0 left-0 h-[3px] w-0 bg-gradient-to-r from-[#003a8f] to-[#43adff] animate-[barra_4s_linear_forwards]" />}
    </button>
  );
}

/* ---------- Celular dibujado (solo ilustrativo) ---------- */
// Piezas animadas de las escenas. "d" es el segundo en que ocurre la acción.
const Toque = () => (
  <span className="pointer-events-none absolute top-1/2 left-1/2 -mt-[17px] -ml-[17px] size-[34px] rounded-full border-2 border-white/90 bg-azul/35 opacity-0 animate-[toque_0.7s_ease_calc(var(--d)_-_0.35s)_forwards]" />
);
// d: segundo en que ocurre; children: lo que se muestra
type PiezaAnimada = { d: number; className?: string; children?: ReactNode };
const Objetivo = ({ d, boton = false, className = '', children }: PiezaAnimada & { boton?: boolean }) => (
  <div style={{ '--d': `${d}s` } as CSSProperties} className={`relative ${boton ? 'animate-[presion_0.35s_ease_var(--d)_forwards]' : 'animate-[seleccion_0.35s_ease_var(--d)_forwards]'} ${className}`}>
    {children}<Toque />
  </div>
);
const Aparece = ({ d, className = '', children }: PiezaAnimada) => (
  <div style={{ '--d': `${d}s` } as CSSProperties} className={`translate-y-2 opacity-0 animate-[mostrar_0.4s_ease_var(--d)_forwards] ${className}`}>{children}</div>
);

const caja = 'rounded-[9px] border-[1.5px] border-[#e3eaf3] bg-white text-tinta';
const boton = 'rounded-[10px] p-[11px] text-center text-sm font-semibold text-white';
const Titulo = ({ children }: { children: ReactNode }) => <p className="m-0 text-center text-base font-bold text-azul">{children}</p>;
const Sub = ({ children }: { children: ReactNode }) => <p className="-mt-1.5 mb-0.5 text-center text-xs text-gris">{children}</p>;
const Medico = ({ titulo, texto }: { titulo: string; texto: string }) => (
  <>
    <img src="img/palacio2.jpeg" alt="" className="size-[46px] rounded-full object-cover object-top" />
    <span className="flex flex-col text-[13px] leading-[1.3]"><strong>{titulo}</strong><small className="text-[11.5px] opacity-80">{texto}</small></span>
  </>
);

const ESCENAS = [
  <>
    <Titulo>Agendar turno</Titulo>
    <Sub>Ingresá tu DNI para comenzar</Sub>
    <div className="h-11 rounded-[10px] border-2 border-acento bg-white px-3 py-[9px] font-mono text-base text-tinta">
      <span className="inline-block w-0 overflow-hidden whitespace-nowrap border-r-2 border-acento align-bottom animate-[tipeo_1.2s_steps(8)_0.4s_forwards,cursor_0.8s_step-end_infinite]">12345678</span>
    </div>
    <Objetivo d={1.9} boton className={`${boton} bg-gradient-to-br from-azul-medio to-acento`}>Continuar <i className="bi bi-arrow-right" /></Objetivo>
    <Aparece d={2.5} className="rounded-lg bg-[#e8f8ee] p-[7px] text-center text-[13px] text-[#1e7e34]"><i className="bi bi-person-check-fill" /> Paciente reconocido</Aparece>
  </>,
  <>
    <Titulo>Especialidad</Titulo>
    <div className="grid grid-cols-2 gap-2 text-center text-[12.5px]">
      <Objetivo d={1.4} className={`${caja} col-span-2 px-1 py-[9px]`}>Otorrinolaringología</Objetivo>
      {['Cardiología', 'Dermatología', 'Neurología', 'Odontología'].map((e) => <div key={e} className={`${caja} px-1 py-[9px]`}>{e}</div>)}
    </div>
  </>,
  <>
    <Titulo>Profesionales</Titulo>
    <Sub>Otorrinolaringología</Sub>
    <Objetivo d={1.4} className={`${caja} flex items-center gap-2.5 rounded-xl p-2.5`}>
      <Medico titulo="Dr. Gastón A. Palacio" texto="Todas las obras sociales" />
    </Objetivo>
  </>,
  <>
    <Titulo>Fecha y hora</Titulo>
    <div className="grid grid-cols-3 gap-2 text-[17px] font-bold [&>*]:flex [&>*]:flex-col [&>*]:items-center [&>*]:rounded-[10px] [&>*]:border-[1.5px] [&>*]:py-[7px] [&_b]:text-[10px] [&_b]:opacity-70">
      <Objetivo d={1} className="border-[#e3eaf3] bg-white"><b>LUN</b>16</Objetivo>
      <div className="border-[#e3eaf3] bg-white"><b>MAR</b>17</div>
      <div className="border-[#f3b4b4] bg-[#fdecec] text-[#b42318]"><b>LUN</b>23<em className="text-[9px] font-bold uppercase not-italic">Feriado</em></div>
    </div>
    <Aparece d={1.5} className="grid grid-cols-2 gap-2 text-center text-[13px] font-semibold">
      {['16:00', '16:30', '17:00', '17:30'].map((h) =>
        h === '16:30'
          ? <Objetivo key={h} d={2.3} className={`${caja} p-2`}>{h}</Objetivo>
          : <div key={h} className={`${caja} p-2`}>{h}</div>)}
    </Aparece>
  </>,
  <>
    <div className={`${caja} flex items-center gap-2.5 rounded-xl p-2.5`}>
      <Medico titulo="Lunes 16 · 16:30 hs" texto="Dr. Gastón A. Palacio" />
    </div>
    <Objetivo d={0.9} boton className={`${boton} bg-gradient-to-br from-[#28a745] to-[#20c997]`}>Confirmar turno</Objetivo>
    <Aparece d={1.5} className="mt-1.5 flex flex-col items-center gap-1 text-center text-azul">
      <span className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-[#28a745] to-[#20c997] text-[30px] text-white"><i className="bi bi-check-lg" /></span>
      <strong>¡Turno confirmado!</strong>
      <small className="text-xs text-gris"><i className="bi bi-file-earmark-arrow-down" /> Comprobante descargado</small>
    </Aparece>
  </>,
];

function Celular({ actual, vuelta }: { actual: number; vuelta: number }) {
  return (
    <div aria-hidden="true" className="flex justify-center max-md:-order-1">
      <div className="relative h-[460px] w-[240px] rounded-[34px] bg-[#0f1c33] p-3 shadow-[0_24px_50px_rgba(15,28,51,0.25)] md:h-[510px] md:w-[260px] md:rounded-[38px] lg:h-[540px] lg:w-[280px]
        before:absolute before:top-[18px] before:left-1/2 before:z-10 before:h-1.5 before:w-[70px] before:-translate-x-1/2 before:rounded-md before:bg-[#26354f]">
        <div className="relative h-full overflow-hidden rounded-[28px] bg-gradient-to-b from-[#f3f8fd] to-[#e9f0f7]">
          <div className="flex items-center gap-2 bg-azul px-4 pt-[30px] pb-3 text-[13px] font-semibold text-white">
            <img src="logoNUEVO.png" alt="" className="size-[22px] rounded bg-white" /> Turnos online
          </div>
          <div className="flex justify-center gap-2 pt-3 pb-1">
            {PASOS.map((_, i) => <i key={i} className={`h-[5px] w-[22px] rounded-[3px] transition-colors duration-400 ${i <= actual ? 'bg-acento' : 'bg-[#d5e0ec]'}`} />)}
          </div>
          {ESCENAS.map((escena, i) => (
            <div key={i === actual ? `activa-${vuelta}` : i}
              className={`absolute inset-x-3.5 top-24 bottom-3.5 flex flex-col gap-2.5 transition-[opacity,transform] duration-450 ease-[var(--ease-suave)] md:top-[100px] ${i === actual ? 'opacity-100' : 'pointer-events-none translate-x-6 opacity-0 [&_*]:!animate-none'}`}>
              {escena}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
