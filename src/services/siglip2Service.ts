export interface Siglip2Match {
  dishId: string;
  probability: number;
  cosine: number;
  confidencePct: number;
}

export interface Siglip2Result {
  matches: Siglip2Match[];
  topNonFood: { id: string; label: string; probability: number; cosine: number } | null;
  isLikelyNonFood: boolean;
}

const SIGLIP2_MODEL = 'onnx-community/siglip2-base-patch16-224-ONNX';
const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const DEFAULT_EMBEDDINGS_URL = 'https://pantrypal-gr.web.app/models/siglip2_greek_embeddings.json';

interface Siglip2Bundle {
  processor: any;
  visionModel: any;
  RawImage: any;
  entries: { id: string; isFood: boolean; label?: string; vec: Float32Array }[];
  logitScale: number;
  logitBias: number;
}

let cachedBundle: Siglip2Bundle | null = null;
let loadingBundle: Promise<Siglip2Bundle | null> | null = null;

export function isSiglip2Supported(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

async function fetchEmbeddings(): Promise<any | null> {
  const urls: string[] = [];
  if (typeof window !== 'undefined' && window.location?.origin?.startsWith('http')) {
    urls.push(`${window.location.origin}/models/siglip2_greek_embeddings.json`);
  }
  if (!urls.includes(DEFAULT_EMBEDDINGS_URL)) urls.push(DEFAULT_EMBEDDINGS_URL);
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      // try next
    }
  }
  return null;
}

function decodeInt8Vector(b64: string, scale: number): Float32Array {
  let bytes: Uint8Array;
  const NodeBuffer = (globalThis as any).Buffer;
  if (NodeBuffer !== undefined) {
    const buf = NodeBuffer.from(b64, 'base64');
    bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  } else {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  }
  const int8 = new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const floats = new Float32Array(int8.length);
  for (let i = 0; i < int8.length; i++) floats[i] = int8[i] * scale;
  return floats;
}

async function loadSiglip2(
  onDownloadProgress?: (pct: number) => void
): Promise<Siglip2Bundle | null> {
  if (!isSiglip2Supported()) return null;
  if (cachedBundle) return cachedBundle;
  if (loadingBundle) return loadingBundle;

  loadingBundle = (async () => {
    try {
      const dynImport = new Function('url', 'return import(url)') as (u: string) => Promise<any>;
      const mod = await dynImport(TRANSFORMERS_CDN);
      const { AutoProcessor, SiglipVisionModel, RawImage, env } = mod;
      if (env) {
        env.allowLocalModels = false;
        env.useBrowserCache = true;
      }

      let hasWebGpuF16 = false;
      try {
        const nav: any = typeof navigator !== 'undefined' ? navigator : null;
        if (nav?.gpu) {
          const adapter = await nav.gpu.requestAdapter();
          hasWebGpuF16 = Boolean(adapter && adapter.features?.has?.('shader-f16'));
        }
      } catch {
        hasWebGpuF16 = false;
      }

      const progressCb = (ev: any) => {
        if (
          typeof ev?.file === 'string' &&
          ev.file.endsWith('.onnx') &&
          typeof ev?.progress === 'number' &&
          Number.isFinite(ev.progress)
        ) {
          onDownloadProgress?.(Math.min(99, Math.max(1, Math.round(ev.progress))));
        }
      };

      const loadVision = async () => {
        if (hasWebGpuF16) {
          try {
            return await SiglipVisionModel.from_pretrained(SIGLIP2_MODEL, {
              dtype: 'q4f16',
              device: 'webgpu',
              progress_callback: progressCb,
            });
          } catch {
            // fallback to wasm
          }
        }
        return SiglipVisionModel.from_pretrained(SIGLIP2_MODEL, {
          dtype: 'q4',
          device: 'wasm',
          progress_callback: progressCb,
        });
      };

      const [embData, processor, visionModel] = await Promise.all([
        fetchEmbeddings(),
        AutoProcessor.from_pretrained(SIGLIP2_MODEL),
        loadVision(),
      ]);

      if (!embData?.entries?.length) return null;
      const entries = embData.entries.map((entry: any) => ({
        id: entry.id,
        isFood: Boolean(entry.isFood),
        label: entry.label,
        vec: decodeInt8Vector(entry.b64, entry.scale),
      }));

      cachedBundle = {
        processor,
        visionModel,
        RawImage,
        entries,
        logitScale: embData.logitScale || 112.67,
        logitBias: embData.logitBias || -16.77,
      };
      onDownloadProgress?.(100);
      return cachedBundle;
    } catch {
      return null;
    } finally {
      loadingBundle = null;
    }
  })();

  return loadingBundle;
}

