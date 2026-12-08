import { Platform } from 'react-native';
import { CATEGORY_PRIORS } from '../domain/catalog';
import { BaseUnit, FoodCategory, ParsedReceipt, ParsedReceiptLine, Product } from '../domain/types';
import { lookupBarcode } from './barcodeService';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';
import { getSavedGeminiApiKey, getSavedOpenVlmConfig } from './foodPhotoAiService';
import { parseReceiptText, reconstructOcrLines } from './receiptParser';

export interface ReceiptOcrResult {
  rawText: string;
  parsed: ParsedReceipt;
  engine: 'vlm_receipt_ocr' | 'cloudflare_vision' | 'native_mlkit' | 'tesseract_web';
  engineLabel: string;
}

export const SAMPLE_RECEIPTS = [
  {
    id: 'sklavenitis',
    label: 'Σκλαβενίτης (POS)',
    merchant: 'ΣΚΛΑΒΕΝΙΤΗΣ Α.Ε.Ε.',
    rawText: [
      'ΣΚΛΑΒΕΝΙΤΗΣ Α.Ε.Ε.',
      'Α.Φ.Μ. 094019245',
      '23/11/2026 17:42',
      '045218 ΟΛΥΜΠ. ΓΑΛ. ΦΡ. 1Λ        1,65 Α',
      'ΦΑΓΕ ΤΟΤ. ΓΙΑΟΥΡΤ. ΣΤΡ. 2% 1Κ    3,65 Α',
      'ΔΩΔΩΝ. ΦΕΤΑ Π.Ο.Π. 400ΓΡ         4,80 Α',
      'ΧΡΥΣ. ΑΥΓ. ΕΛΕΥΘ. 6ΑΔΑ           2,90 Α',
      'ΠΙΝΔ. ΚΟΤΟΠ.ΦΙΛ.ΣΤΗΘ.',
      '0,650 ΚΙΛ Χ 8,90 €/ΚΙΛ           5,79 Α',
      'ΝΤΟΜ. ΕΓΧΩΡ. 1Κ                  1,95 Α',
      'ΦΡ. ΣΠΑΝΑΚ. 300Γ                 1,85 Α',
      'ΜΕΡΙΚΟ ΣΥΝΟΛΟ                   22,59 €',
      'ΦΠΑ 13%                          2,60 €',
      'ΣΥΝΟΛΟ                          22,59 €',
    ].join('\n'),
  },
  {
    id: 'ab_vassilopoulos',
    label: 'ΑΒ Βασιλόπουλος (POS)',
    merchant: 'ΑΒ ΒΑΣΙΛΟΠΟΥΛΟΣ',
    rawText: [
      'ΑΒ ΒΑΣΙΛΟΠΟΥΛΟΣ',
      '23/11/2026 11:15',
      'ΑΛΤ. ΕΞ. ΠΑΡΘ. ΕΛΑΙΟΛ. 1Λ       11,90 Α',
      'ΑΤΤΙΚ. ΜΕΛ. ΘΥΜΑΡ. 450Γ          7,40 Α',
      'ΓΡΑΒ. ΚΡΗΤ. Π.Ο.Π. 350Γ          5,40 Α',
      'ΑΓΡ. ΡΥΖ. ΚΑΡΟΛ. 500Γ            1,75 Α',
      'ΜΕΛΙΣΣ. ΜΑΚΑΡ. ΣΠΑΓΓ. ΝΟ6 500Γ   1,25 Α',
      'ΠΑΞΙΜ. ΚΡΙΘ. ΚΡΗΤ. 400Γ          2,20 Α',
      'ΣΥΝΟΛΟ                          29,90 €',
    ].join('\n'),
  },
];

