import { AppLanguage, ParsedReceipt, Product } from '../domain/types';
import { formatEur } from '../i18n/localization';
import { PANTRYPAL_CLOUD_URL } from './cloudflareConfig';
import { parseReceiptText } from './receiptParser';

export interface GreekQrReceiptSummary {
  mark?: string;
  afm?: string;
  total?: number;
}

export interface GreekQrReceiptResult {
  status: 'parsed' | 'summary_only' | 'pdf_only' | 'cors_blocked' | 'error';
  sourceUrl: string;
  providerLabel: string;
  rawText: string;
  parsed: ParsedReceipt | null;
  summary?: GreekQrReceiptSummary;
  messageEl: string;
  messageEn: string;
}

const PROVIDERS: { match: RegExp; label: string }[] = [
  { match: /epsilondata\.gr|epsilonnet\.gr|epsilondigital\.gr/i, label: 'Epsilon Digital' },
  { match: /aade\.gr|gsis\.gr|mydatapi/i, label: 'ΑΑΔΕ myDATA' },
  { match: /softone\.gr|einvoicing\.softone/i, label: 'SoftOne e-Invoicing' },
  { match: /impact\.gr|paperless\.gr/i, label: 'Impact Paperless' },
  { match: /entersoft\.gr/i, label: 'Entersoft e-Invoicing' },
  { match: /prosvasis\.gr/i, label: 'Prosvasis' },
  { match: /retaillink\.gr/i, label: 'Retail@Link' },
  { match: /singularlogic\.eu/i, label: 'SingularLogic' },
  { match: /e-?invoicing\.gr|e-?timologio\.gr|timologiera\.gr|invoicemaker\.gr/i, label: 'Greek e-Invoicing' },
  { match: /sklavenitis\.gr|ab\.gr|lidl\.gr|masoutis\.gr|mymarket\.gr|kritikos-sm\.gr/i, label: 'Greek Supermarket' },
];

export function detectGreekReceiptProvider(url: string): string {
  for (const p of PROVIDERS) {
    if (p.match.test(url)) return p.label;
  }
  return 'QR Απόδειξης / Receipt QR';
}

export function isGreekReceiptQrUrl(text: string): boolean {
  const s = text.trim();
  if (!/^https?:\/\//i.test(s)) return false;
  if (/pantrypal-gr\.web\.app|[?&]sync=/i.test(s)) return false;
  return (
    PROVIDERS.some((p) => p.match.test(s)) ||
    /invoice|receipt|mydata|apodeixi|timologio|einvoice|document|mark=/i.test(s)
  );
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&euro;/gi, '€')
    .replace(/&#(\d+);/g, (_m, d) => {
      const n = parseInt(d, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => {
      const n = parseInt(h, 16);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    });
}

function fmtPrice(val: unknown): string | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val.toFixed(2).replace('.', ',');
  if (typeof val === 'string') {
    const clean = val.replace(/[€$\s]/g, '').replace(',', '.');
    const n = parseFloat(clean);
    if (Number.isFinite(n)) return n.toFixed(2).replace('.', ',');
  }
  return null;
}

