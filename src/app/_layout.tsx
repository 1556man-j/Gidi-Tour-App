import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { queryClient, isOfflineSafe } from '@/lib/queryClient';
import { installCrashReporting } from '@/lib/crash';
import { reportCrash } from '@/lib/engage';
import { SavedSync } from '@/components/SavedSync';
import { PushSetup } from '@/components/PushSetup';
import { useFonts } from 'expo-font';
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, Geist_800ExtraBold } from '@expo-google-fonts/geist';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { PaymentsProvider } from '@/components/PaymentsProvider';
import { IntroSplash } from '@/components/IntroSplash';
import { ToastHost } from '@/components/ui/Toast';
import { useAuth } from '@/stores/auth';
import { usePrefs } from '@/stores/prefs';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
installCrashReporting();

// Public content is kept on the phone for a week, so tours and stories still open with no signal.
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'gidi.query-cache', throttleTime: 2000 });
const persistOptions = { persister, maxAge: 1000 * 60 * 60 * 24 * 7, buster: '1', dehydrateOptions: { shouldDehydrateQuery: isOfflineSafe } };

/** If a screen crashes, show a friendly message instead of a blank screen, and tell us about it. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => { reportCrash(error, 'screen-error'); }, [error]);
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink, textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 10, marginBottom: 24 }}>We’ve been told about it. Please try again.</Text>
      <Pressable onPress={retry} style={{ backgroundColor: colors.green, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 }}>
        <Text style={{ color: colors.white, fontWeight: '700' }}>Try again</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, Geist_800ExtraBold,
    InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic,
  });
  const hydrate = useAuth((s) => s.hydrate);
  const [intro, setIntro] = useState(true);

  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => { if (fontsLoaded) SplashScreen.hideAsync().catch(() => {}); }, [fontsLoaded]);
  const done = useCallback(() => setIntro(false), []);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <SavedSync />
          <PushSetup />
          <PaymentsProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream }, animation: 'slide_from_right' }}>
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen name="guide" options={{ animation: 'fade' }} />
              <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
              <Stack.Screen name="(auth)" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="book/index" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="book/confirmation" options={{ gestureEnabled: false, animation: 'fade' }} />
              <Stack.Screen name="store/cart" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="store/confirmation" options={{ gestureEnabled: false, animation: 'fade' }} />
            </Stack>
            <ToastHost />
            {intro ? <IntroSplash onDone={done} /> : null}
          </PaymentsProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// Keep usePrefs imported so the persisted store hydrates at launch.
void usePrefs;

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.cream } });
