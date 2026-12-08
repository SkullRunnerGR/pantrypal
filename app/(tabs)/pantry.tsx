import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Badge, BadgeTone } from '@/src/components/Badge';
import { ForecastBar } from '@/src/components/ForecastBar';
import { GlassCard } from '@/src/components/GlassCard';
import { KeyboardAwareContainer } from '@/src/components/KeyboardAwareContainer';
import { ConsumptionForecast } from '@/src/domain/types';
import { formatEur, localizeProductName, localizeStorage } from '@/src/i18n/localization';
import { formatQuantity } from '@/src/ml/nutritionCalculator';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

function urgencyBadge(fc: ConsumptionForecast, isEl: boolean): { label: string; tone: BadgeTone } {
  switch (fc.urgencyStatus) {
    case 'out':
      return { label: isEl ? 'Τέλος' : 'Out', tone: 'danger' };
    case 'critical':
      return { label: isEl ? `${fc.daysRemaining.toFixed(1)} ημ.` : `${fc.daysRemaining.toFixed(1)}d`, tone: 'danger' };
    case 'expiring':
      return { label: isEl ? `${fc.daysUntilEarliestExpiry} ημ.` : `${fc.daysUntilEarliestExpiry}d`, tone: 'warning' };
    case 'low':
      return { label: isEl ? `${fc.daysRemaining.toFixed(1)} ημ.` : `${fc.daysRemaining.toFixed(1)}d`, tone: 'warning' };
    default:
      return { label: isEl ? `${Math.round(fc.daysRemaining)} ημ.` : `${Math.round(fc.daysRemaining)}d`, tone: 'success' };
  }
}

