import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

export function LiquidBackground({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.root}>
      {Platform.OS === 'web' ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              // @ts-expect-error web-only CSS gradient
              background:
                'radial-gradient(circle at 8% 10%, rgba(0, 245, 180, 0.30) 0%, rgba(0, 245, 180, 0) 44%), radial-gradient(circle at 92% 14%, rgba(14, 165, 233, 0.22) 0%, rgba(14, 165, 233, 0) 46%), linear-gradient(180deg, #E8FDF7 0%, #EAF8FF 52%, #EFF6FF 100%)',
            },
          ]}
        />
      ) : (
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="ppBase" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#E6FCF5" />
              <Stop offset="0.5" stopColor="#EAF8FF" />
              <Stop offset="1" stopColor="#EFF6FF" />
            </LinearGradient>
            <RadialGradient id="ppMint" cx="10%" cy="10%" r="55%">
              <Stop offset="0" stopColor="#00E5B0" stopOpacity="0.28" />
              <Stop offset="1" stopColor="#00E5B0" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="ppSky" cx="92%" cy="18%" r="52%">
              <Stop offset="0" stopColor="#0EA5E9" stopOpacity="0.20" />
              <Stop offset="1" stopColor="#0EA5E9" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#ppBase)" />
          <Rect x="0" y="0" width="100" height="100" fill="url(#ppMint)" />
          <Rect x="0" y="0" width="100" height="100" fill="url(#ppSky)" />
        </Svg>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#EAF8FF',
  },
});
