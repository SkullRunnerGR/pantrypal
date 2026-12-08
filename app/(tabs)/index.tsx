import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Badge } from '@/src/components/Badge';
import { CalorieRing } from '@/src/components/CalorieRing';
import { GlassCard } from '@/src/components/GlassCard';
import { AppLanguage } from '@/src/domain/types';
import { formatEur, localizeProductName } from '@/src/i18n/localization';
import { formatQuantity } from '@/src/ml/nutritionCalculator';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

function formatShortDate(isoDate: string, lang: AppLanguage): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export default function DashboardScreen() {
  const { palette } = useTheme();
  const { isDesktop, contentMaxWidth } = useResponsiveLayout();
  const router = useRouter();
  const {
    loading,
    profile,
    products,
    forecasts,
    shoppingPlan,
    todayNutrition,
    zeroWasteMeals,
    logRecipeTemplate,
    language,
  } = usePantry();
  const isEl = language === 'el';
  const [loggedRecipeId, setLoggedRecipeId] = useState<string | null>(null);

  if (loading || !profile) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const urgencyOrder = { out: 0, critical: 1, expiring: 2, low: 3, healthy: 4 };
  const alerts = Object.values(forecasts)
    .filter(
      (f) =>
        f.urgencyStatus === 'critical' ||
        f.urgencyStatus === 'out' ||
        f.urgencyStatus === 'expiring'
    )
    .sort((a, b) => {
      const diff = urgencyOrder[a.urgencyStatus] - urgencyOrder[b.urgencyStatus];
      return diff !== 0 ? diff : a.daysRemaining - b.daysRemaining;
    })
    .slice(0, 5);

  const handleLogIdea = async (recipeId: string) => {
    const rec = zeroWasteMeals.find((r) => r.recipe.id === recipeId);
    if (!rec) return;
    await logRecipeTemplate(rec.recipe);
    setLoggedRecipeId(recipeId);
    setTimeout(() => setLoggedRecipeId(null), 2200);
  };

  return (
    <View style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          isDesktop && {
            maxWidth: contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: 28,
            paddingTop: 26,
            gap: 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
            {profile.name.trim()
              ? isEl
                ? `Γεια σου, ${profile.name}`
                : `Hi, ${profile.name}`
              : isEl
                ? 'Αρχική'
                : 'Home'}
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/scan')}
            style={[
              styles.scanCta,
              { backgroundColor: palette.primary },
              Platform.OS === 'web' &&
                ({
                  boxShadow:
                    '0 8px 20px -6px rgba(0, 168, 132, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
                } as any),
            ]}
          >
            <Ionicons name="scan-outline" size={17} color="#FFFFFF" />
            <Text style={styles.scanCtaText}>{isEl ? 'Σάρωση' : 'Scan'}</Text>
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: isDesktop ? 'row' : 'column',
            gap: isDesktop ? 20 : 14,
            alignItems: 'stretch',
          }}
        >
          <GlassCard
            style={{ flex: isDesktop ? 1.15 : undefined }}
            contentStyle={{ flex: 1, justifyContent: 'space-between' }}
          >
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {isEl ? 'Θερμίδες' : 'Calories'}
              </Text>
              <Pressable onPress={() => router.push('/(tabs)/meals')} style={styles.pillLink}>
                <Ionicons name="add" size={14} color={palette.primary} />
                <Text style={[styles.linkText, { color: palette.primary }]}>
                  {isEl ? 'Γεύμα' : 'Meal'}
                </Text>
              </Pressable>
            </View>
            <CalorieRing consumed={todayNutrition} profile={profile} />
          </GlassCard>

          {products.length === 0 && (!shoppingPlan || shoppingPlan.items.length === 0) ? (
            <Pressable
              onPress={() => router.push('/(tabs)/scan')}
              style={{ flex: isDesktop ? 1 : undefined }}
            >
              <GlassCard
                variant="hero"
                style={{ flex: 1 }}
                contentStyle={{ flex: 1, justifyContent: 'space-between', padding: Spacing.lg }}
              >
                <View style={{ gap: 8 }}>
                  <View style={styles.heroIconBadge}>
                    <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.heroTitle}>
                    {isEl ? 'Προσθέστε Τρόφιμα' : 'Add Groceries'}
                  </Text>
                  <Text style={styles.heroSub}>
                    {isEl
                      ? 'Barcode, απόδειξη ή φωτογραφία φαγητού'
                      : 'Barcode, receipt, or food photo'}
                  </Text>
                </View>
                <View style={styles.heroFooter}>
                  <Text style={styles.heroAction}>
                    {isEl ? 'Σάρωση τώρα' : 'Start scanning'}
                  </Text>
                  <Ionicons name="arrow-forward-circle" size={24} color="#FFFFFF" />
                </View>
              </GlassCard>
            </Pressable>
          ) : shoppingPlan ? (
            <Pressable
              onPress={() => router.push('/(tabs)/shop')}
              style={{ flex: isDesktop ? 1 : undefined }}
            >
              <GlassCard
                variant="hero"
                style={{ flex: 1 }}
                contentStyle={{ flex: 1, justifyContent: 'space-between', padding: Spacing.lg }}
              >
                <View style={{ gap: 8 }}>
                  <View style={styles.tripTopRow}>
                    <Text style={styles.heroKicker}>
                      {isEl ? 'ΕΠΟΜΕΝΑ ΨΩΝΙΑ' : 'NEXT SHOP'}
                    </Text>
                    <View style={styles.heroPill}>
                      <Text style={styles.heroPillText}>
                        {formatEur(shoppingPlan.estimatedTotal, language)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.heroTitle}>
                    {shoppingPlan.daysUntilTrip === 0
                      ? isEl
                        ? 'Σήμερα'
                        : 'Today'
                      : shoppingPlan.daysUntilTrip === 1
                        ? isEl
                          ? 'Αύριο'
                          : 'Tomorrow'
                        : formatShortDate(shoppingPlan.scheduledDate, language)}
                  </Text>
                </View>
                <View style={styles.heroFooter}>
                  <Text style={styles.heroAction}>
                    {shoppingPlan.items.length}{' '}
                    {isEl
                      ? 'προϊόντα'
                      : shoppingPlan.items.length === 1
                        ? 'item'
                        : 'items'}
                  </Text>
                  <Ionicons name="arrow-forward-circle" size={24} color="#FFFFFF" />
                </View>
              </GlassCard>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {isEl ? 'Χαμηλό Απόθεμα' : 'Running Low'}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/pantry')}>
            <Text style={[styles.linkText, { color: palette.primary }]}>
              {isEl ? `Όλα (${products.length})` : `All (${products.length})`}
            </Text>
          </Pressable>
        </View>

        <GlassCard contentStyle={{ paddingVertical: 8, gap: 0 }}>
          {alerts.length === 0 ? (
            <View style={styles.emptyRow}>
              <Ionicons
                name={products.length === 0 ? 'cube-outline' : 'checkmark-circle'}
                size={20}
                color={products.length === 0 ? palette.textMuted : palette.success}
              />
              <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
                {products.length === 0
                  ? isEl
                    ? 'Η αποθήκη είναι άδεια.'
                    : 'Your pantry is empty.'
                  : isEl
                    ? 'Όλα τα αποθέματα είναι εντάξει.'
                    : 'Everything is stocked.'}
              </Text>
            </View>
          ) : (
            alerts.map((fc, idx) => {
              const prod = productMap.get(fc.productId);
              if (!prod) return null;
              const isExp = fc.urgencyStatus === 'expiring';
              return (
                <Pressable
                  key={fc.productId}
                  onPress={() => router.push(`/product/${prod.id}`)}
                  style={[
                    styles.alertRow,
                    idx < alerts.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.alertInfo}>
                    <Text style={[styles.alertName, { color: palette.text }]} numberOfLines={1}>
                      {localizeProductName(prod, language)}
                    </Text>
                    <Text style={[styles.alertSub, { color: palette.textSecondary }]}>
                      {formatQuantity(fc.currentStock, fc.unit)}
                    </Text>
                  </View>
                  <Badge
                    label={
                      isExp
                        ? isEl
                          ? `${fc.daysUntilEarliestExpiry} ημ.`
                          : `${fc.daysUntilEarliestExpiry}d`
                        : fc.urgencyStatus === 'out'
                          ? isEl
                            ? 'Τέλος'
                            : 'Out'
                          : isEl
                            ? `${fc.daysRemaining.toFixed(1)} ημ.`
                            : `${fc.daysRemaining.toFixed(1)}d`
                    }
                    tone={isExp ? 'warning' : 'danger'}
                  />
                </Pressable>
              );
            })
          )}
        </GlassCard>

        {zeroWasteMeals.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {isEl ? 'Ιδέες Γευμάτων' : 'Meal Ideas'}
              </Text>
            </View>
            <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 12 }}>
              {zeroWasteMeals.slice(0, 2).map((rec) => {
                const logged = loggedRecipeId === rec.recipe.id;
                return (
                  <GlassCard key={rec.recipe.id} style={{ flex: isDesktop ? 1 : undefined }}>
                    <View style={styles.recipeTop}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={[styles.recipeTitle, { color: palette.text }]}>
                          {rec.recipe.title}
                        </Text>
                        <Text style={[styles.recipeMeta, { color: palette.textSecondary }]}>
                          {rec.nutrition.kcal} kcal · {rec.nutrition.proteinG}g P ·{' '}
                          {rec.recipe.prepMinutes} min
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleLogIdea(rec.recipe.id)}
                        style={[
                          styles.logBtn,
                          { backgroundColor: logged ? palette.success : palette.primary },
                        ]}
                      >
                        <Ionicons name={logged ? 'checkmark' : 'add'} size={15} color="#FFFFFF" />
                        <Text style={styles.logBtnText}>
                          {logged ? (isEl ? 'OK' : 'Logged') : isEl ? 'Καταγραφή' : 'Log'}
                        </Text>
                      </Pressable>
                    </View>
                  </GlassCard>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6, flex: 1 },
  scanCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: Radii.full,
  },
  scanCtaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  pillLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(0, 196, 154, 0.14)',
  },
  linkText: { fontSize: 13, fontWeight: '800' },
  tripTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroKicker: { color: 'rgba(255, 255, 255, 0.88)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.42)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroPillText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  heroSub: { color: 'rgba(255, 255, 255, 0.90)', fontSize: 13, fontWeight: '600' },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
  },
  heroAction: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 4 },
  emptyText: { fontSize: 13, fontWeight: '600' },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },
  alertInfo: { flex: 1, gap: 2 },
  alertName: { fontSize: 14, fontWeight: '700' },
  alertSub: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  recipeTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recipeTitle: { fontSize: 15, fontWeight: '800' },
  recipeMeta: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
  },
  logBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
