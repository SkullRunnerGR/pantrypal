import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Badge, BadgeTone } from '@/src/components/Badge';
import { GlassCard } from '@/src/components/GlassCard';
import { KeyboardAwareContainer } from '@/src/components/KeyboardAwareContainer';
import { DEFAULT_PRODUCTS } from '@/src/domain/catalog';
import { AppLanguage, Product, ShoppingListItem } from '@/src/domain/types';
import { formatEur, localizeProductName, UI_STRINGS } from '@/src/i18n/localization';
import { computeMonthlyBudgetSummary } from '@/src/services/budgetService';
import { formatQuantity } from '@/src/ml/nutritionCalculator';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

const EN_DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const EL_DOW = ['Κ', 'Δ', 'Τ', 'Τ', 'Π', 'Π', 'Σ'];

function formatTripDate(isoDate: string, lang: AppLanguage): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export default function ShopScreen() {
  const { palette } = useTheme();
  const { isDesktop, contentMaxWidth } = useResponsiveLayout();
  const {
    profile,
    products,
    batches,
    receipts,
    deleteReceipt,
    shoppingPlan,
    toggleShoppingItem,
    removeShoppingItem,
    clearShoppingList,
    addManualShoppingItem,
    completeShoppingTrip,
    updateProfile,
    language,
  } = usePantry();
  const isEl = language === 'el';
  const strings = UI_STRINGS[language];
  const dowLabels = isEl ? EL_DOW : EN_DOW;

  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('2,50');
  const [toast, setToast] = useState<string | null>(null);

  const budget = useMemo(
    () =>
      computeMonthlyBudgetSummary({
        receipts,
        batches,
        products,
        locale: isEl ? 'el-GR' : 'en-US',
      }),
    [receipts, batches, products, isEl]
  );

  if (!profile || !shoppingPlan) return null;

  const checkedCount = shoppingPlan.items.filter((i) => i.isChecked).length;

  const toggleShopDay = async (dow: number) => {
    const next = profile.preferredShopDays.includes(dow)
      ? profile.preferredShopDays.filter((d) => d !== dow)
      : [...profile.preferredShopDays, dow].sort((a, b) => a - b);
    if (next.length > 0) await updateProfile({ preferredShopDays: next });
  };

  const handleManualAdd = async () => {
    if (!itemName.trim()) return;
    const price = parseFloat(itemPrice.replace(',', '.')) || 2.5;
    await addManualShoppingItem(itemName.trim(), 'pantry', price);
    setItemName('');
  };

  const handleQuickAdd = async (prod: Product) => {
    const label = localizeProductName(prod, language);
    await addManualShoppingItem(label, prod.category, prod.avgUnitPrice);
    setToast(`+ ${label}`);
    setTimeout(() => setToast(null), 2000);
  };

  const urgentItems = shoppingPlan.items.filter((i) => i.priority === 'critical');
  const soonItems = shoppingPlan.items.filter((i) => i.priority === 'upcoming');
  const addedItems = shoppingPlan.items.filter((i) => i.priority === 'optional');

  const renderGroup = (title: string, items: ShoppingListItem[], tone: BadgeTone) => {
    if (items.length === 0) return null;
    return (
      <GlassCard>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{title}</Text>
          <Badge label={`${items.length}`} tone={tone} />
        </View>
        <View style={{ gap: 8 }}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => toggleShoppingItem(item.id)}
              style={[
                styles.shopRow,
                {
                  backgroundColor: item.isChecked
                    ? 'rgba(255, 255, 255, 0.35)'
                    : 'rgba(255, 255, 255, 0.72)',
                },
              ]}
            >
              <Ionicons
                name={item.isChecked ? 'checkbox' : 'square-outline'}
                size={21}
                color={item.isChecked ? palette.primary : palette.textMuted}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={[
                    styles.itemName,
                    {
                      color: item.isChecked ? palette.textMuted : palette.text,
                      textDecorationLine: item.isChecked ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {item.productId
                    ? localizeProductName({ id: item.productId, name: item.name }, language)
                    : item.name}
                </Text>
                <Text style={[styles.itemMeta, { color: palette.textSecondary }]}>
                  {item.packagesToBuy}× ({formatQuantity(item.recommendedQty, item.unit)})
                </Text>
              </View>
              <Text style={[styles.priceText, { color: palette.text }]}>
                {formatEur(item.estimatedPrice, language)}
              </Text>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  removeShoppingItem(item);
                }}
                hitSlop={8}
                style={[styles.trashBtn, { backgroundColor: palette.dangerSoft }]}
              >
                <Ionicons name="trash-outline" size={16} color={palette.danger} />
              </Pressable>
            </Pressable>
          ))}
        </View>
      </GlassCard>
    );
  };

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
          <Text style={[styles.title, { color: palette.text }]}>{strings.smartShoppingTitle}</Text>
          {shoppingPlan.items.length > 0 && (
            <Pressable
              onPress={clearShoppingList}
              style={[styles.clearBtn, { backgroundColor: palette.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={16} color={palette.danger} />
              <Text style={{ color: palette.danger, fontSize: 12, fontWeight: '700' }}>
                {isEl ? 'Άδειασμα' : 'Clear'}
              </Text>
            </Pressable>
          )}
        </View>

        {toast && (
          <GlassCard variant="soft" contentStyle={styles.toastRow}>
            <Ionicons name="checkmark-circle" size={18} color={palette.success} />
            <Text style={[styles.toastText, { color: palette.success }]}>{toast}</Text>
          </GlassCard>
        )}

        <GlassCard variant="hero" contentStyle={{ gap: 12, padding: Spacing.lg }}>
          <View style={styles.rowBetween}>
            <Text style={styles.tripKicker}>{isEl ? 'ΕΠΟΜΕΝΑ ΨΩΝΙΑ' : 'NEXT TRIP'}</Text>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>
                {formatEur(shoppingPlan.estimatedTotal, language)}
              </Text>
            </View>
          </View>
          <Text style={styles.tripTitle}>
            {formatTripDate(shoppingPlan.scheduledDate, language)}
          </Text>
          <View style={styles.dowRow}>
            {dowLabels.map((lbl, idx) => {
              const active = profile.preferredShopDays.includes(idx);
              return (
                <Pressable
                  key={idx}
                  onPress={() => toggleShopDay(idx)}
                  style={[
                    styles.dowCircle,
                    { backgroundColor: active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.22)' },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: active ? palette.primary : '#FFFFFF',
                    }}
                  >
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {shoppingPlan.items.length > 0 && (
            <View style={styles.tripBottom}>
              <Text style={styles.itemCountText}>
                {shoppingPlan.items.length}{' '}
                {isEl ? 'προϊόντα' : shoppingPlan.items.length === 1 ? 'item' : 'items'}
              </Text>
              <Pressable
                onPress={async () => {
                  const n = await completeShoppingTrip();
                  if (n > 0) {
                    setToast(isEl ? `Αποθηκεύτηκαν ${n} προϊόντα` : `Restocked ${n} items`);
                    setTimeout(() => setToast(null), 2800);
                  }
                }}
                style={styles.checkoutBtn}
              >
                <Ionicons name="bag-check" size={16} color={palette.primary} />
                <Text style={[styles.checkoutBtnText, { color: palette.primary }]}>
                  {checkedCount > 0 ? `${strings.restockChecked} (${checkedCount})` : strings.completeTrip}
                </Text>
              </Pressable>
            </View>
          )}
        </GlassCard>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {DEFAULT_PRODUCTS.slice(0, 12).map((prod) => (
            <Pressable
              key={prod.id}
              onPress={() => handleQuickAdd(prod)}
              style={styles.quickChip}
            >
              <Ionicons name="add-circle" size={16} color={palette.primary} />
              <Text style={{ color: palette.text, fontSize: 12, fontWeight: '700' }}>
                {localizeProductName(prod, language).split(' (')[0]}
              </Text>
              <Text style={{ color: palette.primary, fontSize: 12, fontWeight: '800' }}>
                {formatEur(prod.avgUnitPrice, language)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.manualRow}>
          <TextInput
            value={itemName}
            onChangeText={setItemName}
            onSubmitEditing={handleManualAdd}
            placeholder={isEl ? 'Προσθήκη προϊόντος...' : 'Add item...'}
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { color: palette.text, flex: 1 }]}
          />
          <TextInput
            value={itemPrice}
            onChangeText={setItemPrice}
            keyboardType="decimal-pad"
            placeholder="€"
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { color: palette.text, width: 72, textAlign: 'center' }]}
          />
          <Pressable
            onPress={handleManualAdd}
            style={[styles.addManualBtn, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {shoppingPlan.items.length === 0 ? (
          <GlassCard contentStyle={{ alignItems: 'center', paddingVertical: 22 }}>
            <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
              {isEl ? 'Η λίστα ψωνιών είναι άδεια.' : 'Your shopping list is empty.'}
            </Text>
          </GlassCard>
        ) : (
          <>
            {renderGroup(isEl ? 'Επείγοντα' : 'Urgent', urgentItems, 'danger')}
            {renderGroup(isEl ? 'Σύντομα' : 'Soon', soonItems, 'warning')}
            {renderGroup(isEl ? 'Προστέθηκαν' : 'Added', addedItems, 'neutral')}
          </>
        )}

        <GlassCard>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="wallet-outline" size={18} color={palette.primary} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {isEl ? 'Μηνιαία Έξοδα Σούπερ Μάρκετ' : 'Monthly Grocery Spend'}
              </Text>
            </View>
            <Text style={[styles.priceText, { color: palette.primary, fontSize: 16 }]}>
              {formatEur(budget.totalEur, language)}
            </Text>
          </View>
          <Text style={[styles.itemMeta, { color: palette.textSecondary }]}>
            {budget.monthLabel} · {budget.receiptCount}{' '}
            {isEl
              ? budget.receiptCount === 1
                ? 'απόδειξη'
                : 'αποδείξεις'
              : budget.receiptCount === 1
                ? 'receipt'
                : 'receipts'}
          </Text>

          {budget.topMerchants.length > 0 && (
            <View style={{ gap: 6, marginTop: 4 }}>
              {budget.topMerchants.map((m) => (
                <View key={m.merchant} style={styles.rowBetween}>
                  <Text numberOfLines={1} style={[styles.itemName, { color: palette.text, flex: 1 }]}>
                    {m.merchant}
                  </Text>
                  <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                    ({m.receiptCount}×)
                  </Text>
                  <Text style={[styles.priceText, { color: palette.text }]}>
                    {formatEur(m.totalEur, language)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {budget.priceChanges.length > 0 && (
            <View
              style={{
                gap: 6,
                marginTop: 8,
                paddingTop: 8,
                borderTopWidth: 1,
                borderTopColor: 'rgba(15,23,42,0.08)',
              }}
            >
              <Text style={[styles.itemMeta, { color: palette.textSecondary, fontWeight: '800' }]}>
                {isEl ? 'Μεταβολές Τιμών' : 'Price Changes'}
              </Text>
              {budget.priceChanges.map((ch) => {
                const up = ch.deltaEur > 0;
                return (
                  <View key={ch.productId} style={styles.rowBetween}>
                    <Text numberOfLines={1} style={[styles.itemName, { color: palette.text, flex: 1 }]}>
                      {localizeProductName({ id: ch.productId, name: ch.productName }, language)}
                    </Text>
                    <Text
                      style={[
                        styles.itemMeta,
                        {
                          color: up ? palette.danger : palette.primary,
                          fontWeight: '800',
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {up ? '↑' : '↓'} {formatEur(ch.previousPriceEur, language)} →{' '}
                      {formatEur(ch.latestPriceEur, language)} ({up ? '+' : ''}
                      {ch.deltaPct}%)
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {receipts.length > 0 && (
            <View
              style={{
                gap: 8,
                marginTop: 8,
                paddingTop: 8,
                borderTopWidth: 1,
                borderTopColor: 'rgba(15,23,42,0.08)',
              }}
            >
              <Text style={[styles.itemMeta, { color: palette.textSecondary, fontWeight: '800' }]}>
                {isEl ? 'Ιστορικό Αποδείξεων' : 'Receipt History'} ({receipts.length})
              </Text>
              {receipts.slice(0, 12).map((rc) => {
                const d = new Date(rc.purchasedAt).toLocaleDateString(isEl ? 'el-GR' : 'en-US', {
                  day: '2-digit',
                  month: '2-digit',
                  year: '2-digit',
                });
                return (
                  <View key={rc.id} style={styles.shopRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text numberOfLines={1} style={[styles.itemName, { color: palette.text }]}>
                        {rc.merchantName || 'Supermarket'}
                      </Text>
                      <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                        {d} · {rc.parsedItemCount}{' '}
                        {isEl ? 'είδη' : rc.parsedItemCount === 1 ? 'item' : 'items'}
                      </Text>
                    </View>
                    <Text style={[styles.priceText, { color: palette.text }]}>
                      {formatEur(rc.total, language)}
                    </Text>
                    <Pressable
                      onPress={() => {
                        deleteReceipt(rc.id);
                        setToast(isEl ? 'Διαγράφηκε από το ιστορικό' : 'Removed from history');
                        setTimeout(() => setToast(null), 2000);
                      }}
                      hitSlop={8}
                      style={[styles.trashBtn, { backgroundColor: palette.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={15} color={palette.danger} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </GlassCard>
      </KeyboardAwareContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 8, borderRadius: Radii.full },
  toastRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  toastText: { fontSize: 13, fontWeight: '700', flex: 1 },
  tripKicker: { color: 'rgba(255, 255, 255, 0.88)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroPill: { backgroundColor: 'rgba(255, 255, 255, 0.24)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.42)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  heroPillText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tripTitle: { color: '#FFFFFF', fontSize: 23, fontWeight: '800', letterSpacing: -0.4 },
  dowRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  dowCircle: { flex: 1, height: 34, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  tripBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.24)' },
  itemCountText: { color: 'rgba(255, 255, 255, 0.92)', fontSize: 14, fontWeight: '700' },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', paddingHorizontal: 15, paddingVertical: 9, borderRadius: Radii.full },
  checkoutBtnText: { fontSize: 13, fontWeight: '800' },
  quickChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radii.full, backgroundColor: 'rgba(255, 255, 255, 0.72)', borderColor: 'rgba(255, 255, 255, 0.95)', borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  manualRow: { flexDirection: 'row', gap: 8 },
  input: { borderWidth: 1.25, borderColor: 'rgba(255, 255, 255, 0.92)', backgroundColor: 'rgba(255, 255, 255, 0.72)', borderRadius: Radii.md, paddingHorizontal: 13, height: 46, fontSize: 14, fontWeight: '500' },
  addManualBtn: { width: 46, height: 46, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radii.md, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.9)' },
  itemName: { fontSize: 14, fontWeight: '700' },
  itemMeta: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  priceText: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  trashBtn: { padding: 7, borderRadius: Radii.sm },
  emptyText: { fontSize: 13, fontWeight: '600' },
});
