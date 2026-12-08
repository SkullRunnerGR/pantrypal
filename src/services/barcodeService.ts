import { CATEGORY_PRIORS, findCatalogProductByBarcode } from '../domain/catalog';
import { AppLanguage, BaseUnit, FoodCategory, Product } from '../domain/types';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';

export interface BarcodeLookupResult {
  found: boolean;
  source: 'local_catalog' | 'cloudflare_kv_edge' | 'cloudflare_workers_ai' | 'open_food_facts' | 'not_found';
  product?: Product;
  barcode: string;
  cached?: boolean;
}

function mapCategory(raw: string | string[] | undefined): FoodCategory {
  const joined = Array.isArray(raw) ? raw.join(' ').toLowerCase() : String(raw || '').toLowerCase();
  if (/milk|yogurt|dairy|cheese|egg|feta/.test(joined)) return 'dairy';
  if (/meat|poultry|fish|seafood|chicken|salmon|protein/.test(joined)) return 'protein';
  if (/fruit|vegetable|produce|salad|spinach|berry|tomato/.test(joined)) return 'produce';
  if (/bread|bakery|pastry|rusk/.test(joined)) return 'bakery';
  if (/beverage|drink|coffee|tea|juice|oat-drink|water/.test(joined)) return 'beverages';
  if (/frozen/.test(joined)) return 'frozen';
  if (/snack|nut|chip|chocolate|sweet/.test(joined)) return 'snacks';
  if (/cereal|oat|rice|pasta|grain|lentil/.test(joined)) return 'grains';
  return 'pantry';
}

function parsePackageQty(quantityText: string | undefined, defaultUnit: BaseUnit): number {
  if (!quantityText) return defaultUnit === 'count' ? 6 : 500;
  const m = quantityText.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|oz|fl\s*oz|lb|ct)/i);
  if (!m) return defaultUnit === 'count' ? 6 : 500;
  const val = parseFloat(m[1]);
  const unit = m[2].toLowerCase().replace(/\s+/g, '');
  if (unit === 'kg' || unit === 'l') return Math.round(val * 1000);
  if (unit === 'oz') return Math.round(val * 28.35);
  if (unit === 'floz') return Math.round(val * 29.57);
  if (unit === 'lb') return Math.round(val * 453.59);
  return Math.round(val);
}

/**
 * Looks up a scanned EAN/UPC barcode:
 * 1. User's local product table (offline, 0ms)
 * 2. Built-in grocery catalog (offline, 0ms)
 * 3. Cloudflare Edge KV + Workers AI nutrition enrichment (fast edge cache)
 * 4. Direct Open Food Facts API v2 fallback
 */
