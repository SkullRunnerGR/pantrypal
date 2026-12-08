let tfjsPromise: Promise<any> | null = null;
let lastTfjsError: string | null = null;

export function getLastTfjsError(): string | null {
  return lastTfjsError;
}

export function isWebBrowserEnv(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export function isReactNativeEnv(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    (navigator as any)?.product === 'ReactNative' &&
    typeof document === 'undefined'
  );
}

const B64_TABLE = (() => {
  const table = new Uint8Array(128);
  table.fill(255);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for (let i = 0; i < 64; i++) table[chars.charCodeAt(i)] = i;
  table['-'.charCodeAt(0)] = 62;
  table['_'.charCodeAt(0)] = 63;
  return table;
})();

export function base64ToUint8Array(input: string): Uint8Array {
  const clean = input.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  const NodeBuffer = (globalThis as any).Buffer;
  if (NodeBuffer !== undefined) {
    const buf = NodeBuffer.from(clean, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  let len = clean.length;
  while (len > 0 && clean.charCodeAt(len - 1) === 61) len--;
  const byteLen = Math.floor((3 * len) / 4);
  const out = new Uint8Array(byteLen);
  let p = 0;
  let acc = 0;
  let bits = 0;
  for (let i = 0; i < len; i++) {
    const code = clean.charCodeAt(i);
    if (code >= 128) continue;
    const val = B64_TABLE[code];
    if (val !== 255) {
      acc = (acc << 6) | val;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        if (p < byteLen) out[p++] = (acc >>> bits) & 255;
      }
    }
  }
  return p === byteLen ? out : out.subarray(0, p);
}

export function utf8Encode(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    try {
      return new TextEncoder().encode(str);
    } catch {
      // fallback
    }
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let cp = str.charCodeAt(i);
    if (cp < 128) bytes.push(cp);
    else if (cp < 2048) bytes.push(192 | (cp >> 6), 128 | (63 & cp));
    else if (cp >= 55296 && cp <= 56319 && i + 1 < str.length) {
      cp = 65536 + ((cp - 55296) << 10) + (str.charCodeAt(++i) - 56320);
      bytes.push(
        240 | (cp >> 18),
        128 | ((cp >> 12) & 63),
        128 | ((cp >> 6) & 63),
        128 | (63 & cp)
      );
    } else {
      bytes.push(224 | (cp >> 12), 128 | ((cp >> 6) & 63), 128 | (63 & cp));
    }
  }
  return new Uint8Array(bytes);
}

export function utf8Decode(bytes: Uint8Array, encoding = 'utf-8'): string {
  if (typeof TextDecoder !== 'undefined') {
    try {
      return new TextDecoder(encoding).decode(bytes);
    } catch {
      // fallback
    }
  }
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 128) out += String.fromCharCode(b1);
    else if (b1 < 224 && i < bytes.length) {
      const b2 = bytes[i++];
      out += String.fromCharCode(((31 & b1) << 6) | (63 & b2));
    } else if (b1 < 240 && i + 1 < bytes.length) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      out += String.fromCharCode(((15 & b1) << 12) | ((63 & b2) << 6) | (63 & b3));
    } else if (i + 2 < bytes.length) {
      const cp =
        (((7 & b1) << 18) |
          ((63 & bytes[i++]) << 12) |
          ((63 & bytes[i++]) << 6) |
          (63 & bytes[i++])) -
        65536;
      out += String.fromCharCode(55296 + (cp >> 10), 56320 + (1023 & cp));
    }
  }
  return out;
}

function xhrBinaryFetch(url: string, init?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(init?.method || 'GET', url, true);
    xhr.responseType = 'arraybuffer';
    if (init?.headers) {
      const hdrs = init.headers;
      if (typeof hdrs.forEach === 'function') {
        hdrs.forEach((v: string, k: string) => xhr.setRequestHeader(k, v));
      } else if (Array.isArray(hdrs)) {
        for (const [k, v] of hdrs) xhr.setRequestHeader(k, v);
      } else {
        for (const k of Object.keys(hdrs)) xhr.setRequestHeader(k, hdrs[k]);
      }
    }
    xhr.onload = () => {
      const status = xhr.status === 0 && url.startsWith('file://') ? 200 : xhr.status;
      const buf: ArrayBuffer =
        xhr.response instanceof ArrayBuffer ? xhr.response : new ArrayBuffer(0);
      resolve({
        ok: status >= 200 && status < 300,
        status,
        statusText: xhr.statusText || '',
        url,
        headers: { get: (k: string) => xhr.getResponseHeader(k) },
        arrayBuffer: async () => buf,
        text: async () => utf8Decode(new Uint8Array(buf)),
        json: async () => JSON.parse(utf8Decode(new Uint8Array(buf))),
      });
    };
    xhr.onerror = () => reject(new Error(`Network error fetching ${url}`));
    xhr.ontimeout = () => reject(new Error(`Timeout fetching ${url}`));
    xhr.timeout = 25000;
    xhr.send(init?.body ?? null);
  });
}

