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
      card: 'rgba(255, 255, 255, 0.82)',
      text: palette.text,
      border: 'rgba(255, 255, 255, 0.85)',
      primary: palette.primary,
    },
  };

  return (
    <PantryProvider>
      <ThemeProvider value={navTheme}>
        <StatusBar style="dark" />
        <LiquidBackground>
          <Stack screenOptions={{ contentStyle: { backgroundColor: 'transparent' } }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="product/[id]"
              options={{
                title: 'Item',
                animation: 'slide_from_right',
                contentStyle: { backgroundColor: '#EAF8FF' },
                headerStyle: { backgroundColor: '#F3FBFF' },
                headerTintColor: palette.text,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                title: 'Settings',
                animation: 'slide_from_right',
                contentStyle: { backgroundColor: '#EAF8FF' },
                headerStyle: { backgroundColor: '#F3FBFF' },
                headerTintColor: palette.text,
                headerShadowVisible: false,
              }}
            />
          </Stack>
        </LiquidBackground>
      </ThemeProvider>
    </PantryProvider>
  );
}
