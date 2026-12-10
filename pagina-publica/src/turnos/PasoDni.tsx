import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { api, CONFIG } from '../api/turnos';
import type { Paciente } from '../api/turnos';
import type { Preseleccion } from '../lib/turnos';
import { CENTRO } from '../datos/sitio';
import { CabeceraPaso, Error, sacudir } from './ui';

// Paso 1: DNI
type Props = { activo: boolean; preseleccion: Preseleccion; onPacienteEncontrado: (paciente: Paciente) => void };

// Pide el DNI y busca al paciente
export default function PasoDni({ activo, preseleccion, onPacienteEncontrado }: Props) {
  const [dni, setDni] = useState('');
  const [error, setError] = useState<ReactNode>(null);
  const [verificando, setVerificando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  // Muestra el error y sacude el campo
  const marcarError = (mensaje: ReactNode) => {
    setError(mensaje);
    sacudir(campo.current);
  };

  // Busca el DNI en el servidor
  async function continuar(e: FormEvent) {
    e.preventDefault();
    if (dni.length < 7) return marcarError(<><i className="bi bi-exclamation-triangle-fill" /> Ingresá tu DNI (7 a 9 dígitos)</>);

    setVerificando(true);
    let paciente;
    try {
      paciente = await api.obtenerPaciente(dni);
    } catch {
      return setError(<><i className="bi bi-exclamation-triangle-fill" /> No pudimos verificar tu DNI. Intentá nuevamente.</>);
    } finally {
      setVerificando(false);
    }

    if (!paciente) {
      // sin whatsapp hasta tener el número
      return marcarError(CONFIG.whatsappContacto
        ? <><i className="bi bi-x-circle-fill" /> DNI no registrado <br />
            <a href={`https://wa.me/${CONFIG.whatsappContacto}`} target="_blank" rel="noopener" className="mt-2 inline-block rounded-lg bg-[#25D366] px-3 py-2 text-sm text-white">
              <i className="bi bi-whatsapp" /> Contactar por WhatsApp
            </a></>
        : <><i className="bi bi-x-circle-fill" /> DNI no registrado. Comunicate con la administración del centro para registrarte.</>);
    }
    setError(null);
    onPacienteEncontrado(paciente);
  }

  return (
    <>
      <CabeceraPaso icono="bi-card-checklist" titulo="Agendar Turno" activo={activo} className="mt-auto">Ingrese su DNI para comenzar</CabeceraPaso>

      {/* si vino elegido desde el inicio */}
      {preseleccion.especialidad && (
        <p className="mb-4 rounded-[10px] bg-[#f0f7ff] px-3.5 py-2 text-azul">
          {preseleccion.medico
            ? <><i className="bi bi-person-badge" /> Turno con <strong>{preseleccion.medico.nombre}</strong> · {preseleccion.especialidad}</>
            : <><i className="bi bi-heart-pulse" /> Especialidad: <strong>{preseleccion.especialidad}</strong></>}
        </p>
      )}
      <p className="mb-4">¿Dudas? <a href={`tel:${CENTRO.telefonoLink}`} className="text-bootstrap underline">{CENTRO.telefono}</a></p>

      <form noValidate onSubmit={continuar} className="flex w-full flex-col items-center gap-3">
        <input ref={campo} value={dni} placeholder="Ej: 12345678" maxLength={9} inputMode="numeric" autoComplete="off"
          onChange={(e) => { setDni(e.target.value.replace(/\D/g, '')); setError(null); }}
          className={`w-full max-w-[340px] rounded-xl border-2 px-[18px] py-3.5 text-base outline-none transition placeholder:text-[#aaa] focus:border-acento focus:shadow-[0_0_0_4px_rgba(42,124,199,0.15)] max-[481px]:max-w-full ${error ? 'border-[#dc3545]' : 'border-[#e0e6ed]'}`} />
        <Error>{error}</Error>
        <button type="submit" disabled={verificando}
          className="mt-[5px] min-w-[200px] rounded-xl bg-gradient-to-br from-[rgb(17,63,200)] to-acento p-3.5 text-base font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(42,124,199,0.4)] disabled:cursor-wait disabled:opacity-75 disabled:translate-y-0 disabled:shadow-none">
          {verificando ? <><i className="bi bi-hourglass-split" /> Verificando...</> : <>Continuar <i className="bi bi-arrow-right" /></>}
        </button>
      </form>

      <p className="mt-5 mb-auto flex items-center justify-center gap-1.5 text-[13px] text-[#888]">
        <i className="bi bi-shield-check text-[#28a745]" /> Tus datos están protegidos
      </p>
    </>
  );
}
