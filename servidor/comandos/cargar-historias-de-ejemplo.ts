/* =====================================================================
   COMANDO: npm run cargar-historias-de-ejemplo
   ---------------------------------------------------------------------
   Les da "vida" a los 24 pacientes de ejemplo (DNI 90000001 a 90000024,
   ver base-de-datos/datos-iniciales/04_pacientes_de_ejemplo.sql):
     - antecedentes: alergias, enfermedades, cirugías, medicación
     - turnos pasados con distintos médicos, con su consulta registrada
       (motivo, diagnóstico, indicaciones) y sus horarios reales
     - algunos turnos en los que el paciente no vino o canceló
     - turnos próximos (desde mañana)
   TODO ES FICTICIO. Sirve para mostrar y probar el sistema.

   Las fechas se calculan desde HOY, respetando los días y horarios de
   cada médico, los feriados, las ausencias y los turnos ya ocupados.

   Se puede ejecutar más de una vez: un paciente que ya tiene consultas
   o antecedentes se saltea (no se duplica nada).

   Para BORRAR todo lo que cargó este comando:
     npm run cargar-historias-de-ejemplo -- --borrar
   (se reconocen porque se cargaron sin usuario: el panel siempre guarda
    quién creó cada turno o antecedente; lo cargado a mano no se toca)
   ===================================================================== */
import { consultar, enTransaccion, cerrarConexion } from '../conexion-bd.ts';
import type { ConexionTransaccion } from '../conexion-bd.ts';

type Tipo = 'alergia' | 'enfermedad' | 'cirugia' | 'medicacion' | 'otro';
// [médico, hace cuántas semanas, motivo, diagnóstico, indicaciones]
type Consulta = [string, number, string, string, string];
type Historia = {
  antecedentes: [Tipo, string][];
  consultas: Consulta[];
  noVino?: [string, number][];      // [médico, hace cuántas semanas]
  cancelo?: [string, number][];
  proximos?: [string, number][];    // [médico, dentro de cuántos días (aprox.)]
};

