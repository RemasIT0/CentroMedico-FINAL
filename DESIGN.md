---
name: Centro Médico Palacio · Panel de administración
description: El recetario del centro. Hoja blanca, membrete azul institucional y un sello de goma para cada estado de turno.
colors:
  papel: "#ffffff"
  papel-2: "#f4f6fa"
  papel-3: "#e9eef7"
  filete: "#cdd5e3"
  borde-campo: "#7d8aa3"
  tinta: "#14213d"
  tinta-2: "#3f4b63"
  tinta-3: "#56627a"
  membrete: "#0b2f6b"
  membrete-hover: "#0f3c88"
  membrete-2: "#1f57b8"
  membrete-texto: "#d6e1f5"
  sello: "#6b3fa0"
  sello-fondo: "#f3eefa"
  rojo: "#b42318"
  rojo-fondo: "#fdf0ef"
  verde: "#1d6b3a"
  verde-fondo: "#edf7f0"
typography:
  display:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "2.45rem"
    fontWeight: 800
    lineHeight: 1.15
  headline:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 800
    lineHeight: 1.2
  hora:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 800
    fontFeature: "\"tnum\""
  body:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "\"tnum\""
  label:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 700
  apoyo:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 400
  sello:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "0.12em"
rounded:
  sello: "6px"
  campo: "8px"
  radio: "10px"
  tarjeta: "14px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
  pagina: "28px"
  seccion: "40px"
components:
  boton:
    backgroundColor: "{colors.membrete}"
    textColor: "{colors.papel}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "48px"
  boton-hover:
    backgroundColor: "{colors.membrete-hover}"
  boton-borde:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.membrete}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "48px"
  boton-borde-hover:
    backgroundColor: "{colors.papel-3}"
  boton-texto:
    textColor: "{colors.membrete-2}"
    rounded: "{rounded.radio}"
    padding: "0 12px"
    height: "48px"
  boton-peligro:
    textColor: "{colors.rojo}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "48px"
  boton-chico:
    padding: "0 14px"
    height: "40px"
  entrada:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.campo}"
    padding: "10px 14px"
    height: "48px"
  filtro:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.campo}"
    padding: "0 16px"
    height: "40px"
  filtro-activo:
    backgroundColor: "{colors.membrete}"
    textColor: "{colors.papel}"
  membrete:
    backgroundColor: "{colors.membrete}"
    textColor: "{colors.papel}"
    height: "76px"
  pestana-activa:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.membrete}"
    rounded: "{rounded.campo}"
    padding: "10px 14px"
  sello:
    textColor: "{colors.sello}"
    typography: "{typography.sello}"
    rounded: "{rounded.sello}"
    padding: "3px 10px"
  sello-grande:
    rounded: "{rounded.sello}"
    padding: "5px 14px"
  tarjeta-en-consulta:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.tarjeta}"
    padding: "26px 30px 28px"
  agenda-lateral:
    backgroundColor: "{colors.papel-2}"
    padding: "24px 24px 28px"
    width: "520px"
  renglon:
    padding: "6px 8px"
    height: "60px"
---

# Design System: Centro Médico Palacio · Panel de administración

## Overview

**Creative North Star: "Recetario y sello"**

El panel es el recetario del centro: una hoja de papel bond blanca, encabezada por el membrete azul tinta del Centro Médico Palacio, donde cada estado de un turno queda marcado con un sello de goma. Nada se dibuja como tablero SaaS: no hay menú lateral oscuro, ni tarjetas de números, ni pastillas de colores. La información vive en renglones separados por filetes de 1px, como un libro de turnos de mostrador, y la jerarquía se arma con tamaño y peso de una sola tipografía, no con cajas.

La densidad es deliberadamente baja. La base es de 18px, los objetivos de clic miden 48px y el contraste se mantiene AA incluso en lo atenuado, porque quienes lo usan (recepción toda la tarde, médicos entre paciente y paciente, a veces desde el celular) no son expertos con la computadora. Lo urgente va grande: el paciente en consulta se lee a 2.45rem; la agenda del día queda en una columna lateral de papel gris azulado.

El momento propio del sistema es el sello. Al terminar una consulta o marcar una ausencia, el sello grande se estampa sobre la tarjeta del paciente, se deja ver 900ms y recién entonces la tarjeta pasa al siguiente. Lo anulado no se borra: queda tachado y sellado ANULADO en rojo.

