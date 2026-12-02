import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ecoruta.app',
  appName: 'EcoRuta',
  webDir: 'dist',
  server: { androidScheme: 'http' },
};

export default config;
