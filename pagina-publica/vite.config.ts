import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dos páginas, igual que el sitio original: así los enlaces no cambian
// (por ejemplo especialidadesturnos.html?medico=gaston-palacio).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './', // rutas relativas: el sitio funciona en cualquier carpeta del hosting
  // En desarrollo (npm run dev) los pedidos a /api se reenvían al servidor (carpeta "servidor")
  server: { proxy: { '/api': 'http://localhost:3000' } },
  build: {
    rollupOptions: {
      input: {
        inicio: 'index.html',
        turnos: 'especialidadesturnos.html',
      },
    },
  },
});
