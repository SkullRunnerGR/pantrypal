import { Platform } from 'react-native';
import { AppLanguage, MealType, NutritionTotals } from '../domain/types';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';

export type FoodDishCategory =
  | 'greek_main'
  | 'grill_seafood'
  | 'meze'
  | 'pastry'
  | 'greek_sweet'
  | 'drink'
  | 'global';

export interface FoodDishProfile {
  id: string;
  nameEl: string;
  nameEn: string;
  category: FoodDishCategory;
  portionG: number;
  defaultMealType: MealType;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
}

export interface FoodPhotoPrediction extends FoodDishProfile {
  isFood: boolean;
  confidence: number;
  engineLabel: string;
  detectedIngredients?: string[];
  reasonEl?: string;
  reasonEn?: string;
}

export const FOOD_DISH_CATALOG: FoodDishProfile[] = [
  { id: 'greek_salad', nameEl: 'Χωριάτικη Σαλάτα', nameEn: 'Greek Village Salad', category: 'meze', portionG: 320, defaultMealType: 'lunch', kcalPer100g: 105, proteinPer100g: 3.6, carbsPer100g: 5.5, fatPer100g: 7.8, fiberPer100g: 1.9 },
  { id: 'pastitsio', nameEl: 'Παστίτσιο', nameEn: 'Greek Pastitsio', category: 'greek_main', portionG: 340, defaultMealType: 'lunch', kcalPer100g: 176, proteinPer100g: 9.2, carbsPer100g: 15.8, fatPer100g: 8.4, fiberPer100g: 1.2 },
  { id: 'moussaka', nameEl: 'Μουσακάς', nameEn: 'Greek Moussaka', category: 'greek_main', portionG: 340, defaultMealType: 'lunch', kcalPer100g: 168, proteinPer100g: 8.5, carbsPer100g: 10.2, fatPer100g: 10.4, fiberPer100g: 2.1 },
  { id: 'souvlaki_pita', nameEl: 'Σουβλάκι Πίτα Κοτόπουλο', nameEn: 'Chicken Souvlaki Pita', category: 'grill_seafood', portionG: 290, defaultMealType: 'dinner', kcalPer100g: 215, proteinPer100g: 13.5, carbsPer100g: 21.0, fatPer100g: 8.5, fiberPer100g: 1.8 },
  { id: 'gyros_pita', nameEl: 'Πίτα Γύρος Χοιρινός', nameEn: 'Pork Gyros Pita', category: 'grill_seafood', portionG: 310, defaultMealType: 'dinner', kcalPer100g: 248, proteinPer100g: 12.0, carbsPer100g: 22.0, fatPer100g: 12.2, fiberPer100g: 1.6 },
  { id: 'gemista', nameEl: 'Γεμιστά με Ρύζι', nameEn: 'Greek Stuffed Tomatoes & Peppers', category: 'greek_main', portionG: 350, defaultMealType: 'lunch', kcalPer100g: 112, proteinPer100g: 2.6, carbsPer100g: 15.4, fatPer100g: 4.5, fiberPer100g: 2.4 },
  { id: 'fakes', nameEl: 'Φακές Σούπα', nameEn: 'Greek Lentil Soup (Fakes)', category: 'greek_main', portionG: 360, defaultMealType: 'lunch', kcalPer100g: 116, proteinPer100g: 7.4, carbsPer100g: 16.5, fatPer100g: 2.3, fiberPer100g: 5.2 },
  { id: 'dakos', nameEl: 'Κρητικός Ντάκος', nameEn: 'Cretan Dakos', category: 'meze', portionG: 260, defaultMealType: 'lunch', kcalPer100g: 195, proteinPer100g: 6.8, carbsPer100g: 21.5, fatPer100g: 9.2, fiberPer100g: 3.4 },
  { id: 'spanakopita', nameEl: 'Σπανακόπιτα', nameEn: 'Greek Spanakopita', category: 'pastry', portionG: 220, defaultMealType: 'breakfast', kcalPer100g: 245, proteinPer100g: 8.2, carbsPer100g: 22.0, fatPer100g: 13.8, fiberPer100g: 2.5 },
  { id: 'tiropita', nameEl: 'Τυρόπιτα Κουρού', nameEn: 'Greek Cheese Pie (Tiropita)', category: 'pastry', portionG: 200, defaultMealType: 'breakfast', kcalPer100g: 298, proteinPer100g: 9.8, carbsPer100g: 26.5, fatPer100g: 17.2, fiberPer100g: 1.1 },
  { id: 'yogurt_honey', nameEl: 'Γιαούρτι με Μέλι & Καρύδια', nameEn: 'Greek Yogurt with Honey & Walnuts', category: 'breakfast' as any, portionG: 240, defaultMealType: 'breakfast', kcalPer100g: 142, proteinPer100g: 8.6, carbsPer100g: 14.5, fatPer100g: 5.4, fiberPer100g: 0.9 },
  { id: 'grilled_chicken_rice', nameEl: 'Κοτόπουλο Σχάρας με Ρύζι', nameEn: 'Grilled Chicken & Rice', category: 'global', portionG: 340, defaultMealType: 'lunch', kcalPer100g: 152, proteinPer100g: 16.8, carbsPer100g: 15.2, fatPer100g: 2.6, fiberPer100g: 0.8 },
  { id: 'omelette_feta', nameEl: 'Ομελέτα με Φέτα & Ντομάτα', nameEn: 'Feta & Tomato Omelette', category: 'global', portionG: 240, defaultMealType: 'breakfast', kcalPer100g: 162, proteinPer100g: 11.4, carbsPer100g: 2.6, fatPer100g: 11.8, fiberPer100g: 0.6 },
  { id: 'freddo_espresso', nameEl: 'Freddo Espresso Μέτριος', nameEn: 'Freddo Espresso Medium', category: 'drink', portionG: 250, defaultMealType: 'snack', kcalPer100g: 18, proteinPer100g: 0.2, carbsPer100g: 4.2, fatPer100g: 0.0, fiberPer100g: 0 },
];

