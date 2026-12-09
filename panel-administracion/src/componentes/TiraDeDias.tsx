/* =====================================================================
   TIRA DE DÍAS (la usan "Turnos" de recepción y "Mi agenda" del médico)
   ---------------------------------------------------------------------
   Dos semanas, de lunes a domingo, con cuántos turnos hay cada día, para
   ver de un vistazo qué días tienen pacientes sin ir entrando de a uno.
   El médico solo cuenta los suyos (lo controla el servidor).
   ProximoDiaConTurnos: botón para saltar al próximo día con turnos.
   ===================================================================== */
import { useEffect, useRef, useState } from 'react';
import { useDatos } from '../utilidades/useDatos';
import { hoy, sumarDias, fechaLarga } from '../utilidades/formato';
import type { DiaConTurnos, Feriado } from '../tipos';

// ---------------------------------------------------------------------
// TIRA DE DÍAS: dos semanas (de lunes a domingo) con cuántos turnos hay
// cada día. Las flechas pasan de a una semana. Así, de un vistazo, se ve
// qué días tienen turnos sin ir entrando día por día.
// ---------------------------------------------------------------------
const DIAS_DE_LA_TIRA = 14;
const lunesDe = (fecha: string) => sumarDias(fecha, -((new Date(`${fecha}T12:00:00Z`).getUTCDay() + 6) % 7));
const diaCorto = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '');
const mesCorto = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-AR', { month: 'short', timeZone: 'UTC' }).replace('.', '');

export default function TiraDeDias({ fecha, alElegir, cambios }: { fecha: string; alElegir: (fecha: string) => void; cambios: number }) {
  const [desde, setDesde] = useState(() => lunesDe(fecha));
  // Cuando CAMBIA el día elegido (flechas de día, calendario, enlace) y queda fuera de la tira,
  // la tira lo sigue. Las flechas de semana, en cambio, la mueven libremente.
  const fechaAnterior = useRef(fecha);
  useEffect(() => {
    if (fechaAnterior.current === fecha) return;
    fechaAnterior.current = fecha;
    if (fecha < desde || fecha > sumarDias(desde, DIAS_DE_LA_TIRA - 1)) setDesde(lunesDe(fecha));
  }, [fecha, desde]);
  const hasta = sumarDias(desde, DIAS_DE_LA_TIRA - 1);
  const conteo = useDatos<DiaConTurnos[]>(`/turnos/por-dia?desde=${desde}&hasta=${hasta}`, { cadaSegundos: 60 });
  const feriados = useDatos<Feriado[]>(`/feriados?desde=${desde}&hasta=${hasta}`);
  const { recargar } = conteo;
  useEffect(() => { if (cambios) recargar(); }, [cambios, recargar]);

  const porFecha = new Map((conteo.datos || []).map((d) => [d.fecha, d]));
  const feriadoDe = new Map((feriados.datos || []).map((f) => [f.fecha, f.nombre]));
  const dias = Array.from({ length: DIAS_DE_LA_TIRA }, (_, i) => sumarDias(desde, i));
  const total = (conteo.datos || []).reduce((suma, d) => suma + d.turnos, 0);
  // En pantallas angostas la tira se desplaza de costado: el día elegido siempre queda a la vista
  const lista = useRef<HTMLDivElement>(null);
  useEffect(() => {
    lista.current?.querySelector<HTMLElement>("[aria-pressed='true']")?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [fecha, desde]);

  return (
    <nav className="tira-dias" aria-label="Turnos por día">
      <button className="boton boton-borde boton-chico" onClick={() => setDesde(sumarDias(desde, -7))} aria-label="Semana anterior"><i className="bi bi-chevron-double-left" /></button>
      <div className="tira-dias-lista" ref={lista}>
        {dias.map((dia) => {
          const datos = porFecha.get(dia);
          const feriado = feriadoDe.get(dia);
          const cantidad = datos?.turnos || 0;
          const detalle = [
            cantidad ? `${cantidad} ${cantidad === 1 ? 'turno' : 'turnos'}` : 'sin turnos',
            datos?.en_espera ? `${datos.en_espera} en espera` : '',
            datos?.a_reprogramar ? `${datos.a_reprogramar} para reprogramar` : '',
            feriado ? `feriado: ${feriado}` : '',
          ].filter(Boolean).join(', ');
          const clases = ['tira-dia', cantidad ? 'con-turnos' : 'sin-turnos', dia === hoy() && 'es-hoy', feriado && 'es-feriado', dia < hoy() && 'pasado'];
          return (
            <button key={dia} className={clases.filter(Boolean).join(' ')} aria-pressed={dia === fecha} onClick={() => alElegir(dia)}
              aria-label={`${fechaLarga(dia)}: ${detalle}`} title={`${fechaLarga(dia)}: ${detalle}`}>
              <span className="tira-dia-semana">{dia === hoy() ? 'Hoy' : diaCorto(dia)}</span>
              <span className="tira-dia-numero">{Number(dia.slice(8))}{dia.slice(8) === '01' || dia === desde ? <small> {mesCorto(dia)}</small> : null}</span>
              <span className="tira-dia-cuenta">
                {feriado && !cantidad ? <i className="bi bi-calendar2-heart" aria-hidden="true" /> : cantidad || '·'}
                {datos?.a_reprogramar ? <i className="bi bi-exclamation-circle-fill tira-alerta" aria-hidden="true" /> : null}
              </span>
            </button>
          );
        })}
      </div>
      <button className="boton boton-borde boton-chico" onClick={() => setDesde(sumarDias(desde, 7))} aria-label="Semana siguiente"><i className="bi bi-chevron-double-right" /></button>
      <p className="tira-dias-resumen apoyo">{conteo.datos ? `${total} ${total === 1 ? 'turno' : 'turnos'} en estas dos semanas` : ' '}</p>
    </nav>
  );
}

// Cuando el día está vacío: botón para saltar al próximo día que tiene turnos (busca hasta 3 meses)
export function ProximoDiaConTurnos({ despuesDe, alElegir }: { despuesDe: string; alElegir: (fecha: string) => void }) {
  const desde = sumarDias(despuesDe, 1);
  const proximos = useDatos<DiaConTurnos[]>(`/turnos/por-dia?desde=${desde}&hasta=${sumarDias(desde, 90)}`);
  const proximo = proximos.datos?.[0];
  if (proximos.cargando || !proximos.datos) return null;
  if (!proximo) return <p className="apoyo">Tampoco hay turnos en los próximos 3 meses.</p>;
  return (
    <p style={{ marginTop: 12 }}>
      <button className="boton boton-borde" onClick={() => alElegir(proximo.fecha)}>
        Ir al próximo día con turnos: {fechaLarga(proximo.fecha).toLowerCase()} ({proximo.turnos} {proximo.turnos === 1 ? 'turno' : 'turnos'}) <i className="bi bi-arrow-right" aria-hidden="true" />
      </button>
    </p>
  );
}
