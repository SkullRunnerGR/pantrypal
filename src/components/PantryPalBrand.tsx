import React from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

const LOGO_SOURCE = require('../../assets/images/pantrypal-logo.png');

export function PantryPalBrand({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;
  const fontSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconWrap,
          {
            width: iconSize,
            height: iconSize,
            borderRadius: Math.round(iconSize * 0.28),
          },
          Platform.OS === 'web'
            ? ({ boxShadow: '0 4px 12px rgba(0, 168, 132, 0.28)' } as any)
            : styles.nativeShadow,
        ]}>
        <Image
          source={LOGO_SOURCE}
          style={{ width: iconSize, height: iconSize, borderRadius: Math.round(iconSize * 0.28) }}
          resizeMode="cover"
        />
      </View>
      <Text style={[styles.title, { fontSize }]}>PantryPal</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconWrap: {
    overflow: 'hidden',
    backgroundColor: '#00C49A',
  },
  nativeShadow: {
    elevation: 3,
    shadowColor: '#00A884',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.4,
    color: '#091E2C',
  },
});