**Key Characteristics:**
- Hoja blanca con una sola zona secundaria en gris azulado muy leve.
- Membrete azul tinta de 76px a todo el ancho, con filete azul vivo de 4px debajo.
- Una sola familia, Atkinson Hyperlegible Next (400, 500, 700, 800), con cifras tabulares.
- Tablas y listas con filetes de 1px; sin sombras de tarjeta.
- Estados de turno como sellos de goma: borde doble, mayúsculas espaciadas, levemente rotados.
- Letra grande, objetivos de 48px, contraste AA en todo el texto.

## Colors

Papel y tinta azul de imprenta, con un violeta de almohadilla de sellos y un rojo que solo aparece cuando algo se anula o falla.

### Primary
- **Azul membrete** (membrete): la barra superior, la cabecera de las ventanas, el botón primario, el filtro y el cupo elegidos, las horas de la agenda y el marco del paciente en consulta. Es la voz institucional del centro.
- **Azul membrete encendido** (membrete-hover): solo el hover del botón primario.
- **Azul filete** (membrete-2): el filete de 4px bajo el membrete y bajo la cabecera de las ventanas, los enlaces, el botón de texto y el anillo de foco (3px).
- **Celeste membrete** (membrete-texto): texto secundario sobre el membrete (rol del usuario, pestañas inactivas, subtítulo de la marca).

### Secondary
- **Violeta sello** (sello): la tinta de los sellos EN ESPERA y ATENDIDO y de los avisos de sello. Es el único color que no viene del papel ni del membrete.
- **Violeta lavado** (sello-fondo): el fondo del sello EN ESPERA y de los avisos de sello.

### Tertiary
- **Rojo anulado** (rojo): el sello ANULADO, el botón de peligro ("No vino", "Anular"), la línea de alergias y los errores.
- **Rojo lavado** (rojo-fondo): fondo de los avisos de error y hover del botón de peligro.
- **Verde confirmado** (verde) y **verde lavado** (verde-fondo): solo avisos de éxito ("Turno guardado."). Nunca en sellos.

### Neutral
- **Papel bond** (papel): el fondo de toda hoja, campo, tarjeta y ventana.
- **Papel gris azulado** (papel-2): la única zona secundaria: columna de agenda, recuadro de "Última consulta", fondo de ingreso, hover de filas.
- **Papel resaltado** (papel-3): resaltado suave: paciente elegido al dar turno, fondo del sello ATENDIENDO, hover del botón con borde.
- **Filete** (filete): todas las líneas de 1px entre renglones y los bordes de avisos y filtros.
- **Borde de campo** (borde-campo): el borde de 1.5px de campos y cupos (contraste 3:1 sobre papel).
- **Tinta** (tinta): texto principal y la regla de 2px bajo encabezados de tabla y de cada médico.
- **Tinta segunda** (tinta-2): etiquetas de campo, resúmenes, sello NO VINO.
- **Tinta de apoyo** (tinta-3): texto de apoyo, renglones terminados, cupos libres; sigue cumpliendo AA.

### Named Rules
**The Rojo Solo Anula Rule.** El rojo aparece solo para anular, para una ausencia o acción destructiva, para alergias y para errores. Nunca como acento ni como decoración.

**The Una Zona Secundaria Rule.** Hay un solo gris de fondo (papel-2). Una pantalla nueva no inventa otro tono de panel; si necesita separar, usa un filete.

## Typography

**Display Font:** Atkinson Hyperlegible Next (con system-ui, sans-serif)
**Body Font:** Atkinson Hyperlegible Next (con system-ui, sans-serif)

**Character:** Una sola familia, diseñada para lectores con baja visión, autoalojada con @fontsource en 400, 500, 700 y 800. La jerarquía se arma con tamaño y peso: los títulos van en 800, el cuerpo en 400, las etiquetas en 700. Todo el documento usa cifras tabulares para que horas y DNI queden alineados.

### Hierarchy
- **Display** (800, 2.45rem, 1.15): el nombre del paciente en la tarjeta "En consulta". En celular baja a 1.7rem.
- **Headline** (800, 1.7rem, 1.15): el título de cada página, normalmente la fecha larga ("Martes 8 de diciembre").
- **Title** (800, 1.3rem, 1.2): secciones, nombre de cada médico en Turnos, cabecera de ventanas. h3 en 700 a 1.05rem.
- **Hora** (800, 1.05rem, azul membrete): la hora de cada renglón. La hora de "Sigue" va a 2rem en 800.
- **Body** (400, 18px, 1.45): todo el texto corrido. Es la base del documento (html a 18px) y no se baja.
- **Label** (700, 0.92rem, tinta segunda): etiquetas de campos y encabezados de tabla (0.85rem).
- **Apoyo** (400, 0.85rem, tinta de apoyo): ayudas debajo de un título o de un campo; los datos secundarios de un renglón van a 0.82rem.
- **Sello** (800, 0.75rem, 0.12em, MAYÚSCULAS): el texto de los sellos; el sello grande sube a 0.95rem.

