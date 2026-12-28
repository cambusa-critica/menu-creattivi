import type { CapacitorConfig } from '@capacitor/cli'

// Stesso identificativo della vecchia app su Google Play (versione 1.3, versionCode 4),
// così la nuova può essere pubblicata come aggiornamento.
const config: CapacitorConfig = {
  appId: 'menu.creattivi',
  appName: 'Menù CreAttivi',
  webDir: 'dist-app',
  android: { backgroundColor: '#fcf3e3' },
}

export default config
