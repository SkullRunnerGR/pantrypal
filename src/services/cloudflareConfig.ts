export const PANTRYPAL_CLOUD_URL =
  process.env.EXPO_PUBLIC_PANTRYPAL_CLOUD_URL ||
  'https://pantrypal-cloud.philipververis.workers.dev';

export const PANTRYPAL_DEFAULT_SYNC_ENDPOINT = `${PANTRYPAL_CLOUD_URL}/sync`;

export interface CloudflareEdgeHealth {
  ok: boolean;
  region?: string;
  aiModel?: string;
  latencyMs: number;
}

export async function checkCloudflareEdgeHealth(): Promise<CloudflareEdgeHealth> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${PANTRYPAL_CLOUD_URL}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, latencyMs: Date.now() - start };
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      region: data?.region,
      aiModel: data?.aiModel,
      latencyMs: Date.now() - start,
    };
  } catch {
    clearTimeout(timer);
    return { ok: false, latencyMs: Date.now() - start };
  }
}