const VLM_RECEIPT_PROMPT = [
  'Extract ONLY the purchased grocery/food/drink items from this Greek or English supermarket receipt as valid JSON (no markdown).',
  'Rules:',
  '1. STOP at ΣΥΝΟΛΟ / TOTAL. NEVER include anything from the bottom footer (GIFTCARD, ΜΕΤΡΗΤΑ, ΡΕΣΤΑ, ΠΩΛΗΘΕΝΤΑ ΕΙΔΗ, ΗΜΕΡ, ΩΡΑ, ΣΕΙΡΑ, ΠΑΡΟΧΟΣ, UID, MARK, ΑΔΕΙΑ, URL, ΕΥΧΑΡΙΣΤΟΥΜΕ).',
  '2. Skip shopping bags (ΣΑΚΟΥΛΑ / ΠΕΡΙΒΑΛΛΟΝΤΙΚΟ ΤΕΛΟΣ).',
  '3. If an item is followed by a discount line (ΕΚΠΤΩΣΗ -0,40), subtract the discount from that item price and do NOT list the discount as a separate item. Every item price must be positive.',
  '4. NEVER mistake VAT percentages (13,00%, 24,00%, 6,00%) for prices.',
  '5. Clean up & expand dot-cut Greek/English receipt abbreviations into natural, correctly spelled Greek/English names.',
  '6. Estimate pack quantity and unit (g, ml, or count) from the receipt text.',
  'Return ONLY JSON:',
  '{"merchantName":"ΣΚΛΑΒΕΝΙΤΗΣ Α.Ε.Ε.","date":"2026-11-23","total":35.48,"items":[{"name":"Clean product name","price":1.24,"quantity":1000,"unit":"ml","category":"dairy"}]}',
  'Allowed categories: produce, dairy, protein, grains, bakery, beverages, frozen, snacks, pantry.',
].join('\n');

const ALLOWED_CATS = new Set<FoodCategory>([
  'produce', 'dairy', 'protein', 'grains', 'bakery', 'beverages', 'frozen', 'snacks', 'pantry',
]);
const ALLOWED_UNITS = new Set<BaseUnit>(['g', 'ml', 'count']);

