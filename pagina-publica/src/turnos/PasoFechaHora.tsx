import { useEffect, useRef, useState } from 'react';
import type { ReactNode, SyntheticEvent } from 'react';
import type { MedicoWeb } from '../api/turnos';
import type { DiaDeAtencion } from '../lib/turnos';
import { api, CONFIG } from '../api/turnos';
import { calcularDias, generarHorarios } from '../lib/turnos';
import { DIAS_CORTOS, MESES_CORTOS, deISO, diaYMes, fechaISO } from '../lib/fechas';
import { CabeceraPaso, Botonera, BotonAtras, Error, accesibleConTeclado, sacudir } from './ui';

const ESTILO_DIA: Record<DiaDeAtencion['estado'] | 'elegido', string> = {
  disponible: 'cursor-pointer border-borde bg-[#f8f9fa] hover:-translate-y-0.5 hover:border-acento hover:bg-[#f0f7ff]',
  elegido: 'cursor-pointer -translate-y-0.5 border-azul bg-azul text-white shadow-[0_4px_12px_rgba(0,58,135,0.25)]',
  'sin-turnos': 'cursor-not-allowed border-dashed border-[#ced4da] bg-[#f1f3f5] text-[#8a94a0] hover:border-[#adb5bd]',
  feriado: 'cursor-not-allowed border-[#f3b4b4] bg-[#fdecec] text-[#b42318] hover:border-[#e58c8c]',
};
const ESTILO_HORA = {
  libre: 'cursor-pointer border-borde bg-[#f8f9fa] text-[#444] hover:-translate-y-0.5 hover:border-acento hover:bg-[#f0f7ff]',
  elegida: 'border-azul bg-azul text-white',
  ocupada: 'cursor-not-allowed border-borde bg-[#f8f9fa] text-[#444] line-through opacity-45',
};
const icono = (clase: string) => <i className={`bi ${clase}`} />;

// Paso 4: elegir día y horario. Los feriados y los días sin turnos no se pueden elegir.
type Props = {
  activo: boolean;
  medico: MedicoWeb | null;
  fecha: string;
  hora: string;
  setFecha: (fecha: string) => void;
  setHora: (hora: string | ((antes: string) => string)) => void;
  recargaDias: number;
  recargaHoras: number;
  onContinuar: () => void;
  onAtras: () => void;
};

