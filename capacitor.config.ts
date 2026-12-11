import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.santo.terco.cutout',
  appName: 'Terço de Papel',
  webDir: 'dist',
  backgroundColor: '#152336',
  server: {
    androidScheme: 'https'
  }
};

export default config;
