import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { LiquidBackground } from '@/src/components/LiquidBackground';
import { PantryProvider } from '@/src/store/PantryContext';
import { LightPalette } from '@/src/theme/tokens';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const palette = LightPalette;

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: 'transparent',
      card: palette.surfaceElevated,
      text: palette.text,
      border: palette.border,
      primary: palette.primary,
    },
  };

  return (
    <PantryProvider>
      <LiquidBackground>
        <ThemeProvider value={navTheme}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ contentStyle: { backgroundColor: 'transparent' } }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="product/[id]"
              options={{
                presentation: 'modal',
                title: 'Forecast & Batches',
                headerStyle: { backgroundColor: '#FFFFFF' },
                headerTintColor: palette.text,
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                presentation: 'modal',
                title: 'PantryPal Settings',
                headerStyle: { backgroundColor: '#FFFFFF' },
                headerTintColor: palette.text,
              }}
            />
          </Stack>
        </ThemeProvider>
      </LiquidBackground>
    </PantryProvider>
  );
}
