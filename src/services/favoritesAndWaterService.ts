import AsyncStorage from '@react-native-async-storage/async-storage';
import { MealLog, MealItem, MealType } from '../domain/types';

export interface FavoriteMeal {
  id: string;
  title: string;
  mealType: MealType;
  totalKcal: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  items: MealItem[];
}

const FAVORITES_KEY = 'pantrypal_favorite_meals_v1';
const WATER_KEY = 'pantrypal_water_intake_v1';

export const DEFAULT_WATER_GOAL_ML = 2000;

export const DEFAULT_FAVORITE_MEALS: FavoriteMeal[] = [
  {
    id: 'fav_freddo_espresso',
    title: 'Freddo Espresso (μέτριος)',
    mealType: 'breakfast',
    totalKcal: 45,
    totalProteinG: 0.4,
    totalCarbsG: 10,
    totalFatG: 0.1,
    totalFiberG: 0,
    items: [],
  },
  {
    id: 'fav_yogurt_honey_oats',
    title: 'Γιαούρτι 2% με Μέλι & Βρώμη',
    mealType: 'breakfast',
    totalKcal: 295,
    totalProteinG: 21,
    totalCarbsG: 39,
    totalFatG: 5.5,
    totalFiberG: 3.5,
    items: [],
  },
  {
    id: 'fav_toast_turkey_cheese',
    title: 'Τόστ Γαλοπούλα & Τυρί',
    mealType: 'snack',
    totalKcal: 280,
    totalProteinG: 18,
    totalCarbsG: 28,
    totalFatG: 9.5,
    totalFiberG: 2.5,
    items: [],
  },
];

export async function loadFavoriteMeals(): Promise<FavoriteMeal[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    if (!raw) return DEFAULT_FAVORITE_MEALS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_FAVORITE_MEALS;
  } catch {
    return DEFAULT_FAVORITE_MEALS;
  }
}

export async function saveFavoriteMeals(list: FavoriteMeal[]): Promise<void> {
  try {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list.slice(0, 24)));
  } catch {
    // ignore
  }
}

export function mealLogToFavorite(meal: MealLog): FavoriteMeal {
  return {
    id: `fav_${meal.title
      .toLowerCase()
      .replace(/[^a-z0-9α-ωάέήίόύώ]+/gi, '_')
      .slice(0, 32)}_${Math.round(meal.totalKcal)}`,
    title: meal.title,
    mealType: meal.mealType,
    totalKcal: Math.round(meal.totalKcal),
    totalProteinG: Math.round(10 * meal.totalProteinG) / 10,
    totalCarbsG: Math.round(10 * meal.totalCarbsG) / 10,
    totalFatG: Math.round(10 * meal.totalFatG) / 10,
    totalFiberG: Math.round(10 * meal.totalFiberG) / 10,
    items: meal.items,
  };
}

export async function loadTodayWaterMl(dateKey: string): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(WATER_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw);
    const val = Number(map?.[dateKey] ?? 0);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

export async function saveTodayWaterMl(dateKey: string, ml: number): Promise<number> {
  const clamped = Math.max(0, Math.min(8000, Math.round(ml)));
  try {
    const raw = await AsyncStorage.getItem(WATER_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    map[dateKey] = clamped;
    const keys = Object.keys(map).sort();
    if (keys.length > 14) {
      for (const oldKey of keys.slice(0, keys.length - 14)) delete map[oldKey];
    }
    await AsyncStorage.setItem(WATER_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  return clamped;
}
