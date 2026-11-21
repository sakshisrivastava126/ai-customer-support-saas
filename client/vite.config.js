import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const DEV_SERVER_PORT = 5173;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: DEV_SERVER_PORT, strictPort: true },
  preview: { port: DEV_SERVER_PORT, strictPort: true },
});
