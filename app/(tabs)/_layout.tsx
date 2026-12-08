import { Ionicons } from '@expo/vector-icons';
import { Slot, usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FlagIcon } from '@/src/components/FlagIcon';
import { OtaUpdateBanner } from '@/src/components/OtaUpdateBanner';
import { PantryPalBrand } from '@/src/components/PantryPalBrand';
import { UI_STRINGS } from '@/src/i18n/localization';
import { usePantry } from '@/src/store/PantryContext';
import { Radii } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

type TabRoute = '/(tabs)' | '/(tabs)/pantry' | '/(tabs)/scan' | '/(tabs)/meals' | '/(tabs)/shop';

interface NavEntry {
  key: string;
  route: TabRoute;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconFocused: keyof typeof Ionicons.glyphMap;
  badge?: number;
}

export default function TabsLayout() {
  const { palette } = useTheme();
  const { shoppingPlan, language, toggleLanguage, syncConfig, syncStatus, syncNow } = usePantry();
  const { isDesktop } = useResponsiveLayout();
  const router = useRouter();
  const pathname = usePathname();
  const strings = UI_STRINGS[language];
  const isEl = language === 'el';
  const insets = useSafeAreaInsets();

  const criticalCount = shoppingPlan?.criticalCount ?? 0;
  const bottomPad = Math.max(insets.bottom, 10);

  const navItems: NavEntry[] = [
    { key: 'index', route: '/(tabs)', label: strings.tabDashboard, icon: 'sparkles-outline', iconFocused: 'sparkles' },
    { key: 'pantry', route: '/(tabs)/pantry', label: strings.tabPantry, icon: 'cube-outline', iconFocused: 'cube' },
    { key: 'scan', route: '/(tabs)/scan', label: strings.tabScan, icon: 'scan-circle-outline', iconFocused: 'scan-circle' },
    { key: 'meals', route: '/(tabs)/meals', label: strings.tabMeals, icon: 'restaurant-outline', iconFocused: 'restaurant' },
    { key: 'shop', route: '/(tabs)/shop', label: strings.tabShop, icon: 'cart-outline', iconFocused: 'cart', badge: criticalCount > 0 ? criticalCount : undefined },
  ];

  const isActive = (key: string) =>
    key === 'index'
      ? pathname === '/' || pathname === '/index' || pathname === '/(tabs)'
      : pathname.endsWith(`/${key}`);

  const blurStyle: any =
    Platform.OS === 'web'
      ? { backdropFilter: 'blur(28px) saturate(200%)', WebkitBackdropFilter: 'blur(28px) saturate(200%)' }
      : {};

  return (
    <View style={[styles.root, { flexDirection: isDesktop ? 'row' : 'column' }]}>
      {isDesktop && (
        <View
          style={[
            styles.sidebar,
            blurStyle,
            Platform.OS === 'web' &&
              ({
                boxShadow:
                  '8px 0 32px -12px rgba(14, 116, 144, 0.14), inset -1px 0 0 rgba(255, 255, 255, 0.92)',
              } as any),
          ]}
        >
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" viewBox="0 0 240 800" preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="sideSheen" x1="0%" y1="0%" x2="100%" y2="65%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
                  <Stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.12" />
                  <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.06" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="240" height="800" fill="url(#sideSheen)" />
            </Svg>
          </View>

          <Pressable onPress={() => router.replace('/(tabs)')} style={styles.brandBox}>
            <PantryPalBrand size="md" />
          </Pressable>

          <View style={styles.navList}>
            {navItems.map((item) => {
              const active = isActive(item.key);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => router.replace(item.route)}
                  style={[
                    styles.navItem,
                    active && styles.navItemActive,
                    active &&
                      Platform.OS === 'web' &&
                      ({
                        boxShadow:
                          '0 6px 18px -6px rgba(0, 168, 132, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
                      } as any),
                  ]}
                >
                  <Ionicons
                    name={active ? item.iconFocused : item.icon}
                    size={20}
                    color={active ? palette.primary : palette.textSecondary}
                  />
                  <Text
                    style={[
                      styles.navLabel,
                      { color: active ? palette.primary : palette.text, fontWeight: active ? '800' : '600' },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {item.badge ? (
                    <View style={[styles.navBadge, { backgroundColor: palette.danger }]}>
                      <Text style={styles.navBadgeText}>{item.badge}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sidebarFooter}>
            <Pressable onPress={toggleLanguage} style={styles.footerBtn}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <FlagIcon lang={isEl ? 'el' : 'en'} size={18} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: palette.text }}>
                  {isEl ? 'Ελληνικά' : 'English'}
                </Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: '800', color: palette.primary }}>
                {isEl ? 'EN' : 'EL'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => (syncConfig?.enabled ? syncNow() : router.push('/settings'))}
              style={[
                styles.footerBtn,
                syncConfig?.enabled && {
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Ionicons
                  name={syncConfig?.enabled ? (syncStatus === 'syncing' ? 'sync' : 'cloud-done') : 'cloud-outline'}
                  size={16}
                  color={syncConfig?.enabled ? palette.success : palette.textSecondary}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: syncConfig?.enabled ? palette.success : palette.textSecondary,
                  }}
                >
                  Cloud Sync
                </Text>
              </View>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: syncConfig?.enabled ? palette.success : palette.textMuted },
                ]}
              />
            </Pressable>

            <Pressable onPress={() => router.push('/settings')} style={styles.footerBtn}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="settings-outline" size={16} color={palette.text} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: palette.text }}>
                  {strings.settingsTitle}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      )}

      {!isDesktop && (
        <View
          style={[
            styles.mobileTopBar,
            blurStyle,
            { paddingTop: Math.max(insets.top, 10) + 4 },
            Platform.OS === 'web' &&
              ({
                boxShadow:
                  '0 8px 24px -10px rgba(14, 116, 144, 0.14), inset 0 -1px 0 rgba(255, 255, 255, 0.85)',
              } as any),
          ]}
        >
          <Pressable onPress={() => router.push('/(tabs)')}>
            <PantryPalBrand size="sm" />
          </Pressable>
          <View style={styles.mobileActions}>
            <Pressable onPress={toggleLanguage} style={styles.glassPillBtn}>
              <FlagIcon lang={isEl ? 'el' : 'en'} size={15} />
              <Text style={[styles.langCode, { color: palette.primary }]}>{isEl ? 'EL' : 'EN'}</Text>
            </Pressable>
            <Pressable
              onPress={() => (syncConfig?.enabled ? syncNow() : router.push('/settings'))}
              style={[
                styles.glassIconBtn,
                syncConfig?.enabled && {
                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                  borderColor: 'rgba(16, 185, 129, 0.38)',
                },
              ]}
            >
              <Ionicons
                name={syncConfig?.enabled ? (syncStatus === 'syncing' ? 'sync' : 'cloud-done') : 'cloud-outline'}
                size={18}
                color={syncConfig?.enabled ? palette.success : palette.textSecondary}
              />
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} style={styles.glassIconBtn}>
              <Ionicons name="settings-outline" size={18} color={palette.text} />
            </Pressable>
          </View>
        </View>
      )}

      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            <Slot />
          </View>
          {!isDesktop && (
            <View
              style={[
                {
                  flexDirection: 'row',
                  backgroundColor: 'rgba(255, 255, 255, 0.72)',
                  borderTopColor: 'rgba(255, 255, 255, 0.92)',
                  borderTopWidth: 1.25,
                  height: 60 + bottomPad,
                  paddingTop: 6,
                  paddingBottom: bottomPad,
                  paddingHorizontal: 6,
                },
                blurStyle,
                Platform.OS === 'web' &&
                  ({ boxShadow: '0 -8px 26px -10px rgba(14, 116, 144, 0.14)' } as any),
              ]}
            >
              {navItems.map((item) => {
                const active = isActive(item.key);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.replace(item.route)}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      position: 'relative',
                    }}
                  >
                    <Ionicons
                      name={active ? item.iconFocused : item.icon}
                      size={item.key === 'scan' ? 25 : 22}
                      color={active ? palette.primary : palette.textMuted}
                    />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: active ? palette.primary : palette.textMuted,
                      }}
                    >
                      {item.label}
                    </Text>
                    {item.badge ? (
                      <View
                        style={{
                          position: 'absolute',
                          top: 2,
                          right: '22%',
                          minWidth: 16,
                          height: 16,
                          borderRadius: 8,
                          paddingHorizontal: 4,
                          backgroundColor: palette.danger,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                          {item.badge}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>

      <OtaUpdateBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  sidebar: {
    width: 238,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderRightWidth: 1.25,
    borderRightColor: 'rgba(255, 255, 255, 0.88)',
    paddingHorizontal: 14,
    paddingVertical: 22,
    justifyContent: 'space-between',
    gap: 18,
    overflow: 'hidden',
  },
  brandBox: { paddingHorizontal: 6, paddingBottom: 6 },
  navList: { flex: 1, gap: 6 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  navItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  navLabel: { fontSize: 14, flex: 1 },
  navBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(14, 116, 144, 0.10)',
    paddingTop: 14,
    gap: 8,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.64)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  statusDot: { width: 7, height: 7, borderRadius: 99 },
  mobileTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.64)',
    borderBottomWidth: 1.25,
    borderBottomColor: 'rgba(255, 255, 255, 0.92)',
  },
  mobileActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  glassPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  langCode: { fontSize: 12, fontWeight: '800' },
  glassIconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
});
