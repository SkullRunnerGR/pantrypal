import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppLanguage, MealType } from '../domain/types';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';
import { classifyWithGoogleFoodV1 } from './googleFoodV1Service';
import {
  FoodDishCategory,
  FoodDishProfile,
  GREEK_FOOD_DATABASE,
  matchModelLabelToGreekDish,
} from './greekFoodDatabase';
import {
  parseNutritionLabelText,
  ResolvedFoodNutrition,
  searchLiveFoodNutrition,
} from './liveFoodNutritionService';
import { classifyWithSiglip2LightVlm, isSiglip2Supported } from './siglip2Service';
import { decodeJpegToRgbaCached, ensureTfjsReady, isReactNativeEnv } from './tfjsRuntime';

export { FoodDishCategory, FoodDishProfile, GREEK_FOOD_DATABASE, isSiglip2Supported };
export const FOOD_DISH_CATALOG: FoodDishProfile[] = GREEK_FOOD_DATABASE;

export interface FoodDishCandidate {
  id: string;
  nameEl: string;
  nameEn: string;
  confidence: number;
  sourceLabel: string;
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

export interface FoodPhotoPrediction {
  isFood: true;
  id: string;
  nameEl: string;
  nameEn: string;
  confidence: number;
  engineLabel: string;
  defaultMealType: MealType;
  portionG: number;
  kcalPer100: number;
  proteinPer100: number;
  carbsPer100: number;
  fatPer100: number;
  fiberPer100: number;
  ingredientsEl: string[];
  ingredientsEn: string[];
  alternatives: FoodDishProfile[];
  candidates: FoodDishCandidate[];
}

export interface FoodPhotoNonFoodResult {
  isFood: false;
  detectedLabel: string;
  confidence: number;
  engineLabel: string;
  reasonEl: string;
  reasonEn: string;
}

export type FoodPhotoAnalysisResult = FoodPhotoPrediction | FoodPhotoNonFoodResult;

export interface OpenVlmConfig {
  endpointOrKey: string;
  model?: string;
}

const GEMINI_KEY_STORAGE = 'pantrypulse_gemini_api_key_v1';
const OPEN_VLM_STORAGE = 'pantrypal_open_vlm_config_v1';
const MOBILENET_URL = 'https://storage.googleapis.com/tfjs-models/savedmodel/mobilenet_v2_1.0_224/model.json';

const VLM_FOOD_PROMPT = [
  'Analyze this food photo and identify the dish (Greek or international) and estimate nutrition per 100g plus typical plate portion in grams.',
  'If the photo clearly does NOT contain food or drink, return {"isFood":false,"detectedLabel":"object name","reasonEl":"...","reasonEn":"..."}.',
  'Otherwise return ONLY valid JSON (no markdown):',
  '{"isFood":true,"nameEl":"Greek name","nameEn":"English name","confidence":92,"defaultMealType":"lunch","portionG":300,"kcalPer100":175,"proteinPer100":10,"carbsPer100":18,"fatPer100":7,"fiberPer100":2,"ingredientsEl":["..."],"ingredientsEn":["..."]}',
].join('\n');

const ALLOWED_MEALS = new Set<MealType>(['breakfast', 'lunch', 'dinner', 'snack']);

export async function getSavedGeminiApiKey(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(GEMINI_KEY_STORAGE))?.trim() || '';
  } catch {
    return '';
  }
}

export async function saveGeminiApiKey(key: string): Promise<void> {
  await AsyncStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
}

export async function getSavedOpenVlmConfig(): Promise<OpenVlmConfig> {
  try {
    const raw = await AsyncStorage.getItem(OPEN_VLM_STORAGE);
    if (!raw) return { endpointOrKey: '' };
    const parsed = JSON.parse(raw);
    return {
      endpointOrKey: String(parsed?.endpointOrKey ?? '').trim(),
      model: parsed?.model ? String(parsed.model).trim() : undefined,
    };
  } catch {
    return { endpointOrKey: '' };
  }
}

export async function saveOpenVlmConfig(config: OpenVlmConfig): Promise<void> {
  await AsyncStorage.setItem(
    OPEN_VLM_STORAGE,
    JSON.stringify({
      endpointOrKey: config.endpointOrKey.trim(),
      model: config.model?.trim() || undefined,
    })
  );
}