export function extractTextFromReceiptJson(obj: unknown): string {
  if (!obj || typeof obj !== 'object') return '';
  const lines: string[] = [];
  let merchant = '';
  let dateStr = '';
  let totalStr = '';
  let bestItems: any[] = [];

  const walk = (node: any, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 7) return;
    if (Array.isArray(node)) {
      if (node.length > 0 && typeof node[0] === 'object' && node[0] !== null) {
        const first = node[0];
        const hasDesc = Boolean(
          first.description ?? first.itemDescr ?? first.itemDescription ?? first.name ?? first.productName ?? first.title ?? first.perigrafi ?? first.lineComments
        );
        const hasPrice = Boolean(
          first.total ?? first.grossValue ?? first.totalValue ?? first.netValue ?? first.price ?? first.amount ?? first.unitPrice ?? first.axia
        );
        if (hasDesc && hasPrice && node.length > bestItems.length) bestItems = node;
      }
      for (const item of node) walk(item, depth + 1);
      return;
    }
    if (!merchant) {
      const m = node.issuerName ?? node.merchantName ?? node.companyName ?? node.storeName ?? node.eponimia ?? node.issuer?.name ?? node.issuer?.companyName;
      if (typeof m === 'string' && m.trim().length >= 2) merchant = m.trim();
    }
    if (!dateStr) {
      const d = node.issueDate ?? node.date ?? node.invoiceDate ?? node.createdAt;
      if (typeof d === 'string' && /\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/.test(d)) {
        dateStr = d.trim();
      }
    }
    if (!totalStr) {
      const t = fmtPrice(node.totalGrossValue ?? node.grossTotal ?? node.grandTotal ?? node.totalAmount ?? node.invoiceSummary?.totalGrossValue);
      if (t) totalStr = t;
    }
    for (const k of Object.keys(node)) walk(node[k], depth + 1);
  };

  walk(obj, 0);
  if (merchant) lines.push(merchant);
  if (dateStr) lines.push(dateStr);

  for (const item of bestItems) {
    const desc = String(
      item.description ?? item.itemDescr ?? item.itemDescription ?? item.name ?? item.productName ?? item.title ?? item.perigrafi ?? item.lineComments ?? ''
    ).trim();
    if (!desc) continue;
    const price = fmtPrice(
      item.totalGrossValue ??
        item.grossValue ??
        item.totalValue ??
        item.total ??
        item.amount ??
        (typeof item.netValue === 'number' && typeof item.vatAmount === 'number'
          ? item.netValue + item.vatAmount
          : undefined) ??
        item.netValue ??
        item.price ??
        item.axia
    );
    if (!price) continue;
    const qty = Number(item.quantity ?? item.qty ?? item.posotita ?? 1);
    const qtyPrefix = Number.isFinite(qty) && qty > 1 && Number.isInteger(qty) ? `${qty} x ` : '';
    lines.push(`${qtyPrefix}${desc}  ${price} €`);
  }
  if (totalStr) lines.push(`ΣΥΝΟΛΟ  ${totalStr} €`);
  return lines.join('\n');
}

export function extractTextFromMyDataXml(xml: string): string {
  const lines: string[] = [];
  const getTag = (src: string, names: string) => {
    const m = src.match(new RegExp(`<(?:[a-z0-9_]+:)?(?:${names})\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-z0-9_]+:)?(?:${names})>`, 'i'));
    return m ? decodeHtmlEntities(m[1].replace(/<[^>]+>/g, '').trim()) : '';
  };
  const issuer = getTag(xml, 'issuerName|companyName|RegistrationName|Name');
  const issueDate = getTag(xml, 'issueDate|IssueDate');
  if (issuer) lines.push(issuer);
  if (issueDate) lines.push(issueDate);

  const detailBlocks = xml.match(
    /<(?:[a-z0-9_]+:)?(?:invoiceDetails|InvoiceLine|DetailLine)\b[^>]*>[\s\S]*?<\/(?:[a-z0-9_]+:)?(?:invoiceDetails|InvoiceLine|DetailLine)>/gi
  );
  if (detailBlocks) {
    for (const block of detailBlocks) {
      const desc = getTag(block, 'itemDescr|lineComments|Description|Name|description');
      const net = parseFloat(getTag(block, 'netValue|LineExtensionAmount').replace(',', '.'));
      const vat = parseFloat(getTag(block, 'vatAmount|TaxAmount').replace(',', '.'));
      const gross = parseFloat(getTag(block, 'grossValue|totalValue|PayableAmount').replace(',', '.'));
      const total = Number.isFinite(gross) ? gross : Number.isFinite(net) ? net + (Number.isFinite(vat) ? vat : 0) : NaN;
      if (desc && Number.isFinite(total) && total > 0) {
        const qty = parseFloat(getTag(block, 'quantity|InvoicedQuantity').replace(',', '.'));
        const qtyPrefix = Number.isFinite(qty) && qty > 1 && Number.isInteger(qty) ? `${qty} x ` : '';
        lines.push(`${qtyPrefix}${desc}  ${total.toFixed(2).replace('.', ',')} €`);
      }
    }
  }

  const grand = getTag(xml, 'totalGrossValue|PayableAmount|TaxInclusiveAmount');
  if (grand) {
    const p = fmtPrice(grand);
    if (p) lines.push(`ΣΥΝΟΛΟ  ${p} €`);
  }
  return lines.join('\n');
}

