import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Badge } from '@/src/components/Badge';
import { ForecastBar } from '@/src/components/ForecastBar';
import { GlassCard } from '@/src/components/GlassCard';
import { KeyboardAwareContainer } from '@/src/components/KeyboardAwareContainer';
import { LiquidBackground } from '@/src/components/LiquidBackground';
import { SeasonalityChart } from '@/src/components/SeasonalityChart';
import { formatEur, localizeProductName, localizeStorage } from '@/src/i18n/localization';
import { daysBetweenDates } from '@/src/ml/depletionForecaster';
import { calculateProductNutrition, formatQuantity } from '@/src/ml/nutritionCalculator';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { palette } = useTheme();
  const { isDesktop } = useResponsiveLayout();
  const {
    products,
    batches,
    forecasts,
    quickConsumeProduct,
    addInventoryBatch,
    adjustProductStock,
    deleteProductFromPantry,
    language,
  } = usePantry();
  const isEl = language === 'el';

  const product = products.find((p) => p.id === id);
  const forecast = id ? forecasts[id] : undefined;
  const [stockInput, setStockInput] = useState(
    forecast ? String(Math.round(forecast.currentStock)) : '0'
  );
  const [toast, setToast] = useState<string | null>(null);

  if (!product || !forecast) {
    return (
      <LiquidBackground>
        <View style={styles.centered}>
          <Text style={{ color: palette.textSecondary }}>{isEl ? 'Δεν βρέθηκε.' : 'Not found.'}</Text>
        </View>
      </LiquidBackground>
    );
  }

  const title = localizeProductName(product, language);
  const activeBatches = batches
    .filter((b) => b.productId === product.id && b.status === 'active')
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  const servingNut = calculateProductNutrition(product, product.servingSize);
  const now = new Date();

  return (
    <LiquidBackground>
      <KeyboardAwareContainer
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={[
          styles.scroll,
          isDesktop && {
            maxWidth: 820,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: 28,
            paddingTop: 24,
          },
        ]}
      >
        <Stack.Screen options={{ title }} />

        <GlassCard>
          <View style={{ gap: 2 }}>
            <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
            <Text style={[styles.sub, { color: palette.textSecondary }]}>
              {formatEur(product.avgUnitPrice, language)} ·{' '}
              {localizeStorage(product.storageLocation, language)}
            </Text>
          </View>
          <View style={styles.metricGrid}>
            <View style={styles.metricBox}>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>
                {isEl ? 'Απόθεμα' : 'Stock'}
              </Text>
              <Text style={[styles.metricVal, { color: palette.text }]}>
                {formatQuantity(forecast.currentStock, forecast.unit)}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>
                {isEl ? 'Ρυθμός' : 'Daily'}
              </Text>
              <Text style={[styles.metricVal, { color: palette.primary }]}>
                {formatQuantity(forecast.dailyRateMean, forecast.unit)}/{isEl ? 'ημ' : 'd'}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>
                {isEl ? 'Υπόλοιπο' : 'Left'}
              </Text>
              <Text style={[styles.metricVal, { color: palette.text }]}>
                {forecast.daysRemaining.toFixed(1)} {isEl ? 'ημ.' : 'd'}
              </Text>
            </View>
          </View>
          <ForecastBar forecast={forecast} />
        </GlassCard>

        {forecast.spoilageRiskScore >= 0.3 && (
          <GlassCard variant="warning">
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: palette.warning }]}>
                {isEl ? 'Λήγει σύντομα' : 'Expiring soon'}
              </Text>
              <Badge
                label={
                  isEl
                    ? `${forecast.daysUntilEarliestExpiry} ημ.`
                    : `${forecast.daysUntilEarliestExpiry}d`
                }
                tone="warning"
              />
            </View>
          </GlassCard>
        )}

        <GlassCard>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {isEl ? 'Ενημέρωση Αποθέματος' : 'Adjust Stock'}
          </Text>
          {toast && (
            <Text style={{ color: palette.success, fontSize: 12, fontWeight: '700' }}>{toast}</Text>
          )}
          <View style={styles.btnRow}>
            <Pressable
              onPress={() => quickConsumeProduct(product.id)}
              style={[styles.actionBtn, { backgroundColor: palette.primarySoft }]}
            >
              <Ionicons name="remove-circle-outline" size={16} color={palette.primary} />
              <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                {isEl ? '-1 Μερίδα' : '-1 Serving'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                addInventoryBatch({ product, quantity: product.defaultPackageQty })
              }
              style={[styles.actionBtn, { backgroundColor: palette.primary }]}
            >
              <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />
              <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                +1 ({formatQuantity(product.defaultPackageQty, product.defaultUnit)})
              </Text>
            </Pressable>
          </View>
          <View style={styles.calRow}>
            <TextInput
              value={stockInput}
              onChangeText={setStockInput}
              keyboardType="numeric"
              placeholder={product.defaultUnit}
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text, flex: 1 }]}
            />
            <Pressable
              onPress={async () => {
                const v = parseFloat(stockInput);
                if (Number.isNaN(v) || v < 0) return;
                await adjustProductStock(product.id, v);
                setToast(isEl ? 'Ενημερώθηκε.' : 'Updated.');
                setTimeout(() => setToast(null), 2200);
              }}
              style={styles.calBtn}
            >
              <Text style={[styles.calBtnText, { color: palette.text }]}>
                {isEl ? 'Ορισμός' : 'Set'}
              </Text>
            </Pressable>
          </View>
        </GlassCard>

        <GlassCard>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {isEl ? 'Διατροφή' : 'Nutrition'} ({product.servingLabel})
          </Text>
          <Text style={[styles.detailLine, { color: palette.textSecondary }]}>
            {servingNut.kcal} kcal · P {servingNut.proteinG}g · C {servingNut.carbsG}g · F{' '}
            {servingNut.fatG}g
          </Text>
        </GlassCard>

        <GlassCard>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {isEl ? 'Εβδομαδιαία Χρήση' : 'Weekly Usage'}
          </Text>
          <SeasonalityChart multipliers={forecast.dowMultipliers} />
        </GlassCard>

        {activeBatches.length > 0 && (
          <GlassCard>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {isEl ? 'Παρτίδες' : 'Batches'} ({activeBatches.length})
            </Text>
            {activeBatches.map((b) => {
              const days = daysBetweenDates(now, b.expiresAt);
              return (
                <View key={b.id} style={[styles.batchRow, { borderTopColor: palette.borderSubtle }]}>
                  <Text style={[styles.batchQty, { color: palette.text }]}>
                    {formatQuantity(b.remainingQty, b.unit)}
                  </Text>
                  <Badge
                    label={days <= 0 ? (isEl ? 'Έληξε' : 'Expired') : isEl ? `${days} ημ.` : `${days}d`}
                    tone={days <= 2 ? 'danger' : days <= 5 ? 'warning' : 'success'}
                  />
                </View>
              );
            })}
          </GlassCard>
        )}

        <Pressable
          onPress={async () => {
            await deleteProductFromPantry(product.id);
            router.back();
          }}
          style={[styles.deleteBtn, { backgroundColor: palette.dangerSoft }]}
        >
          <Ionicons name="trash-outline" size={17} color={palette.danger} />
          <Text style={{ color: palette.danger, fontWeight: '800', fontSize: 14 }}>
            {isEl ? 'Διαγραφή από Αποθήκη' : 'Remove from Pantry'}
          </Text>
        </Pressable>
      </KeyboardAwareContainer>
    </LiquidBackground>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  title: { fontSize: 20, fontWeight: '800' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 13, fontWeight: '600' },
  detailLine: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  metricGrid: { flexDirection: 'row', gap: 8 },
  metricBox: { flex: 1, borderRadius: Radii.md, backgroundColor: 'rgba(255, 255, 255, 0.72)', padding: 10, gap: 2 },
  metricLbl: { fontSize: 11, fontWeight: '700' },
  metricVal: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  btnRow: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: Radii.md,
  },
  actionBtnText: { fontSize: 13, fontWeight: '800' },
  calRow: { flexDirection: 'row', gap: 8 },
  input: {
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    fontWeight: '600',
  },
  calBtn: {
    paddingHorizontal: 16,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calBtnText: { fontSize: 13, fontWeight: '800' },
  batchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1 },
  batchQty: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: Radii.md },
});
