import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { OUTPUT_DIR, cspPlugin, renameOutputPlugin } from './build/single-file.ts';
import { buildOutputCheck } from './scripts/build-output-check.ts';

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    tailwindcss(),
    viteSingleFile(),
    cspPlugin(),
    renameOutputPlugin(),
    buildOutputCheck(),
  ],
  build: { outDir: OUTPUT_DIR, modulePreload: false },
});