### Named Rules
**The Una Sola Letra Rule.** Toda la interfaz usa Atkinson Hyperlegible Next. No se suma una segunda familia, ni para títulos ni para números.

**The Base 18 Rule.** El cuerpo nunca baja de 18px. Lo único más chico es texto de apoyo, etiquetas y sellos, y siempre con contraste AA.

## Layout

Hoja centrada de 1480px como máximo, con 28px de margen lateral (14px en celular) y 32px arriba. Cada página abre con un encabezado: título y resumen a la izquierda, acciones alineadas a la derecha (selector de día, "Dar turno"). Las secciones se separan 40px; los campos de formulario van en una grilla de columnas de 240px mínimo con 18px de separación.

Mi agenda es de dos columnas: a la izquierda la tarjeta del paciente y debajo "Sigue"; a la derecha una columna fija de 520px en papel gris azulado, separada por un filete y pegada bajo el membrete al desplazar. Los renglones de la agenda tienen alto fijo (60px mínimo) porque todos los cupos duran lo mismo. Bajo 1100px la columna de agenda pasa debajo, sin sticky y con esquinas de 14px.

Turnos de recepción agrupa por médico: el nombre en Title con una regla de tinta de 2px debajo, y cada turno en una fila de cinco columnas (hora, paciente, cobertura, sello, acciones) separada por filetes de 1px. Bajo 900px la cobertura se oculta y las acciones bajan a su propia línea.

Responsive: bajo 900px la navegación del membrete pasa a una segunda línea desplazable; bajo 600px el membrete deja de estar fijo (para no tapar media pantalla del celular), el sello de cada renglón pasa debajo del nombre y el sello grande de la tarjeta se ubica arriba a la izquierda.

## Elevation & Depth

El sistema es plano: la hoja se separa con filetes, con la zona gris azulada y con el marco de 2px de la tarjeta en consulta, nunca con sombra. La sombra existe solo para lo que flota sobre la hoja: el menú del usuario y las ventanas de diálogo. El renglón actual de la agenda se marca con un marco interior de 2px azul membrete, no con elevación.

### Shadow Vocabulary
- **Flotante** (`box-shadow: 0 8px 28px rgba(11, 47, 107, 0.14)`): el menú desplegable del usuario.
- **Ventana** (`box-shadow: 0 24px 60px rgba(11, 47, 107, 0.28)`): los diálogos modales, sobre un velo de tinta al 45%.
- **Foco de campo** (`box-shadow: 0 0 0 3px #d3def5`): halo del campo con foco, junto al borde azul filete.

### Named Rules
**The Sin Sombra de Tarjeta Rule.** Tarjetas, tablas, la hoja de ingreso y la columna de agenda no llevan sombra. Si algo no flota sobre la página, se separa con un filete.

## Shapes

Esquinas suaves y escalonadas por tamaño: 6px en los sellos, 8px en campos, filtros, pestañas y cupos, 10px en botones, avisos y recuadros, 14px en las tarjetas grandes y las ventanas. Las líneas son el material principal: filetes de 1px entre renglones, reglas de tinta de 2px bajo encabezados, el filete azul de 4px bajo el membrete y bajo la cabecera de cada ventana. Los campos llevan borde de 1.5px; el estado vacío, un borde punteado de 1.5px.

El sello es la única forma que se sale de la grilla: borde doble de 3px en el color de su tinta, rotado -3° (el grande, -5°). El sello PENDIENTE es la excepción: borde simple de 1.5px, sin rotación, gris, y en las listas ni siquiera se muestra.

## Components

