import { CENTRO } from '../datos/sitio';
import Mapa from './Mapa';
import Revelar from './Revelar';
import type { ElementType, ReactNode } from 'react';

const Titulo = ({ children }: { children: ReactNode }) => <h5 className="text-[17px] text-white mb-[15px]">{children}</h5>;
const enlace = 'text-[#ccc] hover:text-acento transition-colors';

// Pie de página de las dos páginas (en el inicio aparece con animación y texto un poco más grande)
export default function PiePagina({ inicio = false }: { inicio?: boolean }) {
  const Contenedor: ElementType = inicio ? Revelar : 'footer';
  const extra = inicio ? { as: 'footer', id: 'contacto' } : {};
  return (
    <Contenedor {...extra} className={`bg-noche text-[#ccc] py-[60px] [&_p]:mb-4 ${inicio ? '' : 'text-sm'}`}>
      <div className="contenedor">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6">
          <div className="col-span-2 md:col-span-1">
            <img src="logoNUEVO.png" alt="CMP" className="h-[60px] mb-2.5" />
            <Titulo>{CENTRO.nombre}</Titulo>
            <p>Brindamos atención médica de calidad con profesionales especializados para cuidar tu salud y la de tu familia.</p>
          </div>

          <div className="col-span-2 md:col-span-1">
            <Titulo>Contacto</Titulo>
            {/* TELÉFONO: a confirmar por el centro (completar cuando esté confirmado) */}
            <p><i className="bi bi-envelope-fill" /> <a href={`mailto:${CENTRO.email}`} className={enlace}>{CENTRO.email}</a></p>
            <p>
              <i className="bi bi-geo-alt-fill" />{' '}
              <a href={`https://www.google.com/maps?q=${encodeURIComponent(CENTRO.mapa.direccion)}`} target="_blank" rel="noopener" className={enlace}>
                {CENTRO.direccion}<br />{CENTRO.ciudad}
              </a>
            </p>
          </div>

          <div>
            <Titulo>Horarios</Titulo>
            {CENTRO.horarios.map((h) => <p key={h}>{h}</p>)}
          </div>

          <div>
            <Titulo>Redes Sociales</Titulo>
            <div className="flex gap-2.5">
              {CENTRO.redes.map((red) => (
                <a key={red.nombre} href={red.url} target="_blank" rel="noopener" aria-label={red.nombre}
                  className="inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-lg text-white transition hover:bg-acento hover:-translate-y-[3px]">
                  <i className={red.icono} />
                </a>
              ))}
              {/* WHATSAPP: a confirmar por el centro */}
            </div>
          </div>
        </div>

        <div className="mt-6"><Mapa /></div>

        <div className="mt-[30px] flex flex-col items-center gap-1.5 border-t border-white/10 pt-[18px] text-center text-[13px] text-[#9aa8bb]">
          <span>&copy; 2026 {CENTRO.nombre}. Todos los derechos reservados.</span>
          <span>
            Frontend desarrollado por Ever Molina y Jimena Costilla &middot; Instituto Superior San Cristóbal (ISSC)<br />
            <i className="bi bi-envelope" /> <a href="mailto:jimyeve02@gmail.com" className={enlace}>jimyeve02@gmail.com</a><br />
            Backend desarrollado por Javier Ayres
          </span>
        </div>
      </div>
    </Contenedor>
  );
}