export function calculateDishNutrition(
  dish: {
    kcalPer100: number;
    proteinPer100: number;
    carbsPer100: number;
    fatPer100: number;
    fiberPer100: number;
  },
  portionG: number
) {
  const factor = Math.max(0, portionG) / 100;
  return {
    kcal: Math.round(dish.kcalPer100 * factor),
    proteinG: Math.round(dish.proteinPer100 * factor * 10) / 10,
    carbsG: Math.round(dish.carbsPer100 * factor * 10) / 10,
    fatG: Math.round(dish.fatPer100 * factor * 10) / 10,
    fiberG: Math.round(dish.fiberPer100 * factor * 10) / 10,
  };
}

export function candidateToPrediction(
  cand: FoodDishCandidate,
  candidates: FoodDishCandidate[],
  engineLabel?: string
): FoodPhotoPrediction {
  return {
    isFood: true,
    id: cand.id,
    nameEl: cand.nameEl,
    nameEn: cand.nameEn,
    confidence: cand.confidence,
    engineLabel: engineLabel || cand.sourceLabel,
    defaultMealType: cand.defaultMealType,
    portionG: cand.portionG,
    kcalPer100: cand.kcalPer100,
    proteinPer100: cand.proteinPer100,
    carbsPer100: cand.carbsPer100,
    fatPer100: cand.fatPer100,
    fiberPer100: cand.fiberPer100,
    ingredientsEl: cand.ingredientsEl,
    ingredientsEn: cand.ingredientsEn,
    alternatives: GREEK_FOOD_DATABASE.slice(0, 4),
    candidates,
  };
}

export function profileToPrediction(
  profile: FoodDishProfile,
  confidence = 94,
  engineLabel = 'PantryPal AI'
): FoodPhotoPrediction {
  const cand: FoodDishCandidate = {
    id: profile.id,
    nameEl: profile.nameEl,
    nameEn: profile.nameEn,
    confidence,
    sourceLabel: engineLabel,
    defaultMealType: profile.defaultMealType,
    portionG: profile.defaultPortionG,
    kcalPer100: profile.kcalPer100,
    proteinPer100: profile.proteinPer100,
    carbsPer100: profile.carbsPer100,
    fatPer100: profile.fatPer100,
    fiberPer100: profile.fiberPer100,
    ingredientsEl: profile.ingredientsEl,
    ingredientsEn: profile.ingredientsEn,
  };
  return {
    isFood: true,
    id: profile.id,
    nameEl: profile.nameEl,
    nameEn: profile.nameEn,
    confidence,
    engineLabel,
    defaultMealType: profile.defaultMealType,
    portionG: profile.defaultPortionG,
    kcalPer100: profile.kcalPer100,
    proteinPer100: profile.proteinPer100,
    carbsPer100: profile.carbsPer100,
    fatPer100: profile.fatPer100,
    fiberPer100: profile.fiberPer100,
    ingredientsEl: profile.ingredientsEl,
    ingredientsEn: profile.ingredientsEn,
    alternatives: GREEK_FOOD_DATABASE.filter((d) => d.id !== profile.id).slice(0, 4),
    candidates: [cand],
  };
}

export function resolvedNutritionToPrediction(
  item: ResolvedFoodNutrition,
  confidence = 90,
  engineLabel = 'Nutrition DB'
): FoodPhotoPrediction {
  const cand: FoodDishCandidate = {
    id: item.id,
    nameEl: item.nameEl,
    nameEn: item.nameEn,
    confidence,
    sourceLabel: engineLabel,
    defaultMealType: item.defaultMealType,
    portionG: item.portionG,
    kcalPer100: item.kcalPer100,
    proteinPer100: item.proteinPer100,
    carbsPer100: item.carbsPer100,
    fatPer100: item.fatPer100,
    fiberPer100: item.fiberPer100,
    ingredientsEl: item.ingredientsEl,
    ingredientsEn: item.ingredientsEn,
  };
  return candidateToPrediction(cand, [cand], engineLabel);
}

