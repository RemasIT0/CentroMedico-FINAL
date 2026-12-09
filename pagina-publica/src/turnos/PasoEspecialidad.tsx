import { ESPECIALIDADES } from '../datos/medicos';
import { CabeceraPaso, Botonera, BotonAtras } from './ui';

// Paso 2: elegir la especialidad
type Props = { activo: boolean; especialidad: string; onElegir: (nombre: string) => void; onAtras: () => void };

export default function PasoEspecialidad({ activo, especialidad, onElegir, onAtras }: Props) {
  return (
    <>
      <CabeceraPaso icono="bi-heart-pulse" titulo="Seleccionar Especialidad" activo={activo}>Elige el área médica que necesitas</CabeceraPaso>
      <div className="grid w-full max-w-[700px] grid-cols-2 gap-3 min-[769px]:grid-cols-3">
        {ESPECIALIDADES.map((nombre, i) => (
          <button key={nombre} type="button" onClick={() => onElegir(nombre)} style={{ animationDelay: `${i * 35}ms` }}
            className={`animate-aparecer [overflow-wrap:anywhere] rounded-xl border-2 px-1.5 py-3 text-[13px] font-medium transition min-[481px]:p-3.5 min-[481px]:text-sm
              ${nombre === especialidad ? 'border-azul bg-azul text-white' : 'border-borde bg-[#f8f9fa] text-[#444] hover:-translate-y-0.5 hover:border-acento hover:bg-[#f0f7ff]'}`}>
            {nombre}
          </button>
        ))}
      </div>
      <Botonera><BotonAtras onClick={onAtras} /></Botonera>
    </>
  );
}
