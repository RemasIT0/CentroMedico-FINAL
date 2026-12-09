import { MEDICOS_POR_ESPECIALIDAD } from '../datos/medicos';
import type { MedicoWeb } from '../api/turnos';
import { CabeceraPaso, Botonera, BotonAtras, FotoMedico, accesibleConTeclado } from './ui';

// Paso 3: elegir el profesional de la especialidad elegida
type Props = {
  activo: boolean; vez: number; especialidad: string; medico: MedicoWeb | null;
  onElegir: (medico: MedicoWeb) => void; onAtras: () => void;
};

export default function PasoMedico({ activo, vez, especialidad, medico, onElegir, onAtras }: Props) {
  const medicos = MEDICOS_POR_ESPECIALIDAD[especialidad] || [];
  return (
    <>
      <CabeceraPaso icono="bi-person-badge" titulo="Seleccionar Profesional" activo={activo}>
        Médicos disponibles en {especialidad || '-'}
      </CabeceraPaso>
      {/* "vez" cambia cada vez que se entra al paso: las tarjetas vuelven a aparecer animadas */}
      <div key={vez} className="flex w-full max-w-[600px] flex-col gap-3 text-left">
        {medicos.map((m, i) => {
          const elegido = medico?.id === m.id;
          return (
            <div key={m.id} {...accesibleConTeclado(() => onElegir(m))} style={{ animationDelay: `${i * 35}ms` }}
              className={`animate-aparecer flex cursor-pointer items-center gap-3.5 rounded-xl border-2 p-3.5 transition duration-250
                ${elegido ? 'border-azul bg-azul text-white' : 'border-borde bg-[#f8f9fa] hover:-translate-y-0.5 hover:border-acento hover:bg-[#f0f7ff] hover:shadow-[0_6px_16px_rgba(0,58,135,0.08)]'}`}>
              <FotoMedico medico={m} />
              <div className="flex-1">
                <div className="text-[15px] font-semibold">{m.nombre}</div>
                <div className="text-[13px] opacity-85">{especialidad}{m.nota && ` · ${m.nota}`}</div>
                <div className={`text-[0.8rem] ${elegido ? 'text-white/85' : 'text-[#666]'}`}>{m.horario}</div>
              </div>
            </div>
          );
        })}
      </div>
      <Botonera><BotonAtras onClick={onAtras} /></Botonera>
    </>
  );
}