### Buttons
Firmes e institucionales, del tamaño de un dedo.
- **Shape:** esquinas suaves (10px), 48px de alto, borde de 2px.
- **Primario:** fondo azul membrete, texto blanco en 700, 0 22px de relleno; ícono Bootstrap Icons a la izquierda cuando ayuda ("Registrar consulta y terminar", "Dar turno").
- **Hover / Focus:** el primario se aclara a azul membrete encendido; al presionar baja 1px. El foco es un anillo de 3px en azul filete separado 2px (blanco sobre el membrete). Deshabilitado al 55% de opacidad.
- **Con borde:** papel con borde y texto azul membrete ("Ver historial", "Llegó", día anterior y siguiente); hover en papel resaltado.
- **De texto:** sin borde ni fondo, en azul filete ("Terminar sin registrar", "Deshacer llegada").
- **De peligro:** sin borde, texto rojo ("No vino", "Anular"); hover en rojo lavado.
- **Chico:** 40px de alto, 0 14px, 0.9rem, para acciones dentro de filas.

### Chips (filtros)
- **Style:** pestañas de 40px con esquinas de 8px y filete de 1px sobre papel, texto en 500.
- **State:** la activa se llena de azul membrete con texto blanco; hover oscurece el filete a tinta de apoyo. Los cupos al dar turno siguen la misma lógica con borde de 1.5px y texto en 700.

### Cards / Containers
- **Corner Style:** 14px para la tarjeta "En consulta" y "Sigue"; 10px para avisos y recuadros internos.
- **Background:** papel; el recuadro de "Última consulta" y alergias en papel gris azulado.
- **Shadow Strategy:** ninguna (ver Elevation & Depth).
- **Border:** la tarjeta en consulta lleva un marco de 2px azul membrete; "Sigue" un filete de 1px.
- **Internal Padding:** 26px 30px 28px en la tarjeta en consulta; 18px 26px en "Sigue".

### Inputs / Fields
- **Style:** 48px de alto, borde de 1.5px en borde de campo, esquinas de 8px, papel, 10px 14px de relleno. Etiqueta arriba en 700 a 0.92rem.
- **Focus:** borde azul filete y halo de 3px (ver Elevation & Depth); hover oscurece el borde a tinta segunda.
- **Error:** aviso rojo debajo del formulario con ícono de advertencia; las casillas usan el color de acento azul membrete.

### Navigation
- **Membrete:** barra azul membrete a todo el ancho, 72px más el filete de 4px, fija arriba en escritorio. Marca en 800 a la izquierda con "Administración" debajo en celeste, pestañas en el centro, nombre y rol del usuario a la derecha con menú desplegable.
- **Pestañas:** texto celeste en 500, 10px 14px, esquinas de 8px; hover con un velo blanco al 10%; la activa es una pestaña de papel blanco con texto azul membrete en 700. Cada rol ve solo sus secciones.
- **Celular:** bajo 900px las pestañas bajan a una segunda línea desplazable; bajo 600px el membrete deja de ser fijo.

### Sello de estado
La firma del sistema. Texto en MAYÚSCULAS espaciadas (0.75rem, 800, 0.12em), borde doble de 3px del color de su tinta, esquinas de 6px, rotado -3°. Tintas por estado: EN ESPERA violeta sobre violeta lavado; ATENDIENDO azul membrete sobre papel resaltado; ATENDIDO violeta; NO VINO tinta segunda; ANULADO rojo. PENDIENTE no se muestra en las listas. El sello grande (0.95rem, 5px 14px, -5°) va en la esquina superior derecha de la tarjeta en consulta.

**Estampado:** cuando un turno cambia de estado, su sello entra desde `scale(1.25) rotate(-8deg)` y opacidad 0 hasta su propia rotación en 220ms con `cubic-bezier(0.16, 1, 0.3, 1)`. Al registrar la consulta o marcar "No vino", el sello grande se estampa sobre la tarjeta, se sostiene 900ms y después la tarjeta pasa al siguiente paciente. Con `prefers-reduced-motion` no hay animación ni transiciones.

### Tarjeta "En consulta" y "Sigue"
La tarjeta grande muestra al paciente en consulta o, si no hay nadie, al próximo por llamar (primero los que ya están en la sala de espera). Nombre en Display, una línea de datos (turno, DNI, edad, obra social) en tinta segunda con los valores en tinta y 700, el recuadro de última consulta con alergias en rojo, y una botonera. En consulta: "Registrar consulta y terminar", "Ver historial", "Terminar sin registrar". Sin nadie en consulta: "Llamar", "Ver historial" y "No vino". "No vino" no aparece mientras el paciente está en consulta.

"Sigue" es una franja de 1px de filete con la hora a 2rem en azul membrete, "Sigue: nombre", si ya llegó, y su sello. No lleva botón Llamar (ver Do's and Don'ts).