const HISTORIAS: Record<string, Historia> = {
  // Carlos Ríos, 51
  '90000001': {
    antecedentes: [['enfermedad', 'Hipertensión arterial'], ['medicacion', 'Enalapril 10 mg, 1 por día'], ['alergia', 'Ácaros del polvo (rinitis)']],
    consultas: [
      ['gerardo-palacio', 20, 'Control de presión arterial', 'Hipertensión arterial grado 1', 'Enalapril 10 mg por día. Dieta con poca sal. Control en 3 meses.'],
      ['gerardo-palacio', 7, 'Control de presión', 'HTA controlada (130/80). ECG normal', 'Continuar igual. Caminar 30 minutos diarios.'],
      ['gaston-palacio', 3, 'Nariz tapada y estornudos hace 2 meses', 'Rinitis alérgica', 'Spray nasal de mometasona 1 vez por día, 30 días. Fundas antiácaros.'],
    ],
    proximos: [['gerardo-palacio', 12]],
  },
  // Marta Sosa, 68
  '90000002': {
    antecedentes: [
      ['alergia', 'Ibuprofeno y otros AINE (urticaria)'], ['enfermedad', 'Diabetes tipo 2'], ['enfermedad', 'Hipotiroidismo'],
      ['cirugia', 'Colecistectomía (2015)'], ['medicacion', 'Metformina 850 mg cada 12 h'], ['medicacion', 'Levotiroxina 50 mcg en ayunas'],
    ],
    consultas: [
      ['diaz-alvarez', 24, 'Control de tiroides', 'Hipotiroidismo compensado (TSH 2,1)', 'Seguir con levotiroxina 50 mcg. TSH en 6 meses.'],
      ['manzano', 14, 'Control de diabetes', 'Diabetes tipo 2, HbA1c 7,4 %', 'Ajustar dieta, caminar 30 min por día. Nueva HbA1c en 3 meses.'],
      ['fernandez', 10, 'Plan de alimentación por diabetes', 'Sobrepeso (IMC 28)', 'Plan de 1600 kcal, harinas integrales, registro de comidas.'],
      ['gaston-palacio', 4, 'Escucha menos del oído izquierdo', 'Tapón de cerumen bilateral', 'Se realizó lavado de oídos. No usar hisopos.'],
    ],
    noVino: [['manzano', 2]],
    proximos: [['manzano', 6], ['diaz-alvarez', 20]],
  },
  // Pablo Luna, 36
  '90000003': {
    antecedentes: [['otro', 'Fumador: 10 cigarrillos por día']],
    consultas: [
      ['marcos-palacio', 9, 'Dolor de garganta y fiebre de 38,5', 'Faringoamigdalitis bacteriana', 'Amoxicilina 500 mg cada 8 h por 10 días. Paracetamol si hay fiebre.'],
      ['norry', 3, 'Lunar en la espalda que cambió de color', 'Nevo atípico, se indica extirpación', 'Turno con cirugía para extirpar y biopsiar.'],
    ],
    proximos: [['carrizo', 8]],
  },
  // Ana María Gómez, 44
  '90000004': {
    antecedentes: [['alergia', 'Penicilina (erupción en la piel)'], ['enfermedad', 'Migraña sin aura'], ['medicacion', 'Anticonceptivo oral']],
    consultas: [
      ['moyano', 26, 'Control ginecológico anual', 'Examen normal. PAP y colposcopía tomados', 'Mamografía anual. Control en 1 año.'],
      ['lara-norry', 12, 'Dolores de cabeza 2 o 3 veces por semana', 'Migraña sin aura', 'Sumatriptán 50 mg en la crisis. Llevar un diario de dolores de cabeza.'],
      ['gaston-palacio', 5, 'Dolor de oído derecho', 'Otitis media derecha', 'Ciprofloxacina en gotas. NO penicilinas (alérgica).'],
    ],
    proximos: [['moyano', 13], ['lara-norry', 27]],
  },
  // Luis Alberto Pérez, 77
  '90000005': {
    antecedentes: [
      ['alergia', 'Yodo / contraste de tomografía'], ['enfermedad', 'EPOC'], ['enfermedad', 'Fibrilación auricular'],
      ['cirugia', 'Bypass coronario (2012)'], ['medicacion', 'Apixabán 5 mg cada 12 h (anticoagulado)'], ['medicacion', 'Salbutamol inhalado si hay falta de aire'],
    ],
    consultas: [
      ['gerardo-palacio', 22, 'Control cardiológico', 'Fibrilación auricular con frecuencia controlada', 'Seguir con apixabán. No suspender sin consultar.'],
      ['elias-grane', 15, 'Vacunas', 'Paciente de riesgo: antigripal y neumococo aplicadas', 'Refuerzo de neumococo en 5 años.'],
      ['gerardo-palacio', 9, 'Palpitaciones', 'FA sin cambios. Holter pedido', 'Traer el Holter al próximo control.'],
      ['manzano', 3, 'Tos y falta de aire hace 4 días', 'Exacerbación leve de EPOC', 'Prednisona 40 mg por 5 días. Salbutamol cada 6 h. Volver si empeora.'],
    ],
    cancelo: [['gerardo-palacio', 1]],
    proximos: [['gerardo-palacio', 5]],
  },
  // Rocío Medina, 30 (embarazada)
  '90000006': {
    antecedentes: [['alergia', 'Látex'], ['otro', 'Embarazo en curso (primer hijo)'], ['medicacion', 'Ácido fólico y hierro']],
    consultas: [
      ['moyano', 16, 'Control prenatal: test de embarazo positivo', 'Embarazo de 8 semanas, evolución normal', 'Ácido fólico. Laboratorio completo y ecografía.'],
      ['moyano', 10, 'Control prenatal', 'Embarazo de 14 semanas, ecografía normal', 'Sumar hierro. Control en 4 semanas.'],
      ['fernandez', 7, 'Alimentación durante el embarazo', 'Aumento de peso adecuado', 'Evitar carnes crudas y quesos sin pasteurizar. 5 comidas por día.'],
      ['moyano', 3, 'Control prenatal', 'Embarazo de 21 semanas. Ecografía morfológica normal', 'Curva de glucemia la próxima visita.'],
    ],
    proximos: [['moyano', 7]],
  },
  // Jorge Daniel Herrera, 58
  '90000007': {
    antecedentes: [['alergia', 'Picadura de abeja: ANAFILAXIA (lleva adrenalina)'], ['enfermedad', 'Hernia de disco L4-L5'], ['cirugia', 'Apendicectomía (1990)']],
    consultas: [
      ['maldonado', 18, 'Dolor lumbar que baja por la pierna', 'Lumbociatalgia por hernia L4-L5', 'Kinesiología 10 sesiones. No levantar peso.'],
      ['carrizo', 10, 'Bulto en la ingle derecha', 'Hernia inguinal derecha', 'Cirugía programada. Prequirúrgico y riesgo cardiológico.'],
      ['gerardo-palacio', 8, 'Riesgo quirúrgico', 'Apto para cirugía. ECG normal', 'Presentar el informe al cirujano.'],
    ],
    noVino: [['maldonado', 4]],
    proximos: [['carrizo', 2], ['maldonado', 14]],
  },
  // Silvia Juárez, 55
  '90000008': {
    antecedentes: [['alergia', 'Sulfas (antibióticos)'], ['enfermedad', 'Artritis reumatoidea'], ['medicacion', 'Metotrexato 15 mg por semana + ácido fólico']],
    consultas: [
      ['maldonado', 20, 'Dolor e hinchazón en las manos', 'Artritis reumatoidea activa', 'Subir metotrexato a 15 mg semanales. Laboratorio en 1 mes.'],
      ['maldonado', 7, 'Control de artritis', 'Remisión parcial. Hepatograma normal', 'Seguir igual. Control en 3 meses.'],
      ['kollrich', 3, 'Se le cae mucho el pelo', 'Efluvio telógeno (puede ser por la medicación)', 'Minoxidil al 5 %. Dosar hierro y vitamina D.'],
    ],
    proximos: [['maldonado', 21]],
  },
  // Matías Coronel, 25
  '90000009': {
    antecedentes: [['otro', 'Esguince de tobillo derecho (2023), juega al fútbol']],
    consultas: [
      ['de-la-fuente', 6, 'Dolor de muela al tomar frío', 'Caries profunda en pieza 36', 'Tratamiento de conducto en 2 sesiones.'],
      ['de-la-fuente', 4, 'Segunda sesión de conducto', 'Conducto terminado en pieza 36', 'Colocar corona en el próximo turno.'],
    ],
    cancelo: [['de-la-fuente', 2]],
    proximos: [['de-la-fuente', 1]],
  },
  // Graciela Villagra, 71
  '90000010': {
    antecedentes: [
      ['enfermedad', 'Hipertensión arterial'], ['enfermedad', 'Osteoporosis'], ['cirugia', 'Prótesis de cadera izquierda (2019)'],
      ['medicacion', 'Losartán 50 mg por día'], ['medicacion', 'Alendronato 70 mg una vez por semana'],
    ],
    consultas: [
      ['gerardo-palacio', 25, 'Control de presión', 'HTA controlada', 'Seguir con losartán. Control en 6 meses.'],
      ['maldonado', 12, 'Dolor en las rodillas al caminar', 'Artrosis de rodilla bilateral', 'Kinesiología, bajar de peso, paracetamol si duele.'],
      ['gaston-palacio', 2, 'Mareos al girar la cabeza en la cama', 'Vértigo posicional paroxístico benigno', 'Se hizo maniobra de Epley. Levantarse despacio. Control en 2 semanas.'],
    ],
    proximos: [['gaston-palacio', 8]],
  },
  // Federico Albornoz, 39
  '90000011': {
    antecedentes: [['alergia', 'Mariscos'], ['enfermedad', 'Asma leve'], ['medicacion', 'Budesonida inhalada en invierno']],
    consultas: [
      ['elias-grane', 11, 'Fiebre y dolor de garganta después de un viaje', 'Mononucleosis infecciosa', 'Reposo, no hacer deporte por 4 semanas. Paracetamol.'],
      ['gaston-palacio', 4, 'Ronca mucho y respira mal por la nariz', 'Desvío del tabique nasal', 'Tomografía de senos paranasales y volver con el resultado.'],
    ],
    proximos: [['gaston-palacio', 5]],
  },
  // Lucía Paz, 27
  '90000012': {
    antecedentes: [['alergia', 'Amoxicilina'], ['enfermedad', 'Trastorno de ansiedad (en tratamiento)']],
    consultas: [
      ['sepulveda', 14, 'Primera entrevista: ataques de ansiedad', 'Trastorno de ansiedad generalizada', 'Psicoterapia semanal. Ejercicios de respiración.'],
      ['kollrich', 9, 'Granos en la cara', 'Acné inflamatorio moderado', 'Peróxido de benzoilo de noche y protector solar.'],
      ['sepulveda', 6, 'Sesión de psicoterapia', 'Mejor manejo de las crisis', 'Seguir con registro de pensamientos.'],
      ['sepulveda', 2, 'Sesión de psicoterapia', 'Evolución favorable', 'Pasar a sesiones cada 15 días.'],
    ],
    proximos: [['sepulveda', 2], ['sepulveda', 16]],
  },
  // Ramón Ledesma, 64
  '90000013': {
    antecedentes: [
      ['enfermedad', 'Diabetes tipo 2 con insulina'], ['cirugia', 'Cataratas ojo derecho (2022)'],
      ['medicacion', 'Insulina glargina 20 UI a la noche'], ['medicacion', 'Omeprazol 20 mg en ayunas'],
    ],
    consultas: [
      ['diaz-alvarez', 16, 'Control de diabetes', 'Diabetes mal controlada, HbA1c 9,1 %', 'Empezar insulina glargina 10 UI a la noche. Enseñanza de aplicación.'],
      ['fernandez', 12, 'Plan alimentario por diabetes', 'Diabetes con insulina', 'Contar hidratos. Evitar gaseosas y jugos.'],
      ['zelarayan', 6, 'Acidez y ardor después de comer', 'Reflujo gastroesofágico', 'Omeprazol 20 mg en ayunas por 8 semanas. Cenar 2 h antes de acostarse.'],
      ['diaz-alvarez', 4, 'Control de diabetes', 'Mejoró: HbA1c 7,8 %', 'Subir glargina a 20 UI. Control en 3 meses.'],
    ],
    proximos: [['zelarayan', 6], ['diaz-alvarez', 14]],
  },
  // Norma Beatriz Acosta, 66
  '90000014': {
    antecedentes: [['alergia', 'Penicilina'], ['alergia', 'Dipirona'], ['enfermedad', 'Hipotiroidismo'], ['medicacion', 'Levotiroxina 75 mcg']],
    consultas: [
      ['zelarayan', 20, 'Control: tiene más de 60 años', 'Colonoscopía de control normal', 'Repetir en 10 años.'],
      ['gerardo-palacio', 10, 'Dolor en el pecho al caminar rápido', 'Posible angina de pecho estable', 'Ergometría. Aspirina 100 mg por día hasta el resultado.'],
      ['gerardo-palacio', 3, 'Trae la ergometría', 'Ergometría negativa para isquemia', 'Suspender aspirina. Actividad física progresiva.'],
    ],
    cancelo: [['gerardo-palacio', 1]],
    proximos: [['gerardo-palacio', 7]],
  },
  // Valentina Ruiz, 16
  '90000015': {
    antecedentes: [['alergia', 'Polen (rinitis en primavera)'], ['otro', 'Usa ortodoncia fija desde 2025']],
    consultas: [
      ['de-la-fuente', 20, 'Control de ortodoncia', 'Activación de brackets', 'Control mensual. Cepillado después de cada comida.'],
      ['kollrich', 9, 'Granitos en la frente', 'Acné leve', 'Gel de limpieza y adapaleno de noche.'],
      ['de-la-fuente', 8, 'Control de ortodoncia', 'Buena evolución', 'Cambio de arco en el próximo control.'],
    ],
    proximos: [['de-la-fuente', 3]],
  },
  // Diego Martín Figueroa, 47
  '90000016': {
    antecedentes: [['cirugia', 'Colecistectomía laparoscópica (este año)']],
    consultas: [
      ['zelarayan', 22, 'Dolor abdominal después de comer grasas', 'Litiasis vesicular (piedras en la vesícula)', 'Derivación a cirugía. Dieta sin grasas.'],
      ['carrizo', 18, 'Evaluación para operarse', 'Indicación de colecistectomía laparoscópica', 'Prequirúrgico completo.'],
      ['carrizo', 12, 'Control después de la cirugía', 'Buena evolución, heridas sanas', 'Alta. Retomar actividad normal.'],
    ],
  },
  // Claudia Romano, 42
  '90000017': {
    antecedentes: [['alergia', 'Níquel (bijouterie, hebillas)'], ['enfermedad', 'Hipotiroidismo'], ['medicacion', 'Levotiroxina 75 mcg']],
    consultas: [
      ['diaz-alvarez', 15, 'Cansancio y aumento de peso', 'Hipotiroidismo (TSH 8,4)', 'Levotiroxina 75 mcg en ayunas. TSH en 6 semanas.'],
      ['norry', 5, 'Picazón y manchas en la muñeca', 'Dermatitis de contacto por níquel', 'Crema de corticoide 7 días. Evitar relojes con metal.'],
      ['moyano', 3, 'Control ginecológico anual', 'Examen normal', 'Mamografía y ecografía mamaria.'],
    ],
    proximos: [['diaz-alvarez', 14]],
  },
  // Héctor Barrionuevo, 81
  '90000018': {
    antecedentes: [
      ['enfermedad', 'Insuficiencia cardíaca'], ['enfermedad', 'Hipoacusia bilateral (usa audífonos)'], ['cirugia', 'Marcapasos (2020)'],
      ['medicacion', 'Furosemida 40 mg por día'], ['medicacion', 'Carvedilol 6,25 mg cada 12 h'],
    ],
    consultas: [
      ['gerardo-palacio', 24, 'Control de insuficiencia cardíaca', 'IC estable. Marcapasos funcionando', 'Pesarse todos los días. Poca sal y poco líquido.'],
      ['gerardo-palacio', 12, 'Se le hinchan los tobillos', 'IC descompensada leve', 'Subir furosemida a 40 mg. Control en 2 semanas.'],
      ['gaston-palacio', 8, 'Control de audición', 'Hipoacusia neurosensorial bilateral', 'Seguir con audífonos. Audiometría anual.'],
      ['gerardo-palacio', 4, 'Control', 'IC compensada', 'Seguir igual.'],
    ],
    noVino: [['gerardo-palacio', 16]],
    proximos: [['gerardo-palacio', 1]],
  },
  // Florencia Díaz, 33
  '90000019': {
    antecedentes: [['enfermedad', 'Celiaquía']],
    consultas: [
      ['zelarayan', 19, 'Diarrea e hinchazón hace meses', 'Sospecha de celiaquía', 'Anticuerpos para celiaquía y endoscopía.'],
      ['zelarayan', 13, 'Resultado de la biopsia', 'Celiaquía confirmada', 'Dieta libre de gluten (sin TACC) de por vida.'],
      ['fernandez', 11, 'Cómo comer sin gluten', 'Celiaquía', 'Lista de alimentos aptos. Cuidado con la contaminación cruzada.'],
    ],
    proximos: [['fernandez', 12]],
  },
  // Sergio Navarro, 56
  '90000020': {
    antecedentes: [['enfermedad', 'Hipertensión arterial'], ['otro', 'Ex fumador (dejó en 2020)'], ['medicacion', 'Amlodipina 5 mg']],
    consultas: [
      ['paz', 10, 'Hormigueo en las manos de noche', 'Posible síndrome del túnel carpiano', 'Electromiograma de miembros superiores. Férula nocturna.'],
      ['diaz', 7, 'Electromiograma', 'Túnel carpiano bilateral moderado', 'Volver con el neurólogo y consultar con cirugía.'],
      ['carrizo', 2, 'Evaluación de túnel carpiano', 'Indicación de cirugía mano derecha', 'Prequirúrgico.'],
    ],
    proximos: [['carrizo', 12]],
  },
  // Camila Ibarra, 21
  '90000021': {
    antecedentes: [['alergia', 'Ibuprofeno (hinchazón de labios)']],
    consultas: [
      ['elias-grane', 7, 'Ardor al orinar', 'Infección urinaria no complicada', 'Nitrofurantoína 100 mg cada 12 h por 5 días. Urocultivo de control.'],
      ['moyano', 5, 'Dolor menstrual fuerte', 'Dismenorrea primaria', 'Paracetamol (no ibuprofeno). Ecografía ginecológica.'],
    ],
    proximos: [['moyano', 5]],
  },
  // Raúl Eduardo Gutiérrez, 74
  '90000022': {
    antecedentes: [
      ['alergia', 'Codeína'], ['enfermedad', 'Hipertensión arterial'], ['enfermedad', 'Hiperplasia de próstata'],
      ['cirugia', 'Hernia inguinal (2008)'], ['medicacion', 'Propranolol 20 mg cada 12 h'],
    ],
    consultas: [
      ['gerardo-palacio', 18, 'Control de presión', 'HTA controlada', 'Seguir igual.'],
      ['lara-norry', 9, 'Le tiembla la mano derecha', 'Temblor a estudiar (esencial o Parkinson inicial)', 'Resonancia de cerebro.'],
      ['lara-norry', 3, 'Trae la resonancia', 'Resonancia normal. Temblor esencial', 'Propranolol 20 mg cada 12 h. Evitar café.'],
    ],
    proximos: [['gerardo-palacio', 6], ['lara-norry', 12]],
  },
  // Mariana Toledo, 38
  '90000023': {
    antecedentes: [['enfermedad', 'Depresión (en tratamiento)'], ['medicacion', 'Sertralina 50 mg por día'], ['medicacion', 'Sulfato ferroso']],
    consultas: [
      ['sepulveda', 12, 'Tristeza y falta de ganas', 'Episodio depresivo moderado', 'Psicoterapia semanal. Interconsulta con psiquiatría.'],
      ['sepulveda', 8, 'Sesión de psicoterapia', 'Evolución lenta pero favorable', 'Sostener rutina de sueño y actividad física.'],
      ['manzano', 6, 'Mucho cansancio', 'Anemia ferropénica leve', 'Sulfato ferroso 1 por día por 3 meses. Laboratorio de control.'],
      ['sepulveda', 2, 'Sesión de psicoterapia', 'Mejor estado de ánimo', 'Seguir igual.'],
    ],
    proximos: [['sepulveda', 2], ['manzano', 6]],
  },
  // Alex Soria, 28
  '90000024': {
    antecedentes: [],
    consultas: [
      ['elias-grane', 12, 'Vacunas para un viaje', 'Vacuna de fiebre amarilla y hepatitis A aplicadas', 'Certificado internacional entregado.'],
      ['de-la-fuente', 5, 'Le sangran las encías', 'Gingivitis leve', 'Limpieza realizada. Hilo dental todos los días.'],
    ],
    proximos: [['elias-grane', 9]],
  },
};