export function calculateDishNutrition(
  dish: Pick<FoodDishProfile, 'kcalPer100g' | 'proteinPer100g' | 'carbsPer100g' | 'fatPer100g' | 'fiberPer100g'>,
  portionG: number
): NutritionTotals {
  const factor = Math.max(0, portionG) / 100;
  return {
    kcal: Math.round(dish.kcalPer100g * factor),
    proteinG: Math.round(dish.proteinPer100g * factor * 10) / 10,
    carbsG: Math.round(dish.carbsPer100g * factor * 10) / 10,
    fatG: Math.round(dish.fatPer100g * factor * 10) / 10,
    fiberG: Math.round(dish.fiberPer100g * factor * 10) / 10,
  };
}

async function resolveBase64(uri: string, provided?: string | null): Promise<string | null> {
  if (provided && provided.length > 20) return provided;
  if (Platform.OS === 'web') {
    try {
      const res = await fetch(uri);
      const blob = await res.blob();
      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          resolve(dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl || null);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Analyzes a meal/food photo using Cloudflare Workers AI Vision (Llama 4 Scout)
 * and returns dish name (EL/EN), estimated plate portion (g), and per-100g macros.
 */
export async function analyzeFoodPhoto(
  imageUri: string,
  options?: { base64?: string | null; lang?: AppLanguage }
): Promise<FoodPhotoPrediction> {
  const lang: AppLanguage = options?.lang ?? 'el';
  const base64 = await resolveBase64(imageUri, options?.base64);

  if (base64) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 24000);
      const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/ai/food`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg', lang }),
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json();
        if (data?.ok) {
          return {
            id: `cf_food_${Date.now()}`,
            isFood: Boolean(data.isFood),
            nameEl: String(data.nameEl || 'Γεύμα'),
            nameEn: String(data.nameEn || 'Meal'),
            category: (data.category || 'global') as FoodDishCategory,
            portionG: Math.max(15, Math.round(Number(data.portionG) || 280)),
            defaultMealType: data.defaultMealType || 'lunch',
            confidence: Number(data.confidence) || 0.9,
            kcalPer100g: Number(data.kcalPer100g) || 150,
            proteinPer100g: Number(data.proteinPer100g) || 7,
            carbsPer100g: Number(data.carbsPer100g) || 16,
            fatPer100g: Number(data.fatPer100g) || 6,
            fiberPer100g: Number(data.fiberPer100g) || 1.5,
            detectedIngredients: Array.isArray(data.detectedIngredients)
              ? data.detectedIngredients
              : [],
            reasonEl: data.reasonEl,
            reasonEn: data.reasonEn,
            engineLabel: String(data.engineLabel || 'Cloudflare Workers AI Vision'),
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  return {
    ...FOOD_DISH_CATALOG[0],
    isFood: false,
    confidence: 0,
    engineLabel: 'PantryPal Offline',
    reasonEl: 'Δεν ήταν δυνατή η σύνδεση με το Cloudflare Workers AI. Επιλέξτε πιάτο από τα Γρήγορα Πιάτα παρακάτω.',
    reasonEn: 'Could not reach Cloudflare Workers AI. Pick a dish from Quick Dishes below.',
  };
}
