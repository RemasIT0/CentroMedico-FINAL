import { useCallback, useEffect, useRef, useState } from 'react';
import Encabezado from '../componentes/Encabezado';
import PiePagina from '../componentes/PiePagina';
import { api } from '../api/turnos';
import type { MedicoWeb, Paciente } from '../api/turnos';
import { leerPreseleccion, nombreCompleto } from '../lib/turnos';
import { descargarComprobante } from '../lib/comprobante';
import PasoDni from './PasoDni';
import PasoEspecialidad from './PasoEspecialidad';
import PasoMedico from './PasoMedico';
import PasoFechaHora from './PasoFechaHora';
import PasoConfirmar from './PasoConfirmar';

// Asistente de turnos: DNI, especialidad, médico, fecha y hora, confirmar.
// Si viene ?especialidad= o ?medico= en la URL, saltea esos pasos.

// lo elegido hasta ahora
export type TurnoEnCurso = {
  paciente: Paciente | null; dni: string; especialidad: string;
  medico: MedicoWeb | null; fecha: string; hora: string;
};

const NOMBRES_PASOS = ['DNI', 'Especialidad', 'Médico', 'Fecha/Hora', 'Confirmar'];

// Maneja los pasos del asistente
export default function Turnos() {
  const [preseleccion, setPreseleccion] = useState(leerPreseleccion);
  const [paso, setPaso] = useState(1);
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [especialidad, setEspecialidad] = useState('');
  const [medico, setMedico] = useState<MedicoWeb | null>(null);
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [confirmado, setConfirmado] = useState(false);
  // contadores para recargar los pasos
  const [vez, setVez] = useState(0);
  const [recargaDias, setRecargaDias] = useState(0);
  const [recargaHoras, setRecargaHoras] = useState(0);
  const [reinicios, setReinicios] = useState(0);
  const [sinTransicion, setSinTransicion] = useState(false);

  const pasoActual = useRef(1);
  const asistente = useRef<HTMLDivElement>(null);
  const pantallas = useRef<(HTMLDivElement | null)[]>([]);

  const irAlPaso = useCallback((destino: number) => {
    const desde = pasoActual.current;
    // al paso 4 desde atrás recalcula días; desde el 5 solo recarga horarios
    if (destino === 4 && desde < 4) {
      setFecha(''); setHora('');
      setRecargaDias((n) => n + 1);
    }
    if (destino === 4 && desde === 5) setRecargaHoras((n) => n + 1);
    pasoActual.current = destino;
    setPaso(destino);
    setVez((n) => n + 1);
  }, []);

  // al cambiar de paso, sube hasta el asistente
  useEffect(() => {
    if (!vez) return;
    const pantalla = pantallas.current[paso - 1];
    if (pantalla) pantalla.scrollTop = 0;
    const alturaEncabezado = document.querySelector('header')?.offsetHeight ?? 0;
    const arriba = asistente.current?.getBoundingClientRect().top ?? 0;
    if (arriba < alturaEncabezado || arriba > window.innerHeight * 0.35) {
      window.scrollTo({ top: window.scrollY + arriba - alturaEncabezado - 12, behavior: 'smooth' });
    }
  }, [vez, paso]);

  // encontró al paciente: saltea lo que ya vino elegido
  function alEncontrarPaciente(encontrado: Paciente) {
    setPaciente(encontrado);
    if (preseleccion.especialidad) setEspecialidad(preseleccion.especialidad);
    if (preseleccion.medico) {
      setMedico(preseleccion.medico);
      irAlPaso(4);
    } else {
      irAlPaso(preseleccion.especialidad ? 3 : 2);
    }
  }

  // Elige especialidad y pasa al 3
  function elegirEspecialidad(nombre: string) {
    if (nombre !== especialidad) setMedico(null);
    setEspecialidad(nombre);
    setTimeout(() => irAlPaso(3), 300);
  }

  // Elige médico y pasa al 4
  function elegirMedico(elegido: MedicoWeb) {
    setMedico(elegido);
    setTimeout(() => irAlPaso(4), 300);
  }

  // el turno armado
  const turno: TurnoEnCurso = { paciente, dni: paciente?.dni ?? '', especialidad, medico, fecha, hora };

  // datos para el PDF
  const comprobante = () => descargarComprobante({ ...turno, paciente: paciente!, medico: medico! });

  // Guarda el turno
  async function confirmarTurno() {
    await api.guardarTurno({ dni: paciente!.dni, especialidad, medicoId: medico!.id, medicoNombre: medico!.nombre, fecha, hora });
    comprobante();
    setConfirmado(true);
  }

  // Sacar otro turno: vuelve al paso 1 vacío
  function reiniciar() {
    setSinTransicion(true);
    setPaciente(null); setEspecialidad(''); setMedico(null); setFecha(''); setHora('');
    setConfirmado(false);
    setPreseleccion({ especialidad: null, medico: null });
    setReinicios((n) => n + 1);
    history.replaceState(null, '', window.location.pathname);
    irAlPaso(1);
    requestAnimationFrame(() => requestAnimationFrame(() => setSinTransicion(false)));
  }

  // Vuelve un paso
  const atras = () => irAlPaso(Math.max(1, paso - 1));

  const pasos = [
    <PasoDni key={reinicios} activo={paso === 1} preseleccion={preseleccion} onPacienteEncontrado={alEncontrarPaciente} />,
    <PasoEspecialidad activo={paso === 2} especialidad={especialidad} onElegir={elegirEspecialidad} onAtras={atras} />,
    <PasoMedico activo={paso === 3} vez={vez} especialidad={especialidad} medico={medico} onElegir={elegirMedico} onAtras={atras} />,
    <PasoFechaHora activo={paso === 4} medico={medico} fecha={fecha} hora={hora} setFecha={setFecha} setHora={setHora}
      recargaDias={recargaDias} recargaHoras={recargaHoras} onContinuar={() => irAlPaso(5)} onAtras={atras} />,
    <PasoConfirmar vez={vez} turno={turno} confirmado={confirmado} onConfirmar={confirmarTurno}
      onDescargar={comprobante} onOtroTurno={reiniciar} onAtras={atras} />,
  ];

  return (
    <>
      <Encabezado azul />
      <section className="flex min-h-[70vh] items-center justify-center bg-gradient-to-br from-[azure] to-[#e9ecef] px-5 py-[30px]">
        <div ref={asistente} className="mx-auto my-2.5 w-[96%] max-w-[820px] min-[481px]:my-5 min-[481px]:w-[95%] animate-[entrada_0.6s_var(--ease-suave)_backwards]">
          <BarraDePasos paso={paso} confirmado={confirmado} />

          {paciente && (
            <p aria-live="polite" className="animate-aparecer mx-auto -mt-3.5 mb-3.5 w-fit max-w-full rounded-full border border-[#d5e0ec] bg-white px-3.5 py-1.5 text-center text-sm text-tinta shadow-[0_4px_12px_rgba(0,58,135,0.06)]">
              <i className="bi bi-person-check-fill mr-1 text-[#28a745]" /> Paciente: <strong>{nombreCompleto(paciente)}</strong> · DNI {paciente.dni}
            </p>
          )}

          {/* recuadro de los pasos */}
          <div className="relative min-h-[clamp(440px,calc(100vh-190px),680px)] overflow-hidden rounded-[20px] bg-white shadow-[0_15px_40px_rgba(0,58,135,0.12)] min-[481px]:min-h-[clamp(460px,calc(100vh-200px),680px)] min-[769px]:min-h-[clamp(500px,calc(100vh-230px),680px)]">
            {pasos.map((contenido, i) => (
              <div key={i} ref={(el) => { pantallas.current[i] = el; }}
                className={`absolute inset-[20px_15px] flex scroll-pb-[100px] flex-col items-center gap-4 overflow-y-auto text-center min-[481px]:inset-[25px_20px] min-[769px]:inset-[30px]
                  ${sinTransicion ? '' : 'transition-[opacity,transform] duration-[350ms,450ms] ease-[ease,var(--ease-suave)]'}
                  ${paso === i + 1 ? 'visible z-10 translate-y-0 opacity-100' : 'pointer-events-none invisible z-[1] translate-y-5 opacity-0'}`}>
                {contenido}
              </div>
            ))}
          </div>
        </div>
      </section>
      <PiePagina />
    </>
  );
}

