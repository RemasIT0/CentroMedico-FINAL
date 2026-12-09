import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { TurnoEnCurso } from './Turnos';
import { api } from '../api/turnos';
import { CENTRO } from '../datos/sitio';
import { conMayuscula, fechaLarga } from '../lib/fechas';
import { nombreCompleto } from '../lib/turnos';
import { Botonera, BotonAtras, BotonColor, Error, FotoMedico, Titulo } from './ui';

// Paso 5: resumen del turno y, una vez guardado, la pantalla de éxito
type Props = {
  vez: number; turno: TurnoEnCurso; confirmado: boolean;
  onConfirmar: () => Promise<void>; onDescargar: () => void; onOtroTurno: () => void; onAtras: () => void;
};

export default function PasoConfirmar({ vez, turno, confirmado, onConfirmar, onDescargar, onOtroTurno, onAtras }: Props) {
  const { paciente, especialidad, medico, fecha, hora } = turno;
  const [indicaciones, setIndicaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<ReactNode>(null);

  // Indicaciones del médico (solo lectura): se consultan cada vez que se llega a este paso
  useEffect(() => {
    setIndicaciones('');
    setError(null);
    if (!medico) return;
    let vigente = true;
    api.obtenerIndicaciones(medico.id)
      .then((texto) => vigente && setIndicaciones(texto.trim()))
      .catch(() => {}); // si fallan, el turno se puede confirmar igual
    return () => { vigente = false; };
  }, [medico, vez]);

  async function confirmar() {
    setGuardando(true);
    try {
      await onConfirmar();
    } catch (err) {
      // Por ejemplo, si otro paciente tomó el horario: "Cambiar horario" vuelve al paso 4
      // (globalThis.Error: acá "Error" es el mensaje rojo de ./ui)
      setError(<><i className="bi bi-exclamation-triangle-fill" /> {(err instanceof globalThis.Error && err.message) || 'No se pudo guardar el turno. Intentá nuevamente.'}</>);
    } finally {
      setGuardando(false);
    }
  }

  if (!medico || !fecha || !paciente) return null;

  if (confirmado) {
    return (
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-4" aria-live="polite">
        <div className="mt-auto flex size-[84px] items-center justify-center rounded-full bg-gradient-to-br from-[#28a745] to-[#20c997] text-[44px] text-white shadow-[0_10px_28px_rgba(40,167,69,0.3)] animate-check">
          <i className="bi bi-check-lg" />
        </div>
        <Titulo className="text-azul animate-[aparecer_0.45s_var(--ease-suave)_0.15s_backwards]">¡Turno confirmado!</Titulo>
        <p className="max-w-[460px] text-base text-[#444] animate-[aparecer_0.45s_var(--ease-suave)_0.25s_backwards]">
          {/* Espacio no separable para que "Dr." no quede solo al final de una línea */}
          Te esperamos el <strong className="text-tinta">{fechaLarga(fecha)}</strong> a las <strong className="text-tinta">{hora}</strong> hs
          con <strong className="text-tinta">{medico.nombre.replace(/^(\S+\.) /, '$1 ')}</strong>.
        </p>
        <p className="text-[13px] text-gris-claro animate-[aparecer_0.45s_var(--ease-suave)_0.35s_backwards]">
          <i className="bi bi-file-earmark-arrow-down" /> El comprobante se descargó automáticamente.
        </p>
        <Botonera columnaEnCelular>
          <BotonAtras onClick={onDescargar} icono="bi-download">Descargar comprobante</BotonAtras>
          <BotonColor onClick={onOtroTurno}><i className="bi bi-plus-circle" /> Sacar otro turno</BotonColor>
        </Botonera>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-3.5">
      <Titulo className="mt-1">Confirmá tu turno</Titulo>
      <p className="mb-4">Revisá que los datos sean correctos antes de confirmar</p>

      <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#e6edf5] text-left shadow-[0_8px_24px_rgba(0,58,135,0.07)] animate-[aparecer_0.45s_var(--ease-suave)_backwards]">
        <div className="flex items-center gap-3.5 border-b border-[#e6edf5] bg-gradient-to-br from-[#f0f7ff] to-white p-4 min-[481px]:px-5 min-[481px]:py-[18px]">
          <FotoMedico medico={medico} />
          <div>
            <div className="mb-1 text-[17px] font-bold text-azul">{medico.nombre}</div>
            <span className="inline-block rounded-full bg-acento/10 px-2.5 py-1 text-xs font-semibold text-acento">{especialidad}</span>
          </div>
        </div>

        <div className="grid gap-x-[18px] gap-y-3.5 p-4 min-[481px]:grid-cols-2 min-[481px]:px-5 min-[481px]:py-[18px]">
          <Dato icono="bi-calendar-event" titulo="Fecha">{conMayuscula(fechaLarga(fecha))}</Dato>
          <Dato icono="bi-clock" titulo="Hora">{hora} hs</Dato>
          <Dato icono="bi-person-vcard" titulo="Paciente" detalle={`DNI ${paciente.dni}`}>{nombreCompleto(paciente)}</Dato>
          <Dato icono="bi-geo-alt" titulo="Lugar">{CENTRO.direccion}</Dato>
        </div>

        {indicaciones && (
          <div className="mx-4 mb-3 rounded-[10px] border border-[#cfe2f7] bg-[#f0f7ff] px-3.5 py-3 min-[481px]:mx-5 min-[481px]:mb-3.5">
            <div className="mb-1 text-[13px] font-bold text-azul"><i className="bi bi-clipboard2-pulse mr-1 text-acento" /> Indicaciones del profesional</div>
            <p className="m-0 whitespace-pre-line text-sm text-tinta">{indicaciones}</p>
          </div>
        )}

        <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-[10px] border border-[#f6dca5] bg-[#fff8e6] px-3.5 py-3 text-sm text-[#7a5300] min-[481px]:mx-5 min-[481px]:mb-[18px]">
          <i className="bi bi-info-circle-fill text-base leading-[1.3] text-[#f0ad4e]" />
          <span>Por favor asistí <strong>10 minutos antes</strong> del turno con tu DNI.</span>
        </div>
      </div>

      <Error>{error}</Error>

      <Botonera>
        <BotonAtras onClick={onAtras}>Cambiar horario</BotonAtras>
        <BotonColor verde onClick={confirmar} disabled={guardando}>
          {guardando ? <><i className="bi bi-hourglass-split" /> Guardando...</> : <><i className="bi bi-check2-circle" /> Confirmar turno</>}
        </BotonColor>
      </Botonera>
    </div>
  );
}

// Un dato del resumen: ícono, título chico y valor
const Dato = ({ icono, titulo, detalle, children }: { icono: string; titulo: string; detalle?: string; children: ReactNode }) => (
  <div className="flex min-w-0 items-center gap-3">
    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#e7f1ff] text-lg text-acento"><i className={`bi ${icono}`} /></span>
    <div>
      <span className="block text-[11px] font-semibold uppercase tracking-[0.5px] text-gris-claro">{titulo}</span>
      <span className="block text-[15px] font-semibold text-tinta [overflow-wrap:anywhere]">{children}</span>
      {detalle && <span className="block text-[12.5px] text-gris-claro">{detalle}</span>}
    </div>
  </div>
);
