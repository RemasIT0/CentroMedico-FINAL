---
version: 1
slug: "panel-administracion"
primary_target: "panel-administracion"
related_targets: []
---

# Panel de administración

Scope: todo `panel-administracion/` (ingreso, inicio, mi agenda, turnos, pacientes y ficha, médicos con horarios y ausencias, empleados, obras sociales, usuarios). Mode: Operate.

Audience y tarea: recepción (PC, toda la tarde: dar turnos, marcar llegadas), médicos (PC del consultorio y celular: quién atiendo ahora, quién sigue, registrar consulta), admin. 10 a 20 turnos por médico, 4 a 8 médicos a la vez. Letra grande y fácil de leer es un requisito.

Memorable moment: el sello violeta que marca el estado del turno; al terminar la consulta el turno queda "sellado".

Unresolved: tema oscuro no pedido (se construye claro); fotos de médicos fuera del panel.

## Direction contract

THESIS: El panel es el recetario del centro: hoja blanca, membrete azul institucional, y cada estado de turno se marca con un sello de goma violeta. Rechaza el panel SaaS de menú lateral oscuro con tarjetas de números y pastillas de colores.

OWN-WORLD: Papel bond blanco puro (#FFFFFF) con un gris azulado muy leve para zonas secundarias; membrete azul tinta #0B2F6B a todo el ancho con filete #1F57B8 debajo; texto #14213D; tinta de sello violeta #6B3FA0 (borde doble, mayúsculas espaciadas, levemente rotado) para estados; rojo #B42318 solo para anulado y errores. Una sola tipografía, Atkinson Hyperlegible Next, base 18px. Tablas con filetes de 1px, sin sombras de tarjeta.

STORY: Recepción ve la tarde de cada médico y marca quién llegó con un clic; el médico ve a su paciente actual en grande, su historial breve, y quién sigue; registra la consulta y el turno queda sellado ATENDIDO. Nada se borra: lo cancelado queda tachado con ANULADO.

FIRST VIEWPORT: Membrete azul 76px (marca a la izquierda, navegación en pestañas blancas, usuario y rol a la derecha). Mi agenda: columna izquierda con la tarjeta "En consulta ahora" (nombre a 44px, DNI, obra social, último diagnóstico y alergias, botón primario "Registrar consulta"), debajo "Sigue" con botón Llamar; columna derecha de 520px con la agenda del día en renglones por cupo con hora a 19px y sello de estado. Raises: alto por duración del cupo (labanotation), anulado tachado (ticket wallet), actual agrandado y resto atenuado sin perder contraste AA (streaming), jerarquía por tamaño (specimen), filetes 1px y una tipografía (design annual).

FORM: Recetario y sello, candidato 4 de 7 de la lista propia, asignado por el sorteo. seed:db37677d9546319a

Signature interaction: al registrar la consulta, el sello ATENDIDO se estampa sobre el renglón (escala 1.25 → 1 y rotación, 220ms; sin animación con prefers-reduced-motion).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
