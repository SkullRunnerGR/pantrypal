import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { pantryRepository, PersistedState } from '../db/repository';
import { CATEGORY_PRIORS, DEFAULT_PRODUCTS, RECIPE_TEMPLATES } from '../domain/catalog';
import {
  AppLanguage,
  BaseUnit,
  CloudSyncConfig,
  ConsumptionEvent,
  ConsumptionForecast,
  FoodCategory,
  InventoryBatch,
  MealLog,
  MealType,
  NutritionTotals,
  ParsedReceipt,
  Product,
  ReceiptRecord,
  RecipeTemplate,
  ShoppingListItem,
  ShoppingTripPlan,
  StorageLocation,
  SyncStatus,
  UserProfile,
  ZeroWasteMealRecommendation,
} from '../domain/types';
import {
  generateSyncCode,
  loadCloudSyncConfig,
  mergePersistedStates,
  normalizeSyncCode,
  pullCloudSnapshot,
  pushCloudSnapshot,
  saveCloudSyncConfig,
} from '../services/cloudSyncService';
import { addDays, forecastAllProducts, toDateKey } from '../ml/depletionForecaster';
import { syncSmartNotifications } from '../services/notificationService';
import { calculateProductNutrition, deductInventoryFifo, sumNutrition } from '../ml/nutritionCalculator';
import { buildSmartShoppingPlan } from '../services/shoppingScheduler';
import { recommendZeroWasteMeals } from '../ml/spoilageAndMeals';

