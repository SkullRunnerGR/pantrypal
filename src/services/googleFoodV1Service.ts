import { decodeJpegToRgbaCached, ensureTfjsReady, isReactNativeEnv } from './tfjsRuntime';

export interface GoogleFoodV1Match {
  label: string;
  probability: number;
  confidencePct: number;
}

export interface GoogleFoodV1Result {
  matches: GoogleFoodV1Match[];
  backgroundProb: number;
}

const DEFAULT_MODEL_BASE = 'https://pantrypal-gr.web.app/models/food_v1';

let cachedTf: any = null;
let cachedModel: any = null;
let cachedLabels: string[] | null = null;
let loadPromise: Promise<{ tf: any; model: any; labels: string[] } | null> | null = null;

async function loadFoodV1(): Promise<{ tf: any; model: any; labels: string[] } | null> {
  if (cachedTf && cachedModel && cachedLabels) {
    return { tf: cachedTf, model: cachedModel, labels: cachedLabels };
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const tf = await ensureTfjsReady();
      const base =
        typeof window !== 'undefined' &&
        window.location?.origin?.startsWith('http') &&
        window.location.hostname.includes('pantrypal-gr')
          ? `${window.location.origin}/models/food_v1`
          : DEFAULT_MODEL_BASE;

      const [model, labelsRes] = await Promise.all([
        tf.loadLayersModel(`${base}/model.json`),
        fetch(`${base}/labels.json`),
      ]);
      if (!labelsRes.ok) return null;
      const labels: string[] = await labelsRes.json();
      cachedTf = tf;
      cachedModel = model;
      cachedLabels = labels;
      return { tf, model, labels };
    } catch {
      return null;
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

function cropRgbaToFloat192(
  rgba: Uint8Array,
  srcW: number,
  srcH: number,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): Float32Array {
  const out = new Float32Array(192 * 192 * 3);
  let idx = 0;
  for (let y = 0; y < 192; y++) {
    const py = Math.min(srcH - 1, Math.max(0, Math.floor(sy + (y * sh) / 192)));
    for (let x = 0; x < 192; x++) {
      const px = Math.min(srcW - 1, Math.max(0, Math.floor(sx + (x * sw) / 192)));
      const off = 4 * (py * srcW + px);
      out[idx++] = (rgba[off] - 128) / 128;
      out[idx++] = (rgba[off + 1] - 128) / 128;
      out[idx++] = (rgba[off + 2] - 128) / 128;
    }
  }
  return out;
}

async function prepareCrops(
  uri: string,
  base64?: string | null
): Promise<{ data: Float32Array; weight: number }[] | null> {
  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = (e) => reject(e);
        el.src = base64
          ? base64.startsWith('data:')
            ? base64
            : `data:image/jpeg;base64,${base64}`
          : uri;
      });
      const w = img.naturalWidth || img.width || 192;
      const h = img.naturalHeight || img.height || 192;
      const sq = Math.min(w, h);
      const inner = Math.max(64, Math.floor(0.74 * sq));
      const sx = Math.floor((w - sq) / 2);
      const sy = Math.floor((h - sq) / 2);
      const ix = Math.floor((w - inner) / 2);
      const iy = Math.floor((h - inner) / 2);

      const draw = (x: number, y: number, cw: number, ch: number) => {
        const canvas = document.createElement('canvas');
        canvas.width = 192;
        canvas.height = 192;
        const ctx = canvas.getContext('2d');
        if (!ctx) return new Float32Array(192 * 192 * 3);
        ctx.drawImage(img, x, y, cw, ch, 0, 0, 192, 192);
        const px = ctx.getImageData(0, 0, 192, 192).data;
        const arr = new Float32Array(192 * 192 * 3);
        let p = 0;
        for (let i = 0; i < px.length; i += 4) {
          arr[p++] = (px[i] - 128) / 128;
          arr[p++] = (px[i + 1] - 128) / 128;
          arr[p++] = (px[i + 2] - 128) / 128;
        }
        return arr;
      };

      return [
        { data: draw(ix, iy, inner, inner), weight: 0.4 },
        { data: draw(sx, sy, sq, sq), weight: 0.38 },
        { data: draw(0, 0, w, h), weight: 0.22 },
      ];
    } catch {
      return null;
    }
  }

  const decoded = await decodeJpegToRgbaCached(uri, base64);
  if (!decoded) return null;
  const { width, height, data } = decoded;
  const sq = Math.min(width, height);
  const inner = Math.max(64, Math.floor(0.74 * sq));
  const sx = Math.floor((width - sq) / 2);
  const sy = Math.floor((height - sq) / 2);
  const ix = Math.floor((width - inner) / 2);
  const iy = Math.floor((height - inner) / 2);

  if (isReactNativeEnv()) {
    return [
      { data: cropRgbaToFloat192(data, width, height, ix, iy, inner, inner), weight: 0.52 },
      { data: cropRgbaToFloat192(data, width, height, sx, sy, sq, sq), weight: 0.48 },
    ];
  }
  return [
    { data: cropRgbaToFloat192(data, width, height, ix, iy, inner, inner), weight: 0.4 },
    { data: cropRgbaToFloat192(data, width, height, sx, sy, sq, sq), weight: 0.38 },
    { data: cropRgbaToFloat192(data, width, height, 0, 0, width, height), weight: 0.22 },
  ];
}

export async function classifyWithGoogleFoodV1(
  uri: string,
  base64?: string | null,
  topK = 5
): Promise<GoogleFoodV1Result | null> {
  const loaded = await loadFoodV1();
  if (!loaded) return null;
  const { tf, model, labels } = loaded;
  const crops = await prepareCrops(uri, base64);
  if (!crops || crops.length === 0) return null;

  const numClasses = labels.length;
  const stride = 192 * 192 * 3;
  const batch = new Float32Array(crops.length * stride);
  for (let i = 0; i < crops.length; i++) batch.set(crops[i].data, i * stride);

  let inputTensor: any = null;
  let predTensor: any = null;
  const accum = new Float32Array(numClasses);
  let totalWeight = 0;

  try {
    inputTensor = tf.tensor4d(batch, [crops.length, 192, 192, 3]);
    predTensor = model.predict(inputTensor);
    const probs: Float32Array = await predTensor.data();
    for (let i = 0; i < crops.length; i++) {
      const w = crops[i].weight;
      const offset = i * numClasses;
      for (let c = 0; c < numClasses; c++) accum[c] += (probs[offset + c] ?? 0) * w;
      totalWeight += w;
    }
  } finally {
    if (inputTensor) inputTensor.dispose();
    if (predTensor) predTensor.dispose();
  }

  if (totalWeight <= 0) return null;
  for (let c = 0; c < numClasses; c++) accum[c] /= totalWeight;

  const backgroundProb = accum[0] ?? 0;
  const matches: GoogleFoodV1Match[] = [];
  for (let c = 1; c < numClasses; c++) {
    const label = (labels[c] || '').trim();
    if (!label || label === '__background__' || label.startsWith('/g/') || label.startsWith('/m/')) {
      continue;
    }
    const prob = accum[c];
    if (prob >= 0.003) {
      matches.push({
        label,
        probability: prob,
        confidencePct: Math.min(99, Math.max(1, Math.round(100 * prob))),
      });
    }
  }

  matches.sort((a, b) => b.probability - a.probability);
  return { matches: matches.slice(0, topK), backgroundProb };
}