### Renglón de agenda
Un renglón por cupo, de alto fijo: hora en azul membrete, paciente y obra social, sello a la derecha. Los cupos libres dicen "Cupo libre" en cursiva de apoyo; los terminados se atenúan a tinta de apoyo; el anulado se tacha; el actual se enmarca con 2px azul membrete sobre papel y el nombre en 700.

## Do's and Don'ts

### Do:
- **Do** usar el sello (borde doble, mayúsculas espaciadas, rotado) para todo estado de turno que no sea PENDIENTE, con la tinta de su estado.
- **Do** dejar lo anulado a la vista: nombre tachado y sello ANULADO rojo; nada se borra.
- **Do** separar renglones con filetes de 1px (filete) y encabezados con una regla de tinta de 2px.
- **Do** mantener el cuerpo en 18px, los botones y campos en 48px (40px solo dentro de filas) y el texto de apoyo en tinta de apoyo, nunca más claro.
- **Do** estampar el sello en 220ms y sostener el sello grande 900ms antes de avanzar, sin animación con `prefers-reduced-motion`.
- **Do** mostrar en "Sigue" solo la información del próximo: no se puede llamar al siguiente mientras otro está en consulta, y cuando nadie lo está, la tarjeta grande ya ofrece Llamar para ese paciente.
- **Do** dar a los renglones de agenda un alto fijo mientras todos los cupos del médico duren lo mismo.

### Don't:
- **Don't** usar menú lateral oscuro, tarjetas de números ni pastillas de colores para los estados.
- **Don't** poner sombra a tarjetas, tablas, la hoja de ingreso o la columna de agenda; la sombra es solo para menús y ventanas.
- **Don't** usar rojo fuera de anular, ausencias, alergias y errores, ni verde en un sello.
- **Don't** sumar una segunda tipografía ni bajar el cuerpo de 18px.
- **Don't** fijar el membrete en pantallas de 600px o menos.

### Desvíos deliberados del contrato de dirección
- **"Sigue" sin botón Llamar.** El contrato pedía Llamar en "Sigue"; no se puede llamar al siguiente con otro paciente en consulta, y sin nadie en consulta la tarjeta grande ya ofrece Llamar para ese mismo paciente.
- **Renglones de alto fijo.** El contrato pedía alto proporcional a la duración del cupo; todos los cupos duran lo mismo, así que el alto es fijo.
- **Sello en todos los estados.** La forma del sello se usa para todos los estados visibles (EN ESPERA, ATENDIENDO, ATENDIDO, NO VINO, ANULADO), con tinta violeta solo en EN ESPERA y ATENDIDO. Reservar el sello para ATENDIDO y ANULADO queda como mejora futura.

## Modo oscuro (grises)

Se activa desde el menú del usuario ("Modo oscuro" / "Modo claro") y queda guardado en cada computadora (`localStorage`, clave `tema-panel`). Si nunca se eligió, sigue al sistema operativo. El tema se aplica en `index.html` antes de pintar, para que no parpadee en blanco.

Es la misma hoja pasada a grises neutros, sin azul de fondo:

| Rol | Claro | Oscuro |
|---|---|---|
| Papel / zona secundaria / resaltado | `#ffffff` / `#f4f6fa` / `#e9eef7` | `#1f2023` / `#18191b` / `#2c2e32` |
| Filete | `#cdd5e3` | `#3a3c41` |
| Tinta / 2 / 3 | `#14213d` / `#3f4b63` / `#56627a` | `#ececee` / `#c4c6cb` / `#a0a3aa` |
| Membrete (barra y cabecera de ventanas) | `#0b2f6b` + filete `#1f57b8` | `#121314` + filete azul `#3b6fd4` |
| Botón principal y opción elegida | azul membrete, texto blanco | azul `#3a6fd8`, texto blanco |
| Acento (horas, bordes fuertes, pestaña activa) | `#0b2f6b` | azul claro `#8db1f5` |
| Enlaces | `#1f57b8` | `#9fc1ff` |
| Sello / rojo / verde | `#6b3fa0` / `#b42318` / `#1d6b3a` | `#c3a6ef` / `#ff9b90` / `#8fd6a8` |

Regla: la base es gris; **el azul del centro marca lo que se toca** (botones, horas, pestaña activa, filete del membrete) y **los sellos conservan su tinta** (violeta, rojo, verde). Los colores se usan siempre a través de variables de uso (`--acento`, `--enlace`, `--barra`, `--boton`…), nunca con un valor fijo, así cada tema cambia solo las variables en `:root[data-tema='oscuro']`.
