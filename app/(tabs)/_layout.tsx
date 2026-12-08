import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlagIcon } from '@/src/components/FlagIcon';
import { PantryPalBrand } from '@/src/components/PantryPalBrand';
import { UI_STRINGS } from '@/src/i18n/localization';
import { usePantry } from '@/src/store/PantryContext';
import { useTheme } from '@/src/theme/useTheme';

export default function TabLayout() {
  const { palette } = useTheme();
  const router = useRouter();
  const { shoppingPlan, language, toggleLanguage, syncConfig, syncStatus } = usePantry();
  const insets = useSafeAreaInsets();
  const criticalCount = shoppingPlan?.criticalCount ?? 0;
  const bottomPad = Math.max(insets.bottom, 10);
  const strings = UI_STRINGS[language];

  const syncColor =
    syncStatus === 'error'
      ? palette.danger
      : syncConfig?.enabled
        ? palette.primary
        : palette.textSecondary;

  return (
    <View style={{ flex: 1 }}>
      {/* PantryPal Top Brand Header */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top, 8) + 6,
            backgroundColor: palette.surfaceElevated,
            borderBottomColor: palette.borderSubtle,
          },
        ]}>
        <PantryPalBrand size="md" />
        <View style={styles.topActions}>
          <Pressable
            onPress={toggleLanguage}
            style={[
              styles.langPill,
              { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle },
            ]}>
            <FlagIcon lang={language} size={16} />
            <Text style={[styles.langText, { color: palette.primary }]}>
              {language.toUpperCase()}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Cloud Sync"
            style={[
              styles.iconBtn,
              {
                backgroundColor: syncConfig?.enabled ? palette.primarySoft : '#FFFFFF',
                borderColor: palette.borderSubtle,
              },
            ]}>
            <Ionicons
              name={syncConfig?.enabled ? 'cloud-done-outline' : 'cloud-outline'}
              size={18}
              color={syncColor}
            />
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Settings"
            style={[styles.iconBtn, { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle }]}>
            <Ionicons name="settings-outline" size={18} color={palette.text} />
          </Pressable>
        </View>
      </View>

      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: 'transparent' },
          tabBarActiveTintColor: palette.primary,
          tabBarInactiveTintColor: palette.textMuted,
          tabBarStyle: {
            backgroundColor: palette.tabBar,
            borderTopColor: palette.borderSubtle,
            borderTopWidth: 1,
            height: 58 + bottomPad,
            paddingTop: 6,
            paddingBottom: bottomPad,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: strings.tabDashboard,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'sparkles' : 'sparkles-outline'}
                size={22}
                color={focused ? palette.primary : palette.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="pantry"
          options={{
            title: strings.tabPantry,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'cube' : 'cube-outline'}
                size={22}
                color={focused ? palette.primary : palette.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="scan"
          options={{
            title: strings.tabScan,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'scan-circle' : 'scan-circle-outline'}
                size={26}
                color={focused ? palette.primary : palette.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="meals"
          options={{
            title: strings.tabMeals,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'restaurant' : 'restaurant-outline'}
                size={22}
                color={focused ? palette.primary : palette.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="shop"
          options={{
            title: strings.tabShop,
            tabBarBadge: criticalCount > 0 ? criticalCount : undefined,
            tabBarBadgeStyle: {
              backgroundColor: palette.danger,
              color: '#FFFFFF',
              fontSize: 10,
              fontWeight: '700',
            },
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? 'cart' : 'cart-outline'}
                size={22}
                color={focused ? palette.primary : palette.textMuted}
              />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  langText: {
    fontSize: 12,
    fontWeight: '800',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
