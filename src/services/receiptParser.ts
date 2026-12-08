import { CATEGORY_PRIORS } from '../domain/catalog';
import { BaseUnit, FoodCategory, ParsedReceipt, ParsedReceiptLine, Product } from '../domain/types';
import { GREEK_PRODUCT_NAMES } from '../i18n/localization';
import {
  GREEK_RECEIPT_ABBREVIATIONS,
  repairGreekOcrText,
  resolveDotCutGreekToken,
  stripGreekAccentsUpper,
} from './greekReceiptDictionary';

const ABBREVIATIONS: Record<string, string> = {
  ORG: 'Organic', ORGN: 'Organic', GRK: 'Greek', YGRT: 'Yogurt', YOG: 'Yogurt',
  WHL: 'Whole', MLK: 'Milk', CHKN: 'Chicken', CHK: 'Chicken', BRST: 'Breast',
  BNLS: 'Boneless', BNS: 'Boneless', SLMN: 'Salmon', SPNCH: 'Spinach', BBY: 'Baby',
  BLBRY: 'Blueberries', BLUBRY: 'Blueberries', AVOC: 'Avocados', AVO: 'Avocados',
  BAN: 'Bananas', BNNA: 'Bananas', BRWN: 'Brown', SRDGH: 'Sourdough', BRD: 'Bread',
  EVOO: 'Extra Virgin Olive Oil', OLV: 'Olive', ALMND: 'Almonds', ALMNDS: 'Almonds',
  ESPR: 'Espresso', COFF: 'Coffee', PAST: 'Pasture', LRG: 'Large', LG: 'Large',
  OATMLK: 'Oat Milk', RLD: 'Rolled', JASM: 'Jasmine', PK: 'Pack', CT: 'Count',
  DZ: 'Dozen', STRWBRY: 'Strawberries', TOM: 'Tomatoes', CHZ: 'Cheese',
  BTR: 'Butter', PSTA: 'Pasta', BROC: 'Broccoli', APPL: 'Apples', ORNG: 'Oranges',
  GRN: 'Green',
  ...GREEK_RECEIPT_ABBREVIATIONS,
};

const NON_ITEM_PATTERNS: RegExp[] = [
  /^\s*$/,
  /^\s*(?:sub-?total|μερικ[οό]\s*σ[υύ]νολο|καθαρ[ηή]\s*αξ[ιί]α|μικτ[ηή]\s*αξ[ιί]α)/i,
  /sales\s*tax|φ\.?π\.?α\.?/i,
  /^\s*tax\b/i,
  /^\s*(?:(?:grand\s*)?total\b|(?:τελικ[οό]\s*)?σ[υύ]νολο|πληρωτ[εέ]ο)/i,
  /balance\s*due/i,
  /visa|mastercard|amex|discover|debit|credit|apple\s*pay|contactless|eftpos|\bpos\b|gift\s*card|giftcard|change\s*due|tender|approved|auth\s*code|chip\s*read|κ[αά]ρτα|μετρητ[αά]|ρ[εέ]στα|πληρωμ[ηή]|τρ[αά]πεζα/i,
  /thank\s*you|receipt|store\s*#|cashier|register|member|loyalty|savings|rewards|you\s*saved|items\s*sold|ευχαριστο[υύ]με|απ[οό]δειξη|ν[οό]μιμη\s*απ|απ\.\s*λιαν|λιανικ[ηή]ς|ταμε[ιί]ο|χειριστ[ηή]ς|πωληθ[εέ]ντα|παρ[οό]χος|α\.?φ\.?μ\.?|δ\.?ο\.?υ\.?|γ\.?ε\.?μη\.?|αρ\.\s*παραστ|π[οό]ντοι|ab\s*plus|mas\s*card|^\s*super\s*$|super\s*markets?|ελληνικ[εέ]ς|υπεραγορ[εέ]ς|περιφερειακ[ηή]|ευκαρπ|eykapn|τηλ\s*:|tha\s*:|:\s*\d{7,}|ημερ\s*:|ωρα\s*:|σειρα\s*:|α\/α\b|uid\s*:|m\.?a\.?r\.?k\.?\s*:|αδεια\s*υπαηες|epsilondigital|epsilondata/i,
  /(?:^|\s)(?:σακο[υύ]λα|περιβαλ\.?\s*τελ|επαναχρ)/i,
  /^[-=*_.#\s]{3,}$/,
  /^\d{3}[-.)\s]\d{3}[-.\s]\d{4}/,
  /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/,
  /^\d{1,2}:\d{2}\s*(am|pm)?$/i,
  /^#\d+$/,
];