export function extractTextFromReceiptHtml(html: string): string {
  const jsonScripts = html.match(/<script[^>]*(?:id="__NEXT_DATA__"|type="application\/json")[^>]*>([\s\S]*?)<\/script>/gi);
  if (jsonScripts) {
    for (const block of jsonScripts) {
      const inner = block.replace(/^<script[^>]*>|<\/script>$/gi, '').trim();
      try {
        const extracted = extractTextFromReceiptJson(JSON.parse(inner));
        if (extracted.split('\n').length >= 3) return extracted;
      } catch {
        // ignore
      }
    }
  }
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, '\n')
      .replace(/<style[\s\S]*?<\/style>/gi, '\n')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:tr|div|p|li|h[1-6]|section|article|header|footer)>/gi, '\n')
      .replace(/<\/(?:td|th)>/gi, '  ')
      .replace(/<[^>]+>/g, ' ')
  )
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0)
    .join('\n');
}

function extractSummary(text: string, url: string): GreekQrReceiptSummary | undefined {
  const summary: GreekQrReceiptSummary = {};
  try {
    const parsedUrl = new URL(url);
    const mark = parsedUrl.searchParams.get('mark') ?? parsedUrl.searchParams.get('MARK');
    const afm = parsedUrl.searchParams.get('afm') ?? parsedUrl.searchParams.get('vat');
    if (mark) summary.mark = mark;
    if (afm) summary.afm = afm;
  } catch {
    // ignore
  }
  const afmMatch = text.match(/(?:α\.?φ\.?μ\.?|vat)\s*[:.]?\s*(?:EL)?(\d{9})\b/i);
  if (afmMatch && !summary.afm) summary.afm = afmMatch[1];
  const markMatch = text.match(/(?:μ\.?α\.?ρ\.?κ\.?|mark)\s*[:.]?\s*(\d{10,20})/i);
  if (markMatch && !summary.mark) summary.mark = markMatch[1];
  const totalMatch = text.match(/(?:συνολ[οω]|πληρωτ[εέ]ο|total|αξια)\D{0,20}(\d{1,4}[.,]\d{2})\s*€?/i);
  if (totalMatch) {
    const n = parseFloat(totalMatch[1].replace(',', '.'));
    if (Number.isFinite(n) && n > 0) summary.total = n;
  }
  return Object.keys(summary).length > 0 ? summary : undefined;
}

