import { AppLanguage, ConsumptionForecast, MealType, Product } from '../domain/types';
import { localizeProductName } from '../i18n/localization';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';

export interface AiChefRecipe {
  id: string;
  title: string;
  prepMinutes: number;
  mealType: MealType;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  usedIngredients: Array<{ name: string; quantity: number; unit: 'g' | 'ml' | 'count' }>;
  steps: string[];
  sourceLabel: string;
}

/**
 * Generates 3 tailored zero-waste recipes prioritizing expiring pantry items
 * via Cloudflare Workers AI (Llama 4 Scout), with an instant offline fallback.
 */
export async function generateAiChefRecipes(params: {
  products: Product[];
  forecasts: Record<string, ConsumptionForecast>;
  lang: AppLanguage;
  targetKcal?: number;
}): Promise<{ recipes: AiChefRecipe[]; engineLabel: string }> {
  const { products, forecasts, lang, targetKcal = 550 } = params;

  const stocked = products
    .map((p) => {
      const f = forecasts[p.id];
      return {
        product: p,
        name: localizeProductName(p, lang),
        quantity: f?.currentStock ?? 0,
        unit: p.defaultUnit,
        daysLeft: f?.daysUntilEarliestExpiry ?? Math.round(f?.daysRemaining ?? 7),
      };
    })
    .filter((x) => x.quantity > 0)
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 18);

  const ingredientPayload =
    stocked.length > 0
      ? stocked.map((s) => ({
          name: s.name,
          quantity: Math.round(s.quantity),
          unit: s.unit,
          daysLeft: s.daysLeft,
        }))
      : lang === 'el'
        ? [
            { name: 'Αυγά', quantity: 4, unit: 'count', daysLeft: 3 },
            { name: 'Φέτα ΠΟΠ', quantity: 200, unit: 'g', daysLeft: 2 },
            { name: 'Ντομάτες', quantity: 300, unit: 'g', daysLeft: 2 },
          ]
        : [
            { name: 'Eggs', quantity: 4, unit: 'count', daysLeft: 3 },
            { name: 'Greek Feta Cheese', quantity: 200, unit: 'g', daysLeft: 2 },
            { name: 'Tomatoes', quantity: 300, unit: 'g', daysLeft: 2 },
          ];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/ai/recipes`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lang,
        targetKcal,
        ingredients: ingredientPayload,
      }),
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data?.ok && Array.isArray(data.recipes) && data.recipes.length > 0) {
        const recipes: AiChefRecipe[] = data.recipes.map((r: any, idx: number) => ({
          id: String(r.id || `cf_chef_${Date.now()}_${idx}`),
          title: String(r.title || (lang === 'el' ? 'Έξυπνη Συνταγή' : 'Smart Zero-Waste Meal')),
          prepMinutes: Math.max(5, Number(r.prepMinutes) || 20),
          mealType: ['breakfast', 'lunch', 'dinner', 'snack'].includes(r.mealType)
            ? r.mealType
            : 'lunch',
          kcal: Math.round(Number(r.kcal) || targetKcal),
          proteinG: Math.round(Number(r.proteinG) || 25),
          carbsG: Math.round(Number(r.carbsG) || 40),
          fatG: Math.round(Number(r.fatG) || 18),
          fiberG: Math.round(Number(r.fiberG) || 5),
          usedIngredients: Array.isArray(r.usedIngredients)
            ? r.usedIngredients.map((u: any) => ({
                name: String(u.name || ''),
                quantity: Number(u.quantity) || 100,
                unit: u.unit === 'ml' || u.unit === 'count' ? u.unit : 'g',
              }))
            : [],
          steps: Array.isArray(r.steps) ? r.steps.map(String) : [],
          sourceLabel: 'Cloudflare Workers AI Chef',
        }));
        return { recipes, engineLabel: 'Cloudflare Workers AI Chef' };
      }
    }
  } catch {
    // Offline fallback below
  }

  // Instant offline fallback recipe built from the user's top expiring items
  const topNames = ingredientPayload.slice(0, 3).map((i) => i.name).join(', ');
  return {
    engineLabel: lang === 'el' ? 'Τοπικός Chef (Offline)' : 'Local Chef (Offline)',
    recipes: [
      {
        id: 'offline_zero_waste_1',
        title:
          lang === 'el'
            ? `Μεσογειακό Bowl με ${ingredientPayload[0]?.name ?? 'Υλικά Αποθήκης'}`
            : `Mediterranean Bowl with ${ingredientPayload[0]?.name ?? 'Pantry Staples'}`,
        prepMinutes: 15,
        mealType: 'lunch',
        kcal: 490,
        proteinG: 26,
        carbsG: 42,
        fatG: 22,
        fiberG: 6,
        usedIngredients: ingredientPayload.slice(0, 3).map((i) => ({
          name: i.name,
          quantity: Math.min(i.quantity, i.unit === 'count' ? 2 : 150),
          unit: (i.unit === 'ml' || i.unit === 'count' ? i.unit : 'g') as 'g' | 'ml' | 'count',
        })),
        steps:
          lang === 'el'
            ? [
                `Προετοιμάστε: ${topNames}.`,
                'Αναμείξτε με ελαιόλαδο, ρίγανη και λεμόνι.',
                'Σερβίρετε αμέσως για μηδενική σπατάλη.',
              ]
            : [
                `Prep your soonest-expiring items: ${topNames}.`,
                'Toss with olive oil, lemon, and Mediterranean herbs.',
                'Serve fresh for a quick zero-waste meal.',
              ],
        sourceLabel: 'Offline Fallback',
      },
    ],
  };
}
