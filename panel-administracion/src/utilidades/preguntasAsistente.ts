/* =====================================================================
   PREGUNTAS DEL ASISTENTE (ayuda del panel)
   ---------------------------------------------------------------------
   El asistente no entiende texto libre: solo ofrece estas preguntas y
   responde lo que dice acá. Para agregar una pregunta, sumá un objeto
   a la lista. Cada una tiene:

     id         nombre corto y único
     para       quién la ve:
                  'todos'     cualquier usuario del panel
                  'recepcion' administración y secretaría
                  'secretaria' solo secretaría
                  'admin'     solo administración
                  'agenda'    quien atiende pacientes (tiene "Mi agenda")
     pregunta   el texto del botón
     respuesta  párrafos o listas: un texto es un párrafo; una lista
                (array) se muestra como pasos numerados. **así** va en negrita.
     ir         (opcional) [ruta, texto del botón] para llevar a la pantalla
     siguen     (opcional) ids de preguntas que conviene ofrecer después
   ===================================================================== */
import { esAdmin, esRecepcion, tieneAgenda } from '../sesion/ContextoSesion';
import type { Usuario } from '../tipos';

// Un párrafo es un texto; una lista de textos son pasos numerados
export type Parrafo = string | string[];

export type Pregunta = {
  id: string;
  para: 'todos' | 'recepcion' | 'secretaria' | 'admin' | 'agenda';
  pregunta: string;
  respuesta: Parrafo[];
  ir?: [ruta: string, texto: string];
  siguen?: string[];
};

