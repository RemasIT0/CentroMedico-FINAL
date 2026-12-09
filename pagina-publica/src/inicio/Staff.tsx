import Revelar from '../componentes/Revelar';
import { STAFF } from '../datos/medicos';
import type { MedicoDelStaff } from '../datos/medicos';
import { TituloSeccion } from './comunes';

// Staff médico: en computadora, tarjetas con foto grande (4 por fila);
// en celulares, uno debajo del otro con la foto al costado.
export default function Staff() {
  return (
    <section id="profesionales" className="bg-gradient-to-b from-[#f8f9fb] to-[#eef2f7] py-20">
      <div className="contenedor">
        <TituloSeccion className="mb-6 md:mb-10">Staff Médico</TituloSeccion>
        <div className="grid gap-x-6 gap-y-3 md:grid-cols-4 md:gap-y-6">
          {STAFF.map((medico, i) => (
            <Revelar key={medico.nombre} retraso={(i % 4) * 0.08}>
              <TarjetaMedico {...medico} />
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

function TarjetaMedico({ id, nombre, especialidad, foto, horarios, cobertura }: MedicoDelStaff) {
  const turnos = id ? `especialidadesturnos.html?medico=${id}` : 'especialidadesturnos.html';
  return (
    <div className="group flex h-full overflow-hidden rounded-[14px] md:rounded-2xl bg-white shadow-[0_10px_25px_rgba(0,0,0,0.08)] transition-all duration-350 max-md:flex-row md:flex-col md:hover:-translate-y-2.5 hover:shadow-[0_20px_40px_rgba(0,0,0,0.12)]">
      <div className="shrink-0 overflow-hidden max-md:w-[104px]">
        {foto ? (
          <img src={foto} alt={nombre} className="h-full min-h-[150px] w-full object-cover object-top transition duration-600 ease-[var(--ease-suave)] group-hover:scale-[1.04] md:h-80" />
        ) : (
          <div className="flex h-full min-h-[150px] md:h-80 items-center justify-center bg-borde text-5xl text-gris"><i className="bi bi-person" /></div>
        )}
      </div>

      <div className="flex grow flex-col p-[12px_14px] md:p-5">
        <span className="mb-1.5 md:mb-2.5 rounded-full bg-acento/10 px-[9px] py-[3px] md:px-3 md:py-1.5 text-[11px] md:text-xs font-semibold text-acento max-md:self-start">{especialidad}</span>
        <div className="mb-1 md:mb-2.5 text-[15px] md:text-lg font-bold text-tinta">{nombre}</div>
        <div className="grow text-[12.5px] md:text-sm leading-[1.4] md:leading-normal text-gris-claro">
          {horarios.map(([dias, horas]) => (
            <div key={dias}><strong className="text-[#2c3e50]">{dias}</strong>{horas && <div>{horas}</div>}</div>
          ))}
          {cobertura && <span className="mt-1 md:mt-2 inline-block font-medium text-acento">{cobertura}</span>}
        </div>
        <a href={turnos} className="mt-2 md:mt-[15px] block rounded-[10px] bg-gradient-to-br from-acento to-celeste p-2 md:p-3 text-center text-sm md:text-base font-semibold text-white transition-all duration-300 hover:from-primario hover:to-acento">
          Turnos
        </a>
      </div>
    </div>
  );
}
