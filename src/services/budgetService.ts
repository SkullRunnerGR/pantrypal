import { InventoryBatch, Product, ReceiptRecord } from '../domain/types';

export interface MerchantSpend {
  merchant: string;
  totalEur: number;
  receiptCount: number;
}

export interface ProductPriceChange {
  productId: string;
  productName: string;
  previousPriceEur: number;
  latestPriceEur: number;
  deltaEur: number;
  deltaPct: number;
}

export interface MonthlyBudgetSummary {
  monthLabel: string;
  totalEur: number;
  receiptCount: number;
  topMerchants: MerchantSpend[];
  priceChanges: ProductPriceChange[];
}

export function computeMonthlyBudgetSummary(params: {
  receipts: ReceiptRecord[];
  batches: InventoryBatch[];
  products: Product[];
  now?: Date;
  locale?: string;
}): MonthlyBudgetSummary {
  const { receipts, batches, products, now = new Date(), locale = 'el-GR' } = params;
  const year = now.getFullYear();
  const month = now.getMonth();

  const monthReceipts = receipts.filter((r) => {
    const d = new Date(r.purchasedAt);
    return !Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });

  const totalEur = Math.round(100 * monthReceipts.reduce((s, r) => s + (Number(r.total) || 0), 0)) / 100;

  const merchantMap = new Map<string, MerchantSpend>();
  for (const r of monthReceipts) {
    const name = (r.merchantName || 'Supermarket').trim();
    const cur = merchantMap.get(name) ?? { merchant: name, totalEur: 0, receiptCount: 0 };
    cur.totalEur = Math.round(100 * (cur.totalEur + (Number(r.total) || 0))) / 100;
    cur.receiptCount += 1;
    merchantMap.set(name, cur);
  }
  const topMerchants = Array.from(merchantMap.values())
    .sort((a, b) => b.totalEur - a.totalEur)
    .slice(0, 4);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const batchesByProduct = new Map<string, InventoryBatch[]>();
  for (const b of batches) {
    if (typeof b.unitCost !== 'number' || !Number.isFinite(b.unitCost) || b.unitCost <= 0) continue;
    const arr = batchesByProduct.get(b.productId) ?? [];
    arr.push(b);
    batchesByProduct.set(b.productId, arr);
  }

  const priceChanges: ProductPriceChange[] = [];
  for (const [productId, list] of batchesByProduct.entries()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort(
      (a, b) => new Date(a.purchasedAt).getTime() - new Date(b.purchasedAt).getTime()
    );
    const prev = sorted[sorted.length - 2];
    const latest = sorted[sorted.length - 1];
    const prevEur = Math.round(100 * prev.unitCost) / 100;
    const latestEur = Math.round(100 * latest.unitCost) / 100;
    const deltaEur = Math.round(100 * (latestEur - prevEur)) / 100;
    if (Math.abs(deltaEur) < 0.03) continue;
    const deltaPct = Math.round((deltaEur / prevEur) * 100);
    priceChanges.push({
      productId,
      productName: productMap.get(productId)?.name ?? productId,
      previousPriceEur: prevEur,
      latestPriceEur: latestEur,
      deltaEur,
      deltaPct,
    });
  }
  priceChanges.sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct));

  return {
    monthLabel: now.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    totalEur,
    receiptCount: monthReceipts.length,
    topMerchants,
    priceChanges: priceChanges.slice(0, 5),
  };
}