export const PREGUNTAS: Pregunta[] = [
  // --------------------------- Recepción -----------------------------
  {
    id: 'dar-turno', para: 'recepcion',
    pregunta: '¿Cómo doy un turno?',
    respuesta: [
      'Desde la pantalla **Turnos**:',
      ['Tocá **Dar turno**, arriba a la derecha.',
        'Buscá al paciente por **DNI o apellido**. Si es la primera vez, tocá **Paciente nuevo** y cargalo ahí mismo.',
        'Elegí el médico, el día y uno de los **horarios libres**.'],
      'Solo aparecen los cupos que el médico tiene libres. Los feriados y los días en que el médico no atiende no ofrecen horarios.',
    ],
    ir: ['/turnos', 'Ir a Turnos'],
    siguen: ['llego', 'reprogramar', 'turnos-web'],
  },
  {
    id: 'llego', para: 'recepcion',
    pregunta: 'Llegó un paciente: ¿qué marco?',
    respuesta: [
      'En **Turnos**, buscá su fila y tocá **Llegó**. El turno pasa a **En espera** y el médico lo ve enseguida en su agenda.',
      'La llegada se marca **el día del turno**: en los turnos de otros días ese botón no aparece.',
      'Si lo marcaste por error, en la misma fila aparece **Deshacer llegada**.',
    ],
    ir: ['/turnos', 'Ir a Turnos'],
    siguen: ['no-vino-anular', 'reprogramar'],
  },
  {
    id: 'reprogramar', para: 'recepcion',
    pregunta: '¿Cómo cambio un turno de día?',
    respuesta: [
      'En la fila del turno tocá **Reprogramar** (o **Darle otro día** si quedó como "No vino"). Elegí el nuevo día y horario: el turno vuelve a quedar pendiente.',
      'Si el paciente prefiere **otro médico**, cambialo en la misma ventana: no hace falta anular el turno y dar uno nuevo.',
      'Se puede reprogramar un turno **pendiente** o uno que **no vino**. Si el paciente ya está en espera, en consulta o fue atendido, ya no se puede mover.',
    ],
    ir: ['/turnos', 'Ir a Turnos'],
    siguen: ['fila-roja', 'no-vino-anular'],
  },
  {
    id: 'no-vino-anular', para: 'recepcion',
    pregunta: '¿Qué diferencia hay entre "No vino" y "Anular"?',
    respuesta: [
      '**No vino**: el paciente faltó. Se marca **cuando ya pasó su horario** y no había llegado. Queda registrado en su historia y se puede deshacer o darle otro día.',
      '**Anular**: el turno se cancela y **el horario queda libre** para otra persona, tanto en recepción como en la página web. Si fue un error, el cartelito de **Listo** trae un botón **Deshacer** por unos segundos.',
      'Si el paciente **avisa antes** que no viene, usá **Anular**, así otro puede tomar ese horario.',
    ],
    siguen: ['reprogramar', 'dar-turno'],
  },
  {
    id: 'medico-sin-panel', para: 'recepcion',
    pregunta: 'Un médico no usa la computadora: ¿qué hago?',
    respuesta: [
      'Hay médicos que prefieren que recepción les haga pasar a los pacientes. Para ellos:',
      ['Si es **siempre** así, el administrador lo marca en la ficha del médico: **No usa el panel**.',
        'Si es **solo hoy**, en **Turnos** activá **Hoy lo maneja recepción** en la fila de ese médico. Mañana vuelve a lo habitual.',
        'En cada paciente aparecen **Hacer pasar** (cuando entra al consultorio) y **Ya salió** (cuando sale).'],
      'Así el tablero de colores y el atraso del médico siguen funcionando. En la historia del paciente esas consultas figuran como **registro en papel**.',
      'Si ese día el médico decide usar el panel, puede llamar a sus pacientes igual: no se bloquea nada.',
    ],
    ir: ['/turnos', 'Ir a Turnos'],
    siguen: ['llego', 'no-vino-anular'],
  },
  {
    id: 'fila-roja', para: 'recepcion',
    pregunta: '¿Por qué hay turnos marcados en rojo?',
    respuesta: [
      'Son turnos que caen en un **día sin atención**: un feriado o una ausencia del médico (vacaciones, licencia) que se cargó después de dar el turno.',
      'El panel no los borra solo: **avisale al paciente** y usá **Reprogramar** para darle otro día.',
    ],
    ir: ['/turnos', 'Ir a Turnos'],
    siguen: ['reprogramar', 'ausencia'],
  },
  {
    id: 'ausencia', para: 'recepcion',
    pregunta: 'Un médico no va a atender unos días',
    respuesta: [
      ['Entrá a **Médicos** y abrí la ficha del médico.',
        'En **Ausencias y vacaciones**, cargá desde qué día hasta qué día y tocá **Agregar**.'],
      'Desde ese momento esos días no ofrecen horarios, ni en recepción ni en la página web. Si ya había turnos dados, el panel te muestra cuáles para que los reprogrames.',
    ],
    ir: ['/medicos', 'Ir a Médicos'],
    siguen: ['fila-roja'],
  },
  {
    id: 'paciente-nuevo', para: 'recepcion',
    pregunta: '¿Cómo cargo un paciente nuevo?',
    respuesta: [
      'En **Pacientes** tocá **Paciente nuevo**. El **DNI** es obligatorio y no se puede repetir: así se evita tener al mismo paciente dos veces.',
      'También se puede cargar en el momento de dar un turno, con el botón **Paciente nuevo** de esa ventana.',
    ],
    ir: ['/pacientes', 'Ir a Pacientes'],
    siguen: ['dar-turno'],
  },
  {
    id: 'turnos-web', para: 'recepcion',
    pregunta: '¿Los turnos de la página web llegan acá?',
    respuesta: [
      'Sí. La página web y el panel usan la misma base de datos: cuando un paciente reserva por la web, el turno aparece **al instante** en **Turnos** como pendiente.',
      'Por eso un horario tomado en la web ya no se ofrece en recepción, y al revés.',
    ],
    siguen: ['dar-turno', 'no-vino-anular'],
  },
  {
    id: 'sin-historial', para: 'secretaria',
    pregunta: '¿Por qué no veo el historial clínico?',
    respuesta: [
      'Por **privacidad del paciente**: los diagnósticos, consultas y antecedentes solo los ven los médicos y la administración.',
      'Desde la ficha del paciente podés ver y modificar sus **datos personales** y sus **turnos**.',
    ],
    siguen: ['paciente-nuevo'],
  },

  // -------------------------- Administración --------------------------
  {
    id: 'horarios', para: 'admin',
    pregunta: '¿Cómo cargo los horarios de un médico?',
    respuesta: [
      ['Entrá a **Médicos** y abrí su ficha.',
        'En **Horarios de atención**, tocá **Agregar franja** y elegí el día y el horario (por ejemplo, lunes de 16:00 a 19:00).',
        'Tocá **Guardar horarios**.'],
      'Con esos horarios y la **duración del turno** (en los datos del médico) se arman solos los cupos que se ofrecen en la web y en recepción.',
    ],
    ir: ['/medicos', 'Ir a Médicos'],
    siguen: ['ausencia', 'acceso'],
  },
  {
    id: 'acceso', para: 'admin',
    pregunta: '¿Cómo le doy acceso al panel a alguien?',
    respuesta: [
      'Hay dos caminos:',
      ['Desde **Empleados** o desde la **ficha del médico**: si la persona todavía no tiene usuario, tocá **Darle acceso**.',
        'Desde **Usuarios**, creándolo a mano.'],
      'Elegís un **nombre de usuario**, una contraseña y el rol. El personal que no usa el panel (por ejemplo, limpieza) no necesita usuario.',
    ],
    ir: ['/usuarios', 'Ir a Usuarios'],
    siguen: ['olvido-clave', 'actividad'],
  },
  {
    id: 'feriado', para: 'admin',
    pregunta: '¿Cómo cargo un feriado?',
    respuesta: [
      'En **Feriados**, escribí la fecha y el nombre y tocá **Agregar**. Ese día deja de ofrecer horarios en todos lados.',
      'Si ya había turnos dados para ese día, el panel te muestra la lista para avisarles y reprogramarlos.',
      'Cada fin de año conviene cargar los feriados del año siguiente.',
    ],
    ir: ['/feriados', 'Ir a Feriados'],
    siguen: ['fila-roja'],
  },
  {
    id: 'obras-sociales', para: 'admin',
    pregunta: '¿Cómo agrego o quito una obra social?',
    respuesta: [
      'En **Obras sociales** podés agregar una nueva o **desactivar** una que el centro ya no atiende.',
      'No se borran: los pacientes que la tenían la conservan en su ficha, pero ya no se ofrece para nuevos.',
    ],
    ir: ['/obras-sociales', 'Ir a Obras sociales'],
  },
  {
    id: 'eliminar-paciente', para: 'admin',
    pregunta: '¿Por qué no puedo eliminar un paciente?',
    respuesta: [
      'Un paciente que ya tiene **turnos o consultas** no se puede eliminar: su historia clínica tiene que conservarse.',
      'Solo se pueden eliminar los cargados por error que todavía no tienen nada registrado.',
    ],
  },
  {
    id: 'actividad', para: 'admin',
    pregunta: '¿Cómo veo qué hizo cada usuario?',
    respuesta: [
      'En **Usuarios**, abrí el perfil de la persona: ahí está su **actividad** día por día (turnos dados, llegadas, reprogramaciones, cambios en fichas).',
    ],
    ir: ['/usuarios', 'Ir a Usuarios'],
    siguen: ['acceso'],
  },

  // ----------------------------- Médicos ------------------------------
  {
    id: 'atender', para: 'agenda',
    pregunta: '¿Cómo atiendo al próximo paciente?',
    respuesta: [
      'En **Mi agenda** la tarjeta grande muestra a quién sigue. Los que ya llegaron figuran **en la sala de espera**.',
      ['Tocá **Llamar**: el turno pasa a "atendiendo".',
        'Al terminar, tocá **Registrar consulta y terminar**.'],
      'Se atiende **un paciente por vez**: para llamar al siguiente, primero terminá con el que está en el consultorio.',
    ],
    ir: ['/mi-agenda', 'Ir a Mi agenda'],
    siguen: ['consulta', 'terminar-sin', 'no-vino-medico'],
  },
  {
    id: 'consulta', para: 'agenda',
    pregunta: '¿Qué se carga en una consulta?',
    respuesta: [
      '**Motivo**, **diagnóstico**, **indicaciones y tratamiento** y **notas privadas**. Todo queda en el historial del paciente.',
      'La consulta se registra con el paciente **en el consultorio** (después de tocar **Llamar**).',
      'Las notas privadas no las ve la secretaría.',
    ],
    siguen: ['historial', 'antecedente'],
  },
  {
    id: 'historial', para: 'agenda',
    pregunta: '¿Dónde veo el historial de un paciente?',
    respuesta: [
      'En **Pacientes**, abrí su ficha y bajá a **Historial clínico**: están sus **antecedentes** (alergias, enfermedades, cirugías) y todas sus **consultas anteriores**.',
    ],
    ir: ['/pacientes', 'Ir a Pacientes'],
    siguen: ['antecedente'],
  },
  {
    id: 'antecedente', para: 'agenda',
    pregunta: '¿Cómo cargo una alergia o antecedente?',
    respuesta: [
      'En la ficha del paciente, sección **Antecedentes**: elegí el tipo (alergia, enfermedad, cirugía, medicación u otro), escribí el detalle y tocá **Agregar**.',
      'Las alergias se marcan en rojo y aparecen en la tarjeta del paciente en **Mi agenda**, para tenerlas a la vista al atenderlo.',
    ],
    siguen: ['historial'],
  },
  {
    id: 'terminar-sin', para: 'agenda',
    pregunta: '¿Qué es "Terminar sin registrar"?',
    respuesta: [
      'Cierra la atención sin cargar una consulta, por ejemplo si fue un control rápido o una consulta administrativa. El turno queda como **atendido**.',
    ],
    siguen: ['consulta'],
  },
  {
    id: 'no-vino-medico', para: 'agenda',
    pregunta: 'El paciente no vino',
    respuesta: [
      'Tocá **No vino** en su tarjeta y la agenda pasa al siguiente. Recepción puede darle otro día después.',
    ],
    siguen: ['atender'],
  },

  // ------------------------------ Todos -------------------------------
  {
    id: 'clave', para: 'todos',
    pregunta: '¿Cómo cambio mi contraseña?',
    respuesta: [
      'Tocá tu nombre, arriba a la derecha, y elegí **Cambiar mi contraseña**. Te va a pedir la actual y la nueva.',
    ],
    ir: ['/mi-cuenta', 'Cambiar mi contraseña'],
    siguen: ['olvido-clave', 'modo-oscuro'],
  },
  {
    id: 'olvido-clave', para: 'todos',
    pregunta: 'Me olvidé la contraseña',
    respuesta: [
      'Pedile a la **administración** que te asigne una nueva desde **Usuarios**. Después de entrar, cambiala por una tuya desde tu nombre → **Cambiar mi contraseña**.',
    ],
  },
  {
    id: 'modo-oscuro', para: 'todos',
    pregunta: '¿Cómo pongo el modo oscuro?',
    respuesta: [
      'Tocá tu nombre, arriba a la derecha, y elegí **Modo oscuro**. Queda guardado en esta computadora; para volver, **Modo claro**.',
    ],
  },
];

// ¿Esta persona puede ver esta pregunta?
const PUEDE: Record<Pregunta['para'], (usuario: Usuario) => boolean> = {
  todos: () => true,
  recepcion: esRecepcion,
  secretaria: (u) => u.rol === 'secretaria',
  admin: esAdmin,
  agenda: tieneAgenda,
};

/** Las preguntas que le corresponden a este usuario, en el orden de la lista. */
export function preguntasPara(usuario: Usuario): Pregunta[] {
  return PREGUNTAS.filter((p) => PUEDE[p.para](usuario));
}

/** Las primeras preguntas que se ofrecen al abrir: las más usadas de su rol. */
export function sugeridasAlEmpezar(usuario: Usuario): Pregunta[] {
  const mias = preguntasPara(usuario);
  const propias = mias.filter((p) => p.para !== 'todos');
  return [...propias.slice(0, 5), mias.find((p) => p.id === 'clave')].filter((p) => p !== undefined);
}