function rnAwareFetch(url: string, init?: any, opts?: any): Promise<any> {
  if (
    Boolean(
      opts?.isBinary ||
        /\.bin(\?|$)/i.test(url) ||
        /group\d+-shard/i.test(url) ||
        url.startsWith('file://')
    ) &&
    typeof XMLHttpRequest !== 'undefined' &&
    typeof document === 'undefined'
  ) {
    return xhrBinaryFetch(url, init);
  }
  return fetch(url, init);
}

export async function readLocalImageBytes(
  uri: string,
  base64?: string | null
): Promise<Uint8Array | null> {
  if (base64 && base64.length > 32) {
    try {
      return base64ToUint8Array(base64);
    } catch {
      // fallback to uri
    }
  }
  if (!uri) return null;
  try {
    const res =
      typeof XMLHttpRequest !== 'undefined' && typeof document === 'undefined'
        ? await xhrBinaryFetch(uri)
        : await fetch(uri);
    if (!res.ok) return null;
    const ab = await res.arrayBuffer();
    return new Uint8Array(ab);
  } catch {
    return null;
  }
}

export interface DecodedRgbaImage {
  width: number;
  height: number;
  data: Uint8Array;
}

let cachedImageKey: string | null = null;
let cachedImageData: DecodedRgbaImage | null = null;

export async function decodeJpegToRgbaCached(
  uri: string,
  base64?: string | null
): Promise<DecodedRgbaImage | null> {
  const key = base64
    ? `b64:${base64.length}:${base64.slice(0, 24)}:${base64.slice(-24)}`
    : `uri:${uri}`;
  if (cachedImageKey === key && cachedImageData) return cachedImageData;

  const bytes = await readLocalImageBytes(uri, base64);
  if (!bytes || bytes.length < 4) return null;

  try {
    const jpegMod: any = await import('jpeg-js');
    const decodeFn = jpegMod?.decode || jpegMod?.default?.decode;
    if (typeof decodeFn !== 'function') return null;
    const decoded = decodeFn(bytes, {
      useTArray: true,
      formatAsRGBA: true,
      maxResolutionInMP: 64,
      maxMemoryUsageInMB: 512,
    });
    if (!decoded?.data || !decoded.width || !decoded.height) return null;
    const rgba: DecodedRgbaImage = {
      width: decoded.width,
      height: decoded.height,
      data:
        decoded.data instanceof Uint8Array
          ? decoded.data
          : new Uint8Array(decoded.data.buffer, decoded.data.byteOffset, decoded.data.byteLength),
    };
    cachedImageKey = key;
    cachedImageData = rgba;
    return rgba;
  } catch {
    return null;
  }
}

export function clearDecodedImageCache(): void {
  cachedImageKey = null;
  cachedImageData = null;
}

function registerRnPlatformIfNeeded(tf: any): void {
  const env = tf.env();
  if (!env.platform) {
    env.setPlatform('react-native', {
      fetch: rnAwareFetch,
      now: () =>
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : Date.now(),
      encode: (t: string) => utf8Encode(t),
      decode: (b: Uint8Array, enc?: string) => utf8Decode(b, enc),
      setTimeoutCustom: (fn: () => void, ms: number) => {
        setTimeout(() => fn(), ms);
      },
      isTypedArray: (x: unknown) =>
        x instanceof Float32Array ||
        x instanceof Int32Array ||
        x instanceof Uint8Array ||
        x instanceof Uint8ClampedArray,
    });
  }
}

export async function ensureTfjsReady(): Promise<any> {
  if (tfjsPromise) {
    const tf = await tfjsPromise;
    registerRnPlatformIfNeeded(tf);
    return tf;
  }
  tfjsPromise = (async () => {
    try {
      const tf = await import('@tensorflow/tfjs');
      registerRnPlatformIfNeeded(tf);
      await tf.ready();
      if (!tf.getBackend()) {
        await tf.setBackend('cpu');
        await tf.ready();
      }
      lastTfjsError = null;
      return tf;
    } catch (err: any) {
      lastTfjsError = err?.message ? String(err.message) : 'TFJS init error';
      tfjsPromise = null;
      throw err;
    }
  })();
  return tfjsPromise;
}
