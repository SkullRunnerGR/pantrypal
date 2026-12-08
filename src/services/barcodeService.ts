import { CATEGORY_PRIORS, findCatalogProductByBarcode } from '../domain/catalog';
import { BaseUnit, FoodCategory, Product } from '../domain/types';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';

export interface BarcodeLookupResult {
  found: boolean;
  source: 'local_catalog' | 'cloudflare_kv' | 'cloudflare_ai' | 'open_food_facts' | 'not_found';
  product?: Product;
  barcode: string;
  cached?: boolean;
}

export const DEMO_BARCODES = [
  { barcode: '5201234500018', label: 'Δωδώνη Φέτα ΠΟΠ (400g) · 4,80 €' },
  { barcode: '5201054001129', label: 'ΦΑΓΕ Total Γιαούρτι 2% (1kg) · 3,65 €' },
  { barcode: '5201037500119', label: 'Όλυμπος Φρέσκο Γάλα (1L) · 1,65 €' },
  { barcode: '5201189000142', label: 'Χρυσά Αυγά Ελευθέρας Βοσκής (6 τεμ) · 2,90 €' },
  { barcode: '5201001001125', label: 'Άλτις Εξαιρετικό Παρθένο Ελαιόλαδο (1L) · 11,90 €' },
  { barcode: '5201032000119', label: 'Μέλι Θυμαρίσιο Αττική (450g) · 7,40 €' },
];

function guessCategoryFromTags(tags: string[] = []): FoodCategory {
  const joined = tags.join(' ').toLowerCase();
  if (/milk|yogurt|dairy|cheese|egg|feta|graviera/.test(joined)) return 'dairy';
  if (/meat|poultry|fish|seafood|chicken|salmon|protein/.test(joined)) return 'protein';
  if (/fruit|vegetable|produce|salad|spinach|berry|tomato/.test(joined)) return 'produce';
  if (/bread|bakery|pastry|rusk/.test(joined)) return 'bakery';
  if (/beverage|drink|coffee|tea|juice|oat-drink/.test(joined)) return 'beverages';
  if (/frozen/.test(joined)) return 'frozen';
  if (/snack|nut|chip|chocolate/.test(joined)) return 'snacks';
  if (/cereal|oat|rice|pasta|grain|lentil/.test(joined)) return 'grains';
  return 'pantry';
}

function parsePackageQty(raw: string | undefined, unit: BaseUnit): number {
  if (!raw) return unit === 'count' ? 6 : 500;
  const m = raw.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|oz|fl\s*oz|lb|ct)/i);
  if (!m) return unit === 'count' ? 6 : 500;
  const num = parseFloat(m[1]);
  const u = m[2].toLowerCase().replace(/\s+/g, '');
  if (u === 'kg' || u === 'l') return Math.round(1000 * num);
  if (u === 'oz') return Math.round(28.35 * num);
  if (u === 'floz') return Math.round(29.57 * num);
  if (u === 'lb') return Math.round(453.59 * num);
  return Math.round(num);
}

const ALLOWED_CATS = new Set<FoodCategory>([
  'produce', 'dairy', 'protein', 'grains', 'bakery', 'beverages', 'frozen', 'snacks', 'pantry',
]);

