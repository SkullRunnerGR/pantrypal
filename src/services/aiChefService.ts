import {
  AppLanguage,
  BaseUnit,
  ConsumptionForecast,
  MealType,
  Product,
  ZeroWasteMealRecommendation,
} from '../domain/types';
import { localizeProductName } from '../i18n/localization';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';
import { getSavedGeminiApiKey } from './foodPhotoAiService';

export interface AiChefIngredient {
  productId: string | null;
  name: string;
  quantity: number;
  unit: BaseUnit;
}

export interface AiChefRecipe {
  id: string;
  title: string;
  mealType: MealType;
  prepMinutes: number;
  summary: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  rescuedNames: string[];
  ingredients: AiChefIngredient[];
  source: 'cloudflare_ai' | 'gemini' | 'offline';
}

const ALLOWED_MEALS = new Set<MealType>(['breakfast', 'lunch', 'dinner', 'snack']);
const ALLOWED_UNITS = new Set<BaseUnit>(['g', 'ml', 'count']);

function sanitizeRecipes(
  rawList: any[],
  productIdSet: Set<string>,
  source: 'cloudflare_ai' | 'gemini'
): AiChefRecipe[] {
  return rawList
    .slice(0, 3)
    .map((item, idx): AiChefRecipe | null => {
      const title = String(item?.title ?? '').trim();
      if (!title) return null;
      const mt = String(item?.mealType ?? 'lunch').toLowerCase() as MealType;
      const mealType: MealType = ALLOWED_MEALS.has(mt) ? mt : 'lunch';
      const ingredients: AiChefIngredient[] = Array.isArray(item?.ingredients)
        ? item.ingredients
            .map((ing: any): AiChefIngredient | null => {
              const name = String(ing?.name ?? '').trim();
              if (!name) return null;
              const rawUnit = String(ing?.unit ?? 'g').toLowerCase() as BaseUnit;
              const unit: BaseUnit = ALLOWED_UNITS.has(rawUnit) ? rawUnit : 'g';
              const qty = Math.max(1, Number(ing?.quantity) || (unit === 'count' ? 1 : 100));
              return {
                productId:
                  typeof ing?.productId === 'string' && productIdSet.has(ing.productId)
                    ? ing.productId
                    : null,
                name,
                quantity: Math.round(qty),
                unit,
              };
            })
            .filter((x: AiChefIngredient | null): x is AiChefIngredient => Boolean(x))
        : [];
      return {
        id: `aichef_${source}_${idx}_${Date.now()}`,
        title,
        mealType,
        prepMinutes: Math.max(5, Math.min(90, Math.round(Number(item?.prepMinutes) || 15))),
        summary: String(item?.summary ?? item?.steps?.[0] ?? '').trim(),
        kcal: Math.max(80, Math.round(Number(item?.kcal) || 420)),
        proteinG: Math.max(0, Math.round(10 * (Number(item?.proteinG) || 20)) / 10),
        carbsG: Math.max(0, Math.round(10 * (Number(item?.carbsG) || 35)) / 10),
        fatG: Math.max(0, Math.round(10 * (Number(item?.fatG) || 14)) / 10),
        fiberG: Math.max(0, Math.round(10 * (Number(item?.fiberG) || 5)) / 10),
        rescuedNames: Array.isArray(item?.rescuedNames)
          ? item.rescuedNames.map((n: any) => String(n)).filter(Boolean).slice(0, 3)
          : [],
        ingredients,
        source,
      };
    })
    .filter((x): x is AiChefRecipe => Boolean(x));
}