export async function lookupBarcode(
  rawBarcode: string,
  localProducts: Product[],
  lang: AppLanguage = 'el'
): Promise<BarcodeLookupResult> {
  const barcode = rawBarcode.replace(/\D/g, '');
  if (!barcode) {
    return { found: false, source: 'not_found', barcode: rawBarcode };
  }

  // 1. Local products
  const localHit = localProducts.find(
    (p) => p.barcode && p.barcode.replace(/\D/g, '') === barcode
  );
  if (localHit) {
    return { found: true, source: 'local_catalog', product: localHit, barcode };
  }

  // 2. Built-in catalog
  const catalogHit = findCatalogProductByBarcode(barcode);
  if (catalogHit) {
    return { found: true, source: 'local_catalog', product: catalogHit, barcode };
  }

  // 3. Cloudflare Edge KV + Workers AI lookup
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const cfRes = await fetch(
      `${PANTRYPAL_CLOUD_URL}/api/barcode/${encodeURIComponent(barcode)}?lang=${lang}`,
      { signal: controller.signal, headers: { Accept: 'application/json' } }
    );
    clearTimeout(timer);

    if (cfRes.ok) {
      const cfJson = await cfRes.json();
      if (cfJson?.found && cfJson?.product) {
        const p = cfJson.product;
        const category = mapCategory(p.category);
        const prior = CATEGORY_PRIORS[category];
        const defaultUnit: BaseUnit =
          p.unit === 'ml' || p.unit === 'count' || p.unit === 'g'
            ? p.unit
            : category === 'beverages'
              ? 'ml'
              : 'g';
        const pkgQty = Math.max(1, Math.round(Number(p.packageSize) || 400));
        const servingSize = Math.max(15, Math.round(pkgQty / 4));
        const product: Product = {
          id: `prod_cf_${barcode}`,
          barcode,
          name: String(lang === 'el' ? p.nameEl || p.name : p.nameEn || p.name).trim(),
          brand: p.brand || null,
          category,
          defaultUnit,
          defaultPackageQty: pkgQty,
          servingSize,
          servingLabel: `1 serving (${servingSize} ${defaultUnit})`,
          kcalPer100: Math.round(Number(p.kcalPer100 ?? prior.defaultKcalPer100)),
          proteinPer100: Math.round(Number(p.proteinPer100 ?? 4) * 10) / 10,
          carbsPer100: Math.round(Number(p.carbsPer100 ?? 12) * 10) / 10,
          fatPer100: Math.round(Number(p.fatPer100 ?? 3) * 10) / 10,
          fiberPer100: Math.round(Number(p.fiberPer100 ?? 1.5) * 10) / 10,
          defaultShelfLifeDays: Math.max(1, Number(p.shelfLifeDays) || prior.defaultShelfLifeDays),
          storageLocation:
            p.storageLocation === 'fridge' || p.storageLocation === 'freezer' || p.storageLocation === 'pantry'
              ? p.storageLocation
              : prior.defaultStorage,
          avgUnitPrice: 3.9,
          aisle: prior.defaultAisle,
          isStaple: false,
          updatedAt: new Date().toISOString(),
        };
        return {
          found: true,
          source:
            cfJson.source === 'openfoodfacts_plus_workers_ai'
              ? 'cloudflare_workers_ai'
              : 'cloudflare_kv_edge',
          product,
          barcode,
          cached: Boolean(cfJson.cached),
        };
      }
    }
  } catch {
    // Fall through to direct Open Food Facts API
  }

  // 4. Direct Open Food Facts API v2 fallback
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,brands,categories_tags,quantity,serving_quantity,nutriments`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'PantryPal/2.1 (iOS/Android/Web)' },
      }
    );
    clearTimeout(timer);

    if (!res.ok) return { found: false, source: 'not_found', barcode };
    const json = await res.json();
    if (json.status !== 1 || !json.product?.product_name) {
      return { found: false, source: 'not_found', barcode };
    }

    const p = json.product;
    const category = mapCategory(p.categories_tags);
    const prior = CATEGORY_PRIORS[category];
    const defaultUnit: BaseUnit = category === 'beverages' ? 'ml' : 'g';
    const nut = p.nutriments ?? {};
    const pkgQty = parsePackageQty(p.quantity, defaultUnit);
    const servingSize = Math.max(15, Number(p.serving_quantity) || Math.round(pkgQty / 5));

    const product: Product = {
      id: `prod_off_${barcode}`,
      barcode,
      name: String(p.product_name).trim(),
      brand: p.brands ? String(p.brands).split(',')[0].trim() : null,
      category,
      defaultUnit,
      defaultPackageQty: pkgQty,
      servingSize,
      servingLabel: `1 serving (${servingSize} ${defaultUnit})`,
      kcalPer100: Math.round(Number(nut['energy-kcal_100g'] ?? prior.defaultKcalPer100)),
      proteinPer100: Math.round(Number(nut.proteins_100g ?? 4) * 10) / 10,
      carbsPer100: Math.round(Number(nut.carbohydrates_100g ?? 12) * 10) / 10,
      fatPer100: Math.round(Number(nut.fat_100g ?? 3) * 10) / 10,
      fiberPer100: Math.round(Number(nut.fiber_100g ?? 1.5) * 10) / 10,
      defaultShelfLifeDays: prior.defaultShelfLifeDays,
      storageLocation: prior.defaultStorage,
      avgUnitPrice: 4.5,
      aisle: prior.defaultAisle,
      isStaple: false,
      updatedAt: new Date().toISOString(),
    };

    return { found: true, source: 'open_food_facts', product, barcode };
  } catch {
    return { found: false, source: 'not_found', barcode };
  }
}

export const DEMO_BARCODES = [
  { barcode: '3017620422003', label: 'Ferrero Nutella (Cloudflare KV Edge)' },
  { barcode: '0894700010045', label: 'FAGE Total Greek Yogurt 2%' },
  { barcode: '0041900076641', label: 'Organic Whole Milk' },
  { barcode: '0815652000014', label: 'Free-Range Large Eggs (12 ct)' },
  { barcode: '0190646630082', label: 'Barista Oat Milk' },
];
