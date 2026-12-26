/**
 * Capacitor Configuration Template for Android / iOS Packaging.
 *
 * NOTE: Capacitor npm packages and Android SDK / Gradle are NOT yet installed
 * in this workspace (JDK 21 is present). See GOOGLE_PLAY_AUDIT.md for exact setup steps.
 */
const config = {
  appId: 'com.battleroyale.cartoon3d',
  appName: 'Battle Royale',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#071324',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
    },
  },
};

export default config;
