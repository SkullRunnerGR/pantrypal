import { Platform } from 'react-native';
import { AppLanguage, BaseUnit, FoodCategory, ParsedReceipt, ParsedReceiptLine, Product, StorageLocation } from '../domain/types';
import { parseReceiptText, reconstructOcrLines } from '../ml/receiptParser';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';

export interface SampleReceiptPreset {
  id: string;
  label: string;
  merchant: string;
  rawText: string;
}

export type OcrEngineType =
  | 'cloudflare_workers_ai'
  | 'apple_vision'
  | 'google_mlkit'
  | 'tesseract_web'
  | 'google_cloud_vision'
  | 'custom_endpoint';

export interface ReceiptOcrResult {
  rawText: string;
  parsed: ParsedReceipt;
  engine: OcrEngineType;
  engineLabel: string;
}

export const SAMPLE_RECEIPTS: SampleReceiptPreset[] = [
  {
    id: 'sklavenitis',
    label: 'Σκλαβενίτης Weekly Run',
    merchant: 'ΣΚΛΑΒΕΝΙΤΗΣ Α.Ε.Ε.',
    rawText: [
      'ΣΚΛΑΒΕΝΙΤΗΣ Α.Ε.Ε.',
      '08/12/2026 11:40',
      'FAGE GRK YGRT 2% 1000G          3.65',
      'ORG WHL MLK 1000ML              1.65',
      'PAST LRG EGGS 1DZ               3.90',
      'ORG BBY SPNCH 300G              2.10',
      'BNLS CHKN BRST 600G             5.40',
      'HASS AVOC 2CT                   3.20',
      'TOTAL                          19.90',
    ].join('\n'),
  },
  {
    id: 'trader_joes',
    label: "Trader Joe's Weekly Run",
    merchant: "Trader Joe's #142",
    rawText: [
      "TRADER JOE'S #142",
      '12/08/2026 05:42 PM',
      'ORG WHL MLK 64OZ                5.99',
      'PAST LRG EGGS 1DZ               6.99',
      'ORG BBY SPNCH 10OZ              4.49',
      'FRESH BLBRY 12OZ                4.99',
      'ORG GRK YGRT 32OZ               6.49',
      'BNLS CHKN BRST 2LB              9.99',
      'HASS AVOC 4CT                   5.49',
      'SUBTOTAL                       44.43',
      'TAX                             0.00',
      'TOTAL                          44.43',
    ].join('\n'),
  },
];