const DISCOUNT_RE = /(?:^|\s)(?:εκπτ[ωώ]σ|προσφορ|κουπ[οό]ν|επιστροφ|ekitazh|ekiitazh|ekntqeh|ekptoeh)/i;
const ONLY_PCT_RE = /^\s*\d{1,2}(?:\s*[.,]\s*\d{0,2})?\s*%\s*$/;
const TRAILING_VAT_NUM_RE = /\s+(?:6|13|24)(?:\s*[.,]\s*\d{1,2})?\s*%?\s*$/;
const TRAILING_PCT_RE = /\s+\d{1,2}(?:\s*[.,]\s*\d{1,2})?\s*%\s*$/;
const BARCODE_LINE_RE = /^\s*(\d{7,14})\s*$/;
const STANDALONE_PRICE_RE = /^\s*(-)?[€$]?\s*(\d{1,3}[.,]\d{2})\s*(?:€|\$|ευρ[ωώ]|eur|[A-ZΑ-Ω*])?\s*$/i;
const LINE_PRICE_RE = /(?:^|\s)(-)?[€$]?\s*(\d{1,3}[.,]\d{2})\s*(?:€|\$|ευρ[ωώ]|eur|[A-ZΑ-Ω*])?\s*$/i;
const WEIGHT_LINE_RE = /^\s*(?:(\d+(?:[.,]\d+)?)\s*(?:kg|κιλ\.?|κγ|g|γρ\.?|lb|lbs|oz|τεμ\.?|τμχ\.?)?\s*[xX×Χ@*]\s*[€$]?\s*\d{1,3}[.,]\d{2})/i;
const HAS_LETTER_RE = /[a-zA-ZΑ-Ωα-ωάέήίόύώϊϋΐΰ]/;
const TWO_LETTERS_RE = /[a-zA-ZΑ-Ωα-ωάέήίόύώϊϋΐΰ]{2,}/;

function parseNum(s: string): number {
  return parseFloat(s.replace(',', '.'));
}

function stripTrailingVat(line: string): string {
  let out = line.replace(TRAILING_PCT_RE, '').trim();
  if (/\d{1,3}[.,]\d{2}\s+(?:6|13|24)(?:[.,]\d{0,2})?\s*$/.test(out)) {
    out = out.replace(/\s+(?:6|13|24)(?:[.,]\d{0,2})?\s*$/, '').trim();
  }
  return out.replace(TRAILING_VAT_NUM_RE, (m) => (m.includes('%') ? '' : m)).trim();
}

