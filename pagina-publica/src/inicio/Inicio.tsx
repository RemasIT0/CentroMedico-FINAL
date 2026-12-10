import { useEffect, useState } from 'react';
import Encabezado from '../componentes/Encabezado';
import PiePagina from '../componentes/PiePagina';
import Revelar, { useAlVerse } from '../componentes/Revelar';
import { SERVICIOS, CONTADORES } from '../datos/sitio';
import { Consultas, Estudios, Cirugias } from './Especialidades';
import Staff from './Staff';
import ComoFunciona from './ComoFunciona';
import { TituloSeccion, irASeccion } from './comunes';

// Página de inicio: arma las secciones en orden
export default function Inicio() {
  return (
    <>
      <Encabezado />
      <Portada />
      <Servicios />
      <Confianza />
      <Consultas />
      <Estudios />
      <Cirugias />
      <Staff />
      <ComoFunciona />
      <LlamadoAccion />
      <PiePagina inicio />
    </>
  );
}

// Portada con el botón de turnos
function Portada() {
  return (
    <section style={{ backgroundImage: 'url(img/hero.jpg)' }} className="relative flex min-h-screen items-center bg-cover bg-center pt-[110px] pb-[60px] max-lg:pt-[100px] max-lg:pb-[50px] before:absolute before:inset-0 before:bg-black/60">
      <div className="contenedor relative flex items-center justify-between gap-10 text-white max-lg:flex-col max-lg:gap-[25px] max-lg:text-center">
        <div className="flex flex-1 justify-center animate-[entrada_1s_var(--ease-suave)_backwards]">
          <img src="logoNUEVO.png" alt="Centro Médico Palacio" className="w-full max-w-[450px] max-lg:max-w-[240px] rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.35)] animate-flotar" />
        </div>
        <div className="flex-1 [&>*]:animate-entrada">
          <h1 className="text-[60px] max-lg:text-[42px] font-bold [animation-delay:0.15s]">Centro<br />Medico<br />Palacio</h1>
          <p className="[animation-delay:0.3s]">CMP nace con el propósito de ofrecer atención médica de alto nivel, respaldada por profesionales especializados y tecnología moderna.</p>
          <button type="button" onClick={() => irASeccion('servicios')}
            className="rounded-[25px] bg-[#ccc] px-[25px] py-2.5 text-black transition hover:bg-white hover:-translate-y-0.5 [animation-delay:0.45s]">
            Ver más
          </button>
        </div>
      </div>
    </section>
  );
}

// Servicios del centro
function Servicios() {
  return (
    <section id="servicios" className="py-[50px] md:py-20">
      <div className="contenedor">
        <Revelar className="text-center mb-6 md:mb-10">
          <h2 className="text-[32px] font-semibold tracking-[-0.5px]">Nuestros Servicios</h2>
          <p>Ofrecemos una amplia gama de servicios médicos para cuidar tu salud y la de tu familia</p>
        </Revelar>
        <div className="grid gap-3 md:grid-cols-3 md:gap-6">
          {SERVICIOS.map((s, i) => (
            <Revelar key={s.titulo} retraso={(i + 1) * 0.1}>
              <div onClick={() => irASeccion(s.seccion)}
                className="group h-full cursor-pointer rounded-[15px] border border-[#eee] bg-[#f8f9fb] p-[18px] md:p-[30px] transition duration-300 hover:-translate-y-[5px] hover:shadow-[0_10px_25px_rgba(0,0,0,0.08)] max-md:grid max-md:grid-cols-[40px_1fr] max-md:items-start max-md:gap-x-3.5">
                <div className={`${s.color} text-[26px] md:text-[28px] md:mb-3 max-md:row-span-3 max-md:mt-0.5 transition duration-300 group-hover:scale-110`}>
                  <i className={s.icono} />
                </div>
                <h5 className="text-[17px] mb-2">{s.titulo}</h5>
                <p className="max-md:mb-1.5">{s.texto}</p>
                <span className="font-medium text-acento">Ver más detalles →</span>
              </div>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

// Números del centro
function Confianza() {
  return (
    <section className="bg-white py-[60px] text-center">
      <div className="contenedor">
        <Revelar as="h3" className="text-[28px]">Atención médica de calidad</Revelar>
        <Revelar as="p" retraso={0.1} className="mb-6 md:mb-12">Más de 20 profesionales y tecnología moderna para brindarte el mejor cuidado.</Revelar>
        <div className="grid grid-cols-3">
          {CONTADORES.map((c, i) => (
            <Revelar key={c.texto} retraso={(i + 1) * 0.1}>
              <h4 className="text-[22px] md:text-[28px] font-bold text-primario"><Contador {...c} /></h4>
              <p className="text-[13px] md:text-base text-gris-claro">{c.texto}</p>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

// Número que cuenta desde 0 al aparecer
function Contador({ numero, prefijo = '', sufijo = '' }: { numero: number; prefijo?: string; sufijo?: string }) {
  const [ref, visto] = useAlVerse<HTMLSpanElement>({ threshold: 0.5, rootMargin: '0px' });
  const [valor, setValor] = useState(0);

  useEffect(() => {
    if (!visto) return;
    const inicio = performance.now();
    let cuadro = 0;
    const avanzar = (ahora: number) => {
      const progreso = Math.min((ahora - inicio) / 2000, 1);
      setValor(Math.floor((1 - (1 - progreso) ** 3) * numero));
      if (progreso < 1) cuadro = requestAnimationFrame(avanzar);
    };
    cuadro = requestAnimationFrame(avanzar);
    return () => cancelAnimationFrame(cuadro);
  }, [visto, numero]);

  return <span ref={ref}>{prefijo}{valor.toLocaleString('es-AR')}{sufijo}</span>;
}

// Cartel final para sacar turno
function LlamadoAccion() {
  return (
    <section className="bg-gradient-to-r from-[#003a8f] to-[#13adff] py-20 text-center text-white">
      <div className="contenedor">
        <TituloSeccion>¿Listo para cuidar tu salud?</TituloSeccion>
        <Revelar as="p" retraso={0.1}>Reservá tu turno ahora y accedé a atención médica de calidad</Revelar>
        <Revelar as="a" retraso={0.2} href="especialidadesturnos.html"
          className="inline-block rounded-[10px] bg-white px-[25px] py-3 font-semibold text-[#003a8f] hover:-translate-y-0.5 hover:shadow-[0_10px_25px_rgba(0,0,0,0.18)]">
          Sacar turno ahora →
        </Revelar>
      </div>
    </section>
  );
}