export async function searchFoodByName(
  query: string,
  lang: AppLanguage = 'el'
): Promise<FoodPhotoPrediction[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const lower = q.toLowerCase();
  const tokens = lower.split(/[\s,/-]+/).filter((t) => t.length >= 2);
  const out: FoodPhotoPrediction[] = [];
  const seen = new Set<string>();

  const localHits = GREEK_FOOD_DATABASE.map((dish) => {
    const hay = `${dish.nameEl} ${dish.nameEn} ${dish.keywords.join(' ')} ${(dish.modelLabels ?? []).join(' ')}`.toLowerCase();
    let score = 0;
    if (hay.includes(lower)) score += 100;
    for (const kw of dish.keywords) if (lower.includes(kw.toLowerCase())) score += 45;
    for (const tok of tokens) if (hay.includes(tok)) score += 18;
    return { dish, score };
  })
    .filter((x) => x.score >= 18)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  for (const { dish, score } of localHits) {
    if (!seen.has(dish.id)) {
      seen.add(dish.id);
      out.push(
        profileToPrediction(dish, Math.min(97, Math.max(78, Math.round(score))), 'PantryPal Greek DB')
      );
    }
  }

  const liveHits = await searchLiveFoodNutrition(q, lang);
  for (const item of liveHits) {
    const pred = resolvedNutritionToPrediction(
      item,
      90,
      item.source === 'usda' ? 'USDA FoodData' : 'Open Food Facts'
    );
    const key = pred.nameEn.toLowerCase().slice(0, 28);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(pred);
    }
  }

  return out.slice(0, 8);
}

function estimateFallbackMacros(label: string) {
  const lower = label.toLowerCase();
  if (/(salad|σαλάτ|vegetable|broccoli|spinach|tomato|cucumber)/i.test(lower)) {
    return { defaultMealType: 'lunch' as MealType, portionG: 260, kcalPer100: 85, proteinPer100: 3.2, carbsPer100: 7.5, fatPer100: 5, fiberPer100: 2.8 };
  }
  if (/(soup|σούπ|stew|broth|fasolada|miso|ramen)/i.test(lower)) {
    return { defaultMealType: 'lunch' as MealType, portionG: 340, kcalPer100: 88, proteinPer100: 5.4, carbsPer100: 10.5, fatPer100: 2.6, fiberPer100: 2.4 };
  }
  if (/(cake|pie|tart|pastry|baklava|tiramisu|brownie|cookie|biscuit|donut|doughnut|ice cream|gelato|sorbet|chocolate|pudding|profiterole|eclair|waffle|pancake|crepe|halva|loukoum|sweet|dessert|γλυκ|τούρτ|πάστα|κρέπ)/i.test(lower)) {
    return { defaultMealType: 'snack' as MealType, portionG: 145, kcalPer100: 335, proteinPer100: 5.4, carbsPer100: 44, fatPer100: 15.6, fiberPer100: 1.6 };
  }
  if (/(pizza|burger|sandwich|fries|hot dog|taco|burrito|kebab|gyro|souvlaki|nugget|fried)/i.test(lower)) {
    return { defaultMealType: 'dinner' as MealType, portionG: 280, kcalPer100: 255, proteinPer100: 12.2, carbsPer100: 25.5, fatPer100: 11.8, fiberPer100: 2.1 };
  }
  if (/(pasta|spaghetti|lasagn|carbonara|risotto|rice|noodle|macaroni|moussaka|pastitsio|gnocchi|ravioli)/i.test(lower)) {
    return { defaultMealType: 'lunch' as MealType, portionG: 320, kcalPer100: 178, proteinPer100: 9.2, carbsPer100: 20.5, fatPer100: 6.8, fiberPer100: 2 };
  }
  if (/(chicken|beef|pork|steak|lamb|fish|salmon|tuna|shrimp|calamari|squid|octopus|sushi|meat)/i.test(lower)) {
    return { defaultMealType: 'dinner' as MealType, portionG: 240, kcalPer100: 168, proteinPer100: 21.5, carbsPer100: 4.5, fatPer100: 6.8, fiberPer100: 0.6 };
  }
  if (/(coffee|espresso|latte|cappuccino|tea|juice|smoothie|milk|wine|beer)/i.test(lower)) {
    return { defaultMealType: 'breakfast' as MealType, portionG: 240, kcalPer100: 48, proteinPer100: 1.8, carbsPer100: 7.5, fatPer100: 1, fiberPer100: 0.3 };
  }
  return { defaultMealType: 'lunch' as MealType, portionG: 260, kcalPer100: 175, proteinPer100: 9.5, carbsPer100: 18, fatPer100: 7.2, fiberPer100: 2 };
}

