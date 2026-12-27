import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.softhour.planner',
  appName: 'Softhour Planner',
  webDir: 'dist',
  server: {
    // Allow loading from Capacitor local bundle with full HTTPS Supabase Realtime sync
    iosScheme: 'https',
    androidScheme: 'https',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#FBF5F4',
    allowsLinkPreview: false,
  },
};

export default config;