export async function generateAiChefRecipes(params: {
  products: Product[];
  forecasts: Record<string, ConsumptionForecast>;
  zeroWasteFallback: ZeroWasteMealRecommendation[];
  remainingKcal: number;
  remainingProteinG: number;
  language: AppLanguage;
}): Promise<AiChefRecipe[]> {
  const {
    products,
    forecasts,
    zeroWasteFallback,
    remainingKcal,
    remainingProteinG,
    language,
  } = params;
  const isEl = language === 'el';
  const productIdSet = new Set(products.map((p) => p.id));

  const pantryItems = products
    .map((p) => {
      const fc = forecasts[p.id];
      return {
        product: p,
        stock: fc?.currentStock ?? 0,
        daysToExpiry: fc?.daysUntilEarliestExpiry ?? 99,
      };
    })
    .filter((x) => x.stock > 0)
    .sort((a, b) => a.daysToExpiry - b.daysToExpiry)
    .slice(0, 18);

  // 1. Optional BYO Gemini API key (if user configured one in Settings -> Advanced)
  const geminiKey = await getSavedGeminiApiKey();
  if (geminiKey && pantryItems.length > 0) {
    const itemsBlock = pantryItems
      .map((x) => {
        const name = localizeProductName(x.product, language);
        const expTag = x.daysToExpiry <= 3 ? ` [EXPIRES IN ${x.daysToExpiry}d]` : '';
        return `- id:${x.product.id} | ${name} (${Math.round(x.stock)}${x.product.defaultUnit})${expTag}`;
      })
      .join('\n');
    const targetKcal = Math.max(250, Math.min(900, Math.round(remainingKcal || 550)));
    const prompt = [
      `You are a practical Greek home chef & nutritionist. Suggest 3 quick, tasty meals in ${isEl ? 'Greek' : 'English'} using primarily the user's pantry items below (prioritize items marked EXPIRES IN).`,
      `Target per meal: around ${targetKcal} kcal (do not exceed ${targetKcal + 150} kcal) and rich in protein (~${Math.max(15, Math.min(70, Math.round(remainingProteinG || 30)))}g).`,
      'Pantry items:',
      itemsBlock,
      'Return ONLY valid JSON (no markdown):',
      '{"recipes":[{"title":"...","mealType":"lunch","prepMinutes":15,"summary":"1 short sentence of steps","kcal":480,"proteinG":34,"carbsG":42,"fatG":16,"fiberG":6,"rescuedNames":["..."],"ingredients":[{"productId":"matching id or null","name":"...","quantity":150,"unit":"g"}]}]}',
      'Allowed mealType: breakfast, lunch, dinner, snack. Allowed unit: g, ml, count.',
    ].join('\n');

    for (const model of ['gemini-3-flash-preview', 'gemini-flash-lite-latest']) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
            }),
          }
        );
        clearTimeout(timer);
        if (!res.ok) continue;
        const json = await res.json();
        const raw = String(json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
        const m = raw.match(/\{[\s\S]*\}/);
        if (!m) continue;
        const parsed = JSON.parse(m[0]);
        if (!Array.isArray(parsed?.recipes) || parsed.recipes.length === 0) continue;
        const clean = sanitizeRecipes(parsed.recipes, productIdSet, 'gemini');
        if (clean.length > 0) return clean;
      } catch {
        clearTimeout(timer);
      }
    }
  }

  // 2. Zero-config Cloudflare Workers AI Zero-Waste Chef!
  if (pantryItems.length > 0) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/ai/recipes`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang: language,
          remainingKcal: Math.max(250, Math.min(900, Math.round(remainingKcal || 550))),
          items: pantryItems.map((x) => ({
            id: x.product.id,
            name: localizeProductName(x.product, language),
            quantity: Math.round(x.stock),
            unit: x.product.defaultUnit,
            daysUntilExpiry: x.daysToExpiry < 99 ? x.daysToExpiry : undefined,
          })),
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const rawRecipes = Array.isArray(data?.recipes) ? data.recipes : [];
        const clean = sanitizeRecipes(rawRecipes, productIdSet, 'cloudflare_ai');
        if (clean.length > 0) return clean;
      }
    } catch {
      clearTimeout(timer);
    }
  }

  // 3. Offline zero-waste recipe template fallback
  return zeroWasteFallback.slice(0, 3).map((rec) => ({
    id: `offline_chef_${rec.recipe.id}`,
    title: rec.recipe.title,
    mealType: rec.recipe.mealType,
    prepMinutes: rec.recipe.prepMinutes,
    summary: rec.recipe.description,
    kcal: Math.round(rec.nutrition.kcal),
    proteinG: Math.round(10 * rec.nutrition.proteinG) / 10,
    carbsG: Math.round(10 * rec.nutrition.carbsG) / 10,
    fatG: Math.round(10 * rec.nutrition.fatG) / 10,
    fiberG: Math.round(10 * rec.nutrition.fiberG) / 10,
    rescuedNames: rec.rescuedItems.map((r) => r.productName),
    ingredients: rec.recipe.ingredients.map((ing) => {
      const prod = products.find((p) => p.id === ing.productId);
      return {
        productId: ing.productId,
        name: prod ? localizeProductName(prod, language) : ing.productId,
        quantity: ing.quantity,
        unit: ing.unit,
      };
    }),
    source: 'offline',
  }));
}