function parseVlmFoodResponse(
  rawOrObj: string | Record<string, any>,
  engineLabel: string
): FoodPhotoAnalysisResult | null {
  try {
    let data: any;
    if (typeof rawOrObj === 'string') {
      const m = rawOrObj.match(/\{[\s\S]*\}/);
      if (!m) return null;
      data = JSON.parse(m[0]);
    } else {
      data = rawOrObj;
    }
    if (data?.isFood === false) {
      return {
        isFood: false,
        detectedLabel: String(data.detectedLabel ?? 'non-food'),
        confidence: Number(data.confidence ?? 85),
        engineLabel,
        reasonEl: String(data.reasonEl ?? 'Δεν εντοπίστηκε φαγητό στη φωτογραφία.'),
        reasonEn: String(data.reasonEn ?? 'No food detected in this photo.'),
      };
    }

    const dish = data?.dish ?? data;
    const nameEn = String(dish?.nameEn ?? dish?.name ?? '').trim();
    const nameEl = String(dish?.nameEl ?? nameEn).trim();
    if (!nameEn && !nameEl) return null;

    const mtRaw = String(dish?.defaultMealType ?? dish?.mealType ?? 'lunch').toLowerCase() as MealType;
    const defaultMealType: MealType = ALLOWED_MEALS.has(mtRaw) ? mtRaw : 'lunch';
    const portionG = Math.max(20, Math.min(1200, Math.round(Number(dish?.portionG) || 260)));

    // Accept either per-100g fields or total kcal/macros (auto-converting to per-100g)
    const scaleFromTotal = 100 / portionG;
    const kcalPer100 = Number(dish?.kcalPer100) || Math.round((Number(dish?.kcal) || 420) * scaleFromTotal);
    const proteinPer100 =
      Number(dish?.proteinPer100) || Math.round(((Number(dish?.proteinG) || 20) * scaleFromTotal) * 10) / 10;
    const carbsPer100 =
      Number(dish?.carbsPer100) || Math.round(((Number(dish?.carbsG) || 35) * scaleFromTotal) * 10) / 10;
    const fatPer100 =
      Number(dish?.fatPer100) || Math.round(((Number(dish?.fatG) || 14) * scaleFromTotal) * 10) / 10;
    const fiberPer100 =
      Number(dish?.fiberPer100) || Math.round(((Number(dish?.fiberG) || 3) * scaleFromTotal) * 10) / 10;

    const matchedGreek = matchModelLabelToGreekDish(nameEn) || matchModelLabelToGreekDish(nameEl);
    const mainCand: FoodDishCandidate = {
      id: `vlm_${Date.now()}`,
      nameEl: nameEl || matchedGreek?.nameEl || nameEn,
      nameEn: nameEn || matchedGreek?.nameEn || nameEl,
      confidence: Math.min(98, Math.max(60, Math.round(Number(dish?.confidence) || 91))),
      sourceLabel: engineLabel,
      defaultMealType,
      portionG,
      kcalPer100: Math.max(10, Math.round(kcalPer100)),
      proteinPer100: Math.max(0, proteinPer100),
      carbsPer100: Math.max(0, carbsPer100),
      fatPer100: Math.max(0, fatPer100),
      fiberPer100: Math.max(0, fiberPer100),
      ingredientsEl: Array.isArray(dish?.ingredientsEl)
        ? dish.ingredientsEl.map(String)
        : matchedGreek?.ingredientsEl ?? [nameEl || nameEn],
      ingredientsEn: Array.isArray(dish?.ingredientsEn)
        ? dish.ingredientsEn.map(String)
        : matchedGreek?.ingredientsEn ?? [nameEn || nameEl],
    };

    const candidates: FoodDishCandidate[] = [mainCand];
    if (matchedGreek && matchedGreek.nameEn.toLowerCase() !== mainCand.nameEn.toLowerCase()) {
      candidates.push({
        id: `gr_${matchedGreek.id}`,
        nameEl: matchedGreek.nameEl,
        nameEn: matchedGreek.nameEn,
        confidence: Math.max(70, mainCand.confidence - 8),
        sourceLabel: 'PantryPal Greek DB',
        defaultMealType: matchedGreek.defaultMealType,
        portionG: matchedGreek.defaultPortionG,
        kcalPer100: matchedGreek.kcalPer100,
        proteinPer100: matchedGreek.proteinPer100,
        carbsPer100: matchedGreek.carbsPer100,
        fatPer100: matchedGreek.fatPer100,
        fiberPer100: matchedGreek.fiberPer100,
        ingredientsEl: matchedGreek.ingredientsEl,
        ingredientsEn: matchedGreek.ingredientsEn,
      });
    }

    return candidateToPrediction(mainCand, candidates, engineLabel);
  } catch {
    return null;
  }
}

