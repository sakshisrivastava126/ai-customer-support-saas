import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const DEV_SERVER_PORT = 5170;
const ALLOWED_DEV_PATHS = ['.', '../shared'];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: DEV_SERVER_PORT, strictPort: true, fs: { allow: ALLOWED_DEV_PATHS } },
  preview: { port: DEV_SERVER_PORT, strictPort: true },
});
