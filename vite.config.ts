import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// `--mode app`: la versione per l'app Android, in una cartella a parte per non pubblicarla per sbaglio come sito
export default defineConfig(({ mode }) => ({
  base: './', plugins: [react()], define: { __VERSIONE__: JSON.stringify(version) },
  test: { css: true }, // tema.test.ts legge il CSS
  build: { chunkSizeWarningLimit: 800, ...(mode === 'app' ? { outDir: 'dist-app', target: 'chrome95' } : { outDir: 'dist' }) },
}))
