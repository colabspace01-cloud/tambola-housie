import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tambola.housie',
  appName: 'Tambola Housie',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#fbf3e2',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#7d1224',
    },
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#7d1224',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
  },
};

export default config;
