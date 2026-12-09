# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Secretaría (recepción):** trabaja toda la tarde en la PC de recepción. Da turnos por teléfono o en mostrador, registra pacientes, marca quién llegó a la sala de espera, carga ausencias de médicos. No ve datos clínicos.
- **Médicos:** usan la PC del consultorio mientras atienden y también el celular. Necesitan saber a quién atienden ahora y quién sigue, llamar al siguiente, registrar la consulta y ver el historial de sus pacientes.
- **Administración (admin):** gestiona médicos, horarios, empleados, obras sociales y usuarios. Puede ser a la vez un médico del centro.

Volumen: 10 a 20 turnos por médico por día, de 4 a 8 médicos atendiendo a la vez en una tarde.

## Product Purpose

Sistema interno del Centro Médico Palacio (Concepción, Tucumán) que une la página pública de turnos con la gestión del centro. Los pacientes sacan turno online solo sobre cupos reales, derivados de los horarios cargados de cada médico; el panel organiza la tarde de recepción y del consultorio. Éxito: ningún turno doble, la recepción sabe en todo momento quién está esperando, y el médico pasa de un paciente al siguiente sin buscar nada.

## Operating Context

- Atención principalmente por la tarde (14:00 a 20:30), lunes a sábado.
- Flujo de un turno: pendiente → en espera (llegó, lo marca recepción) → atendiendo (lo llama el médico) → atendido (con la consulta registrada) / ausente / cancelado.
- Los cupos salen de los horarios por día de la semana y la duración del turno de cada médico, menos ausencias (vacaciones) y turnos tomados.
- Página pública existente en `pagina-publica/` (React); el panel vive en `panel-administracion/` y se sirve en `/administracion`.

## Capabilities and Constraints

- Roles: admin (todo), medico (su agenda y sus pacientes), secretaria (turnos y pacientes sin datos clínicos).
- Backend propio en `servidor/` (Node + PostgreSQL); la base hoy es Supabase y debe poder mudarse a otro PostgreSQL.
- Todo en español (Argentina, voseo), nombres de carpetas y archivos en español y entendibles.
- Datos de salud: los datos clínicos solo los ven admin y médicos; se registra quién modifica qué.

## Brand Commitments

- Nombre: Centro Médico Palacio. La página pública usa azul institucional (#003a87) con acento #2a7cc7.

## Evidence on Hand

- Médicos, especialidades y horarios reales cargados en `base-de-datos/datos-iniciales/`.
- Lista real de obras sociales del panel anterior.
- No hay datos reales de pacientes: cualquier paciente de prueba es ficticio.

## Product Principles

- Lo urgente de la tarde primero: quién espera, quién sigue, qué cupo queda.
- Un paso por acción en recepción: dar un turno o marcar una llegada no debe requerir navegar.
- Los datos clínicos se muestran solo a quien corresponde, y se nota claramente cuándo algo está oculto por permiso.
- Claridad antes que densidad: lectura fácil para personas que no son expertas con la computadora.

## Accessibility & Inclusion

- Letra grande y fácil de leer (pedido explícito): tamaños base generosos, alto contraste, objetivos de clic amplios.
- Uso en celular por los médicos: la agenda debe funcionar bien en pantallas angostas.
