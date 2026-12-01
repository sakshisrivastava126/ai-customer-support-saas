import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const DEMO_PORT = 5500;
const WIDGET_DIR = fileURLToPath(new URL('.', import.meta.url));
const DEMO_ROOT = fileURLToPath(new URL('./demo', import.meta.url));
const DEMO_ENV_PREFIX = 'VITE_DEMO_';
const REQUIRED_ENV = ['VITE_DEMO_API_ORIGIN', 'VITE_DEMO_WIDGET_KEY'];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, WIDGET_DIR, DEMO_ENV_PREFIX);
  const missing = REQUIRED_ENV.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Set ${missing.join(' and ')} in widget/.env (copy widget/.env.example), then run the demo again.`);
  }
  return {
    root: DEMO_ROOT,
    envDir: WIDGET_DIR,
    publicDir: false,
    server: { port: DEMO_PORT, strictPort: true },
  };
});
