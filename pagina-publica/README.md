# Centro Médico Palacio — sitio web (React + Tailwind)

Sitio del Centro Médico Palacio: página de inicio y asistente para sacar turnos.
Escrito en **TypeScript** (archivos `.ts` y `.tsx`).

- **Frontend:** Ever Molina y Jimena Costilla — Instituto Superior San Cristóbal (ISSC)
- **Backend:** Javier Ayres

## Cómo usarlo

Requiere [Node.js](https://nodejs.org) 22 o superior.

```bash
npm install       # solo la primera vez: descarga las dependencias
npm run dev       # abre el sitio en modo desarrollo (se actualiza al guardar)
npm run build     # revisa los tipos y genera la versión final en la carpeta dist/
npm run revisar-tipos  # solo revisa los tipos (TypeScript), sin compilar
npm run preview   # prueba la versión final antes de subirla
```

Para publicar: subir **el contenido de `dist/`** al hosting.

## Dónde está cada cosa

| Quiero cambiar... | Archivo |
|---|---|
| Médicos del asistente, horarios, indicaciones | Se cargan en el panel de administración (sección Médicos) |
| Tarjetas del staff del inicio | `src/datos/medicos.ts` |
| Textos del inicio, especialidades, estudios, cirugías, contacto, mapa | `src/datos/sitio.ts` |
| Feriados | Se cargan en el panel de administración (sección Feriados) |
| **Conexión con el servidor** | `src/api/turnos.ts` |
| Colores y animaciones | `src/index.css` |
| Comprobante PDF | `src/lib/comprobante.ts` |

```
src/
├── inicio/        Secciones de la página de inicio
├── turnos/        Asistente de turnos (un archivo por paso)
├── componentes/   Encabezado, pie con mapa, Área privada (las usan las dos páginas)
├── datos/         Contenido del sitio
├── api/           Conexión con el backend
└── lib/           Fechas, horarios y comprobante PDF
```

## Conexión con el servidor

Todo lo que habla con el servidor está en `src/api/turnos.ts` (rutas `/api/publico` de
`servidor/rutas/publico.ts`). La página nunca se conecta directo a la base de datos.
En desarrollo, Vite reenvía `/api` al servidor del puerto 3000 (ver `vite.config.ts`).
