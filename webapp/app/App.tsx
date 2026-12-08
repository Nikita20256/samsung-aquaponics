import { LogBox, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LoadingScreen from './src/screens/LoadingScreen';
import SensorsScreen from './src/screens/SensorsScreen';
import useStartupDelay from './src/hooks/useStartupDelay';
import AuthScreen from './src/screens/AuthScreen';
import { SessionProvider, useSession } from './src/context/SessionContext';
import { LOADING_PREVIEW_ONLY } from './src/config/startup';
import { ThemeProvider } from './src/context/ThemeContext';

if (__DEV__) {
  // Filtering also removes matching warnings already queued before Fast Refresh.
  LogBox.ignoreLogs(['is not a valid number or percentage']);
  LogBox.ignoreAllLogs(true);
}

function AppContent() {
  const ready = useStartupDelay();
  const session = useSession();

  return <>{!LOADING_PREVIEW_ONLY && ready && session.ready ? (session.authenticated ? <SensorsScreen /> : <AuthScreen />) : <LoadingScreen />}</>;
}

export default function App() {

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ThemeProvider><SessionProvider><AppContent /></SessionProvider></ThemeProvider>
    </SafeAreaProvider>
  );
}