export default function PantryScreen() {
  const { palette } = useTheme();
  const { isDesktop, isWideDesktop, contentMaxWidth } = useResponsiveLayout();
  const router = useRouter();
  const {
    products,
    forecasts,
    quickConsumeProduct,
    markProductOutOfStock,
    deleteProductFromPantry,
    clearPantry,
    language,
  } = usePantry();
  const isEl = language === 'el';

  const [query, setQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<'all' | 'fridge' | 'pantry' | 'freezer'>('all');
  const [statFilter, setStatFilter] = useState<'all' | 'urgent' | 'expiring'>('all');

  const counts = useMemo(() => {
    const vals = Object.values(forecasts);
    return {
      stocked: vals.filter((f) => f.currentStock > 0).length,
      critical: vals.filter((f) => f.urgencyStatus === 'critical' || f.urgencyStatus === 'out').length,
      expiring: vals.filter((f) => f.spoilageRiskScore >= 0.4 && (f.daysUntilEarliestExpiry ?? 99) <= 4).length,
    };
  }, [forecasts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const order = { out: 0, critical: 1, expiring: 2, low: 3, healthy: 4 };
    return products
      .filter((p) => {
        if (zoneFilter !== 'all' && p.storageLocation !== zoneFilter) return false;
        const locName = localizeProductName(p, language).toLowerCase();
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !locName.includes(q) &&
          !(p.brand ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        const fc = forecasts[p.id];
        if (!fc) return true;
        if (statFilter === 'urgent') {
          return fc.urgencyStatus === 'critical' || fc.urgencyStatus === 'out' || fc.urgencyStatus === 'low';
        }
        if (statFilter === 'expiring') {
          return fc.spoilageRiskScore >= 0.35 || (fc.daysUntilEarliestExpiry !== null && fc.daysUntilEarliestExpiry <= 3);
        }
        return true;
      })
      .sort((a, b) => {
        const fa = forecasts[a.id];
        const fb = forecasts[b.id];
        if (!fa || !fb) return a.name.localeCompare(b.name);
        const diff = order[fa.urgencyStatus] - order[fb.urgencyStatus];
        return diff !== 0 ? diff : fa.daysRemaining - fb.daysRemaining;
      });
  }, [products, forecasts, query, zoneFilter, statFilter, language]);

  return (
    <View style={styles.safe}>
      <KeyboardAwareContainer
        style={{ backgroundColor: 'transparent' }}
        contentContainerStyle={[
          styles.scroll,
          isDesktop && {
            maxWidth: contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: 28,
            paddingTop: 26,
            gap: 18,
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>{isEl ? 'Αποθήκη' : 'Pantry'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {products.length > 0 && (
              <Pressable
                onPress={clearPantry}
                style={[styles.clearBtn, { backgroundColor: palette.dangerSoft }]}
              >
                <Ionicons name="trash-outline" size={16} color={palette.danger} />
                <Text style={{ color: palette.danger, fontSize: 12, fontWeight: '700' }}>
                  {isEl ? 'Άδειασμα' : 'Clear'}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => router.push('/(tabs)/scan')}
              style={[styles.addBtn, { backgroundColor: palette.primary }]}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.addBtnText}>{isEl ? 'Προσθήκη' : 'Add'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.statsRow}>
          <Pressable onPress={() => setStatFilter('all')} style={{ flex: 1 }}>
            <GlassCard
              variant={statFilter === 'all' ? 'default' : 'soft'}
              style={statFilter === 'all' ? { borderColor: palette.primary } : undefined}
              contentStyle={styles.statInner}
            >
              <Text style={[styles.statNum, { color: palette.text }]}>{counts.stocked}</Text>
              <Text style={[styles.statLbl, { color: palette.textSecondary }]}>
                {isEl ? 'Απόθεμα' : 'Stocked'}
              </Text>
            </GlassCard>
          </Pressable>
          <Pressable
            onPress={() => setStatFilter(statFilter === 'urgent' ? 'all' : 'urgent')}
            style={{ flex: 1 }}
          >
            <GlassCard
              variant={statFilter === 'urgent' ? 'danger' : 'soft'}
              contentStyle={styles.statInner}
            >
              <Text style={[styles.statNum, { color: palette.danger }]}>{counts.critical}</Text>
              <Text style={[styles.statLbl, { color: palette.textSecondary }]}>
                {isEl ? 'Χαμηλά' : 'Low'}
              </Text>
            </GlassCard>
          </Pressable>
          <Pressable
            onPress={() => setStatFilter(statFilter === 'expiring' ? 'all' : 'expiring')}
            style={{ flex: 1 }}
          >
            <GlassCard
              variant={statFilter === 'expiring' ? 'warning' : 'soft'}
              contentStyle={styles.statInner}
            >
              <Text style={[styles.statNum, { color: palette.warning }]}>{counts.expiring}</Text>
              <Text style={[styles.statLbl, { color: palette.textSecondary }]}>
                {isEl ? 'Λήγουν' : 'Expiring'}
              </Text>
            </GlassCard>
          </Pressable>
        </View>

        <GlassCard noPadding style={styles.searchShell} contentStyle={styles.searchBox}>
          <Ionicons name="search" size={18} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={isEl ? 'Αναζήτηση...' : 'Search...'}
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, { color: palette.text }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </Pressable>
          )}
        </GlassCard>

        <View style={styles.chipRow}>
          {(['all', 'fridge', 'pantry', 'freezer'] as const).map((zone) => {
            const active = zoneFilter === zone;
            return (
              <Pressable
                key={zone}
                onPress={() => setZoneFilter(zone)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : 'rgba(255, 255, 255, 0.68)',
                    borderColor: active ? palette.primary : 'rgba(255, 255, 255, 0.92)',
                  },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: active ? '#FFFFFF' : palette.textSecondary }]}
                >
                  {zone === 'all' ? (isEl ? 'Όλα' : 'All') : localizeStorage(zone, language)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: isDesktop ? 'row' : 'column',
            flexWrap: isDesktop ? 'wrap' : 'nowrap',
            gap: 12,
          }}
        >
          {filtered.length === 0 && (
            <GlassCard style={{ width: '100%' }} contentStyle={styles.emptyCard}>
              <Ionicons name="cube-outline" size={30} color={palette.textMuted} />
              <Text style={[styles.prodName, { color: palette.text }]}>
                {products.length === 0
                  ? isEl
                    ? 'Η αποθήκη είναι άδεια'
                    : 'Pantry is empty'
                  : isEl
                    ? 'Δεν βρέθηκαν προϊόντα'
                    : 'No matches'}
              </Text>
              {products.length === 0 && (
                <Pressable
                  onPress={() => router.push('/(tabs)/scan')}
                  style={[styles.addBtn, { backgroundColor: palette.primary }]}
                >
                  <Ionicons name="scan-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.addBtnText}>{isEl ? 'Σάρωση' : 'Scan'}</Text>
                </Pressable>
              )}
            </GlassCard>
          )}

          {filtered.map((prod) => {
            const fc = forecasts[prod.id];
            if (!fc) return null;
            const badge = urgencyBadge(fc, isEl);
            return (
              <Pressable
                key={prod.id}
                onPress={() => router.push(`/product/${prod.id}`)}
                style={{ width: isWideDesktop ? '32%' : isDesktop ? '48.8%' : '100%' }}
              >
                <GlassCard contentStyle={{ gap: 10 }}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.prodName, { color: palette.text }]} numberOfLines={1}>
                        {localizeProductName(prod, language)}
                      </Text>
                      <Text style={[styles.prodMeta, { color: palette.textSecondary }]}>
                        {formatQuantity(fc.currentStock, fc.unit)} ·{' '}
                        {formatEur(prod.avgUnitPrice, language)}
                      </Text>
                    </View>
                    <Badge label={badge.label} tone={badge.tone} />
                  </View>

                  <ForecastBar forecast={fc} />

                  <View style={styles.cardActions}>
                    <Text style={[styles.zoneTag, { color: palette.textMuted }]}>
                      {localizeStorage(prod.storageLocation, language)}
                    </Text>
                    <View style={styles.btnGroup}>
                      {fc.currentStock > 0 && (
                        <>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              quickConsumeProduct(prod.id);
                            }}
                            style={[styles.miniBtn, { backgroundColor: palette.primarySoft }]}
                          >
                            <Text style={[styles.miniBtnText, { color: palette.primary }]}>-1</Text>
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              markProductOutOfStock(prod.id);
                            }}
                            style={[
                              styles.miniBtn,
                              { backgroundColor: 'rgba(14, 116, 144, 0.10)' },
                            ]}
                          >
                            <Text style={[styles.miniBtnText, { color: palette.textSecondary }]}>
                              {isEl ? 'Τέλος' : 'Empty'}
                            </Text>
                          </Pressable>
                        </>
                      )}
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          deleteProductFromPantry(prod.id);
                        }}
                        hitSlop={6}
                        style={[
                          styles.miniBtn,
                          { backgroundColor: palette.dangerSoft, paddingHorizontal: 8 },
                        ]}
                      >
                        <Ionicons name="trash-outline" size={14} color={palette.danger} />
                      </Pressable>
                    </View>
                  </View>
                </GlassCard>
              </Pressable>
            );
          })}
        </View>
      </KeyboardAwareContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: Radii.full,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.full,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statInner: { alignItems: 'center', paddingVertical: 12, gap: 2 },
  statNum: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLbl: { fontSize: 11.5, fontWeight: '700' },
  searchShell: { borderRadius: Radii.md },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 13, height: 44 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '500' },
  chipRow: { flexDirection: 'row', gap: 7 },
  chip: { flex: 1, paddingVertical: 8, borderRadius: Radii.full, borderWidth: 1, alignItems: 'center' },
  chipText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  prodName: { fontSize: 15, fontWeight: '800' },
  prodMeta: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  zoneTag: { fontSize: 11.5, fontWeight: '700' },
  btnGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radii.full },
  miniBtnText: { fontSize: 12, fontWeight: '800' },
});
