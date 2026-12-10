// Lista de turnos que quedaron en un día sin atención (para avisarles)
import { Link } from 'react-router-dom';
import { fechaCorta } from '../utilidades/formato';
import type { TurnoAfectado } from '../tipos';

// Ventana con los turnos afectados
export default function TurnosAfectados({ turnos, alCerrar }: { turnos: TurnoAfectado[]; alCerrar: () => void }) {
  if (!turnos.length) return null;
  return (
    <div className="aviso aviso-error turnos-afectados" role="alert">
      <i className="bi bi-telephone" aria-hidden="true" />
      <div>
        <strong>{turnos.length === 1 ? 'Hay 1 turno dado' : `Hay ${turnos.length} turnos dados`} en esas fechas.</strong> Avisales y reprogramalos desde Turnos:
        <ul>
          {turnos.map((t) => (
            <li key={t.id}>
              <Link to={`/turnos?fecha=${t.fecha}`}><span className="num">{fechaCorta(t.fecha)} {t.hora}</span></Link>
              {' · '}{t.paciente}{t.medico ? ` (${t.medico})` : ''}{t.telefono ? ` · ${t.telefono}` : ' · sin teléfono cargado'}
            </li>
          ))}
        </ul>
        <button type="button" className="boton boton-texto boton-chico" onClick={alCerrar}>Entendido</button>
      </div>
    </div>
  );
}
