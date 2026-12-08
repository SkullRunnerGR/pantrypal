import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Radii, Spacing } from '../theme/tokens';

export type GlassVariant = 'default' | 'soft' | 'hero' | 'warning' | 'danger';

interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  noPadding?: boolean;
}

const BG_MAP: Record<GlassVariant, string> = {
  default: 'rgba(255, 255, 255, 0.62)',
  soft: 'rgba(255, 255, 255, 0.48)',
  hero: '#00C49A',
  warning: 'rgba(255, 247, 237, 0.74)',
  danger: 'rgba(255, 241, 242, 0.74)',
};

const BORDER_MAP: Record<GlassVariant, string> = {
  default: 'rgba(255, 255, 255, 0.86)',
  soft: 'rgba(255, 255, 255, 0.72)',
  hero: 'rgba(255, 255, 255, 0.48)',
  warning: 'rgba(251, 146, 60, 0.45)',
  danger: 'rgba(244, 63, 94, 0.38)',
};

export function GlassCard({
  children,
  variant = 'default',
  style,
  contentStyle,
  noPadding = false,
}: GlassCardProps) {
  const isHero = variant === 'hero';
  const webGlass: any =
    Platform.OS === 'web'
      ? {
          backdropFilter: isHero ? 'blur(20px) saturate(180%)' : 'blur(26px) saturate(195%)',
          WebkitBackdropFilter: isHero ? 'blur(20px) saturate(180%)' : 'blur(26px) saturate(195%)',
          boxShadow: isHero
            ? '0 18px 40px -10px rgba(6, 182, 212, 0.42), 0 4px 12px rgba(0, 168, 132, 0.22), inset 0 1.5px 1px rgba(255, 255, 255, 0.62)'
            : '0 12px 32px -8px rgba(14, 116, 144, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04), inset 0 1.5px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(14, 165, 233, 0.10)',
          transition: 'transform 180ms ease, box-shadow 180ms ease',
        }
      : {
          shadowColor: isHero ? '#00A884' : '#0E7490',
          shadowOpacity: isHero ? 0.25 : 0.09,
          shadowRadius: isHero ? 16 : 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: isHero ? 6 : 2,
        };

  return (
    <View
      style={[
        styles.shell,
        {
          backgroundColor: BG_MAP[variant],
          borderColor: BORDER_MAP[variant],
          borderTopColor: isHero ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.98)',
          borderLeftColor: isHero ? 'rgba(255, 255, 255, 0.56)' : 'rgba(255, 255, 255, 0.92)',
        },
        webGlass,
        style,
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
          <Defs>
            {isHero && (
              <LinearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#00E0A4" stopOpacity="1" />
                <Stop offset="52%" stopColor="#06B6D4" stopOpacity="1" />
                <Stop offset="100%" stopColor="#2563EB" stopOpacity="1" />
              </LinearGradient>
            )}
            <LinearGradient id="glassSheen" x1="0%" y1="0%" x2="65%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={isHero ? '0.42' : '0.72'} />
              <Stop offset="34%" stopColor="#FFFFFF" stopOpacity={isHero ? '0.14' : '0.22'} />
              <Stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
            <LinearGradient id="glassCaustic" x1="100%" y1="100%" x2="40%" y2="35%">
              <Stop offset="0%" stopColor={isHero ? '#A7F3D0' : '#38BDF8'} stopOpacity={isHero ? '0.28' : '0.09'} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {isHero && <Rect x="0" y="0" width="400" height="200" fill="url(#heroGrad)" />}
          <Rect x="0" y="0" width="400" height="200" fill="url(#glassSheen)" />
          <Ellipse cx="150" cy="-16" rx="220" ry="58" fill="#FFFFFF" fillOpacity={isHero ? '0.24' : '0.48'} />
          <Rect x="0" y="0" width="400" height="200" fill="url(#glassCaustic)" />
        </Svg>
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.topSpecularLine,
          { backgroundColor: isHero ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 255, 255, 0.92)' },
        ]}
      />
      <View style={[!noPadding && styles.innerPad, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: Radii.lg,
    borderWidth: 1.25,
    overflow: 'hidden',
    position: 'relative',
  },
  topSpecularLine: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1.5,
    borderRadius: 99,
  },
  innerPad: {
    padding: Spacing.md + 2,
    gap: 12,
  },
});