export default function PasoFechaHora({ activo, medico, fecha, hora, setFecha, setHora, recargaDias, recargaHoras, onContinuar, onAtras }: Props) {
  const [dias, setDias] = useState<DiaDeAtencion[] | null>(null);   // null mientras se buscan
  const [errorDias, setErrorDias] = useState(false);
  const [aviso, setAviso] = useState<DiaDeAtencion | null>(null);    // día no disponible que se tocó
  const [horarios, setHorarios] = useState<{ hora: string; ocupado: boolean }[]>([]);
  const [error, setError] = useState<ReactNode>(null);
  const seccionHoras = useRef<HTMLDivElement>(null);

  // Días de atención: se calculan cada vez que se llega a este paso desde los anteriores
  useEffect(() => {
    if (!medico) return;
    let vigente = true; // si se cambia de médico mientras se espera, se ignora la respuesta vieja
    setDias(null); setErrorDias(false); setAviso(null);
    calcularDias(medico)
      .then((d) => vigente && setDias(d))
      .catch(() => vigente && setErrorDias(true));
    return () => { vigente = false; };
  }, [medico, recargaDias]);

  // Horarios del día elegido (también se recargan al volver desde el paso 5)
  useEffect(() => {
    setHorarios([]);
    if (!medico || !fecha) return;
    let vigente = true;
    const todos = generarHorarios(medico, deISO(fecha));
    api.obtenerTurnosOcupados(medico.id, fecha)
      .then((ocupados) => {
        if (!vigente) return;
        setHorarios(todos.map((h) => ({ hora: h, ocupado: ocupados.includes(h) })));
        // Si el horario elegido ya no está libre (lo tomó otro paciente), se descarta
        setHora((h) => (h && (ocupados.includes(h) || !todos.includes(h)) ? '' : h));
      })
      .catch(() => vigente && setError(<>{icono('bi-exclamation-triangle-fill')} No pudimos consultar los horarios. Intentá nuevamente.</>));
    return () => { vigente = false; };
  }, [medico, fecha, recargaHoras, setHora]);

  function elegirDia({ date }: DiaDeAtencion) {
    setFecha(fechaISO(date));
    setHora('');
    setAviso(null);
    setError(null);
    setTimeout(() => seccionHoras.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 200);
  }

  // Al tocar un feriado o un día sin turnos: explica por qué no se puede elegir
  function avisarNoDisponible(dia: DiaDeAtencion, e: SyntheticEvent<HTMLElement>) {
    setFecha('');
    setHora('');
    setAviso(dia);
    sacudir(e.currentTarget);
  }

  const disponibles = dias?.filter((d) => d.estado === 'disponible').length ?? 0;
  const hayLibres = horarios.some((h) => !h.ocupado);

  return (
    <>
      <CabeceraPaso icono="bi-calendar-check" titulo="Elegir Fecha y Hora" activo={activo}>Disponibilidad para {medico?.nombre || '-'}</CabeceraPaso>

      <div className="mx-auto mb-5 w-full max-w-[700px] text-left">
        <Etiqueta icono="bi-calendar3">Próximos días disponibles</Etiqueta>
        <div key={recargaDias} className="mb-2.5 grid grid-cols-3 gap-2.5 min-[481px]:grid-cols-[repeat(auto-fill,minmax(110px,1fr))]">
          {dias?.map((dia, i) => {
            const elegido = dia.estado === 'disponible' && fecha === fechaISO(dia.date);
            const accion = dia.estado === 'disponible' ? () => elegirDia(dia) : (e: SyntheticEvent<HTMLElement>) => avisarNoDisponible(dia, e);
            return (
              <div key={fechaISO(dia.date)} {...accesibleConTeclado(accion)} style={{ animationDelay: `${i * 35}ms` }}
                aria-disabled={dia.estado !== 'disponible' || undefined}
                title={dia.estado === 'feriado' ? `Feriado: ${dia.feriado}` : dia.estado === 'sin-turnos' ? 'No hay turnos disponibles para esta fecha' : undefined}
                className={`animate-aparecer flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-center transition-all duration-200 ${ESTILO_DIA[elegido ? 'elegido' : dia.estado]}`}>
                <span className="text-[11px] font-semibold uppercase tracking-[0.5px] opacity-80">{DIAS_CORTOS[dia.date.getDay()]}</span>
                <span className="text-xl font-bold leading-none">{dia.date.getDate()}</span>
                <span className="text-[11px] opacity-85">{MESES_CORTOS[dia.date.getMonth()]}</span>
                {dia.estado !== 'disponible' && (
                  <span className="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.4px]">{dia.estado === 'feriado' ? 'FERIADO' : 'Sin turnos'}</span>
                )}
              </div>
            );
          })}
        </div>

        <div aria-hidden="true" className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-gris">
          <span><i className="mr-1.5 inline-block size-3 rounded-[3px] border-2 border-acento bg-[#f8f9fa] align-middle" />Disponible</span>
          <span><i className="mr-1.5 inline-block size-3 rounded-[3px] border-2 border-dashed border-[#adb5bd] bg-[#f1f3f5] align-middle" />Sin turnos</span>
          <span><i className="mr-1.5 inline-block size-3 rounded-[3px] border-2 border-[#e58c8c] bg-[#fdecec] align-middle" />Feriado</span>
        </div>

        <p className={`mt-2.5 text-center text-[13px] ${errorDias || (dias && !disponibles) ? 'text-[#dc3545]' : 'text-[#888]'}`}>
          {errorDias ? <>{icono('bi-exclamation-triangle-fill')} No pudimos consultar la disponibilidad. Intentá nuevamente.</>
            : !dias ? 'Buscando días disponibles...'
            : !disponibles ? <>{icono('bi-x-circle')} Sin disponibilidad en los próximos {CONFIG.diasABuscar} días</>
            : `Próximos ${disponibles} días disponibles`}
        </p>

        {aviso && (
          <p role="alert" className={`animate-aparecer mt-2.5 rounded-[10px] border px-3.5 py-2.5 text-center text-sm ${aviso.estado === 'feriado' ? 'border-[#f3b4b4] bg-[#fdecec] text-[#b42318]' : 'border-[#dee2e6] bg-[#f1f3f5] text-[#495057]'}`}>
            {aviso.estado === 'feriado'
              ? <>{icono('bi-calendar-x')} <strong>FERIADO</strong> — {diaYMes(aviso.date)}: {aviso.feriado}. Ese día no hay atención.</>
              : <>{icono('bi-calendar-minus')} No hay turnos disponibles para esta fecha ({diaYMes(aviso.date)}).</>}
          </p>
        )}
      </div>

      {fecha && (
        <div ref={seccionHoras} className="animate-aparecer mx-auto mb-5 w-full max-w-[700px] text-left">
          <Etiqueta icono="bi-clock">Horarios para el {diaYMes(deISO(fecha))}</Etiqueta>
          <div className="mt-2.5 grid w-full grid-cols-3 gap-2.5 min-[481px]:grid-cols-2 min-[769px]:grid-cols-4">
            {horarios.length > 0 && !hayLibres && (
              <p className="col-span-full rounded-[10px] border border-[#dee2e6] bg-[#f1f3f5] px-3.5 py-2.5 text-center text-sm text-[#495057]">
                {icono('bi-calendar-minus')} No hay turnos disponibles para esta fecha
              </p>
            )}
            {hayLibres && horarios.map((h, i) => (
              <div key={h.hora} style={{ animationDelay: `${i * 35}ms` }}
                {...(h.ocupado ? { 'aria-disabled': true, title: 'Horario no disponible' } : accesibleConTeclado(() => { setHora(h.hora); setError(null); }))}
                className={`animate-aparecer rounded-[10px] border-2 p-3 text-center text-sm font-medium transition ${ESTILO_HORA[h.ocupado ? 'ocupada' : h.hora === hora ? 'elegida' : 'libre']}`}>
                {h.hora}
              </div>
            ))}
          </div>
        </div>
      )}

      <Error>{error}</Error>

      <Botonera>
        <BotonAtras onClick={onAtras} />
        {hora && (
          <button type="button" onClick={onContinuar}
            className="animate-aparecer h-[60px] max-w-[250px] flex-1 rounded-[14px] bg-bootstrap px-3 text-white transition hover:bg-[#0b5ed7]">
            Continuar <i className="bi bi-arrow-right" />
          </button>
        )}
      </Botonera>
    </>
  );
}

const Etiqueta = ({ icono: clase, children }: { icono: string; children: ReactNode }) => (
  <label className="mb-3 block text-sm font-semibold text-[#444]">
    <i className={`bi ${clase} mr-1 text-acento`} /> {children}
  </label>
);