export function reconstructOcrLines(chunks: string[]): string {
  const lines = repairGreekOcrText(chunks.join('\n'))
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => Boolean(l) && !ONLY_PCT_RE.test(l))
    .map((l) => stripTrailingVat(l))
    .filter(Boolean);

  if (lines.length === 0) return '';
  const result: string[] = [];
  const pendingNameIndices: number[] = [];
  const orphanPrices: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const cur = lines[i];
    const next = lines[i + 1];
    if (BARCODE_LINE_RE.test(cur)) {
      result.push(cur);
      continue;
    }
    if (
      !LINE_PRICE_RE.test(cur) &&
      !STANDALONE_PRICE_RE.test(cur) &&
      !NON_ITEM_PATTERNS.some((re) => re.test(cur)) &&
      TWO_LETTERS_RE.test(cur) &&
      next &&
      WEIGHT_LINE_RE.test(next)
    ) {
      result.push(`${cur} ${next}`);
      i += 1;
      continue;
    }
    if (LINE_PRICE_RE.test(cur) && !STANDALONE_PRICE_RE.test(cur)) {
      result.push(cur);
      continue;
    }
    const nextNextIsPrice = Boolean(lines[i + 2] && STANDALONE_PRICE_RE.test(lines[i + 2]));
    const isColumnarBlock = pendingNameIndices.length > 0 && nextNextIsPrice;
    if (
      !STANDALONE_PRICE_RE.test(cur) &&
      next &&
      STANDALONE_PRICE_RE.test(next) &&
      !isColumnarBlock &&
      !/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/.test(cur)
    ) {
      result.push(`${cur}  ${next.trim()}`);
      i += 1;
      continue;
    }
    if (STANDALONE_PRICE_RE.test(cur)) {
      orphanPrices.push(cur.trim());
      continue;
    }
    const idx = result.length;
    result.push(cur);
    if (
      idx > 0 &&
      !NON_ITEM_PATTERNS.some((re) => re.test(cur)) &&
      !DISCOUNT_RE.test(cur) &&
      TWO_LETTERS_RE.test(cur)
    ) {
      pendingNameIndices.push(idx);
    }
  }

  if (orphanPrices.length > 0 && pendingNameIndices.length > 0) {
    const count = Math.min(pendingNameIndices.length, orphanPrices.length);
    const start = pendingNameIndices.length - count;
    for (let i = 0; i < count; i++) {
      const idx = pendingNameIndices[start + i];
      result[idx] = `${result[idx]}  ${orphanPrices[i]}`;
    }
  }

  return result.join('\n');
}

function normLower(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function bigrams(s: string): Set<string> {
  const clean = normLower(s).replace(/[^a-z0-9α-ω]/g, '');
  const set = new Set<string>();
  for (let i = 0; i < clean.length - 1; i++) set.add(clean.slice(i, i + 2));
  return set;
}

function diceSimilarity(a: string, b: string): number {
  const sa = bigrams(a);
  const sb = bigrams(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let hits = 0;
  for (const g of sa) if (sb.has(g)) hits++;
  return (2 * hits) / (sa.size + sb.size);
}

function tokenSimilarity(a: string, b: string): number {
  const ta = Array.from(
    new Set(
      normLower(a)
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z0-9α-ω]/g, ''))
        .filter((w) => w.length > 1)
    )
  );
  const tb = Array.from(
    new Set(
      normLower(b)
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z0-9α-ω]/g, ''))
        .filter((w) => w.length > 1)
    )
  );
  if (ta.length === 0 || tb.length === 0) return 0;
  let scoreSum = 0;
  const matched = new Set<number>();
  for (const wa of ta) {
    let bestIdx = -1;
    let bestVal = 0;
    for (let j = 0; j < tb.length; j++) {
      if (matched.has(j)) continue;
      const wb = tb[j];
      if (wa === wb) {
        bestIdx = j;
        bestVal = 1;
        break;
      }
      if (wa.length >= 3 && wb.length >= 3 && (wb.startsWith(wa) || wa.startsWith(wb))) {
        if (0.85 > bestVal) {
          bestVal = 0.85;
          bestIdx = j;
        }
      }
    }
    if (bestIdx >= 0) {
      matched.add(bestIdx);
      scoreSum += bestVal;
    }
  }
  const denom = ta.length + tb.length - matched.size;
  return denom > 0 ? scoreSum / denom : 0;
}

function splitDotPunctuation(s: string): string {
  return s
    .replace(/Π\.\s*Ο\.\s*Π\.?/gi, 'ΠΟΠ')
    .replace(/Γ\.\s*Ο\.\s*Χ\.?/gi, 'ΓΟΧ')
    .replace(/Χ\.\s*Ζ\.?/gi, 'ΧΖ')
    .replace(/Α\.\s*Ε\.\s*Ε\.?/gi, 'ΑΕΕ')
    .replace(/([A-Za-zΑ-Ωα-ωάέήίόύώϊϋΐΰ]{2,})\.(?=[A-Za-zΑ-Ωα-ωάέήίόύώϊϋΐΰ0-9])/g, '$1. ')
    .replace(/([A-Za-zΑ-Ωα-ωάέήίόύώϊϋΐΰ]{2,})\/(?=[A-Za-zΑ-Ωα-ωάέήίόύώϊϋΐΰ]{2,})/g, '$1 ');
}

