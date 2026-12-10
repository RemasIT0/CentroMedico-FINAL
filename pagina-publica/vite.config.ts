import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dos páginas como el sitio original, para no romper los links
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './', // rutas relativas
  // en desarrollo /api va al servidor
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