// ---------- Fechas ----------
const ZONA = 'America/Argentina/Tucuman';
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date()); // AAAA-MM-DD
const sumarDias = (fecha: string, dias: number) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
const diaSemana = (fecha: string) => new Date(`${fecha}T12:00:00Z`).getUTCDay();
const aMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const aHora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const momento = (fecha: string, min: number) => `${fecha} ${aHora(min)}:00-03`;

// Número "al azar" pero siempre igual para los mismos datos (así el resultado se puede repetir)
const azar = (...partes: (string | number)[]) => {
  let h = 7;
  for (const c of partes.join('|')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

type Medico = { id: number; duracion: number; especialidad: number | null; horarios: { dia: number; desde: number; hasta: number }[]; ausencias: [string, string][] };

async function cargarMedicos() {
  const filas = await consultar<{ id: number; codigo: string; duracion_turno_min: number; especialidad: number | null }>(
    `SELECT m.id, m.codigo, m.duracion_turno_min,
            (SELECT especialidad_id FROM medico_especialidad me WHERE me.medico_id = m.id ORDER BY especialidad_id LIMIT 1) AS especialidad
     FROM medicos m`);
  const horarios = await consultar<{ medico_id: number; dia_semana: number; hora_inicio: string; hora_fin: string }>('SELECT * FROM horarios_medico');
  const ausencias = await consultar<{ medico_id: number; fecha_desde: string; fecha_hasta: string }>('SELECT * FROM ausencias_medico');
  const medicos = new Map<string, Medico>();
  for (const f of filas) {
    medicos.set(f.codigo, {
      id: f.id, duracion: f.duracion_turno_min, especialidad: f.especialidad,
      horarios: horarios.filter((h) => h.medico_id === f.id).map((h) => ({ dia: h.dia_semana, desde: aMinutos(h.hora_inicio), hasta: aMinutos(h.hora_fin) })),
      ausencias: ausencias.filter((a) => a.medico_id === f.id).map((a) => [a.fecha_desde, a.fecha_hasta]),
    });
  }
  return medicos;
}

async function cargar() {
  const medicos = await cargarMedicos();
  const feriados = new Set((await consultar<{ fecha: string }>('SELECT fecha FROM feriados')).map((f) => f.fecha));
  const ocupados = new Set((await consultar<{ medico_id: number; fecha: string; hora: string }>(
    "SELECT medico_id, fecha, hora FROM turnos WHERE estado <> 'cancelado'")).map((t) => `${t.medico_id}|${t.fecha}|${t.hora}`));
  const pacientes = await consultar<{ id: number; dni: string; nombre: string; apellido: string; ya_tiene: boolean }>(
    `SELECT p.id, p.dni, p.nombre, p.apellido,
            EXISTS (SELECT 1 FROM consultas c WHERE c.paciente_id = p.id) OR EXISTS (SELECT 1 FROM antecedentes a WHERE a.paciente_id = p.id) AS ya_tiene
     FROM pacientes p WHERE p.dni = ANY($1) ORDER BY p.dni`, [Object.keys(HISTORIAS)]);

  if (!pacientes.length) {
    console.log('No están los pacientes de ejemplo. Primero: npm run cargar-datos-iniciales');
    return;
  }

  // Busca un cupo libre del médico cerca de la fecha pedida (hacia atrás si es pasado, hacia adelante si es futuro)
  const buscarCupo = (medico: Medico, fechaObjetivo: string, haciaAtras: boolean, semilla: number) => {
    for (let paso = 0; paso < 21; paso++) {
      const fecha = sumarDias(fechaObjetivo, haciaAtras ? -paso : paso);
      if (haciaAtras ? fecha >= hoy : fecha <= hoy) continue;      // nunca hoy: pasado o futuro
      if (feriados.has(fecha) || medico.ausencias.some(([d, h]) => fecha >= d && fecha <= h)) continue;
      for (const franja of medico.horarios.filter((h) => h.dia === diaSemana(fecha))) {
        const cupos: number[] = [];
        for (let m = franja.desde; m + medico.duracion <= franja.hasta; m += medico.duracion) cupos.push(m);
        for (let i = 0; i < cupos.length; i++) {
          const min = cupos[(semilla + i) % cupos.length];
          const clave = `${medico.id}|${fecha}|${aHora(min)}`;
          if (!ocupados.has(clave)) { ocupados.add(clave); return { fecha, min }; }
        }
      }
    }
    return null;
  };

  let cargados = 0;
  const sinCupo: string[] = [];
  for (const p of pacientes) {
    if (p.ya_tiene) { console.log(`  · ${p.apellido}, ${p.nombre}: ya tenía historia, se saltea`); continue; }
    const h = HISTORIAS[p.dni];

    await enTransaccion(async (bd) => {
      const turno = async (codigo: string, fecha: string, min: number, estado: string, horarios?: { llego: number; llamado: number; termino: number }) => {
        const m = medicos.get(codigo)!;
        return bd.insertar<{ id: number }>(
          `INSERT INTO turnos (paciente_id, medico_id, especialidad_id, fecha, hora, estado, origen, creado_por, creado_en, llego_en, llamado_en, terminado_en)
           VALUES ($1, $2, $3, $4, $5, $6, 'panel', NULL, $7, $8, $9, $10) RETURNING id`,
          [p.id, m.id, m.especialidad, fecha, aHora(min), estado, momento(sumarDias(fecha, -(5 + (min % 9))), 600),
            horarios ? momento(fecha, horarios.llego) : null, horarios ? momento(fecha, horarios.llamado) : null, horarios ? momento(fecha, horarios.termino) : null]);
      };
      const ubicar = (codigo: string, fechaObjetivo: string, haciaAtras: boolean, ...semilla: (string | number)[]) => {
        const m = medicos.get(codigo);
        const cupo = m && buscarCupo(m, fechaObjetivo, haciaAtras, azar(p.dni, codigo, ...semilla));
        if (!cupo) sinCupo.push(`${p.apellido} con ${codigo} cerca del ${fechaObjetivo}`);
        return cupo;
      };

      for (const [tipo, descripcion] of h.antecedentes) {
        await bd.consultar('INSERT INTO antecedentes (paciente_id, tipo, descripcion, creado_por, creado_en) VALUES ($1, $2, $3, NULL, $4)',
          [p.id, tipo, descripcion, momento(sumarDias(hoy, -7 * 30), 600)]);
      }

      for (const [codigo, semanas, motivo, diagnostico, indicaciones] of h.consultas) {
        const cupo = ubicar(codigo, sumarDias(hoy, -7 * semanas), true, motivo);
        if (!cupo) continue;
        // Horarios reales: llega un rato antes, a veces lo llaman tarde, la consulta dura distinto cada vez
        const r = azar(p.dni, motivo);
        const llego = cupo.min - 5 - (r % 15);
        const llamado = cupo.min + (r % 4 === 0 ? 10 + (r % 20) : r % 6);
        const termino = llamado + 15 + (r % 25);
        const { id } = await turno(codigo, cupo.fecha, cupo.min, 'atendido', { llego, llamado, termino });
        await bd.consultar(
          'INSERT INTO consultas (turno_id, paciente_id, medico_id, fecha, motivo, diagnostico, indicaciones) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [id, p.id, medicos.get(codigo)!.id, momento(cupo.fecha, termino), motivo, diagnostico, indicaciones]);
      }
      for (const [codigo, semanas] of h.noVino ?? []) {
        const cupo = ubicar(codigo, sumarDias(hoy, -7 * semanas), true, 'no vino');
        if (cupo) await turno(codigo, cupo.fecha, cupo.min, 'ausente');
      }
      for (const [codigo, semanas] of h.cancelo ?? []) {
        const cupo = ubicar(codigo, sumarDias(hoy, -7 * semanas), true, 'canceló');
        if (cupo) await turno(codigo, cupo.fecha, cupo.min, 'cancelado');
      }
      for (const [codigo, dias] of h.proximos ?? []) {
        const cupo = ubicar(codigo, sumarDias(hoy, dias), false, 'próximo', dias);
        if (cupo) await turno(codigo, cupo.fecha, cupo.min, 'pendiente');
      }
    });
    cargados++;
    console.log(`  ✔ ${p.apellido}, ${p.nombre}: ${h.antecedentes.length} antecedentes, ${h.consultas.length} consultas, ${(h.proximos ?? []).length} turnos próximos`);
  }
  if (sinCupo.length) console.log('\nNo se encontró lugar para:\n  ' + sinCupo.join('\n  '));
  console.log(`\nListo: ${cargados} pacientes con historia nueva.`);
}

async function borrar() {
  const dnis = Object.keys(HISTORIAS);
  await enTransaccion(async (bd: ConexionTransaccion) => {
    const sinUsuario = `SELECT t.id FROM turnos t JOIN pacientes p ON p.id = t.paciente_id
                        WHERE p.dni = ANY($1) AND t.creado_por IS NULL AND t.origen = 'panel'`;
    const c = await bd.consultar(`DELETE FROM consultas WHERE turno_id IN (${sinUsuario}) RETURNING id`, [dnis]);
    const t = await bd.consultar(`DELETE FROM turnos WHERE id IN (${sinUsuario}) RETURNING id`, [dnis]);
    const a = await bd.consultar(
      'DELETE FROM antecedentes WHERE creado_por IS NULL AND paciente_id IN (SELECT id FROM pacientes WHERE dni = ANY($1)) RETURNING id', [dnis]);
    console.log(`Borrado: ${c.length} consultas, ${t.length} turnos, ${a.length} antecedentes de ejemplo.`);
  });
}

try {
  if (process.argv.includes('--borrar')) await borrar();
  else await cargar();
} catch (error) {
  console.error('\nNo se pudieron cargar las historias:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await cerrarConexion();
}
