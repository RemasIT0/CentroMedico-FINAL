import Revelar from '../componentes/Revelar';
import { CONSULTAS, ESTUDIOS, CIRUGIAS, COLORES } from '../datos/sitio';
import { TituloSeccion, DeslizaParaVerMas } from './comunes';

// Cuadradito de color con el ícono de la especialidad
const IconoColor = ({ icono, color, className = '' }: { icono: string; color: string; className?: string }) => (
  <div className={`flex size-[42px] shrink-0 items-center justify-center rounded-[10px] transition duration-300 ${COLORES[color]} ${className}`}>
    <i className={icono} />
  </div>
);

// Tarjetas de especialidades con el botón "Reservar turno"
export function Consultas() {
  return (
    <section id="consultas" className="bg-[#f8f9fa] py-12">
      <div className="contenedor">
        <TituloSeccion className="text-primario mb-6 md:mb-12"><i className="fa-solid fa-stethoscope" /> Consultas Médicas</TituloSeccion>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
          {CONSULTAS.map((c, i) => (
            <Revelar key={c.nombre} retraso={(i % 3) * 0.08}>
              <div className="group flex h-full flex-col rounded-md border border-black/[0.175] bg-white px-2.5 py-4 md:p-6 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-[0_10px_25px_rgba(31,78,121,0.1)]">
                <IconoColor icono={c.icono} color={c.color} className="mx-auto mb-2 md:mb-[15px] group-hover:scale-110" />
                <h5 className="text-sm md:text-[17px] mb-2">{c.nombre}</h5>
                <a href={`especialidadesturnos.html?especialidad=${c.especialidad}`}
                  className="mt-2 md:mt-4 rounded-md bg-bootstrap px-2 py-1.5 md:px-3 text-[13px] md:text-base text-white transition hover:bg-[#0b5ed7]">
                  Reservar turno
                </a>
              </div>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

// Estudios por especialidad (en celulares, carrusel)
export function Estudios() {
  return (
    <section id="estudios" className="bg-[#f8f9fa] py-12">
      <div className="contenedor">
        <TituloSeccion className="text-primario mb-6 md:mb-12">Estudios Médicos</TituloSeccion>
        <DeslizaParaVerMas />
        <div className="grid gap-6 md:grid-cols-2 carrusel-movil">
          {ESTUDIOS.map((e, i) => (
            <Revelar key={e.nombre} retraso={(i % 2) * 0.08}>
              <div className="h-full rounded-[14px] border border-[#e6edf5] bg-white p-6 transition duration-[250ms] hover:-translate-y-1 hover:shadow-[0_10px_25px_rgba(31,78,121,0.08)]">
                <div className="mb-3.5 flex items-center gap-3">
                  <IconoColor icono={e.icono} color={e.color} />
                  <h5 className="m-0 flex-1 text-[17px]">{e.nombre}</h5>
                </div>
                <ul className="lista-puntos">{e.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

// Cirugías por especialidad (en celulares, carrusel)
export function Cirugias() {
  return (
    <section id="cirugias" className="bg-[#f8f9fa] py-12">
      <div className="contenedor">
        <TituloSeccion className="text-primario mb-6 md:mb-12">Cirugías</TituloSeccion>
        <DeslizaParaVerMas />
        <div className="grid gap-6 md:grid-cols-3 carrusel-movil">
          {CIRUGIAS.map((c, i) => (
            <Revelar key={c.nombre} retraso={((i % 3) + 1) * 0.1}>
              <div className="h-full rounded-[14px] border border-[#e6edf5] bg-white p-[22px] transition duration-300 hover:-translate-y-[5px] hover:shadow-[0_10px_25px_rgba(0,0,0,0.08)]">
                <h5 className="mb-3 text-[17px] font-semibold text-tinta">{c.nombre}</h5>
                <ul className="lista-puntos">{c.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}
