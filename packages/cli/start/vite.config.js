import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig({ base: './', logLevel: 'warn', build: { target: 'es2023' }, plugins: [react(), tailwind()] });
