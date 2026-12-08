import { DEFAULT_PRODUCTS } from '../domain/catalog';
import { AppLanguage, MealType } from '../domain/types';
import { localizeProductName } from '../i18n/localization';

export interface ResolvedFoodNutrition {
  id: string;
  nameEl: string;
  nameEn: string;
  brand?: string;
  source: 'catalog' | 'usda' | 'open_food_facts' | 'label_ocr';
  defaultMealType: MealType;
  portionG: number;
  kcalPer100: number;
  proteinPer100: number;
  carbsPer100: number;
  fatPer100: number;
  fiberPer100: number;
  ingredientsEl: string[];
  ingredientsEn: string[];
}

export interface ParsedLabelNutrition {
  source: 'label_ocr';
  portionG: number;
  kcalPer100: number;
  proteinPer100: number;
  carbsPer100: number;
  fatPer100: number;
  fiberPer100: number;
  ingredientsEl: string[];
  ingredientsEn: string[];
}

function guessMealType(name: string): MealType {
  const lower = name.toLowerCase();
  if (
    /(coffee|espresso|cappuccino|frappe|yogurt|oat|cereal|egg|omelet|pancake|waffle|croissant|bagel|koulouri|tiropita|bougatsa|toast|γιαούρτι|καφές|αυγ|ομελέτ|τυρόπιτα|μπουγάτσα|κουλούρι)/i.test(
      lower
    )
  ) {
    return 'breakfast';
  }
  if (
    /(chocolate|cookie|biscuit|chip|crisp|ice cream|gelato|cake|candy|apple|banana|orange|bar|nut|almond|baklava|galaktoboureko|profiterole|tiramisu|brownie|cheesecake|donut|eclair|halva|loukoum|melomakar|kourab|σοκολάτ|μπισκότ|παγωτό|φρούτ|μπανάνα|μήλο|πατατάκια|γλυκ|μπακλαβ|γαλακτομπουρ|προφιτερολ|μιλφειγ)/i.test(
      lower
    )
  ) {
    return 'snack';
  }
  return 'lunch';
}

function guessPortionG(name: string, servingQty?: number): number {
  if (servingQty && Number.isFinite(servingQty) && servingQty >= 15 && servingQty <= 800) {
    return Math.round(servingQty);
  }
  const lower = name.toLowerCase();
  if (/(chocolate|bar|cookie|biscuit|chip|crisp|nut|almond|σοκολάτ|μπάρα|πατατάκια|κουραμπι|μελομακ)/i.test(lower)) {
    return 65;
  }
  if (/(baklava|cake|brownie|cheesecake|tiramisu|profiterole|eclair|donut|muffin|pastry|pie|galaktoboureko|ice cream|gelato|γλυκ|πάστα|τούρτα|μπακλαβ|παγωτ)/i.test(lower)) {
    return 145;
  }
  if (/(coffee|espresso|cappuccino|juice|soda|drink|milk|καφές|χυμός|γάλα)/i.test(lower)) {
    return 220;
  }
  if (/(bread|croissant|bagel|koulouri|tiropita|spanakopita|bougatsa|ψωμί|τυρόπιτα|σπανακόπιτα|μπουγάτσα)/i.test(lower)) {
    return 175;
  }
  if (/(salad|soup|pasta|rice|moussaka|pastitsio|gyros|burger|pizza|chicken|fish|σαλάτα|σούπα|μακαρόνια|γύρος|πίτσα|κοτόπουλο)/i.test(lower)) {
    return 300;
  }
  return 200;
}

export function parseNutritionLabelText(text: string): ParsedLabelNutrition | null {
  if (!text || text.length < 8) return null;
  const norm = text.replace(/,/g, '.');
  const kcalMatch =
    norm.match(/(?:energy|ενεργεια|ενέργεια|calories|θερμιδες|θερμίδες)[^\d]{0,18}(\d{2,4})\s*kcal/i) ||
    norm.match(/(\d{2,4})\s*kcal/i);
  if (!kcalMatch) return null;
  const kcal = parseFloat(kcalMatch[1]);
  if (!Number.isFinite(kcal) || kcal < 5 || kcal > 950) return null;

  const protMatch = norm.match(/(?:protein|πρωτε[ιΐ]ν[εη]ς?)[^\d]{0,12}(\d+(?:\.\d+)?)\s*g/i);
  const carbMatch = norm.match(/(?:carb\w*|υδατ[αά]νθρακ\w*)[^\d]{0,12}(\d+(?:\.\d+)?)\s*g/i);
  const fatMatch = norm.match(/(?:total\s+fat|fat|λιπαρ[αά])[^\d]{0,12}(\d+(?:\.\d+)?)\s*g/i);
  const fibMatch = norm.match(/(?:fiber|fibre|[ιί]νες)[^\d]{0,12}(\d+(?:\.\d+)?)\s*g/i);
  const portionMatch = norm.match(/\b(\d{2,4})\s*(?:g|gr|γρ|ml)\b/i);

  return {
    source: 'label_ocr',
    portionG: portionMatch ? Math.min(600, Math.max(25, parseInt(portionMatch[1], 10))) : 100,
    kcalPer100: Math.round(kcal),
    proteinPer100: protMatch ? parseFloat(protMatch[1]) : Math.round((0.14 * kcal) / 4),
    carbsPer100: carbMatch ? parseFloat(carbMatch[1]) : Math.round((0.48 * kcal) / 4),
    fatPer100: fatMatch ? parseFloat(fatMatch[1]) : Math.round((0.35 * kcal) / 9),
    fiberPer100: fibMatch ? parseFloat(fibMatch[1]) : 2,
    ingredientsEl: ['Από ετικέτα συσκευασίας'],
    ingredientsEn: ['Read from package label'],
  };
}

