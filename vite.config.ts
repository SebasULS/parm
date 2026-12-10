import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true,
    open: true,
    // La API (NestJS) corre en el puerto 3000; el front la llama como /api y /socket.io
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
  optimizeDeps: {
    // Se empaquetan todas al arrancar. Así Vite no tiene que re-empaquetar a mitad
    // de sesión cuando se carga la escena 3D (que va en lazy), que es lo que dejaba
    // dos copias de React y la pantalla en blanco.
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-dev-runtime',
      'react/jsx-runtime',
      'three',
      '@react-three/fiber',
      '@react-three/drei',
      'lucide-react',
      'socket.io-client',
    ],
  },
});
