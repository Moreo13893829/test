import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { AppState, Platform } from 'react-native';
import { refreshVisible } from '@/state/resources';
import { restoreSession, useSession } from '@/state/session';
import { fontFiles } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

// L'écran de démarrage reste affiché tant que les polices et le compte ne sont pas prêts.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * Point d'entrée de l'appli.
 *  - Connecté (démo ou PRONOTE) : les quatre onglets et l'écran « Compte ».
 *  - Pas connecté : l'accueil et les écrans de connexion.
 */
export default function RootLayout() {
  const p = useTheme();
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const status = useSession((s) => s.status);

  useEffect(() => {
    void restoreSession();
    // Version navigateur : la page est en français (utile aux lecteurs d'écran).
    if (Platform.OS === 'web') document.documentElement.lang = 'fr';
  }, []);

  const ready = (fontsLoaded || !!fontError) && status !== 'loading';
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  // Fond derrière les écrans (visible pendant les transitions et avec le clavier).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(p.paper).catch(() => undefined);
  }, [p.paper]);

  // Retour dans l'appli : on met à jour ce qui est affiché si c'est un peu ancien.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshVisible();
    });
    return () => subscription.remove();
  }, []);

  const navigationTheme = useMemo(() => {
    const base = p.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, background: p.paper, card: p.sheet, text: p.ink, border: p.rule, primary: p.blue },
    };
  }, [p]);

  if (!ready) return null;

  const signedIn = status === 'demo' || status === 'pronote';

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={p.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.paper } }}>
        <Stack.Protected guard={signedIn} redirectTo="/bienvenue">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="compte" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="/">
          <Stack.Screen name="bienvenue" />
          <Stack.Screen name="connexion" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