export async function lookupBarcode(
  rawBarcode: string,
  localProducts: Product[],
  lang: 'el' | 'en' = 'el'
): Promise<BarcodeLookupResult> {
  const clean = rawBarcode.replace(/\D/g, '');
  if (!clean) return { found: false, source: 'not_found', barcode: rawBarcode };

  // 1. User's local pantry products
  const localMatch = localProducts.find((p) => p.barcode && p.barcode.replace(/\D/g, '') === clean);
  if (localMatch) {
    return { found: true, source: 'local_catalog', product: localMatch, barcode: clean };
  }

  // 2. Built-in Greek catalog
  const catalogMatch = findCatalogProductByBarcode(clean);
  if (catalogMatch) {
    return { found: true, source: 'local_catalog', product: catalogMatch, barcode: clean };
  }

  // 3. Cloudflare Workers KV Edge Cache + Open Food Facts + Workers AI fallback
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `${PANTRYPAL_CLOUD_URL}/api/barcode/${encodeURIComponent(clean)}?lang=${lang}`,
      { method: 'GET', signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data?.found && data?.product?.name) {
        const p = data.product;
        const cat: FoodCategory = ALLOWED_CATS.has(p.category) ? p.category : 'pantry';
        const prior = CATEGORY_PRIORS[cat];
        const unit: BaseUnit = p.defaultUnit === 'ml' || p.defaultUnit === 'count' ? p.defaultUnit : 'g';
        const pkgQty = Number(p.defaultPackageQty) > 0 ? Math.round(Number(p.defaultPackageQty)) : 500;
        const servingSize = Math.min(pkgQty, Math.max(1, Number(p.servingSize) || Math.round(pkgQty / 6)));
        return {
          found: true,
          source: data.source === 'cloudflare_ai' ? 'cloudflare_ai' : 'cloudflare_kv',
          cached: Boolean(data.cached),
          barcode: clean,
          product: {
            id: `prod_cf_${clean}`,
            barcode: clean,
            name: String(p.name).trim(),
            brand: p.brand ? String(p.brand).trim() : null,
            category: cat,
            defaultUnit: unit,
            defaultPackageQty: pkgQty,
            servingSize,
            servingLabel: `1 μερίδα (${servingSize} ${unit})`,
            kcalPer100: Math.round(Number(p.kcalPer100 ?? prior.defaultKcalPer100)),
            proteinPer100: Math.round(10 * Number(p.proteinPer100 ?? 4)) / 10,
            carbsPer100: Math.round(10 * Number(p.carbsPer100 ?? 12)) / 10,
            fatPer100: Math.round(10 * Number(p.fatPer100 ?? 3)) / 10,
            fiberPer100: Math.round(10 * Number(p.fiberPer100 ?? 1.5)) / 10,
            defaultShelfLifeDays: Number(p.defaultShelfLifeDays) || prior.defaultShelfLifeDays,
            storageLocation: prior.defaultStorage,
            avgUnitPrice: Number(p.avgUnitPrice) || 2.8,
            aisle: prior.defaultAisle,
            isStaple: false,
            updatedAt: new Date().toISOString(),
          },
        };
      }
    }
  } catch {
    // fallback directly to Open Food Facts
  }

  // 4. Direct Open Food Facts fallback
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json?fields=product_name,product_name_el,brands,categories_tags,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'PantryPal/2.1 (Android/Web)' },
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { found: false, source: 'not_found', barcode: clean };
    const data = await res.json();
    const name = data.product?.product_name_el || data.product?.product_name;
    if (data.status !== 1 || !name) return { found: false, source: 'not_found', barcode: clean };

    const p = data.product;
    const cat = guessCategoryFromTags(p.categories_tags);
    const prior = CATEGORY_PRIORS[cat];
    const unitHint = String(p.product_quantity_unit || p.quantity || '').toLowerCase();
    const unit: BaseUnit = unitHint.includes('ml') || unitHint.includes('l') || cat === 'beverages' ? 'ml' : 'g';
    const nut = p.nutriments ?? {};
    const parsedQty = parsePackageQty(p.quantity, unit);
    const numericQty = Number(p.product_quantity);
    const pkgQty =
      p.quantity && /\d/.test(String(p.quantity))
        ? parsedQty
        : Number.isFinite(numericQty) && numericQty > 0
          ? Math.round(numericQty)
          : parsedQty;
    const servingSize = Math.min(
      pkgQty,
      Math.max(1, Number(p.serving_quantity) || Math.max(1, Math.round(pkgQty / 6)))
    );

    return {
      found: true,
      source: 'open_food_facts',
      barcode: clean,
      product: {
        id: `prod_off_${clean}`,
        barcode: clean,
        name: String(name).trim(),
        brand: p.brands ? String(p.brands).split(',')[0].trim() : null,
        category: cat,
        defaultUnit: unit,
        defaultPackageQty: pkgQty,
        servingSize,
        servingLabel: `1 μερίδα (${servingSize} ${unit})`,
        kcalPer100: Math.round(Number(nut['energy-kcal_100g'] ?? prior.defaultKcalPer100)),
        proteinPer100: Math.round(10 * Number(nut.proteins_100g ?? 4)) / 10,
        carbsPer100: Math.round(10 * Number(nut.carbohydrates_100g ?? 12)) / 10,
        fatPer100: Math.round(10 * Number(nut.fat_100g ?? 3)) / 10,
        fiberPer100: Math.round(10 * Number(nut.fiber_100g ?? 1.5)) / 10,
        defaultShelfLifeDays: prior.defaultShelfLifeDays,
        storageLocation: prior.defaultStorage,
        avgUnitPrice: 2.8,
        aisle: prior.defaultAisle,
        isStaple: false,
        updatedAt: new Date().toISOString(),
      },
    };
  } catch {
    return { found: false, source: 'not_found', barcode: clean };
  }
}