function buildCatalogGreekVocab(catalog?: Product[]): { word: string; upper: string }[] {
  if (!catalog || catalog.length === 0) return [];
  const seen = new Set<string>();
  const out: { word: string; upper: string }[] = [];
  for (const prod of catalog) {
    const loc = GREEK_PRODUCT_NAMES[prod.id] as { el?: string; en?: string; brandEl?: string } | undefined;
    const sources = [prod.name, prod.brand, loc?.el, loc?.brandEl].filter(Boolean) as string[];
    for (const src of sources) {
      for (const tok of src.split(/[\s(),/-]+/)) {
        const greek = tok.replace(/[^Α-Ωα-ωάέήίόύώϊϋΐΰ]/g, '');
        if (greek.length < 4) continue;
        const upper = stripGreekAccentsUpper(greek);
        if (!seen.has(upper)) {
          seen.add(upper);
          out.push({ word: greek, upper });
        }
      }
    }
  }
  return out;
}

export function expandReceiptAbbreviations(raw: string, catalog?: Product[]): string {
  const cleaned = splitDotPunctuation(raw)
    .replace(/[*#@_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const extraVocab = buildCatalogGreekVocab(catalog);
  const words = cleaned.split(' ');
  const expanded: string[] = [];

  for (const word of words) {
    const hasDotCut = word.endsWith('.') && HAS_LETTER_RE.test(word);
    if (
      /^\d+(?:[.,]\d+)?(?:%|g|gr|kg|ml|l|lt|oz|lb|lbs|ct|pk|dz|γ|γρ|κ|κιλ|κγ|λ|λτ|λιτ|λιτρ|μλ|τ|τεμ|τμχ|αδα)\.?$/i.test(
        word
      )
    ) {
      expanded.push(word.replace(/\.$/, ''));
      continue;
    }
    if (/^\d+\s*[xX×Χ]\s*\d+(?:[.,]\d+)?[A-Za-zΑ-Ωα-ω]*\.?$/i.test(word)) {
      expanded.push(word.replace(/\.$/, ''));
      continue;
    }
    const upper = stripGreekAccentsUpper(word).replace(/[^A-Z0-9Α-Ω]/g, '');
    if (!upper) continue;
    if (ABBREVIATIONS[upper]) {
      expanded.push(ABBREVIATIONS[upper]);
      continue;
    }
    if (hasDotCut && upper.length >= 3) {
      const resolved = resolveDotCutGreekToken(upper, extraVocab);
      if (resolved) {
        expanded.push(resolved);
        continue;
      }
    }
    const bare = word.replace(/\.$/, '');
    if (bare.length <= 1) expanded.push(bare);
    else expanded.push(bare.charAt(0).toUpperCase() + bare.slice(1).toLowerCase());
  }

  const deduped: string[] = [];
  for (const w of expanded.join(' ').split(/\s+/)) {
    if (!w) continue;
    const prev = deduped[deduped.length - 1];
    if (prev && normLower(prev) === normLower(w)) continue;
    deduped.push(w);
  }
  return deduped.join(' ').trim();
}

function guessCategory(text: string): FoodCategory {
  const n = normLower(text);
  if (/milk|yogurt|cheese|butter|egg|cream|kefir|γαλα|γιαουρτ|φετα|γραβιερ|κασερ|τυρι|αυγ|βουτυρ|ανθοτυρ|μυζηθρ|χαλουμ|μοτσαρελ|κεφαλο/.test(n)) {
    return 'dairy';
  }
  if (/chicken|salmon|beef|turkey|tofu|pork|shrimp|steak|tuna|κοτοπουλ|κιμα|μοσχαρ|χοιριν|σολομ|τσιπουρ|ψαρι|γαλοπουλ|ζαμπον|μπεικον|λουκαν|μπριζολ|τονος|γαριδ|λαβρακ/.test(n)) {
    return 'protein';
  }
  if (/spinach|berry|berries|avocado|banana|apple|kale|tomato|broccoli|lettuce|carrot|onion|pepper|orange|strawberr|σπανακ|ντοματ|αγγουρ|μπαναν|μηλ|πορτοκαλ|αβοκαντ|πατατ|κρεμμυδ|σκορδ|πιπερι|κολοκυθ|μελιτζαν|καροτ|μαρουλ|μπροκολ|κουνουπιδ|μανιταρ|λεμον|φραουλ|αχλαδ|σταφυλ|μυρτιλ/.test(n)) {
    return 'produce';
  }
  if (/oat|rice|pasta|quinoa|flour|cereal|barley|ρυζι|μακαρον|σπαγγετ|πεννες|κριθαρακ|βρωμ|φακ|ρεβυθ|ρεβιθ|φασολ|αλευρ|δημητριακ/.test(n)) {
    return 'grains';
  }
  if (/bread|sourdough|bagel|tortilla|bun|muffin|croissant|ψωμ|παξιμαδ|ντακ|κουλουρ|φρυγανι|κριτσιν|τσουρεκ|πιτα|τορτιγ/.test(n)) {
    return 'bakery';
  }
  if (/coffee|espresso|tea|juice|soda|water|kombucha|oat milk|almond milk|καφε|εσπρεσ|χυμ|ροφημ|νερο|τσαι/.test(n)) {
    return 'beverages';
  }
  if (/frozen|ice cream|κατεψυγμ|παγωτ|αρακας|σπανακοπιτ|τυροπιτ/.test(n)) {
    return 'frozen';
  }
  if (/almond|nut|chip|cracker|bar|chocolate|popcorn|αμυγδαλ|καρυδ|φυστικ|σοκολατ|μπισκοτ|πατατακ|κρακερ/.test(n)) {
    return 'snacks';
  }
  return 'pantry';
}

function extractQuantityAndUnit(
  text: string,
  matchedProduct: Product | null
): { quantity: number; unit: BaseUnit; cleanedText: string } {
  let mult = 1;
  let cleaned = text;

  const weightAtPrice = cleaned.match(
    /(\d+(?:[.,]\d+)?)\s*(lb|lbs|kg|oz|κιλ\.?|κγ|g|γρ\.?)\s*[@xX×Χ*]\s*[€$]?\s*\d+(?:[.,]\d{2})(?:\s*\/?\s*[€$]?\s*\/?\s*(?:kg|κιλ\.?|κγ|lb))?/i
  );
  if (weightAtPrice) {
    const val = parseNum(weightAtPrice[1]);
    const u = normLower(weightAtPrice[2]).replace(/\.$/, '');
    const rest = cleaned.replace(weightAtPrice[0], '').replace(/\s+/g, ' ').trim();
    if (u === 'kg' || u.startsWith('κιλ') || u === 'κγ') return { quantity: Math.round(1000 * val), unit: 'g', cleanedText: rest };
    if (u === 'g' || u === 'γρ') return { quantity: Math.round(val), unit: 'g', cleanedText: rest };
    if (u === 'oz') return { quantity: Math.round(28.35 * val), unit: 'g', cleanedText: rest };
    return { quantity: Math.round(453.59 * val), unit: 'g', cleanedText: rest };
  }

  const countAtPrice = cleaned.match(/\b(\d+)\s*[xX×Χ]\s*[€$]?\s*\d+[.,]\d{2}\b/);
  if (countAtPrice) {
    mult = parseInt(countAtPrice[1], 10) || 1;
    cleaned = cleaned.replace(countAtPrice[0], '').replace(/\s+/g, ' ').trim();
  }

  const leadingMult = cleaned.match(/^\s*(\d+)\s*[xX×Χ@]\s+/);
  if (leadingMult) {
    mult = parseInt(leadingMult[1], 10) || 1;
    cleaned = cleaned.slice(leadingMult[0].length);
  }

  const multiPack = cleaned.match(
    /(?:^|\s)(\d+)\s*[xX×Χ]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|lt|γρ|γ|κιλ|κγ|κ|λιτρ|λιτ|λτ|λ|μλ)\.?(?=\s|$|[.,])/i
  );
  if (multiPack) {
    const count = parseInt(multiPack[1], 10) || 1;
    const per = parseNum(multiPack[2]);
    const u = normLower(multiPack[3]).replace(/\.$/, '');
    const total = count * per * mult;
    const rest = cleaned.replace(multiPack[0], '').replace(/\s+/g, ' ').trim();
    if (u === 'kg' || u === 'κ' || u === 'κιλ' || u === 'κγ') return { quantity: Math.round(1000 * total), unit: 'g', cleanedText: rest };
    if (u === 'g' || u === 'gr' || u === 'γ' || u === 'γρ') return { quantity: Math.round(total), unit: 'g', cleanedText: rest };
    if (u === 'l' || u === 'lt' || u === 'λ' || u === 'λτ' || u.startsWith('λιτ')) return { quantity: Math.round(1000 * total), unit: 'ml', cleanedText: rest };
    return { quantity: Math.round(total), unit: 'ml', cleanedText: rest };
  }

  const adaMatch = cleaned.match(/(?:^|\s)(\d{1,2})\s*αδα(?:\s|$)/i) ?? cleaned.match(/(\d{1,2})ΑΔΑ/i);
  if (adaMatch) {
    return {
      quantity: (parseInt(adaMatch[1], 10) || 6) * mult,
      unit: 'count',
      cleanedText: cleaned.replace(adaMatch[0], ' ').replace(/\s+/g, ' ').trim(),
    };
  }

  const unitRe =
    /(?:^|\s)(\d+(?:[.,]\d+)?)\s*(fl\s*oz|oz|lb|lbs|kg|gr|g|ml|lt|l|ct|pk|dz|dozen|gal|γρ|γ|κιλ|κγ|κ|τεμ|τμχ|τ|λιτρ|λιτ|λτ|λ|μλ)(?=\s|$|[.,])/i;
  const um = cleaned.match(unitRe);
  if (um) {
    const val = parseNum(um[1]) * mult;
    const u = normLower(um[2]).replace(/\s+/g, '');
    const rest = cleaned.replace(unitRe, ' ').replace(/\s+/g, ' ').trim();
    if (u === 'g' || u === 'gr' || u === 'γ' || u === 'γρ') return { quantity: Math.round(val), unit: 'g', cleanedText: rest };
    if (u === 'kg' || u === 'κ' || u === 'κιλ' || u === 'κγ') return { quantity: Math.round(1000 * val), unit: 'g', cleanedText: rest };
    if (u === 'lb' || u === 'lbs') return { quantity: Math.round(453.59 * val), unit: 'g', cleanedText: rest };
    if (u === 'ml' || u === 'μλ') return { quantity: Math.round(val), unit: 'ml', cleanedText: rest };
    if (u === 'l' || u === 'lt' || u === 'λ' || u === 'λτ' || u.startsWith('λιτ')) return { quantity: Math.round(1000 * val), unit: 'ml', cleanedText: rest };
    if (u === 'gal') return { quantity: Math.round(3785 * val), unit: 'ml', cleanedText: rest };
    if (u === 'floz') return { quantity: Math.round(29.57 * val), unit: 'ml', cleanedText: rest };
    if (u === 'oz') {
      return matchedProduct?.defaultUnit === 'ml' || /milk|juice|oil|broth|water|γαλα|ελαιολαδο/i.test(rest)
        ? { quantity: Math.round(29.57 * val), unit: 'ml', cleanedText: rest }
        : { quantity: Math.round(28.35 * val), unit: 'g', cleanedText: rest };
    }
    if (u === 'dz' || u === 'dozen') return { quantity: Math.round(12 * val), unit: 'count', cleanedText: rest };
    if (u === 'ct' || u === 'pk' || u === 'τεμ' || u === 'τμχ' || u === 'τ') return { quantity: Math.round(val), unit: 'count', cleanedText: rest };
  }

  return matchedProduct
    ? {
        quantity: Math.round(matchedProduct.defaultPackageQty * mult * 10) / 10,
        unit: matchedProduct.defaultUnit,
        cleanedText: cleaned.trim(),
      }
    : { quantity: 500 * mult, unit: 'g', cleanedText: cleaned.trim() };
}

function matchProductCatalog(
  name: string,
  catalog: Product[]
): { product: Product | null; score: number } {
  let bestProd: Product | null = null;
  let bestScore = 0;

  for (const prod of catalog) {
    const loc = GREEK_PRODUCT_NAMES[prod.id] as { el?: string; en?: string; brandEl?: string } | undefined;
    const parenParts = prod.name
      .split(/[()]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const candidates = [
      prod.name,
      ...parenParts,
      loc?.el,
      loc?.en,
      loc?.brandEl && loc?.el ? `${loc.brandEl} ${loc.el}` : null,
    ].filter(Boolean) as string[];

    let prodBest = 0;
    for (const cand of candidates) {
      const withBrand = `${cand} ${prod.brand ?? ''}`.trim();
      const score =
        0.55 * tokenSimilarity(name, cand) +
        0.35 * diceSimilarity(name, cand) +
        0.1 * diceSimilarity(name, withBrand);
      if (score > prodBest) prodBest = score;
    }
    if (prodBest > bestScore) {
      bestScore = prodBest;
      bestProd = prod;
    }
  }

  return bestScore >= 0.3 && bestProd
    ? { product: bestProd, score: Math.round(100 * bestScore) / 100 }
    : { product: null, score: 0 };
}

export function parseReceiptText(rawText: string, catalog: Product[]): ParsedReceipt {
  const reconstructed = reconstructOcrLines([rawText]);
  const lines = reconstructed
    .split(/\r?\n/)
    .map((l) => stripTrailingVat(l.trim()))
    .filter((l) => Boolean(l) && !ONLY_PCT_RE.test(l));

  let merchantName = 'Σκλαβενίτης / Greek Supermarket';
  const knownStore = lines
    .slice(0, 6)
    .find((l) =>
      /σκλαβενιτ|βασιλοπουλ|lidl|μασουτ|my\s*market|κρητικος|γαλαξιας|market\s*in|χαλκιαδακ|θανοπουλ/i.test(
        normLower(l)
      )
    );
  if (knownStore) {
    merchantName = knownStore.replace(/[*#=]+/g, '').trim();
  } else {
    for (let i = 0; i < Math.min(4, lines.length); i++) {
      if (
        !/[€$]\d|\d+[.,]\d{2}/.test(lines[i]) &&
        !BARCODE_LINE_RE.test(lines[i]) &&
        lines[i].length >= 3 &&
        !/^\d{1,2}[./-]\d{1,2}/.test(lines[i]) &&
        !/^(?:α\.?φ\.?μ|απ\.?\s*λιαν|υ\/α\s|τηλ\s*:)/i.test(lines[i])
      ) {
        merchantName = lines[i].replace(/[*#=]+/g, '').trim();
        break;
      }
    }
  }

  let purchasedAt = new Date().toISOString();
  const dateMatch = reconstructed.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\b/);
  if (dateMatch) {
    const rawDate = dateMatch[1];
    const parts = rawDate.split(/[./-]/);
    let parsedDate = new Date(rawDate);
    if (parts.length === 3 && parts[0].length <= 2 && parseInt(parts[0], 10) > 12) {
      const [d, m, y] = parts;
      parsedDate = new Date(`${y.length === 2 ? '20' + y : y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
    }
    if (!Number.isNaN(parsedDate.getTime())) purchasedAt = parsedDate.toISOString();
  }

  let subtotal = 0;
  let tax = 0;
  let total = 0;
  let pendingBarcode: string | null = null;
  const parsedLines: ParsedReceiptLine[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const bcMatch = line.match(BARCODE_LINE_RE);
    if (bcMatch) {
      pendingBarcode = bcMatch[1];
      continue;
    }

    const subMatch = line.match(/(?:sub-?total|μερικ[οό]\s*σ[υύ]νολο|καθαρ[ηή]\s*αξ[ιί]α).*?[€$]?\s*(\d+[.,]\d{2})/i);
    if (subMatch) {
      subtotal = parseNum(subMatch[1]);
      pendingBarcode = null;
      continue;
    }

    const taxMatch = line.match(/(?:\btax\b|φ\.?π\.?α\.?).*?[€$]?\s*(\d+[.,]\d{2})/i);
    if (taxMatch) {
      tax = parseNum(taxMatch[1]);
      pendingBarcode = null;
      continue;
    }

    const totMatch = line.match(/^\s*(?:(?:grand\s*)?total|(?:τελικ[οό]\s*)?σ[υύ]νολο|πληρωτ[εέ]ο)(?=\s|$|:).*?[€$]?\s*(\d+[.,]\d{2})/i);
    if (totMatch) {
      total = parseNum(totMatch[1]);
      break;
    }

    if (
      parsedLines.length > 0 &&
      /(?:ν[οό]μιμη\s*απ[οό]δειξη|ευχαριστο[υύ]με|παρ[οό]χος\s*:|πωληθ[εέ]ντα\s*ειδη|αδεια\s*υπαηες)/i.test(line)
    ) {
      break;
    }

    if (i === 0 && line.includes(merchantName)) continue;
    if (NON_ITEM_PATTERNS.some((re) => re.test(line))) {
      pendingBarcode = null;
      continue;
    }

    const priceMatch = line.match(LINE_PRICE_RE);
    if (!priceMatch) continue;
    const isNeg = priceMatch[1] === '-';
    const price = parseNum(priceMatch[2]);

    if (isNeg || DISCOUNT_RE.test(line)) {
      if (parsedLines.length > 0 && price > 0 && price < parsedLines[parsedLines.length - 1].price) {
        const last = parsedLines[parsedLines.length - 1];
        last.price = Math.round(100 * (last.price - price)) / 100;
      }
      pendingBarcode = null;
      continue;
    }

    if (price <= 0 || price > 250) {
      pendingBarcode = null;
      continue;
    }

    let barcode = pendingBarcode;
    pendingBarcode = null;
    const beforePrice = line.slice(0, priceMatch.index);
    const leadingBc = beforePrice.match(/^\s*(\d{8,14})[\s-]+/);
    if (leadingBc && !barcode) barcode = leadingBc[1];

    const namePart = beforePrice
      .replace(/^\s*\d{4,14}[\s-]+/, '')
      .replace(/\s+\d{5,}\s*$/, '')
      .trim();
    if (namePart.length < 2 || !HAS_LETTER_RE.test(namePart)) continue;

    const expanded = expandReceiptAbbreviations(namePart, catalog);
    const directBcMatch = barcode ? catalog.find((p) => p.barcode && p.barcode === barcode) ?? null : null;
    const match1 = directBcMatch ? { product: directBcMatch, score: 1 } : matchProductCatalog(expanded, catalog);
    const { quantity, unit, cleanedText } = extractQuantityAndUnit(expanded, match1.product);
    const match2 = directBcMatch ? { product: directBcMatch, score: 1 } : matchProductCatalog(cleanedText || expanded, catalog);
    const matched = match2.product ?? match1.product;
    const confidence = Math.max(match2.score, match1.score);
    const category = matched?.category ?? guessCategory(cleanedText || expanded);
    const prior = CATEGORY_PRIORS[category];

    parsedLines.push({
      id: `rline_${i}_${Math.random().toString(36).slice(2, 6)}`,
      rawLine: line,
      barcode,
      normalizedName: matched ? matched.name : cleanedText || expanded,
      matchedProductId: matched?.id ?? null,
      matchedProductName: matched?.name ?? null,
      matchConfidence: confidence,
      quantity,
      unit,
      price,
      category,
      storageLocation: matched?.storageLocation ?? prior.defaultStorage,
      estimatedShelfLifeDays: matched?.defaultShelfLifeDays ?? prior.defaultShelfLifeDays,
      kcalPer100: matched?.kcalPer100 ?? prior.defaultKcalPer100,
      selected: true,
    });
  }

  const linesSum = Math.round(100 * parsedLines.reduce((s, l) => s + l.price, 0)) / 100;
  if (subtotal === 0) subtotal = linesSum;
  if (total === 0) total = Math.round(100 * (subtotal + tax)) / 100;

  return { merchantName, purchasedAt, subtotal, tax, total, lines: parsedLines };
}