function normalizeNativeOcrUri(imageUri: string): string {
  if (Platform.OS === 'android' && imageUri.startsWith('file://')) {
    return decodeURIComponent(imageUri.replace(/^file:\/\//, ''));
  }
  return imageUri;
}

function mapAiCategory(raw: string): FoodCategory {
  const s = String(raw || '').toLowerCase();
  if (s === 'dairy') return 'dairy';
  if (s === 'produce') return 'produce';
  if (s === 'meat_seafood' || s === 'protein') return 'protein';
  if (s === 'bakery') return 'bakery';
  if (s === 'grains_pasta' || s === 'grains') return 'grains';
  if (s === 'beverages') return 'beverages';
  if (s === 'frozen') return 'frozen';
  if (s === 'snacks_sweets' || s === 'snacks') return 'snacks';
  return 'pantry';
}

async function resolveImageBase64(imageUri: string, provided?: string | null): Promise<string | null> {
  if (provided && provided.length > 20) return provided;
  if (Platform.OS === 'web') {
    try {
      const res = await fetch(imageUri);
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
 * Runs receipt OCR & structured grocery extraction:
 * 1. Cloudflare Workers AI Vision (Llama 4 Scout) — reads Greek & English supermarket receipts directly into structured items
 * 2. Native on-device Apple Vision / Google ML Kit (expo-text-extractor) offline fallback
 * 3. Web Tesseract.js offline fallback
 */
export async function extractReceiptFromImage(
  imageUri: string,
  catalog: Product[],
  options?: { base64?: string | null; lang?: AppLanguage }
): Promise<ReceiptOcrResult> {
  const lang: AppLanguage = options?.lang ?? 'el';

  // 1. Cloudflare Workers AI Vision Receipt Parser
  try {
    const base64 = await resolveImageBase64(imageUri, options?.base64);
    if (base64) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 24000);
      const cfRes = await fetch(`${PANTRYPAL_CLOUD_URL}/api/ai/receipt`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg', lang }),
      });
      clearTimeout(timer);

      if (cfRes.ok) {
        const cfJson = await cfRes.json();
        if (cfJson?.ok && Array.isArray(cfJson.items) && cfJson.items.length > 0) {
          const lines: ParsedReceiptLine[] = cfJson.items.map((it: any, idx: number) => {
            const name = String(
              lang === 'el' ? it.nameEl || it.name || it.rawLine : it.nameEn || it.name || it.rawLine
            ).trim();
            const lower = name.toLowerCase();
            const matched = catalog.find(
              (p) =>
                p.name.toLowerCase().includes(lower) ||
                lower.includes(p.name.toLowerCase().split(' ')[0])
            );
            const unit: BaseUnit =
              it.unit === 'ml' || it.unit === 'count' || it.unit === 'g' ? it.unit : 'g';
            const storageLocation: StorageLocation =
              it.storageLocation === 'fridge' ||
              it.storageLocation === 'freezer' ||
              it.storageLocation === 'pantry'
                ? it.storageLocation
                : 'pantry';
            return {
              id: `cf_rcpt_${Date.now()}_${idx}`,
              rawLine: String(it.rawLine || name),
              normalizedName: name,
              matchedProductId: matched?.id ?? null,
              matchedProductName: matched?.name ?? null,
              matchConfidence: matched ? 0.85 : 0.92,
              quantity: Math.max(1, Number(it.quantity) || 500),
              unit,
              price: Math.max(0, Number(it.price) || 0),
              category: mapAiCategory(it.category),
              storageLocation,
              estimatedShelfLifeDays: Math.max(1, Number(it.shelfLifeDays) || 14),
              kcalPer100: Math.max(0, Number(it.kcalPer100) || 120),
              selected: true,
            };
          });
          const subtotal = Math.round(lines.reduce((sum, l) => sum + l.price, 0) * 100) / 100;
          return {
            rawText: String(cfJson.text || lines.map((l) => l.rawLine).join('\n')),
            parsed: {
              merchantName: String(cfJson.merchant || 'Supermarket'),
              purchasedAt: new Date().toISOString(),
              subtotal,
              tax: 0,
              total: subtotal,
              lines,
            },
            engine: 'cloudflare_workers_ai',
            engineLabel: 'Cloudflare Workers AI Vision',
          };
        }
      }
    }
  } catch {
    // Offline or timeout — seamlessly fall back to on-device OCR
  }

  // 2. Native On-Device OCR (Apple Vision on iOS, Google ML Kit on Android)
  if (Platform.OS !== 'web') {
    const textExtractor = await import('expo-text-extractor');
    if (textExtractor.isSupported) {
      const normalizedUri = normalizeNativeOcrUri(imageUri);
      const rawBlocks = await textExtractor.extractTextFromImage(normalizedUri);
      const rawText = reconstructOcrLines(rawBlocks ?? []);
      return {
        rawText,
        parsed: parseReceiptText(rawText, catalog),
        engine: Platform.OS === 'ios' ? 'apple_vision' : 'google_mlkit',
        engineLabel:
          Platform.OS === 'ios'
            ? 'Apple Vision OCR (On-Device)'
            : 'Google ML Kit OCR (On-Device)',
      };
    }
  }

  // 3. Web In-Browser Tesseract.js OCR Fallback
  if (Platform.OS === 'web') {
    const Tesseract = await import('tesseract.js');
    const result = await Tesseract.recognize(imageUri, 'eng');
    const rawText = String(result?.data?.text ?? '').trim();
    return {
      rawText,
      parsed: parseReceiptText(rawText, catalog),
      engine: 'tesseract_web',
      engineLabel: 'Tesseract.js OCR (Offline Web)',
    };
  }

  throw new Error('No OCR engine available on this platform.');
}

export function parseManualReceiptText(rawText: string, catalog: Product[]): ParsedReceipt {
  return parseReceiptText(rawText, catalog);
}

export function getActiveOcrEngineLabel(): string {
  return 'Cloudflare Workers AI Vision (+ Offline OCR Fallback)';
}
