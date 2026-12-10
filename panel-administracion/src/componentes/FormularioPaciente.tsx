// Formulario de datos personales del paciente (alta o modificación)
import { useState } from 'react';
import { api, mensajeDe } from '../servicios/api';
import { useDatos } from '../utilidades/useDatos';
import { AvisoError, Campo, Icono } from './Basicos';
import { avisarListo } from './Notificaciones';
import type { FormEvent, InputHTMLAttributes } from 'react';
import type { CambioDeCampo, FichaPaciente, Localidad, ObraSocial } from '../tipos';

// datos del formulario como texto
type DatosFormulario = Record<string, string>;

const VACIO: DatosFormulario = {
  dni: '', nombre: '', apellido: '', fecha_nacimiento: '', sexo: '', telefono: '', correo: '',
  direccion: '', localidad_id: '', obra_social_id: '', numero_afiliado: '',
};

type Props = { paciente?: FichaPaciente | null; alGuardar: (id: number) => void; alCancelar: () => void };

// Formulario del paciente
export default function FormularioPaciente({ paciente = null, alGuardar, alCancelar }: Props) {
  const [datos, setDatos] = useState<DatosFormulario>(() => {
    if (!paciente) return VACIO;
    const copia: DatosFormulario = {};
    for (const campo of Object.keys(VACIO)) copia[campo] = String(paciente[campo as keyof FichaPaciente] ?? '');
    copia.fecha_nacimiento = copia.fecha_nacimiento ? String(copia.fecha_nacimiento).slice(0, 10) : '';
    return copia;
  });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const obras = useDatos<ObraSocial[]>('/obras-sociales');
  const localidades = useDatos<Localidad[]>('/localidades');
  const cambiar = (campo: string) => (e: CambioDeCampo) => setDatos({ ...datos, [campo]: e.target.value });

  // Manda los datos al servidor
  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError('');
    try {
      const respuesta = paciente ? await api.put(`/pacientes/${paciente.id}`, datos) : await api.post<{ id: number }>('/pacientes', datos);
      avisarListo(paciente ? 'Datos del paciente guardados.' : 'Paciente cargado.');
      alGuardar(paciente ? paciente.id : respuesta.id);
    } catch (err) {
      setError(mensajeDe(err));
      setGuardando(false);
    }
  }

  // Arma un campo de texto
  const texto = (campo: string, etiqueta: string, extra: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Campo etiqueta={etiqueta} id={`p-${campo}`}>
      <input id={`p-${campo}`} className="entrada" value={datos[campo]} onChange={cambiar(campo)} {...extra} />
    </Campo>
  );

  return (
    <form className="formulario" onSubmit={guardar}>
      <div className="campos">
        {texto('dni', 'DNI', { inputMode: 'numeric', required: true, autoFocus: !paciente })}
        {texto('apellido', 'Apellido', { required: true })}
        {texto('nombre', 'Nombre', { required: true })}
        {texto('fecha_nacimiento', 'Fecha de nacimiento', { type: 'date' })}
        <Campo etiqueta="Sexo" id="p-sexo">
          <select id="p-sexo" className="entrada" value={datos.sexo} onChange={cambiar('sexo')}>
            <option value="">Sin indicar</option><option value="F">Femenino</option><option value="M">Masculino</option><option value="X">X</option>
          </select>
        </Campo>
        {texto('telefono', 'Teléfono', { inputMode: 'tel' })}
        {texto('correo', 'Correo', { type: 'email' })}
        {texto('direccion', 'Dirección')}
        <Campo etiqueta="Localidad" id="p-localidad">
          <select id="p-localidad" className="entrada" value={datos.localidad_id} onChange={cambiar('localidad_id')}>
            <option value="">Sin indicar</option>
            {(localidades.datos || []).map((l) => <option key={l.id} value={l.id}>{l.nombre} ({l.provincia})</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Obra social" id="p-obra">
          <select id="p-obra" className="entrada" value={datos.obra_social_id} onChange={cambiar('obra_social_id')}>
            <option value="">Sin obra social</option>
            {(obras.datos || []).filter((o) => o.activa || String(o.id) === String(datos.obra_social_id))
              .map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </select>
        </Campo>
        {texto('numero_afiliado', 'Número de afiliado')}
      </div>
      <AvisoError>{error}</AvisoError>
      <div className="botonera">
        <button className="boton" type="submit" disabled={guardando}><Icono nombre="check2" /> {guardando ? 'Guardando…' : 'Guardar paciente'}</button>
        <button className="boton boton-texto" type="button" onClick={alCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
