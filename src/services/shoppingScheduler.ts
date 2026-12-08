import {
  AppLanguage,
  ConsumptionForecast,
  Product,
  ShoppingListItem,
  ShoppingTripPlan,
  UserProfile,
} from '../domain/types';
import { addDays, toDateKey } from '../ml/depletionForecaster';

const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EL_DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];

export function buildSmartShoppingPlan(params: {
  products: Product[];
  forecasts: Record<string, ConsumptionForecast>;
  profile: UserProfile;
  manualItems?: ShoppingListItem[];
  checkedMap?: Record<string, boolean>;
  now?: Date;
  language?: AppLanguage;
}): ShoppingTripPlan {
  const {
    products,
    forecasts,
    profile,
    manualItems = [],
    checkedMap = {},
    now = new Date(),
    language = 'en',
  } = params;

  const isEl = language === 'el';
  const lookahead = Math.max(3, profile.shopLookaheadDays || 6);
  const minInterval = Math.max(4, profile.minTripIntervalDays || 5);
  const prefDays = profile.preferredShopDays.length > 0 ? profile.preferredShopDays : [3, 6];

  const candidates: Array<{
    product: Product;
    forecast: ConsumptionForecast;
    priority: 'critical' | 'upcoming';
    reason: string;
  }> = [];

  for (const prod of products) {
    if (checkedMap[`__dismissed_${prod.id}`]) continue;
    const fc = forecasts[prod.id];
    if (!fc) continue;

    if (fc.currentStock <= 0.01 && (prod.isStaple || fc.observationDays >= 0)) {
      candidates.push({
        product: prod,
        forecast: fc,
        priority: 'critical',
        reason: isEl ? 'Εξαντλήθηκε από την αποθήκη' : 'Out of stock (household staple)',
      });
    } else if (fc.daysUntilReorder <= 1.5 || fc.daysRemaining <= 2.2) {
      candidates.push({
        product: prod,
        forecast: fc,
        priority: 'critical',
        reason: isEl
          ? `Επαρκεί για ${fc.daysRemaining.toFixed(1)} ημ. (${fc.confidenceScore}% ακρίβεια)`
          : `Depletes in ${fc.daysRemaining.toFixed(1)}d (${fc.confidenceScore}% conf.)`,
      });
    } else if (fc.daysUntilReorder <= lookahead) {
      candidates.push({
        product: prod,
        forecast: fc,
        priority: 'upcoming',
        reason: isEl
          ? `Αγορά έως ${fc.reorderDate.slice(5)} (~${fc.daysRemaining.toFixed(1)} ημ. υπόλοιπο)`
          : `Reorder by ${fc.reorderDate.slice(5)} (~${fc.daysRemaining.toFixed(1)}d left)`,
      });
    }
  }

  let latestAllowedOffset = lookahead;
  let hasOut = false;
  for (const c of candidates) {
    if (c.forecast.currentStock <= 0.01) {
      hasOut = true;
      latestAllowedOffset = Math.min(latestAllowedOffset, 1);
    } else if (c.priority === 'critical') {
      latestAllowedOffset = Math.min(latestAllowedOffset, Math.max(0, Math.floor(c.forecast.daysRemaining - 0.5)));
    } else {
      latestAllowedOffset = Math.min(latestAllowedOffset, Math.max(1, Math.floor(c.forecast.daysUntilReorder + 1)));
    }
  }

  const maxOffset = Math.max(0, Math.min(lookahead, Math.floor(latestAllowedOffset)));
  let tripOffset = maxOffset;
  let matchedPreferred = false;

  if (candidates.length === 0) {
    for (let d = 2; d <= 9; d++) {
      if (prefDays.includes(addDays(now, d).getDay())) {
        tripOffset = d;
        matchedPreferred = true;
        break;
      }
    }
  } else {
    for (let d = maxOffset; d >= 0; d--) {
      if (prefDays.includes(addDays(now, d).getDay())) {
        tripOffset = d;
        matchedPreferred = true;
        break;
      }
    }
    if (!matchedPreferred && !hasOut && maxOffset === 0) tripOffset = 0;
  }

  const tripDate = addDays(now, tripOffset);
  const scheduledDate = toDateKey(tripDate);
  const dayLabel = (isEl ? EL_DAYS : EN_DAYS)[tripDate.getDay()];
  const tripId = `trip_${scheduledDate}`;

  const predictedItems: ShoppingListItem[] = candidates.map(({ product, forecast, priority, reason }) => {
    const stockAtTrip = Math.max(0, forecast.currentStock - forecast.dailyRateMean * tripOffset);
    const coverDays = Math.min(minInterval + forecast.safetyStockDays, Math.max(2, 0.85 * product.defaultShelfLifeDays));
    const needed = Math.max(0.5 * product.defaultPackageQty, forecast.dailyRateMean * coverDays - stockAtTrip);
    const packagesToBuy =
      forecast.observationDays === 0
        ? 1
        : Math.max(1, Math.min(4, Math.ceil(needed / Math.max(1, product.defaultPackageQty))));
    const recommendedQty = Math.round(packagesToBuy * product.defaultPackageQty * 10) / 10;
    const itemId = `shop_${product.id}`;

    return {
      id: itemId,
      tripId,
      productId: product.id,
      name: product.name,
      category: product.category,
      aisle: product.aisle,
      recommendedQty,
      packagesToBuy,
      unit: product.defaultUnit,
      priority,
      reason,
      estimatedPrice: Math.round(packagesToBuy * product.avgUnitPrice * 100) / 100,
      isChecked: Boolean(checkedMap[itemId]),
      source: 'predicted',
    };
  });

  const predictedProdIds = new Set(predictedItems.map((i) => i.productId).filter(Boolean));
  const mergedManual: ShoppingListItem[] = manualItems
    .filter((m) => !m.productId || !predictedProdIds.has(m.productId))
    .map((m) => ({
      ...m,
      tripId,
      reason: isEl && m.reason === 'Added manually' ? 'Προστέθηκε χειροκίνητα' : m.reason,
      isChecked: checkedMap[m.id] ?? m.isChecked,
    }));

  const prioOrder = { critical: 0, upcoming: 1, optional: 2 };
  const items = [...predictedItems, ...mergedManual].sort((a, b) => {
    const pDiff = prioOrder[a.priority] - prioOrder[b.priority];
    return pDiff !== 0 ? pDiff : a.aisle.localeCompare(b.aisle);
  });

  const criticalCount = items.filter((i) => i.priority === 'critical').length;
  const upcomingCount = items.filter((i) => i.priority === 'upcoming').length;
  const estimatedTotal = Math.round(100 * items.reduce((s, i) => s + i.estimatedPrice, 0)) / 100;

  let reason: string;
  if (criticalCount > 0) {
    reason = isEl
      ? matchedPreferred
        ? `Προγραμματίστηκε για ${dayLabel} πριν εξαντληθούν ${criticalCount} επείγοντα προϊόντα`
        : `Αναπλήρωση για ${criticalCount} επείγοντα προϊόντα (${items.length} συνολικά στη λίστα)`
      : matchedPreferred
        ? `Matches your ${dayLabel} shop preference before ${criticalCount} critical item${criticalCount > 1 ? 's' : ''} run out`
        : `Prevent stockout on ${criticalCount} critical item${criticalCount > 1 ? 's' : ''} (${items.length} consolidated)`;
  } else if (upcomingCount > 0) {
    reason = isEl
      ? `Συγκέντρωση ${upcomingCount} προϊόντων για την επίσκεψη (${dayLabel})`
      : `Consolidated ${upcomingCount} upcoming restock${upcomingCount > 1 ? 's' : ''} into your ${dayLabel} trip`;
  } else {
    reason = isEl
      ? `Επαρκές απόθεμα — επόμενη προγραμματισμένη αγορά: ${dayLabel}`
      : `Pantry healthy — next routine check-in on ${dayLabel}`;
  }

  const reminderDate = new Date(tripDate.getTime());
  reminderDate.setHours(profile.reminderHour || 9, 0, 0, 0);
  if (reminderDate.getTime() <= now.getTime()) {
    reminderDate.setTime(now.getTime() + 7200000);
  }

  return {
    id: tripId,
    scheduledDate,
    daysUntilTrip: tripOffset,
    reason,
    criticalCount,
    upcomingCount,
    estimatedTotal,
    items,
    reminderDate: reminderDate.toISOString(),
    status: 'scheduled',
  };
}