async function tryCloudflareWorkersAiFood(
  base64: string,
  lang: AppLanguage
): Promise<FoodPhotoAnalysisResult | null> {
  const cleanB64 = base64.replace(/^data:image\/[\w+.-]+;base64,/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/ai/food`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: cleanB64, lang }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok) return null;
    return parseVlmFoodResponse(data, 'Cloudflare Workers AI');
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function tryOpenVlmFood(
  base64: string,
  cfg: OpenVlmConfig
): Promise<FoodPhotoAnalysisResult | null> {
  const keyOrUrl = cfg.endpointOrKey.trim();
  if (!keyOrUrl) return null;
  const isUrl = /^https?:\/\//i.test(keyOrUrl);
  const endpoint = isUrl
    ? keyOrUrl.endsWith('/chat/completions')
      ? keyOrUrl
      : `${keyOrUrl.replace(/\/+$/, '')}/chat/completions`
    : 'https://openrouter.ai/api/v1/chat/completions';
  const models = isUrl
    ? [cfg.model || 'qwen2.5vl:7b']
    : [...(cfg.model ? [cfg.model] : []), 'google/gemma-4-31b-it:free', 'qwen/qwen-2.5-vl-7b-instruct'];
  const dataUrl = base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (!isUrl) {
        headers.Authorization = `Bearer ${keyOrUrl}`;
        headers['HTTP-Referer'] = 'https://pantrypal-gr.web.app';
        headers['X-Title'] = 'PantryPal';
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.1,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: VLM_FOOD_PROMPT },
                { type: 'image_url', image_url: { url: dataUrl } },
              ],
            },
          ],
        }),
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const parsed = parseVlmFoodResponse(
        String(data?.choices?.[0]?.message?.content ?? ''),
        model.toLowerCase().includes('qwen') ? 'Qwen2.5-VL' : 'Open Vision AI'
      );
      if (parsed) return parsed;
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

async function tryGeminiFood(
  base64: string,
  apiKey: string
): Promise<FoodPhotoAnalysisResult | null> {
  const cleanB64 = base64.replace(/^data:image\/[\w+.-]+;base64,/, '');
  for (const model of [
    'gemini-3-flash-preview',
    'gemini-flash-latest',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite-preview',
  ]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  { text: VLM_FOOD_PROMPT },
                  { inlineData: { mimeType: 'image/jpeg', data: cleanB64 } },
                ],
              },
            ],
          }),
        }
      );
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const parsed = parseVlmFoodResponse(
        String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''),
        'Gemini Vision AI'
      );
      if (parsed) return parsed;
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

let cachedMobileNet: any = null;
async function getMobileNet() {
  if (cachedMobileNet) return cachedMobileNet;
  await ensureTfjsReady();
  const mobilenet = await import('@tensorflow-models/mobilenet');
  cachedMobileNet = await mobilenet.load({ version: 2, alpha: 1, modelUrl: MOBILENET_URL });
  return cachedMobileNet;
}

async function decode224ForMobileNet(
  uri: string,
  base64?: string | null
): Promise<{ full: Int32Array | null; center: Int32Array } | null> {
  const size = 224;
  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    const webRes = await new Promise<{ full: Int32Array; center: Int32Array } | null>((resolve) => {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const w = img.naturalWidth || img.width || size;
          const h = img.naturalHeight || img.height || size;
          const sq = Math.min(w, h);
          const sx = Math.floor((w - sq) / 2);
          const sy = Math.floor((h - sq) / 2);
          const draw = (x: number, y: number, cw: number, ch: number) => {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return new Int32Array(size * size * 3);
            ctx.drawImage(img, x, y, cw, ch, 0, 0, size, size);
            const px = ctx.getImageData(0, 0, size, size).data;
            const out = new Int32Array(size * size * 3);
            for (let i = 0, j = 0; i < px.length; i += 4, j += 3) {
              out[j] = px[i];
              out[j + 1] = px[i + 1];
              out[j + 2] = px[i + 2];
            }
            return out;
          };
          resolve({ full: draw(0, 0, w, h), center: draw(sx, sy, sq, sq) });
        };
        img.onerror = () => resolve(null);
        img.src = base64
          ? base64.startsWith('data:')
            ? base64
            : `data:image/jpeg;base64,${base64}`
          : uri;
      } catch {
        resolve(null);
      }
    });
    if (webRes) return webRes;
  }

  const decoded = await decodeJpegToRgbaCached(uri, base64);
  if (!decoded) return null;
  const crop = (x: number, y: number, cw: number, ch: number) => {
    const out = new Int32Array(size * size * 3);
    for (let r = 0; r < size; r++) {
      const py = Math.min(decoded.height - 1, Math.floor(y + (r * ch) / size));
      for (let c = 0; c < size; c++) {
        const px = Math.min(decoded.width - 1, Math.floor(x + (c * cw) / size));
        const srcOff = 4 * (py * decoded.width + px);
        const dstOff = 3 * (r * size + c);
        out[dstOff] = decoded.data[srcOff];
        out[dstOff + 1] = decoded.data[srcOff + 1];
        out[dstOff + 2] = decoded.data[srcOff + 2];
      }
    }
    return out;
  };
  const sq = Math.min(decoded.width, decoded.height);
  const sx = Math.floor((decoded.width - sq) / 2);
  const sy = Math.floor((decoded.height - sq) / 2);
  return {
    full: isReactNativeEnv() ? null : crop(0, 0, decoded.width, decoded.height),
    center: crop(sx, sy, sq, sq),
  };
}

async function resolveLabelToCandidate(
  raw: { title: string; confidence: number; sourceLabel: string },
  lang: AppLanguage,
  idx: number
): Promise<FoodDishCandidate> {
  const title = raw.title.trim();
  const greek = matchModelLabelToGreekDish(title);
  if (greek) {
    return {
      id: `cand_gr_${greek.id}_${idx}`,
      nameEl: greek.nameEl,
      nameEn: greek.nameEn,
      confidence: raw.confidence,
      sourceLabel: raw.sourceLabel,
      defaultMealType: greek.defaultMealType,
      portionG: greek.defaultPortionG,
      kcalPer100: greek.kcalPer100,
      proteinPer100: greek.proteinPer100,
      carbsPer100: greek.carbsPer100,
      fatPer100: greek.fatPer100,
      fiberPer100: greek.fiberPer100,
      ingredientsEl: greek.ingredientsEl,
      ingredientsEn: greek.ingredientsEn,
    };
  }

  try {
    const live = await searchLiveFoodNutrition(title, lang);
    if (live.length > 0) {
      const top = live[0];
      return {
        id: `cand_live_${top.id}_${idx}`,
        nameEl: top.nameEl,
        nameEn: title,
        confidence: raw.confidence,
        sourceLabel: `${raw.sourceLabel} · ${top.source === 'usda' ? 'USDA' : top.source === 'open_food_facts' ? 'OFF' : 'DB'}`,
        defaultMealType: top.defaultMealType,
        portionG: top.portionG,
        kcalPer100: top.kcalPer100,
        proteinPer100: top.proteinPer100,
        carbsPer100: top.carbsPer100,
        fatPer100: top.fatPer100,
        fiberPer100: top.fiberPer100,
        ingredientsEl: top.ingredientsEl,
        ingredientsEn: top.ingredientsEn,
      };
    }
  } catch {
    // fallback
  }

  const est = estimateFallbackMacros(title);
  return {
    id: `cand_est_${idx}_${Date.now()}`,
    nameEl: title,
    nameEn: title,
    confidence: raw.confidence,
    sourceLabel: raw.sourceLabel,
    ...est,
    ingredientsEl: [title],
    ingredientsEn: [title],
  };
}

async function runOnDeviceFoodPipeline(
  uri: string,
  base64: string | null | undefined,
  lang: AppLanguage,
  onProgress?: (stage: 'detecting' | 'nutrition') => void,
  useLightVlm = true,
  onVlmDownloadProgress?: (pct: number) => void
): Promise<FoodPhotoAnalysisResult | null> {
  try {
    onProgress?.('detecting');

    // 1. Optional native OCR check for packaged food nutrition label
    if (uri && typeof document === 'undefined') {
      try {
        const extractor = await import('expo-text-extractor');
        if (extractor.isSupported) {
          const path = uri.startsWith('file://') ? decodeURIComponent(uri.replace(/^file:\/\//, '')) : uri;
          const lines = await extractor.extractTextFromImage(path);
          const joined = Array.isArray(lines) ? lines.join(' ').trim() : '';
          const labelNut = parseNutritionLabelText(joined);
          if (labelNut) {
            const cand: FoodDishCandidate = {
              id: `label_${Date.now()}`,
              nameEl: 'Συσκευασμένο Τρόφιμο (Ετικέτα)',
              nameEn: 'Packaged Food (Label)',
              confidence: 95,
              sourceLabel: 'Label OCR',
              defaultMealType: 'snack',
              portionG: labelNut.portionG,
              kcalPer100: labelNut.kcalPer100,
              proteinPer100: labelNut.proteinPer100,
              carbsPer100: labelNut.carbsPer100,
              fatPer100: labelNut.fatPer100,
              fiberPer100: labelNut.fiberPer100,
              ingredientsEl: labelNut.ingredientsEl,
              ingredientsEn: labelNut.ingredientsEn,
            };
            return candidateToPrediction(cand, [cand], 'Package Label OCR');
          }
        }
      } catch {
        // continue to vision models
      }
    }

    // 2. SigLIP 2 Light VLM (on web, uses /models/siglip2_greek_embeddings.json)
    if (useLightVlm && isSiglip2Supported()) {
      const sigRes = await classifyWithSiglip2LightVlm(uri, base64, {
        topK: 4,
        onDownloadProgress: onVlmDownloadProgress,
      });
      if (sigRes) {
        if (sigRes.isLikelyNonFood && sigRes.topNonFood) {
          return {
            isFood: false,
            detectedLabel: sigRes.topNonFood.label,
            confidence: Math.round(sigRes.topNonFood.probability * 100),
            engineLabel: 'SigLIP 2 AI',
            reasonEl: 'Δεν εντοπίστηκε φαγητό στη φωτογραφία.',
            reasonEn: 'No food detected in this photo.',
          };
        }
        const dishCands: FoodDishCandidate[] = [];
        for (const m of sigRes.matches) {
          const dish = GREEK_FOOD_DATABASE.find((d) => d.id === m.dishId);
          if (!dish) continue;
          dishCands.push({
            id: `siglip_${dish.id}`,
            nameEl: dish.nameEl,
            nameEn: dish.nameEn,
            confidence: m.confidencePct,
            sourceLabel: 'SigLIP 2 AI',
            defaultMealType: dish.defaultMealType,
            portionG: dish.defaultPortionG,
            kcalPer100: dish.kcalPer100,
            proteinPer100: dish.proteinPer100,
            carbsPer100: dish.carbsPer100,
            fatPer100: dish.fatPer100,
            fiberPer100: dish.fiberPer100,
            ingredientsEl: dish.ingredientsEl,
            ingredientsEn: dish.ingredientsEn,
          });
        }
        if (dishCands.length > 0) {
          return candidateToPrediction(dishCands[0], dishCands, 'SigLIP 2 Greek AI');
        }
      }
    }

    // 3. Google Food V1 on-device TF.js model (/models/food_v1/model.json)
    const v1 = await classifyWithGoogleFoodV1(uri, base64, 5);
    if (v1 && v1.matches.length > 0 && v1.matches[0].probability >= 0.04) {
      onProgress?.('nutrition');
      const deduped: { title: string; confidence: number; sourceLabel: string }[] = [];
      const seen = new Set<string>();
      for (const m of v1.matches) {
        const key = m.label.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push({ title: m.label, confidence: m.confidencePct, sourceLabel: 'Food V1 AI' });
        if (deduped.length >= 4) break;
      }
      const cands = await Promise.all(
        deduped.map((d, idx) => resolveLabelToCandidate(d, lang, idx))
      );
      if (cands.length > 0) return candidateToPrediction(cands[0], cands, 'Google Food V1 AI');
    }

    // 4. MobileNet v2 fallback
    const pixels = await decode224ForMobileNet(uri, base64);
    if (pixels) {
      const tf = await ensureTfjsReady();
      const mn = await getMobileNet();
      const centerT = tf.tensor3d(pixels.center, [224, 224, 3], 'int32');
      let preds: { className: string; probability: number }[] = [];
      try {
        preds = await mn.classify(centerT, 5);
      } finally {
        centerT.dispose();
      }
      if (preds.length > 0) {
        onProgress?.('nutrition');
        const cands = await Promise.all(
          preds.slice(0, 3).map((p, idx) =>
            resolveLabelToCandidate(
              {
                title: p.className.split(',')[0].trim(),
                confidence: Math.min(96, Math.max(25, Math.round(p.probability * 100))),
                sourceLabel: 'MobileNet AI',
              },
              lang,
              idx
            )
          )
        );
        if (cands.length > 0) return candidateToPrediction(cands[0], cands, 'On-Device MobileNet');
      }
    }
  } catch {
    // fall through
  }
  return null;
}

export async function analyzeFoodPhoto(
  imageUri: string,
  options?: {
    base64?: string | null;
    fileName?: string | null;
    lang?: AppLanguage;
    useLightVlm?: boolean;
    onProgress?: (stage: 'detecting' | 'nutrition') => void;
    onVlmDownloadProgress?: (pct: number) => void;
  }
): Promise<FoodPhotoAnalysisResult> {
  const base64 = options?.base64;
  const lang = options?.lang ?? 'el';
  const onProgress = options?.onProgress;

  // 1. Optional BYO OpenRouter / Ollama VLM
  const vlmCfg = await getSavedOpenVlmConfig();
  if (vlmCfg.endpointOrKey && base64) {
    onProgress?.('detecting');
    const res = await tryOpenVlmFood(base64, vlmCfg);
    if (res) return res;
  }

  // 2. Optional BYO Gemini API key
  const geminiKey = await getSavedGeminiApiKey();
  if (geminiKey && base64) {
    onProgress?.('detecting');
    const res = await tryGeminiFood(base64, geminiKey);
    if (res) return res;
  }

  // 3. Built-in Zero-Key Cloudflare Workers AI Vision!
  if (base64) {
    onProgress?.('detecting');
    const cfRes = await tryCloudflareWorkersAiFood(base64, lang);
    if (cfRes) return cfRes;
  }

  // 4. On-device AI stack: SigLIP 2 Greek VLM -> Google Food V1 -> MobileNet v2
  const onDevice = await runOnDeviceFoodPipeline(
    imageUri,
    base64,
    lang,
    onProgress,
    options?.useLightVlm ?? true,
    options?.onVlmDownloadProgress
  );
  if (onDevice) return onDevice;

  // 5. Filename keyword fallback against 121-dish GREEK_FOOD_DATABASE
  const hint = `${options?.fileName || ''} ${imageUri}`.toLowerCase();
  for (const dish of GREEK_FOOD_DATABASE) {
    if (dish.keywords.some((kw) => hint.includes(kw.toLowerCase()))) {
      return profileToPrediction(dish, 90, 'PantryPal AI');
    }
  }

  return {
    isFood: false,
    detectedLabel: 'unrecognized',
    confidence: 0,
    engineLabel: 'PantryPal Food AI',
    reasonEl:
      'Δεν ήταν δυνατή η ανάλυση της εικόνας. Ελέγξτε τη σύνδεση internet για το AI ή αναζητήστε το φαγητό παραπάνω.',
    reasonEn:
      'Could not analyze this photo. Check your internet connection for the AI model or search the dish above.',
  };
}