export async function searchLiveFoodNutrition(
  query: string,
  lang: AppLanguage = 'el'
): Promise<ResolvedFoodNutrition[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const lower = q.toLowerCase();
  const out: ResolvedFoodNutrition[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: ResolvedFoodNutrition) => {
    const key = item.nameEn.toLowerCase().slice(0, 32);
    if (seen.has(key) || item.kcalPer100 <= 0) return;
    seen.add(key);
    out.push(item);
  };

  for (const prod of DEFAULT_PRODUCTS) {
    const nameEl = localizeProductName(prod, 'el');
    const nameEn = localizeProductName(prod, 'en');
    const hay = `${nameEl} ${nameEn} ${prod.brand ?? ''}`.toLowerCase();
    if (
      hay.includes(lower) ||
      lower
        .split(/\s+/)
        .filter((w) => w.length >= 3)
        .some((w) => hay.includes(w))
    ) {
      pushUnique({
        id: `cat_${prod.id}`,
        nameEl,
        nameEn,
        brand: prod.brand ?? undefined,
        source: 'catalog',
        defaultMealType: guessMealType(nameEn),
        portionG:
          prod.defaultUnit === 'count' ? 120 : Math.min(400, Math.max(40, prod.servingSize)),
        kcalPer100: prod.kcalPer100,
        proteinPer100: prod.proteinPer100,
        carbsPer100: prod.carbsPer100,
        fatPer100: prod.fatPer100,
        fiberPer100: prod.fiberPer100,
        ingredientsEl: [nameEl],
        ingredientsEn: [nameEn],
      });
    }
  }

  const [usdaItems, offItems] = await Promise.all([
    (async (): Promise<ResolvedFoodNutrition[]> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      try {
        const res = await fetch(
          `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&query=${encodeURIComponent(q)}&pageSize=5`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!res.ok) return [];
        const data = await res.json();
        const list: ResolvedFoodNutrition[] = [];
        for (const food of data?.foods ?? []) {
          const nutrients: any[] = food?.foodNutrients ?? [];
          const getNut = (ids: number[]) => {
            const f = nutrients.find((n) => n.nutrientId && ids.includes(n.nutrientId));
            return f?.value !== undefined ? Number(f.value) : 0;
          };
          const kcal = getNut([1008, 2047, 2048]);
          if (kcal <= 0) continue;
          const desc = String(food.description ?? '').trim();
          if (!desc) continue;
          const pretty = desc.toLowerCase().replace(/(^\w|\s\w)/g, (m) => m.toUpperCase());
          const brand = food.brandOwner || food.brandName || undefined;
          list.push({
            id: `usda_${food.fdcId}`,
            nameEl: pretty,
            nameEn: pretty,
            brand,
            source: 'usda',
            defaultMealType: guessMealType(pretty),
            portionG: guessPortionG(pretty, Number(food.servingSize)),
            kcalPer100: Math.round(kcal),
            proteinPer100: Math.round(10 * getNut([1003])) / 10,
            carbsPer100: Math.round(10 * getNut([1005])) / 10,
            fatPer100: Math.round(10 * getNut([1004])) / 10,
            fiberPer100: Math.round(10 * getNut([1079])) / 10,
            ingredientsEl: brand ? [brand, pretty] : [pretty],
            ingredientsEn: brand ? [brand, pretty] : [pretty],
          });
        }
        return list;
      } catch {
        clearTimeout(timer);
        return [];
      }
    })(),
    (async (): Promise<ResolvedFoodNutrition[]> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const res = await fetch(
          `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=5&fields=code,product_name,product_name_el,brands,nutriments,serving_quantity`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!res.ok) return [];
        const data = await res.json();
        const list: ResolvedFoodNutrition[] = [];
        for (const hit of data?.hits ?? []) {
          const nut = hit?.nutriments ?? {};
          const kcal = Number(nut['energy-kcal_100g'] ?? nut['energy-kcal'] ?? 0);
          if (!Number.isFinite(kcal) || kcal <= 0) continue;
          const nameEl = String(hit.product_name_el || hit.product_name || '').trim();
          const nameEn = String(hit.product_name || hit.product_name_el || '').trim();
          if (!nameEn) continue;
          const brand = Array.isArray(hit.brands)
            ? hit.brands[0]
            : typeof hit.brands === 'string'
              ? hit.brands.split(',')[0].trim()
              : undefined;
          list.push({
            id: `off_${hit.code || Math.random().toString(36).slice(2, 8)}`,
            nameEl: lang === 'el' && nameEl ? nameEl : nameEn,
            nameEn,
            brand,
            source: 'open_food_facts',
            defaultMealType: guessMealType(nameEn),
            portionG: guessPortionG(nameEn, Number(hit.serving_quantity)),
            kcalPer100: Math.round(kcal),
            proteinPer100: Math.round(10 * (Number(nut.proteins_100g) || 0)) / 10,
            carbsPer100: Math.round(10 * (Number(nut.carbohydrates_100g) || 0)) / 10,
            fatPer100: Math.round(10 * (Number(nut.fat_100g) || 0)) / 10,
            fiberPer100: Math.round(10 * (Number(nut.fiber_100g) || 0)) / 10,
            ingredientsEl: brand ? [brand, nameEl || nameEn] : [nameEl || nameEn],
            ingredientsEn: brand ? [brand, nameEn] : [nameEn],
          });
        }
        return list;
      } catch {
        clearTimeout(timer);
        return [];
      }
    })(),
  ]);

  for (const item of usdaItems) pushUnique(item);
  for (const item of offItems) pushUnique(item);
  return out.slice(0, 8);
}