// Barra de progreso
function BarraDePasos({ paso, confirmado }: { paso: number; confirmado: boolean }) {
  return (
    <div className="relative mb-7 flex justify-between">
      {/* línea gris y línea azul de avance */}
      <div className="absolute top-[18px] right-[10%] left-[10%] z-[1] h-1.5 rounded-[3px] bg-borde">
        <div className="h-full rounded-[3px] bg-gradient-to-r from-azul to-acento transition-[width] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]"
          style={{ width: `${((paso - 1) / (NOMBRES_PASOS.length - 1)) * 100}%` }} />
      </div>
      {NOMBRES_PASOS.map((nombre, i) => {
        const numero = i + 1;
        const hecho = numero < paso || (confirmado && numero === paso);
        const actual = numero === paso && !hecho;
        return (
          <div key={nombre} className="relative z-[3] flex flex-1 flex-col items-center">
            <span className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold transition duration-300
              ${hecho ? 'border-azul bg-azul text-white' : actual ? 'border-azul bg-white text-azul shadow-[0_0_0_4px_rgba(0,58,135,0.1)] animate-pulso' : 'border-borde bg-white text-gris-claro'}`}>
              {numero}
            </span>
            <span className={`mt-2 text-[11px] min-[481px]:text-xs transition ${actual ? 'font-semibold text-azul' : 'text-gris-claro'}`}>{nombre}</span>
          </div>
        );
      })}
    </div>
  );
}