function parseStructuredAiReceipt(
  jsonTextOrObj: string | Record<string, any>,
  catalog: Product[]
): { parsed: ParsedReceipt; displayText: string } | null {
  try {
    let data: any;
    if (typeof jsonTextOrObj === 'string') {
      const m = jsonTextOrObj.match(/\{[\s\S]*\}/);
      if (!m) return null;
      data = JSON.parse(m[0]);
    } else {
      data = jsonTextOrObj;
    }
    if (!Array.isArray(data?.items) || data.items.length === 0) return null;

    const merchantName =
      typeof data.merchantName === 'string' && data.merchantName.trim().length >= 2
        ? data.merchantName.trim()
        : 'Σκλαβενίτης / Greek Supermarket';
    let purchasedAt = new Date().toISOString();
    if (typeof data.date === 'string' && data.date.trim()) {
      const d = new Date(data.date.trim());
      if (!Number.isNaN(d.getTime())) purchasedAt = d.toISOString();
    }

    const lines: ParsedReceiptLine[] = data.items
      .map((item: any, idx: number): ParsedReceiptLine | null => {
        const name = String(item?.name ?? '').trim();
        if (name.length < 2) return null;
        if (/σακο[υύ]λα|gift\s*card|μετρητ|ρ[εέ]στα|παρ[οό]χος|απ[οό]δειξη|ευχαριστ/i.test(name)) {
          return null;
        }
        const price = Number(item?.price);
        if (!Number.isFinite(price) || price <= 0 || price > 250) return null;
        const cleanPrice = Math.round(100 * price) / 100;
        const heuristic = parseReceiptText(`${name}  ${cleanPrice.toFixed(2).replace('.', ',')} €`, catalog).lines[0];
        const rawUnit = String(item?.unit ?? '').toLowerCase() as BaseUnit;
        const unit: BaseUnit = ALLOWED_UNITS.has(rawUnit) ? rawUnit : heuristic?.unit ?? 'g';
        const rawQty = Number(item?.quantity);
        const quantity =
          Number.isFinite(rawQty) && rawQty > 0
            ? Math.round(10 * rawQty) / 10
            : heuristic?.quantity ?? (unit === 'count' ? 1 : 500);
        const rawCat = String(item?.category ?? '').toLowerCase() as FoodCategory;
        const category: FoodCategory = ALLOWED_CATS.has(rawCat) ? rawCat : heuristic?.category ?? 'pantry';
        const prior = CATEGORY_PRIORS[category];

        return {
          id: `rline_ai_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          rawLine: `${name}  ${cleanPrice.toFixed(2).replace('.', ',')} €`,
          normalizedName: name,
          matchedProductId: heuristic?.matchedProductId ?? null,
          matchedProductName: heuristic?.matchedProductName ?? null,
          matchConfidence: heuristic?.matchConfidence ?? 0.92,
          quantity,
          unit,
          price: cleanPrice,
          category,
          storageLocation: heuristic?.storageLocation ?? prior.defaultStorage,
          estimatedShelfLifeDays: heuristic?.estimatedShelfLifeDays ?? prior.defaultShelfLifeDays,
          kcalPer100: heuristic?.kcalPer100 ?? prior.defaultKcalPer100,
          selected: true,
        };
      })
      .filter((x: ParsedReceiptLine | null): x is ParsedReceiptLine => Boolean(x));

    if (lines.length === 0) return null;
    const subtotal = Math.round(100 * lines.reduce((s, l) => s + l.price, 0)) / 100;
    const rawTotal = Number(data.total);
    const total = Number.isFinite(rawTotal) && rawTotal > 0 ? Math.round(100 * rawTotal) / 100 : subtotal;
    const displayText = [
      merchantName,
      ...lines.map((l) => `${l.normalizedName}  ${l.price.toFixed(2).replace('.', ',')} €`),
      `ΣΥΝΟΛΟ  ${total.toFixed(2).replace('.', ',')} €`,
    ].join('\n');

    return {
      parsed: { merchantName, purchasedAt, subtotal, tax: 0, total, lines },
      displayText,
    };
  } catch {
    return null;
  }
}

async function tryVisionAiReceiptOcr(
  base64: string,
  catalog: Product[],
  lang: 'el' | 'en' = 'el'
): Promise<{
  text: string;
  parsed?: ParsedReceipt;
  engine: 'vlm_receipt_ocr' | 'cloudflare_vision';
  label: string;
} | null> {
  const cleanB64 = base64.replace(/^data:image\/[\w+.-]+;base64,/, '');

  // 1. Optional BYO OpenRouter / Ollama VLM
  const vlmCfg = await getSavedOpenVlmConfig();
  if (vlmCfg.endpointOrKey) {
    const keyOrUrl = vlmCfg.endpointOrKey.trim();
    const isUrl = /^https?:\/\//i.test(keyOrUrl);
    const endpoint = isUrl
      ? keyOrUrl.endsWith('/chat/completions')
        ? keyOrUrl
        : `${keyOrUrl.replace(/\/+$/, '')}/chat/completions`
      : 'https://openrouter.ai/api/v1/chat/completions';
    const model = isUrl ? vlmCfg.model || 'qwen2.5vl:7b' : vlmCfg.model || 'qwen/qwen-2.5-vl-7b-instruct';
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
                { type: 'text', text: VLM_RECEIPT_PROMPT },
                { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${cleanB64}` } },
              ],
            },
          ],
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const content = String(data?.choices?.[0]?.message?.content ?? '').trim();
        const structured = parseStructuredAiReceipt(content, catalog);
        if (structured) {
          return {
            text: structured.displayText,
            parsed: structured.parsed,
            engine: 'vlm_receipt_ocr',
            label: 'Vision AI Greek OCR',
          };
        }
        if (content.length >= 10) {
          return { text: content, engine: 'vlm_receipt_ocr', label: 'Vision AI Greek OCR' };
        }
      }
    } catch {
      clearTimeout(timer);
    }
  }

  // 2. Optional BYO Gemini API key
  const geminiKey = await getSavedGeminiApiKey();
  if (geminiKey) {
    for (const model of [
      'gemini-3-flash-preview',
      'gemini-flash-latest',
      'gemini-flash-lite-latest',
      'gemini-3.1-flash-lite-preview',
    ]) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 28000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    { text: VLM_RECEIPT_PROMPT },
                    { inlineData: { mimeType: 'image/jpeg', data: cleanB64 } },
                  ],
                },
              ],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
            }),
          }
        );
        clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        const content = String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
        const structured = parseStructuredAiReceipt(content, catalog);
        if (structured) {
          return {
            text: structured.displayText,
            parsed: structured.parsed,
            engine: 'vlm_receipt_ocr',
            label: 'Gemini Greek OCR',
          };
        }
        if (content.length >= 10) {
          return { text: content, engine: 'vlm_receipt_ocr', label: 'Gemini Greek OCR' };
        }
      } catch {
        clearTimeout(timer);
      }
    }
  }

  // 3. Built-in Zero-Key Cloudflare Workers AI Vision Receipt OCR!
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 24000);
  try {
    const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/ai/receipt`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: cleanB64, lang }),
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data?.ok) {
        const structured = parseStructuredAiReceipt(data, catalog);
        if (structured) {
          return {
            text: structured.displayText,
            parsed: structured.parsed,
            engine: 'cloudflare_vision',
            label: 'Cloudflare Workers AI Vision',
          };
        }
      }
    }
  } catch {
    clearTimeout(timer);
  }

  return null;
}

async function preprocessReceiptImageWeb(uri: string): Promise<string> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return uri;
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (!w || !h) return resolve(uri);
          const scale = w < 1200 ? Math.min(2, 1400 / w) : w > 2200 ? 1800 / w : 1;
          const nw = Math.round(w * scale);
          const nh = Math.round(h * scale);
          const canvas = document.createElement('canvas');
          canvas.width = nw;
          canvas.height = nh;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(uri);
          ctx.drawImage(img, 0, 0, nw, nh);
          const imgData = ctx.getImageData(0, 0, nw, nh);
          const px = imgData.data;
          for (let i = 0; i < px.length; i += 4) {
            const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
            const contrast = Math.min(255, Math.max(0, 1.45 * (lum - 128) + 135));
            px[i] = contrast;
            px[i + 1] = contrast;
            px[i + 2] = contrast;
          }
          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(uri);
        }
      };
      img.onerror = () => resolve(uri);
      img.src = uri;
    } catch {
      resolve(uri);
    }
  });
}

export async function enrichParsedReceiptWithBarcodes(
  parsed: ParsedReceipt,
  catalog: Product[]
): Promise<ParsedReceipt> {
  const codes = Array.from(
    new Set(
      parsed.lines
        .filter((l) => !l.matchedProductId && l.barcode && /^\d{8}$|^\d{12,13}$/.test(l.barcode))
        .map((l) => l.barcode as string)
    )
  );
  if (codes.length === 0) return parsed;

  const found = new Map<string, Product>();
  for (let i = 0; i < codes.length; i += 4) {
    const chunk = codes.slice(i, i + 4);
    const results = await Promise.all(
      chunk.map(async (bc) => {
        try {
          const res = await lookupBarcode(bc, catalog);
          return res.found && res.product ? { bc, product: res.product } : null;
        } catch {
          return null;
        }
      })
    );
    for (const r of results) {
      if (r) found.set(r.bc, r.product);
    }
  }

  if (found.size === 0) return parsed;
  return {
    ...parsed,
    lines: parsed.lines.map((l) => {
      if (!l.barcode || l.matchedProductId) return l;
      const prod = found.get(l.barcode);
      if (!prod) return l;
      return {
        ...l,
        normalizedName:
          prod.brand && !prod.name.toLowerCase().includes(prod.brand.toLowerCase())
            ? `${prod.brand} ${prod.name}`
            : prod.name,
        matchedProductId: prod.id,
        matchedProductName: prod.name,
        matchConfidence: 0.98,
        quantity: prod.defaultPackageQty || l.quantity,
        unit: prod.defaultUnit || l.unit,
        category: prod.category,
        storageLocation: prod.storageLocation,
        estimatedShelfLifeDays: prod.defaultShelfLifeDays,
        kcalPer100: prod.kcalPer100,
      };
    }),
  };
}

export async function extractReceiptFromImage(
  imageUri: string,
  catalog: Product[],
  options?: { base64?: string | null; lang?: 'el' | 'en' }
): Promise<ReceiptOcrResult> {
  // 1. Vision AI (BYO OpenVLM / BYO Gemini / Zero-Key Cloudflare Workers AI Vision)
  if (options?.base64) {
    const aiRes = await tryVisionAiReceiptOcr(options.base64, catalog, options.lang ?? 'el');
    if (aiRes) {
      const parsed = aiRes.parsed
        ? aiRes.parsed
        : await enrichParsedReceiptWithBarcodes(parseReceiptText(aiRes.text, catalog), catalog);
      return {
        rawText: aiRes.text,
        parsed,
        engine: aiRes.engine,
        engineLabel: aiRes.label,
      };
    }
  }

  // 2. Native on-device ML Kit / Apple Vision OCR
  if (Platform.OS !== 'web') {
    try {
      const extractor = await import('expo-text-extractor');
      if (extractor.isSupported) {
        const cleanPath = imageUri.startsWith('file://')
          ? decodeURIComponent(imageUri.replace(/^file:\/\//, ''))
          : imageUri;
        const blocks = await extractor.extractTextFromImage(cleanPath);
        if (Array.isArray(blocks) && blocks.length > 0) {
          const rawText = reconstructOcrLines(blocks);
          const parsed = await enrichParsedReceiptWithBarcodes(parseReceiptText(rawText, catalog), catalog);
          return {
            rawText,
            parsed,
            engine: 'native_mlkit',
            engineLabel: Platform.OS === 'ios' ? 'Apple Vision OCR' : 'Google ML Kit OCR',
          };
        }
      }
    } catch {
      // fall through
    }
    throw new Error('Could not read text from image. Try a sharper receipt photo or paste text.');
  }

  // 3. Web fallback: Tesseract.js (EL+EN) with high-contrast preprocessing
  const Tesseract = await import('tesseract.js');
  const processed = await preprocessReceiptImageWeb(imageUri);
  let res: any;
  try {
    res = await Tesseract.recognize(processed, 'ell+eng');
  } catch {
    res = await Tesseract.recognize(processed, 'eng');
  }
  const rawText = (res?.data?.text ?? '').trim();
  if (!rawText) {
    throw new Error('Could not read text from image. Try a sharper receipt photo or paste text.');
  }
  const parsed = await enrichParsedReceiptWithBarcodes(parseReceiptText(rawText, catalog), catalog);
  return {
    rawText,
    parsed,
    engine: 'tesseract_web',
    engineLabel: 'Tesseract.js (EL+EN Web OCR)',
  };
}

export function parseManualReceiptText(rawText: string, catalog: Product[]): ParsedReceipt {
  return parseReceiptText(rawText, catalog);
}

export async function parseAndEnrichManualReceiptText(
  rawText: string,
  catalog: Product[]
): Promise<ParsedReceipt> {
  return enrichParsedReceiptWithBarcodes(parseReceiptText(rawText, catalog), catalog);
}

export function getActiveOcrEngineLabel(): string {
  return Platform.OS === 'web'
    ? 'Cloudflare Workers AI Vision + Tesseract.js'
    : 'Cloudflare Workers AI Vision + ML Kit';
}