async function fetchPayloadViaCloudflareProxy(
  url: string
): Promise<{ ok: boolean; status: number; contentType: string; body: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/qr-receipt`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok && typeof data?.body !== 'string') return null;
    return {
      ok: Boolean(data.ok),
      status: Number(data.status || 200),
      contentType: String(data.contentType || 'text/html').toLowerCase(),
      body: String(data.body || ''),
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

function processReceiptPayload(
  url: string,
  providerLabel: string,
  contentType: string,
  body: string,
  catalog: Product[],
  lang: AppLanguage
): GreekQrReceiptResult {
  if (contentType.includes('application/pdf')) {
    return {
      status: 'pdf_only',
      sourceUrl: url,
      providerLabel,
      rawText: '',
      parsed: null,
      summary: extractSummary('', url),
      messageEl: `Η απόδειξη (${providerLabel}) είναι PDF — ανοίξτε τον σύνδεσμο ή φωτογραφίστε την απόδειξη.`,
      messageEn: `This receipt (${providerLabel}) is a PDF — open the link or snap a receipt photo.`,
    };
  }
  if (/challenges\.cloudflare\.com\/turnstile|cf-turnstile|g-recaptcha|hcaptcha/i.test(body)) {
    return {
      status: 'summary_only',
      sourceUrl: url,
      providerLabel,
      rawText: '',
      parsed: null,
      summary: extractSummary('', url),
      messageEl: `Το ${providerLabel} απαιτεί έλεγχο ασφαλείας και δεν μπορεί να διαβαστεί αυτόματα. Πατήστε «Άνοιγμα» ή φωτογραφίστε την απόδειξη για AI OCR.`,
      messageEn: `${providerLabel} requires a human verification check. Open the link or snap a photo of the receipt for Cloudflare AI OCR.`,
    };
  }

  let text = '';
  if (contentType.includes('json') || body.trim().startsWith('{') || body.trim().startsWith('[')) {
    try {
      text = extractTextFromReceiptJson(JSON.parse(body));
    } catch {
      text = body;
    }
  } else if (contentType.includes('xml') || /<InvoicesDoc|<Invoice\b|<invoiceDetails/i.test(body)) {
    text = extractTextFromMyDataXml(body);
  } else if (contentType.includes('html') || /<html|<body|<table/i.test(body)) {
    text = extractTextFromReceiptHtml(body);
  } else {
    text = body;
  }

  const parsed = parseReceiptText(text, catalog);
  if (parsed.lines.length > 0) {
    return {
      status: 'parsed',
      sourceUrl: url,
      providerLabel,
      rawText: text,
      parsed,
      messageEl: `${providerLabel}: βρέθηκαν ${parsed.lines.length} προϊόντα`,
      messageEn: `${providerLabel}: found ${parsed.lines.length} items`,
    };
  }

  const summary = extractSummary(text, url);
  const totalTxt = summary?.total ? ` (${formatEur(summary.total, lang)})` : '';
  return {
    status: 'summary_only',
    sourceUrl: url,
    providerLabel,
    rawText: text,
    parsed: null,
    summary,
    messageEl: `Το QR (${providerLabel})${totalTxt} δεν περιέχει αναλυτική λίστα προϊόντων. Φωτογραφίστε την απόδειξη ή ανοίξτε τον σύνδεσμο.`,
    messageEn: `This QR (${providerLabel})${totalTxt} has no itemized list. Snap a receipt photo or open the link.`,
  };
}

export async function fetchAndParseGreekQrReceipt(
  input: string,
  catalog: Product[],
  lang: AppLanguage = 'el'
): Promise<GreekQrReceiptResult> {
  const trimmed = input.trim();
  const providerLabel = detectGreekReceiptProvider(trimmed);

  if (!/^https?:\/\//i.test(trimmed)) {
    let text = trimmed;
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        text = extractTextFromReceiptJson(JSON.parse(trimmed));
      } catch {
        // ignore
      }
    } else if (trimmed.startsWith('<')) {
      text = extractTextFromMyDataXml(trimmed);
    }
    const parsed = parseReceiptText(text, catalog);
    return parsed.lines.length > 0
      ? {
          status: 'parsed',
          sourceUrl: '',
          providerLabel,
          rawText: text,
          parsed,
          messageEl: `Αναγνωρίστηκαν ${parsed.lines.length} προϊόντα από QR`,
          messageEn: `Extracted ${parsed.lines.length} items from QR`,
        }
      : {
          status: 'error',
          sourceUrl: '',
          providerLabel,
          rawText: trimmed,
          parsed: null,
          messageEl: 'Το QR code δεν περιέχει αναγνώσιμη απόδειξη.',
          messageEn: 'This QR code does not contain a readable receipt.',
        };
  }

  // Try direct fetch first (fast on native); if CORS/network fails (e.g. on web), use Cloudflare Edge QR Proxy!
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(trimmed, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/json,application/xml,text/xml;q=0.9,*/*;q=0.8',
      },
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        status: 'error',
        sourceUrl: trimmed,
        providerLabel,
        rawText: '',
        parsed: null,
        summary: extractSummary('', trimmed),
        messageEl: `Ο πάροχος (${providerLabel}) επέστρεψε σφάλμα ${res.status}.`,
        messageEn: `Provider (${providerLabel}) returned status ${res.status}.`,
      };
    }
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const body = await res.text();
    return processReceiptPayload(trimmed, providerLabel, ct, body, catalog, lang);
  } catch {
    clearTimeout(timer);
    // Fallback to Cloudflare Edge CORS-safe proxy!
    const proxied = await fetchPayloadViaCloudflareProxy(trimmed);
    if (proxied && proxied.ok && proxied.body) {
      return processReceiptPayload(
        trimmed,
        `${providerLabel} (Cloudflare)`,
        proxied.contentType,
        proxied.body,
        catalog,
        lang
      );
    }

    const isWeb = typeof document !== 'undefined';
    return {
      status: isWeb ? 'cors_blocked' : 'error',
      sourceUrl: trimmed,
      providerLabel,
      rawText: '',
      parsed: null,
      summary: extractSummary('', trimmed),
      messageEl: isWeb
        ? `Ο browser μπλόκαρε το ${providerLabel} (CORS). Ανοίξτε τον σύνδεσμο ή σκανάρετε από την εφαρμογή Android.`
        : `Δεν ήταν δυνατή η φόρτωση από ${providerLabel}. Ελέγξτε το internet ή φωτογραφίστε την απόδειξη.`,
      messageEn: isWeb
        ? `Browser blocked ${providerLabel} (CORS). Open the link to copy items, or scan from the Android app.`
        : `Could not fetch from ${providerLabel}. Check internet or snap a receipt photo.`,
    };
  }
}