export async function classifyWithSiglip2LightVlm(
  uri: string,
  base64?: string | null,
  options?: { topK?: number; onDownloadProgress?: (pct: number) => void }
): Promise<Siglip2Result | null> {
  if (!isSiglip2Supported()) return null;
  const bundle = await loadSiglip2(options?.onDownloadProgress);
  if (!bundle) return null;

  try {
    const src = base64
      ? base64.startsWith('data:')
        ? base64
        : `data:image/jpeg;base64,${base64}`
      : uri;
    const rawImage = await bundle.RawImage.fromURL(src);
    const inputs = await bundle.processor(rawImage);
    const out = await bundle.visionModel(inputs);
    const embeds = out.pooler_output?.data ?? out.image_embeds?.data;
    if (!embeds || embeds.length === 0) return null;

    let normSq = 0;
    for (let i = 0; i < embeds.length; i++) normSq += embeds[i] * embeds[i];
    const norm = Math.sqrt(normSq) || 1;
    const unit = new Float32Array(embeds.length);
    for (let i = 0; i < embeds.length; i++) unit[i] = embeds[i] / norm;

    const foodMatches: Siglip2Match[] = [];
    let topNonFood: { id: string; label: string; probability: number; cosine: number } | null = null;

    for (const entry of bundle.entries) {
      let dot = 0;
      const n = Math.min(unit.length, entry.vec.length);
      for (let i = 0; i < n; i++) dot += unit[i] * entry.vec[i];
      const logit = bundle.logitScale * dot + bundle.logitBias;
      const prob = 1 / (1 + Math.exp(-logit));
      if (entry.isFood) {
        foodMatches.push({
          dishId: entry.id,
          probability: prob,
          cosine: dot,
          confidencePct: Math.min(99, Math.max(1, Math.round(100 * prob))),
        });
      } else if (!topNonFood || prob > topNonFood.probability) {
        topNonFood = {
          id: entry.id,
          label: entry.label || 'non-food',
          probability: prob,
          cosine: dot,
        };
      }
    }

    foodMatches.sort((a, b) => b.cosine - a.cosine);
    const top6 = foodMatches.slice(0, 6);
    if (top6.length > 0) {
      const temp = 55;
      const maxLogit = top6[0].cosine * temp;
      const exps = top6.map((m) => Math.exp(m.cosine * temp - maxLogit));
      const sumExp = exps.reduce((s, v) => s + v, 0) || 1;
      for (let i = 0; i < top6.length; i++) {
        const sm = exps[i] / sumExp;
        const gate = Math.min(1, Math.max(0, (top6[i].cosine - 0.088) / 0.042));
        const blended = Math.max(top6[i].probability, sm * gate * 0.94);
        top6[i].confidencePct = Math.min(98, Math.max(1, Math.round(100 * blended)));
      }
    }

    const bestFood = foodMatches[0];
    const isLikelyNonFood = Boolean(
      topNonFood && bestFood && topNonFood.cosine > bestFood.cosine + 0.008 && topNonFood.probability >= 0.04
    );

    return {
      matches: foodMatches.slice(0, options?.topK ?? 5),
      topNonFood,
      isLikelyNonFood,
    };
  } catch {
    return null;
  }
}
