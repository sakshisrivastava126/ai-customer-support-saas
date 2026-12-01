import { defineConfig } from 'vite';

const ENTRY_FILE = 'src/main.js';
const GLOBAL_NAME = 'SupportBotWidget';
const OUTPUT_FILE_NAME = 'widget.js';

export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: ENTRY_FILE,
      name: GLOBAL_NAME,
      formats: ['iife'],
      fileName: () => OUTPUT_FILE_NAME,
    },
  },
});
