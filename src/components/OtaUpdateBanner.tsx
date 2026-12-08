import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { checkAndApplyOtaUpdate, reloadForOtaUpdate } from '../services/otaUpdateService';
import { usePantry } from '../store/PantryContext';
import { Radii } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function OtaUpdateBanner() {
  const { palette } = useTheme();
  const { language } = usePantry();
  const insets = useSafeAreaInsets();
  const isEl = language === 'el';
  const [available, setAvailable] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    checkAndApplyOtaUpdate()
      .then((res) => {
        if (active && res.updated) setAvailable(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!available) return null;

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { top: Math.max(insets.top, 10) + 6 }]}>
      <View style={styles.pill}>
        <View style={[styles.iconWrap, { backgroundColor: palette.primarySoft }]}>
          <Ionicons name="sparkles" size={16} color={palette.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[styles.title, { color: palette.text }]}>
            {isEl ? 'Διαθέσιμη ενημέρωση' : 'Update available'}
          </Text>
          <Text numberOfLines={1} style={[styles.sub, { color: palette.textSecondary }]}>
            {isEl ? 'Πάτα για εφαρμογή' : 'Tap to apply now'}
          </Text>
        </View>
        <Pressable
          onPress={async () => {
            setApplying(true);
            await reloadForOtaUpdate();
          }}
          disabled={applying}
          style={[styles.updateBtn, { backgroundColor: palette.primary, opacity: applying ? 0.65 : 1 }]}
        >
          <Text style={styles.updateBtnText}>
            {applying ? '...' : isEl ? 'Ενημέρωση' : 'Update'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setAvailable(false)}
          hitSlop={10}
          style={styles.dismissBtn}
          accessibilityLabel="Dismiss update notice"
        >
          <Ionicons name="close" size={16} color={palette.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 14, right: 14, zIndex: 9999, alignItems: 'center' },
  pill: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: Radii.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(0, 168, 132, 0.28)',
    shadowColor: '#0F172A',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  iconWrap: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 13, fontWeight: '800' },
  sub: { fontSize: 11, fontWeight: '600' },
  updateBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full },
  updateBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  dismissBtn: { padding: 4 },
});
