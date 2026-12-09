# Centro Médico Palacio — sitio web (React + Tailwind)

Sitio del Centro Médico Palacio: página de inicio y asistente para sacar turnos.

- **Frontend:** Ever Molina y Jimena Costilla — Instituto Superior San Cristóbal (ISSC)
- **Backend:** Javier Ayres

## Cómo usarlo

Requiere [Node.js](https://nodejs.org) 18 o superior.

```bash
npm install       # solo la primera vez: descarga las dependencias
npm run dev       # abre el sitio en modo desarrollo (se actualiza al guardar)
npm run build     # genera la versión final en la carpeta dist/
npm run preview   # prueba la versión final antes de subirla
```

Para publicar: subir **el contenido de `dist/`** al hosting.

## Dónde está cada cosa

| Quiero cambiar... | Archivo |
|---|---|
| Médicos, horarios, fotos, indicaciones | `src/datos/medicos.js` |
| Textos del inicio, especialidades, estudios, cirugías, contacto, mapa | `src/datos/sitio.js` |
| Feriados | Se cargan en el panel de administración (sección Feriados) |
| **Conexión con la base de datos** (ingeniero) | `src/api/turnos.js` |
| Colores y animaciones | `src/index.css` |
| Comprobante PDF | `src/lib/comprobante.js` |

```
src/
├── inicio/        Secciones de la página de inicio
├── turnos/        Asistente de turnos (un archivo por paso)
├── componentes/   Encabezado, pie con mapa, Área privada (las usan las dos páginas)
├── datos/         Contenido del sitio
├── api/           Conexión con el backend
└── lib/           Fechas, horarios y comprobante PDF
```

## Para el ingeniero

Todo lo que habla con el servidor está en `src/api/turnos.js`: hoy usa **datos de prueba**
y cada función tiene comentado un ejemplo con `fetch`. La contraseña del Área privada
(`palacio2026`) es **de prueba** y no protege nada hasta conectarla con el login real.
