export type AppLanguage = 'el' | 'en';

export type BaseUnit = 'g' | 'ml' | 'count';

export type MeasurementUnit =
  | 'g'
  | 'kg'
  | 'oz'
  | 'lb'
  | 'ml'
  | 'l'
  | 'fl_oz'
  | 'cup'
  | 'tbsp'
  | 'tsp'
  | 'count'
  | 'serving';

export type FoodCategory =
  | 'produce'
  | 'dairy'
  | 'protein'
  | 'grains'
  | 'pantry'
  | 'beverages'
  | 'frozen'
  | 'snacks'
  | 'bakery';

export type StorageLocation = 'fridge' | 'pantry' | 'freezer';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type BatchStatus = 'active' | 'depleted' | 'spoiled';

export type ConsumptionSource =
  | 'meal_log'
  | 'quick_use'
  | 'stock_adjustment'
  | 'marked_empty'
  | 'spoiled';

export type ShoppingPriority = 'critical' | 'upcoming' | 'optional';

export interface UserProfile {
  id: string;
  name: string;
  householdSize: number;
  dailyCalorieGoal: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  fiberGoalG: number;
  /** 0 = Sunday .. 6 = Saturday */
  preferredShopDays: number[];
  shopLookaheadDays: number;
  minTripIntervalDays: number;
  remindersEnabled: boolean;
  reminderHour: number;
  updatedAt: string;
}

export interface Product {
  id: string;
  barcode?: string | null;
  name: string;
  brand?: string | null;
  category: FoodCategory;
  defaultUnit: BaseUnit;
  defaultPackageQty: number;
  servingSize: number;
  servingLabel: string;
  kcalPer100: number;
  proteinPer100: number;
  carbsPer100: number;
  fatPer100: number;
  fiberPer100: number;
  defaultShelfLifeDays: number;
  storageLocation: StorageLocation;
  avgUnitPrice: number;
  aisle: string;
  isStaple: boolean;
  updatedAt: string;
}

export interface InventoryBatch {
  id: string;
  productId: string;
  receiptId?: string | null;
  initialQty: number;
  remainingQty: number;
  unit: BaseUnit;
  purchasedAt: string;
  expiresAt: string;
  storageLocation: StorageLocation;
  unitCost: number;
  status: BatchStatus;
  updatedAt: string;
}

export interface NutritionTotals {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface MealItem {
  id: string;
  mealLogId: string;
  productId?: string | null;
  name: string;
  quantity: number;
  unit: BaseUnit;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface MealLog {
  id: string;
  userId: string;
  mealType: MealType;
  title: string;
  loggedAt: string;
  items: MealItem[];
  totalKcal: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  notes?: string;
  updatedAt: string;
}

export interface ConsumptionEvent {
  id: string;
  productId: string;
  batchId?: string | null;
  mealLogId?: string | null;
  quantityDelta: number;
  unit: BaseUnit;
  source: ConsumptionSource;
  occurredAt: string;
  dayOfWeek: number;
}

export interface ConsumptionForecast {
  productId: string;
  currentStock: number;
  unit: BaseUnit;
  dailyRateMean: number;
  dailyRateStd: number;
  dowMultipliers: number[];
  observationDays: number;
  daysRemaining: number;
  p10DaysRemaining: number;
  p90DaysRemaining: number;
  predictedDepletionDate: string;
  p10DepletionDate: string;
  p90DepletionDate: string;
  confidenceScore: number;
  safetyStockDays: number;
  reorderDate: string;
  daysUntilReorder: number;
  earliestExpiryDate: string | null;
  daysUntilEarliestExpiry: number | null;
  spoilageRiskScore: number;
  projectedWasteQty: number;
  urgencyStatus: 'out' | 'critical' | 'low' | 'expiring' | 'healthy';
  computedAt: string;
}

export interface ShoppingListItem {
  id: string;
  tripId: string;
  productId?: string | null;
  name: string;
  category: FoodCategory;
  aisle: string;
  recommendedQty: number;
  packagesToBuy: number;
  unit: BaseUnit;
  priority: ShoppingPriority;
  reason: string;
  estimatedPrice: number;
  isChecked: boolean;
  source: 'predicted' | 'manual';
}

export interface ShoppingTripPlan {
  id: string;
  scheduledDate: string;
  daysUntilTrip: number;
  reason: string;
  criticalCount: number;
  upcomingCount: number;
  estimatedTotal: number;
  items: ShoppingListItem[];
  reminderDate: string;
  status: 'scheduled' | 'completed';
}

export interface ReceiptRecord {
  id: string;
  merchantName: string;
  purchasedAt: string;
  subtotal: number;
  tax: number;
  total: number;
  rawOcrText: string;
  parsedItemCount: number;
}

export type ProductCategory = FoodCategory;

export interface CategoryPrior {
  dailyRateG: number;
  dailyRateMl: number;
  dailyRateCount: number;
  defaultShelfLifeDays: number;
  defaultStorage: StorageLocation;
  defaultAisle: string;
  defaultKcalPer100: number;
}

export interface ParsedReceiptLine {
  id: string;
  rawLine: string;
  barcode?: string | null;
  normalizedName: string;
  matchedProductId: string | null;
  matchedProductName: string | null;
  matchConfidence: number;
  quantity: number;
  unit: BaseUnit;
  price: number;
  category: FoodCategory;
  storageLocation: StorageLocation;
  estimatedShelfLifeDays: number;
  kcalPer100: number;
  selected: boolean;
}

export interface ParsedReceipt {
  merchantName: string;
  purchasedAt: string;
  subtotal: number;
  tax: number;
  total: number;
  lines: ParsedReceiptLine[];
}

export interface RecipeTemplate {
  id: string;
  title: string;
  mealType: MealType;
  prepMinutes: number;
  description: string;
  ingredients: Array<{
    productId: string;
    quantity: number;
    unit: BaseUnit;
  }>;
}

export interface ZeroWasteMealRecommendation {
  recipe: RecipeTemplate;
  score: number;
  rescuedItems: Array<{
    productId: string;
    productName: string;
    daysUntilExpiry: number;
    spoilageRiskScore: number;
  }>;
  pantryCoverageRatio: number;
  nutrition: NutritionTotals;
  fitsRemainingCalories: boolean;
}

export interface PersistedPantryState {
  profile: UserProfile;
  products: Product[];
  batches: InventoryBatch[];
  events: ConsumptionEvent[];
  meals: MealLog[];
  receipts: ReceiptRecord[];
  manualShoppingItems: ShoppingListItem[];
  checkedShoppingMap: Record<string, boolean>;
}

export interface CloudSyncConfig {
  enabled: boolean;
  syncCode: string;
  customEndpointUrl: string;
  deviceId: string;
  lastSyncedAt: string | null;
  lastClearedAt: string | null;
  deletedIds: string[];
  lastRevision?: number;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';
