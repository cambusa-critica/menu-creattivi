import type { CapacitorConfig } from '@capacitor/cli'

// Stesso identificativo della vecchia app su Google Play (versione 1.3, versionCode 4),
// così la nuova può essere pubblicata come aggiornamento.
const config: CapacitorConfig = {
  appId: 'menu.creattivi',
  appName: 'Menù CreAttivi',
  webDir: 'dist-app',
  // sotto questa versione l'app non parte: al posto della pagina bianca si dice cosa aggiornare. Insieme a build.target in vite.config.ts
  android: { backgroundColor: '#fcf3e3', minWebViewVersion: 95 },
  server: { errorPath: 'aggiorna.html' },
  plugins: { SystemBars: { style: 'LIGHT' } },
}

export default config
