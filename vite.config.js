import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite publicar la carpeta dist en cualquier ruta (S3, Nginx, subcarpeta…)
export default defineConfig({ base: './', plugins: [react()] });