const LANG_KEY = 'pantrypulse_lang_v1';
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EL_DAYS = ['Κυρ', 'Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

export interface LogMealInput {
  mealType: MealType;
  title: string;
  deductFromPantry?: boolean;
  ingredients: Array<{
    productId: string | null;
    name: string;
    quantity: number;
    unit: BaseUnit;
    customNutrition?: NutritionTotals;
  }>;
}

export interface AddInventoryBatchInput {
  product: Product;
  quantity: number;
  expiresAt?: string;
  storageLocation?: StorageLocation;
  unitCost?: number;
  receiptId?: string | null;
}

interface PantryContextValue {
  loading: boolean;
  profile: UserProfile | null;
  products: Product[];
  batches: InventoryBatch[];
  events: ConsumptionEvent[];
  meals: MealLog[];
  receipts: ReceiptRecord[];
  forecasts: Record<string, ConsumptionForecast>;
  shoppingPlan: ShoppingTripPlan | null;
  todayMeals: MealLog[];
  todayNutrition: NutritionTotals;
  weeklyCalories: Array<{ dateKey: string; label: string; kcal: number }>;
  zeroWasteMeals: ZeroWasteMealRecommendation[];
  lastReminderSyncCount: number;
  addInventoryBatch: (input: AddInventoryBatchInput) => Promise<void>;
  importParsedReceipt: (parsed: ParsedReceipt, rawText: string) => Promise<number>;
  deleteReceipt: (receiptId: string) => Promise<void>;
  quickConsumeProduct: (productId: string, qty?: number) => Promise<void>;
  markProductOutOfStock: (productId: string) => Promise<void>;
  adjustProductStock: (productId: string, newQty: number) => Promise<void>;
  deleteProductFromPantry: (productId: string) => Promise<void>;
  clearPantry: () => Promise<void>;
  logMeal: (input: LogMealInput) => Promise<MealLog>;
  logRecipeTemplate: (recipe: RecipeTemplate) => Promise<MealLog>;
  deleteMeal: (mealId: string) => Promise<void>;
  toggleShoppingItem: (itemId: string) => Promise<void>;
  removeShoppingItem: (item: ShoppingListItem) => Promise<void>;
  clearShoppingList: () => Promise<void>;
  addManualShoppingItem: (name: string, category?: FoodCategory, estimatedPrice?: number) => Promise<void>;
  completeShoppingTrip: () => Promise<number>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  clearAllData: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  syncConfig: CloudSyncConfig | null;
  syncStatus: SyncStatus;
  syncMessage: string | null;
  enableCloudSync: (code?: string, customEndpointUrl?: string) => Promise<string>;
  disableCloudSync: () => Promise<void>;
  syncNow: () => Promise<boolean>;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
}

const PantryContext = createContext<PantryContextValue | null>(null);

export function PantryProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastReminderSyncCount, setLastReminderSyncCount] = useState(0);
  const [syncConfig, setSyncConfig] = useState<CloudSyncConfig | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [language, setLanguageState] = useState<AppLanguage>('el');

  useEffect(() => {
    let active = true;
    Promise.all([
      pantryRepository.loadOrSeed(),
      loadCloudSyncConfig(),
      AsyncStorage.getItem(LANG_KEY).catch(() => null),
    ])
      .then(async ([loadedState, loadedSync, savedLang]) => {
        if (!active) return;
        setState(loadedState);
        setSyncConfig(loadedSync);
        if (savedLang === 'en' || savedLang === 'el') setLanguageState(savedLang);
        setLoading(false);

        if (loadedSync.enabled && loadedSync.syncCode) {
          setSyncStatus('syncing');
          try {
            const remote = await pullCloudSnapshot(loadedSync);
            if (remote && active) {
              const merged = mergePersistedStates({
                local: loadedState,
                remote: remote.state,
                localClearedAt: loadedSync.lastClearedAt,
                remoteClearedAt: remote.lastClearedAt,
                localDeletedIds: loadedSync.deletedIds,
                remoteDeletedIds: remote.deletedIds,
              });
              setState(merged.mergedState);
              await pantryRepository.saveAll(merged.mergedState);
              const nextSync: CloudSyncConfig = {
                ...loadedSync,
                lastSyncedAt: new Date().toISOString(),
                lastClearedAt: merged.mergedClearedAt,
                deletedIds: merged.mergedDeletedIds,
              };
              setSyncConfig(nextSync);
              await saveCloudSyncConfig(nextSync);
            }
            if (active) setSyncStatus('synced');
          } catch {
            if (active) setSyncStatus('error');
          }
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(
    async (
      nextState: PersistedState,
      meta?: { clearedAt?: string; addDeletedIds?: string[] }
    ) => {
      setState(nextState);
      await pantryRepository.saveAll(nextState);
      if (syncConfig) {
        const updatedSync: CloudSyncConfig = {
          ...syncConfig,
          lastClearedAt: meta?.clearedAt ?? syncConfig.lastClearedAt,
          deletedIds: meta?.addDeletedIds
            ? Array.from(new Set([...syncConfig.deletedIds, ...meta.addDeletedIds])).slice(-300)
            : syncConfig.deletedIds,
        };
        if (meta) {
          setSyncConfig(updatedSync);
          await saveCloudSyncConfig(updatedSync);
        }
        if (updatedSync.enabled && updatedSync.syncCode) {
          setSyncStatus('syncing');
          pushCloudSnapshot(updatedSync, nextState)
            .then(async (pushedAt) => {
              const syncedCfg = { ...updatedSync, lastSyncedAt: pushedAt };
              setSyncConfig(syncedCfg);
              await saveCloudSyncConfig(syncedCfg);
              setSyncStatus('synced');
            })
            .catch(() => setSyncStatus('error'));
        }
      }
    },
    [syncConfig]
  );

  const forecasts = useMemo(
    () =>
      state
        ? forecastAllProducts(state.products, state.batches, state.events, {
            householdSize: state.profile.householdSize,
            now: new Date(),
          })
        : {},
    [state]
  );

  const shoppingPlan = useMemo(
    () =>
      state
        ? buildSmartShoppingPlan({
            products: state.products,
            forecasts,
            profile: state.profile,
            manualItems: state.manualShoppingItems,
            checkedMap: state.checkedShoppingMap,
            now: new Date(),
            language,
          })
        : null,
    [state, forecasts, language]
  );

  useEffect(() => {
    if (state && shoppingPlan) {
      syncSmartNotifications({
        tripPlan: shoppingPlan,
        forecasts,
        products: state.products,
        profile: state.profile,
      })
        .then((res) => setLastReminderSyncCount(res.scheduledCount))
        .catch(() => {});
    }
  }, [
    shoppingPlan?.id,
    shoppingPlan?.items.length,
    state?.profile.remindersEnabled,
    state?.profile.reminderHour,
    language,
  ]);

  const todayKey = toDateKey(new Date());

  const todayMeals = useMemo(
    () =>
      state
        ? state.meals
            .filter((m) => toDateKey(new Date(m.loggedAt)) === todayKey)
            .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))
        : [],
    [state, todayKey]
  );

  const todayNutrition = useMemo(
    () =>
      sumNutrition(
        todayMeals.map((m) => ({
          kcal: m.totalKcal,
          proteinG: m.totalProteinG,
          carbsG: m.totalCarbsG,
          fatG: m.totalFatG,
          fiberG: m.totalFiberG,
        }))
      ),
    [todayMeals]
  );

  const weeklyCalories = useMemo(() => {
    const now = new Date();
    const dayLabels = language === 'el' ? EL_DAYS : EN_DAYS;
    const nowKey = toDateKey(now);
    const monOffset = (now.getDay() + 6) % 7;
    const monday = addDays(now, -monOffset);
    const out: Array<{ dateKey: string; label: string; kcal: number }> = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(monday, i);
      const dk = toDateKey(d);
      const kcal = (state?.meals ?? [])
        .filter((m) => toDateKey(new Date(m.loggedAt)) === dk)
        .reduce((s, m) => s + m.totalKcal, 0);
      out.push({
        dateKey: dk,
        label: dk === nowKey ? (language === 'el' ? 'Σήμερα' : 'Today') : dayLabels[d.getDay()],
        kcal: Math.round(kcal),
      });
    }
    return out;
  }, [state?.meals, language]);

  const zeroWasteMeals = useMemo(() => {
    if (!state) return [];
    const remainingKcal = Math.max(0, state.profile.dailyCalorieGoal - todayNutrition.kcal);
    return recommendZeroWasteMeals({
      recipes: RECIPE_TEMPLATES,
      products: state.products,
      forecasts,
      remainingKcalBudget: remainingKcal,
      limit: 3,
    });
  }, [state, forecasts, todayNutrition.kcal]);

  const addInventoryBatch = useCallback(
    async (input: AddInventoryBatchInput) => {
      if (!state) return;
      const now = new Date().toISOString();
      const prod: Product = {
        ...input.product,
        defaultPackageQty: input.quantity > 0 ? input.quantity : input.product.defaultPackageQty,
        updatedAt: now,
      };
      const products = state.products.some((p) => p.id === input.product.id)
        ? state.products.map((p) => (p.id === input.product.id ? prod : p))
        : [prod, ...state.products];
      const expiresAt = input.expiresAt ?? addDays(new Date(), prod.defaultShelfLifeDays).toISOString();
      const batch: InventoryBatch = {
        id: `batch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        productId: prod.id,
        receiptId: input.receiptId ?? null,
        initialQty: input.quantity,
        remainingQty: input.quantity,
        unit: prod.defaultUnit,
        purchasedAt: now,
        expiresAt,
        storageLocation: input.storageLocation ?? prod.storageLocation,
        unitCost: input.unitCost ?? prod.avgUnitPrice,
        status: 'active',
        updatedAt: now,
      };
      await persist({ ...state, products, batches: [batch, ...state.batches] });
    },
    [state, persist]
  );

  const importParsedReceipt = useCallback(
    async (parsed: ParsedReceipt, rawText: string) => {
      if (!state) return 0;
      const now = new Date().toISOString();
      const receiptId = `rcpt_${Date.now()}`;
      const selected = parsed.lines.filter((l) => l.selected);
      if (selected.length === 0) return 0;

      const products = [...state.products];
      const newBatches: InventoryBatch[] = [];

      for (const line of selected) {
        let prod = line.matchedProductId
          ? products.find((p) => p.id === line.matchedProductId)
          : undefined;
        if (!prod && line.matchedProductId) {
          const catMatch = DEFAULT_PRODUCTS.find((p) => p.id === line.matchedProductId);
          if (catMatch) {
            prod = { ...catMatch, avgUnitPrice: line.price || catMatch.avgUnitPrice, updatedAt: now };
            products.push(prod);
          }
        }
        if (!prod) {
          const prior = CATEGORY_PRIORS[line.category];
          prod = {
            id: `prod_rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            barcode: line.barcode ?? null,
            name: line.normalizedName,
            brand: null,
            category: line.category,
            defaultUnit: line.unit,
            defaultPackageQty: line.quantity,
            servingSize: Math.max(1, Math.round(line.quantity / 4)),
            servingLabel: '1 serving',
            kcalPer100: line.kcalPer100,
            proteinPer100: 6,
            carbsPer100: 14,
            fatPer100: 4,
            fiberPer100: 2,
            defaultShelfLifeDays: line.estimatedShelfLifeDays,
            storageLocation: line.storageLocation,
            avgUnitPrice: line.price,
            aisle: prior.defaultAisle,
            isStaple: false,
            updatedAt: now,
          };
          products.push(prod);
        }
        newBatches.push({
          id: `batch_rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          productId: prod.id,
          receiptId,
          initialQty: line.quantity,
          remainingQty: line.quantity,
          unit: prod.defaultUnit,
          purchasedAt: parsed.purchasedAt,
          expiresAt: addDays(new Date(parsed.purchasedAt), line.estimatedShelfLifeDays).toISOString(),
          storageLocation: line.storageLocation,
          unitCost: line.price,
          status: 'active',
          updatedAt: now,
        });
      }

      const receipt: ReceiptRecord = {
        id: receiptId,
        merchantName: parsed.merchantName,
        purchasedAt: parsed.purchasedAt,
        subtotal: parsed.subtotal,
        tax: parsed.tax,
        total: parsed.total,
        rawOcrText: rawText,
        parsedItemCount: selected.length,
      };
      await persist({
        ...state,
        products,
        batches: [...newBatches, ...state.batches],
        receipts: [receipt, ...state.receipts],
      });
      return selected.length;
    },
    [state, persist]
  );

  const deleteReceipt = useCallback(
    async (receiptId: string) => {
      if (!state) return;
      await persist(
        { ...state, receipts: state.receipts.filter((r) => r.id !== receiptId) },
        { addDeletedIds: [receiptId] }
      );
    },
    [state, persist]
  );

  const quickConsumeProduct = useCallback(
    async (productId: string, qty?: number) => {
      if (!state) return;
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) return;
      const amount = qty ?? prod.servingSize;
      const res = deductInventoryFifo({
        batches: state.batches,
        productId,
        quantityToDeduct: amount,
        unit: prod.defaultUnit,
        source: 'quick_use',
        occurredAt: new Date().toISOString(),
      });
      await persist({
        ...state,
        batches: res.updatedBatches,
        events: [...res.generatedEvents, ...state.events],
      });
    },
    [state, persist]
  );

  const markProductOutOfStock = useCallback(
    async (productId: string) => {
      if (!state) return;
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) return;
      const totalStock = state.batches
        .filter((b) => b.productId === productId && b.status === 'active')
        .reduce((s, b) => s + b.remainingQty, 0);
      if (totalStock <= 0) return;
      const res = deductInventoryFifo({
        batches: state.batches,
        productId,
        quantityToDeduct: totalStock,
        unit: prod.defaultUnit,
        source: 'marked_empty',
        occurredAt: new Date().toISOString(),
      });
      await persist({
        ...state,
        batches: res.updatedBatches,
        events: [...res.generatedEvents, ...state.events],
      });
    },
    [state, persist]
  );

  const adjustProductStock = useCallback(
    async (productId: string, newQty: number) => {
      if (!state) return;
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) return;
      const target = Math.max(0, newQty);
      const current = state.batches
        .filter((b) => b.productId === productId && b.status === 'active')
        .reduce((s, b) => s + b.remainingQty, 0);
      const now = new Date().toISOString();
      if (target < current) {
        const diff = Math.round(100 * (current - target)) / 100;
        const res = deductInventoryFifo({
          batches: state.batches,
          productId,
          quantityToDeduct: diff,
          unit: prod.defaultUnit,
          source: 'stock_adjustment',
          occurredAt: now,
        });
        await persist({
          ...state,
          batches: res.updatedBatches,
          events: [...res.generatedEvents, ...state.events],
        });
      } else if (target > current) {
        const diff = Math.round(100 * (target - current)) / 100;
        const batch: InventoryBatch = {
          id: `batch_adj_${Date.now()}`,
          productId,
          initialQty: diff,
          remainingQty: diff,
          unit: prod.defaultUnit,
          purchasedAt: now,
          expiresAt: addDays(new Date(), prod.defaultShelfLifeDays).toISOString(),
          storageLocation: prod.storageLocation,
          unitCost: 0,
          status: 'active',
          updatedAt: now,
        };
        await persist({ ...state, batches: [batch, ...state.batches] });
      }
    },
    [state, persist]
  );

  const deleteProductFromPantry = useCallback(
    async (productId: string) => {
      if (!state) return;
      const batchIds = state.batches.filter((b) => b.productId === productId).map((b) => b.id);
      const eventIds = state.events.filter((e) => e.productId === productId).map((e) => e.id);
      const checked = { ...state.checkedShoppingMap };
      delete checked[`shop_${productId}`];
      delete checked[`__dismissed_${productId}`];
      await persist(
        {
          ...state,
          products: state.products.filter((p) => p.id !== productId),
          batches: state.batches.filter((b) => b.productId !== productId),
          events: state.events.filter((e) => e.productId !== productId),
          checkedShoppingMap: checked,
        },
        { addDeletedIds: [productId, ...batchIds, ...eventIds] }
      );
    },
    [state, persist]
  );

  const clearPantry = useCallback(async () => {
    if (!state) return;
    const removed = [
      ...state.products.map((p) => p.id),
      ...state.batches.map((b) => b.id),
      ...state.events.map((e) => e.id),
    ];
    const nextChecked: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(state.checkedShoppingMap)) {
      if (!k.startsWith('shop_') && !k.startsWith('__dismissed_')) nextChecked[k] = v;
    }
    await persist(
      { ...state, products: [], batches: [], events: [], checkedShoppingMap: nextChecked },
      { addDeletedIds: removed }
    );
  }, [state, persist]);

  const logMeal = useCallback(
    async (input: LogMealInput) => {
      if (!state) throw new Error('Store not initialized');
      const now = new Date().toISOString();
      const mealId = `meal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const localMap = new Map(state.products.map((p) => [p.id, p]));
      const defaultMap = new Map(DEFAULT_PRODUCTS.map((p) => [p.id, p]));
      let batches = state.batches;
      const newEvents: ConsumptionEvent[] = [];
      const items: MealLog['items'] = [];

      for (let i = 0; i < input.ingredients.length; i++) {
        const ing = input.ingredients[i];
        const localProd = ing.productId ? localMap.get(ing.productId) : undefined;
        const anyProd = localProd ?? (ing.productId ? defaultMap.get(ing.productId) : undefined);
        const nut = anyProd
          ? calculateProductNutrition(anyProd, ing.quantity)
          : ing.customNutrition ?? { kcal: 150, proteinG: 8, carbsG: 18, fatG: 5, fiberG: 2 };

        items.push({
          id: `${mealId}_it_${i}`,
          mealLogId: mealId,
          productId: localProd?.id ?? null,
          name: anyProd?.name ?? ing.name,
          quantity: ing.quantity,
          unit: anyProd?.defaultUnit ?? ing.unit,
          kcal: nut.kcal,
          proteinG: nut.proteinG,
          carbsG: nut.carbsG,
          fatG: nut.fatG,
          fiberG: nut.fiberG,
        });

        if (localProd && input.deductFromPantry !== false) {
          const res = deductInventoryFifo({
            batches,
            productId: localProd.id,
            quantityToDeduct: ing.quantity,
            unit: localProd.defaultUnit,
            source: 'meal_log',
            occurredAt: now,
            mealLogId: mealId,
          });
          batches = res.updatedBatches;
          newEvents.push(...res.generatedEvents);
        }
      }

      const totals = sumNutrition(items);
      const meal: MealLog = {
        id: mealId,
        userId: state.profile.id,
        mealType: input.mealType,
        title: input.title.trim() || 'Logged Meal',
        loggedAt: now,
        items,
        totalKcal: totals.kcal,
        totalProteinG: totals.proteinG,
        totalCarbsG: totals.carbsG,
        totalFatG: totals.fatG,
        totalFiberG: totals.fiberG,
        updatedAt: now,
      };
      await persist({
        ...state,
        batches,
        events: [...newEvents, ...state.events],
        meals: [meal, ...state.meals],
      });
      return meal;
    },
    [state, persist]
  );

  const logRecipeTemplate = useCallback(
    async (recipe: RecipeTemplate) => {
      if (!state) throw new Error('Store not initialized');
      const map = new Map(state.products.map((p) => [p.id, p]));
      return logMeal({
        mealType: recipe.mealType,
        title: recipe.title,
        deductFromPantry: true,
        ingredients: recipe.ingredients.map((ing) => ({
          productId: ing.productId,
          name: map.get(ing.productId)?.name ?? ing.productId,
          quantity: ing.quantity,
          unit: ing.unit,
        })),
      });
    },
    [state, logMeal]
  );

  const deleteMeal = useCallback(
    async (mealId: string) => {
      if (!state) return;
      const evIds = state.events.filter((e) => e.mealLogId === mealId).map((e) => e.id);
      await persist(
        {
          ...state,
          meals: state.meals.filter((m) => m.id !== mealId),
          events: state.events.filter((e) => e.mealLogId !== mealId),
        },
        { addDeletedIds: [mealId, ...evIds] }
      );
    },
    [state, persist]
  );

  const toggleShoppingItem = useCallback(
    async (itemId: string) => {
      if (!state) return;
      await persist({
        ...state,
        checkedShoppingMap: {
          ...state.checkedShoppingMap,
          [itemId]: !state.checkedShoppingMap[itemId],
        },
      });
    },
    [state, persist]
  );

  const removeShoppingItem = useCallback(
    async (item: ShoppingListItem) => {
      if (!state) return;
      const checked = { ...state.checkedShoppingMap };
      delete checked[item.id];
      if (item.source === 'manual') {
        await persist(
          {
            ...state,
            manualShoppingItems: state.manualShoppingItems.filter((m) => m.id !== item.id),
            checkedShoppingMap: checked,
          },
          { addDeletedIds: [item.id] }
        );
      } else if (item.productId) {
        checked[`__dismissed_${item.productId}`] = true;
        await persist({ ...state, checkedShoppingMap: checked });
      }
    },
    [state, persist]
  );

  const clearShoppingList = useCallback(async () => {
    if (!state) return;
    const manualIds = state.manualShoppingItems.map((m) => m.id);
    const nextChecked: Record<string, boolean> = {};
    for (const item of shoppingPlan?.items ?? []) {
      if (item.source === 'predicted' && item.productId) {
        nextChecked[`__dismissed_${item.productId}`] = true;
      }
    }
    for (const [k, v] of Object.entries(state.checkedShoppingMap)) {
      if (k.startsWith('__dismissed_') && v) nextChecked[k] = true;
    }
    await persist(
      { ...state, manualShoppingItems: [], checkedShoppingMap: nextChecked },
      { addDeletedIds: manualIds }
    );
  }, [state, shoppingPlan, persist]);

  const addManualShoppingItem = useCallback(
    async (name: string, category: FoodCategory = 'pantry', estimatedPrice = 4.99) => {
      if (!state || !name.trim()) return;
      const prior = CATEGORY_PRIORS[category];
      const item: ShoppingListItem = {
        id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        tripId: 'manual',
        productId: null,
        name: name.trim(),
        category,
        aisle: prior.defaultAisle,
        recommendedQty: 1,
        packagesToBuy: 1,
        unit: 'count',
        priority: 'optional',
        reason: 'Added manually',
        estimatedPrice,
        isChecked: false,
        source: 'manual',
      };
      await persist({ ...state, manualShoppingItems: [item, ...state.manualShoppingItems] });
    },
    [state, persist]
  );

  const completeShoppingTrip = useCallback(async () => {
    if (!state || !shoppingPlan) return 0;
    const checked = shoppingPlan.items.filter((i) => i.isChecked);
    const toRestock = checked.length > 0 ? checked : shoppingPlan.items;
    if (toRestock.length === 0) return 0;

    const now = new Date().toISOString();
    const map = new Map(state.products.map((p) => [p.id, p]));
    const products = [...state.products];
    const newBatches: InventoryBatch[] = [];
    const consumedManual = new Set<string>();

    for (const item of toRestock) {
      if (item.source === 'manual') consumedManual.add(item.id);
      let prod = item.productId ? map.get(item.productId) : undefined;
      if (!prod) {
        const prior = CATEGORY_PRIORS[item.category];
        prod = {
          id: `prod_shop_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          barcode: null,
          name: item.name,
          brand: null,
          category: item.category,
          defaultUnit: item.unit,
          defaultPackageQty: item.recommendedQty,
          servingSize: 1,
          servingLabel: '1 serving',
          kcalPer100: prior.defaultKcalPer100,
          proteinPer100: 5,
          carbsPer100: 15,
          fatPer100: 4,
          fiberPer100: 2,
          defaultShelfLifeDays: prior.defaultShelfLifeDays,
          storageLocation: prior.defaultStorage,
          avgUnitPrice: item.estimatedPrice,
          aisle: item.aisle,
          isStaple: false,
          updatedAt: now,
        };
        products.push(prod);
      }
      newBatches.push({
        id: `batch_trip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        productId: prod.id,
        initialQty: item.recommendedQty,
        remainingQty: item.recommendedQty,
        unit: prod.defaultUnit,
        purchasedAt: now,
        expiresAt: addDays(new Date(), prod.defaultShelfLifeDays).toISOString(),
        storageLocation: prod.storageLocation,
        unitCost: item.estimatedPrice,
        status: 'active',
        updatedAt: now,
      });
    }

    await persist(
      {
        ...state,
        products,
        batches: [...newBatches, ...state.batches],
        manualShoppingItems: state.manualShoppingItems.filter((m) => !consumedManual.has(m.id)),
        checkedShoppingMap: {},
      },
      { addDeletedIds: Array.from(consumedManual) }
    );
    return toRestock.length;
  }, [state, shoppingPlan, persist]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!state) return;
      await persist({
        ...state,
        profile: { ...state.profile, ...patch, updatedAt: new Date().toISOString() },
      });
    },
    [state, persist]
  );

  const clearAllData = useCallback(async () => {
    const fresh = await pantryRepository.clearAllData();
    await persist(fresh, { clearedAt: new Date().toISOString() });
  }, [persist]);

  const resetDemoData = useCallback(async () => {
    const demo = await pantryRepository.resetToDemo();
    await persist(demo);
  }, [persist]);

  const runSyncCycle = useCallback(async (cfg: CloudSyncConfig, curState: PersistedState) => {
    if (!cfg.enabled || !cfg.syncCode) return false;
    setSyncStatus('syncing');
    try {
      const remote = await pullCloudSnapshot(cfg);
      let nextState = curState;
      let clearedAt = cfg.lastClearedAt;
      let deletedIds = cfg.deletedIds;
      if (remote) {
        const merged = mergePersistedStates({
          local: curState,
          remote: remote.state,
          localClearedAt: cfg.lastClearedAt,
          remoteClearedAt: remote.lastClearedAt,
          localDeletedIds: cfg.deletedIds,
          remoteDeletedIds: remote.deletedIds,
        });
        nextState = merged.mergedState;
        clearedAt = merged.mergedClearedAt;
        deletedIds = merged.mergedDeletedIds;
        setState(nextState);
        await pantryRepository.saveAll(nextState);
      }
      const prePush: CloudSyncConfig = { ...cfg, lastClearedAt: clearedAt, deletedIds };
      const pushedAt = await pushCloudSnapshot(prePush, nextState);
      const finalCfg: CloudSyncConfig = { ...prePush, lastSyncedAt: pushedAt };
      setSyncConfig(finalCfg);
      await saveCloudSyncConfig(finalCfg);
      setSyncStatus('synced');
      setSyncMessage(`Synced ${finalCfg.syncCode}`);
      return true;
    } catch (err: any) {
      setSyncStatus('error');
      setSyncMessage(err?.message || 'Cloud sync failed');
      return false;
    }
  }, []);

  const enableCloudSync = useCallback(
    async (code?: string, customEndpointUrl?: string) => {
      if (!state || !syncConfig) throw new Error('App not ready');
      const normalized = code && code.trim() ? normalizeSyncCode(code) : generateSyncCode();
      const nextCfg: CloudSyncConfig = {
        ...syncConfig,
        enabled: true,
        syncCode: normalized,
        customEndpointUrl: customEndpointUrl?.trim() ?? syncConfig.customEndpointUrl ?? '',
      };
      setSyncConfig(nextCfg);
      await saveCloudSyncConfig(nextCfg);
      await runSyncCycle(nextCfg, state);
      return normalized;
    },
    [state, syncConfig, runSyncCycle]
  );

  const disableCloudSync = useCallback(async () => {
    if (!syncConfig) return;
    const nextCfg = { ...syncConfig, enabled: false };
    setSyncConfig(nextCfg);
    await saveCloudSyncConfig(nextCfg);
    setSyncStatus('idle');
    setSyncMessage('Cloud sync paused');
  }, [syncConfig]);

  const syncNow = useCallback(async () => {
    if (!state || !syncConfig || !syncConfig.enabled || !syncConfig.syncCode) return false;
    return runSyncCycle(syncConfig, state);
  }, [state, syncConfig, runSyncCycle]);

  // 25s background household poll
  useEffect(() => {
    if (!syncConfig?.enabled || !syncConfig.syncCode || !state) return;
    const timer = setInterval(async () => {
      try {
        const remote = await pullCloudSnapshot(syncConfig);
        if (!remote || remote.deviceId === syncConfig.deviceId) return;
        if (syncConfig.lastSyncedAt && remote.pushedAt <= syncConfig.lastSyncedAt) return;
        const merged = mergePersistedStates({
          local: state,
          remote: remote.state,
          localClearedAt: syncConfig.lastClearedAt,
          remoteClearedAt: remote.lastClearedAt,
          localDeletedIds: syncConfig.deletedIds,
          remoteDeletedIds: remote.deletedIds,
        });
        setState(merged.mergedState);
        await pantryRepository.saveAll(merged.mergedState);
        const updated: CloudSyncConfig = {
          ...syncConfig,
          lastSyncedAt: remote.pushedAt,
          lastClearedAt: merged.mergedClearedAt,
          deletedIds: merged.mergedDeletedIds,
        };
        setSyncConfig(updated);
        await saveCloudSyncConfig(updated);
        setSyncStatus('synced');
      } catch {
        // ignore transient poll errors
      }
    }, 25000);
    return () => clearInterval(timer);
  }, [syncConfig, state]);

  // Deep-link / URL ?sync=CODE auto-pairing
  useEffect(() => {
    if (!state || !syncConfig) return;
    const handleUrl = async (url: string | null) => {
      if (!url) return;
      const m = url.match(/[?&]sync=([A-Za-z0-9-]+)/i);
      if (!m?.[1]) return;
      const code = normalizeSyncCode(m[1]);
      if (code && (!syncConfig.enabled || syncConfig.syncCode !== code)) {
        try {
          await enableCloudSync(code);
          if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history?.replaceState) {
            window.history.replaceState({}, '', window.location.pathname + window.location.hash);
          }
        } catch {
          // ignore
        }
      }
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      handleUrl(window.location.href);
      return;
    }
    Linking.getInitialURL().then(handleUrl).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleUrl(url);
    });
    return () => sub.remove();
  }, [Boolean(state), Boolean(syncConfig), syncConfig?.enabled, syncConfig?.syncCode, enableCloudSync]);

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    setLanguageState(lang);
    await AsyncStorage.setItem(LANG_KEY, lang).catch(() => {});
  }, []);

  const toggleLanguage = useCallback(async () => {
    const next: AppLanguage = language === 'el' ? 'en' : 'el';
    setLanguageState(next);
    await AsyncStorage.setItem(LANG_KEY, next).catch(() => {});
  }, [language]);

  const value: PantryContextValue = {
    loading,
    profile: state?.profile ?? null,
    products: state?.products ?? [],
    batches: state?.batches ?? [],
    events: state?.events ?? [],
    meals: state?.meals ?? [],
    receipts: state?.receipts ?? [],
    forecasts,
    shoppingPlan,
    todayMeals,
    todayNutrition,
    weeklyCalories,
    zeroWasteMeals,
    lastReminderSyncCount,
    addInventoryBatch,
    importParsedReceipt,
    deleteReceipt,
    quickConsumeProduct,
    markProductOutOfStock,
    adjustProductStock,
    deleteProductFromPantry,
    clearPantry,
    logMeal,
    logRecipeTemplate,
    deleteMeal,
    toggleShoppingItem,
    removeShoppingItem,
    clearShoppingList,
    addManualShoppingItem,
    completeShoppingTrip,
    updateProfile,
    clearAllData,
    resetDemoData,
    syncConfig,
    syncStatus,
    syncMessage,
    enableCloudSync,
    disableCloudSync,
    syncNow,
    language,
    setLanguage,
    toggleLanguage,
  };

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export function usePantry(): PantryContextValue {
  const ctx = useContext(PantryContext);
  if (!ctx) throw new Error('usePantry must be used within PantryProvider');
  return ctx;
}
