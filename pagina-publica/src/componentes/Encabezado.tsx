import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { CONFIG } from '../api/turnos';

const SECCIONES = [['Inicio', ''], ['Servicios', '#servicios'], ['Profesionales', '#profesionales'], ['Contacto', '#contacto']];

// Encabezado de las dos páginas. En la página de turnos ("azul") tiene fondo azul;
// en el inicio es blanco, fijo arriba y marca más la sombra al bajar.
export default function Encabezado({ azul = false }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [bajo, setBajo] = useState(false);

  useEffect(() => {
    const alBajar = () => setBajo(window.scrollY > 20);
    alBajar();
    window.addEventListener('scroll', alBajar, { passive: true });
    return () => window.removeEventListener('scroll', alBajar);
  }, []);

  // En el inicio los enlaces bajan a la sección; en turnos llevan al inicio.
  // Con el menú de celular abierto: primero se cierra y después se baja (sin saltos).
  const irA = (e: MouseEvent<HTMLAnchorElement>, ancla: string) => {
    if (azul || !menuAbierto) return setMenuAbierto(false);
    e.preventDefault();
    setMenuAbierto(false);
    requestAnimationFrame(() => {
      if (ancla) document.querySelector(ancla)?.scrollIntoView({ behavior: 'smooth' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
      history.replaceState(null, '', ancla || '#');
    });
  };

  const colorEnlace = azul ? 'text-white hover:text-[#9cc9ff] max-lg:hover:text-white' : 'text-[#111] hover:text-bootstrap';

  return (
    <header className={`${azul ? 'sticky bg-azul' : 'fixed bg-white'} top-0 inset-x-0 z-[1030] py-2.5 transition-shadow duration-300 ${bajo && !azul ? 'shadow-[0_5px_20px_rgba(0,0,0,0.08)]' : 'shadow-[0_4px_20px_rgba(0,0,0,0.06)]'}`}>
      <nav className="contenedor flex flex-wrap items-center justify-between">
        <a href={azul ? 'index.html' : '#'} className={`flex items-center gap-2 py-1.5 mr-4 text-xl ${azul ? 'text-white' : 'text-[#111]'}`}>
          <img src="logoNUEVO.png" alt="Logo" width="50" />
          <span><b>Centro</b> Medico <b>Palacio</b></span>
        </a>

        <button type="button" onClick={() => setMenuAbierto(!menuAbierto)} aria-label="Abrir menú" aria-expanded={menuAbierto}
          className="lg:hidden bg-white rounded-md px-3 py-1 text-[2rem] leading-none text-bootstrap">
          <i className="bi bi-list" />
        </button>

        <div className={`${menuAbierto ? 'flex' : 'hidden'} lg:flex max-lg:basis-full max-lg:flex-col items-center grow max-lg:mt-5 max-lg:p-[40px_30px] max-lg:rounded-3xl max-lg:backdrop-blur-lg max-lg:bg-gradient-to-b max-lg:from-[rgba(42,124,199,0.97)] max-lg:to-[rgba(110,180,255,0.96)] max-lg:animate-bajar`}>
          <ul className="flex max-lg:flex-col gap-[22px] lg:gap-6 lg:ml-auto lg:mr-5 text-center">
            {SECCIONES.map(([nombre, ancla]) => (
              <li key={nombre}>
                <a href={azul ? `index.html${ancla}` : ancla || '#'} onClick={(e) => irA(e, ancla)}
                  className={`relative block py-2 lg:px-2 text-[17px] font-semibold max-lg:tracking-[1px] transition-all duration-300 max-lg:hover:scale-[1.03] ${colorEnlace}
                    after:absolute after:bottom-0.5 after:left-1/2 after:h-0.5 after:w-0 after:bg-current after:transition-all after:duration-300 after:ease-[var(--ease-suave)] hover:after:left-[20%] hover:after:w-3/5`}>
                  {nombre}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex max-lg:flex-col max-lg:self-stretch items-center max-lg:items-stretch gap-2.5 max-lg:mt-[25px]">
            {/* Lleva al ingreso del panel de administración (pide correo y contraseña) */}
            <a href={CONFIG.urlPanelAdmin}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[14px] border-2 px-5 py-3 font-semibold transition-all duration-300 hover:-translate-y-0.5 max-lg:py-3.5 max-lg:text-lg max-lg:bg-white max-lg:text-bootstrap max-lg:border-white
                ${azul ? 'border-white/75 text-white hover:bg-white/15 hover:border-white' : 'border-bootstrap bg-white text-bootstrap hover:bg-[#eef4ff] hover:border-[#0b5ed7] hover:text-[#0b5ed7]'}`}>
              <i className="bi bi-lock-fill" /> Área privada
            </a>
            <a href="especialidadesturnos.html"
              className="rounded-[14px] bg-gradient-to-br from-bootstrap to-celeste hover:from-[#0b5ed7] hover:to-[#1f8fff] px-[30px] py-3.5 text-center font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 max-lg:text-lg">
              Turnos
            </a>
          </div>
        </div>
      </nav>

    </header>
  );
}
