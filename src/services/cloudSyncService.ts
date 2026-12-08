import AsyncStorage from '@react-native-async-storage/async-storage';
import { CloudSyncConfig, PersistedPantryState } from '../domain/types';
import { PANTRYPAL_DEFAULT_SYNC_ENDPOINT } from './cloudflareConfig';

const SYNC_CONFIG_KEY = 'pantrypulse_cloud_sync_v1';
export const PANTRYPAL_WEB_URL = 'https://pantrypal-gr.web.app';

export interface CloudSnapshotEnvelope {
  version: 2;
  syncCode: string;
  deviceId: string;
  pushedAt: string;
  lastClearedAt: string | null;
  deletedIds: string[];
  state: PersistedPantryState;
}

export function generateSyncCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function extractSyncCodeFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const qMatch = trimmed.match(/[?&]sync=([A-Za-z0-9-]+)/i);
  if (qMatch?.[1]) return qMatch[1];
  const pMatch = trimmed.match(/\/sync\/([A-Za-z0-9-]+)/i);
  return pMatch?.[1] ? pMatch[1] : trimmed;
}

export function normalizeSyncCode(input: string): string {
  const clean = extractSyncCodeFromInput(input)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!clean) return '';
  if (clean.startsWith('PP') && clean.length === 10) {
    const body = clean.slice(2);
    return `PP-${body.slice(0, 4)}-${body.slice(4, 8)}`;
  }
  return clean;
}

export function buildSyncShareUrl(syncCode: string): string {
  const code = normalizeSyncCode(syncCode);
  return `${PANTRYPAL_WEB_URL}/?sync=${encodeURIComponent(code)}`;
}

export async function saveCloudSyncConfig(config: CloudSyncConfig): Promise<void> {
  await AsyncStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
}

export async function loadCloudSyncConfig(): Promise<CloudSyncConfig> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.deviceId) {
        return {
          enabled: Boolean(parsed.enabled),
          syncCode: parsed.syncCode || '',
          customEndpointUrl: parsed.customEndpointUrl || '',
          deviceId: parsed.deviceId,
          lastSyncedAt: parsed.lastSyncedAt ?? null,
          lastClearedAt: parsed.lastClearedAt ?? null,
          deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
          lastRevision: typeof parsed.lastRevision === 'number' ? parsed.lastRevision : undefined,
        };
      }
    }
  } catch {
    // fallback
  }
  const fresh: CloudSyncConfig = {
    enabled: false,
    syncCode: '',
    customEndpointUrl: '',
    deviceId: `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    lastSyncedAt: null,
    lastClearedAt: null,
    deletedIds: [],
  };
  await saveCloudSyncConfig(fresh);
  return fresh;
}

function mergeVersionedList<T extends { id: string; updatedAt: string }>(
  local: T[],
  remote: T[],
  deletedIds: Set<string>,
  clearedAt: string | null
): T[] {
  const map = new Map<string, T>();
  for (const item of [...local, ...remote]) {
    if (deletedIds.has(item.id)) continue;
    if (clearedAt && item.updatedAt < clearedAt) continue;
    const prev = map.get(item.id);
    if (!prev || item.updatedAt >= prev.updatedAt) map.set(item.id, item);
  }
  return Array.from(map.values());
}

export function mergePersistedStates(params: {
  local: PersistedPantryState;
  remote: PersistedPantryState;
  localClearedAt: string | null;
  remoteClearedAt: string | null;
  localDeletedIds: string[];
  remoteDeletedIds: string[];
}): {
  mergedState: PersistedPantryState;
  mergedClearedAt: string | null;
  mergedDeletedIds: string[];
} {
  const {
    local,
    remote,
    localClearedAt,
    remoteClearedAt,
    localDeletedIds,
    remoteDeletedIds,
  } = params;

  const mergedClearedAt =
    localClearedAt && remoteClearedAt
      ? localClearedAt >= remoteClearedAt
        ? localClearedAt
        : remoteClearedAt
      : localClearedAt || remoteClearedAt || null;

  const deletedSet = new Set<string>([...localDeletedIds, ...remoteDeletedIds]);

  let profile = remote.profile.updatedAt > local.profile.updatedAt ? remote.profile : local.profile;
  if (!profile.name.trim() && (local.profile.name.trim() || remote.profile.name.trim())) {
    profile = {
      ...profile,
      name: local.profile.name.trim() || remote.profile.name.trim(),
    };
  }

  const products = mergeVersionedList(local.products, remote.products, deletedSet, mergedClearedAt);
  const batches = mergeVersionedList(local.batches, remote.batches, deletedSet, mergedClearedAt).sort(
    (a, b) => a.expiresAt.localeCompare(b.expiresAt)
  );
  const meals = mergeVersionedList(local.meals, remote.meals, deletedSet, mergedClearedAt).sort(
    (a, b) => b.loggedAt.localeCompare(a.loggedAt)
  );

  const eventsMap = new Map<string, PersistedPantryState['events'][number]>();
  for (const ev of [...local.events, ...remote.events]) {
    if (deletedSet.has(ev.id)) continue;
    if (ev.mealLogId && deletedSet.has(ev.mealLogId)) continue;
    if (mergedClearedAt && ev.occurredAt < mergedClearedAt) continue;
    eventsMap.set(ev.id, ev);
  }
  const events = Array.from(eventsMap.values()).sort((a, b) =>
    b.occurredAt.localeCompare(a.occurredAt)
  );

  const receiptsMap = new Map<string, PersistedPantryState['receipts'][number]>();
  for (const rc of [...local.receipts, ...remote.receipts]) {
    if (deletedSet.has(rc.id)) continue;
    if (mergedClearedAt && rc.purchasedAt < mergedClearedAt) continue;
    receiptsMap.set(rc.id, rc);
  }
  const receipts = Array.from(receiptsMap.values()).sort((a, b) =>
    b.purchasedAt.localeCompare(a.purchasedAt)
  );

  const manualMap = new Map<string, PersistedPantryState['manualShoppingItems'][number]>();
  for (const m of [...local.manualShoppingItems, ...remote.manualShoppingItems]) {
    if (deletedSet.has(m.id)) continue;
    manualMap.set(m.id, m);
  }
  const manualShoppingItems = Array.from(manualMap.values());

  const checkedShoppingMap = {
    ...local.checkedShoppingMap,
    ...remote.checkedShoppingMap,
  };

  return {
    mergedState: {
      profile,
      products,
      batches,
      events,
      meals,
      receipts,
      manualShoppingItems,
      checkedShoppingMap,
    },
    mergedClearedAt,
    mergedDeletedIds: Array.from(deletedSet).slice(-300),
  };
}

function buildSyncTargetUrl(config: CloudSyncConfig, code: string): string {
  const custom = config.customEndpointUrl?.trim();
  if (custom) {
    const base = custom.replace(/\/+$/, '');
    if (base.includes('firebaseio.com') || base.includes('firebasedatabase.app')) {
      return `${base}/pantrypulse/${encodeURIComponent(code)}.json`;
    }
    return `${base}/${encodeURIComponent(code)}`;
  }
  // Default: Private Cloudflare D1 Household Vault!
  return `${PANTRYPAL_DEFAULT_SYNC_ENDPOINT}/${encodeURIComponent(code)}`;
}

export async function pushCloudSnapshot(
  config: CloudSyncConfig,
  state: PersistedPantryState
): Promise<string> {
  const code = normalizeSyncCode(config.syncCode);
  if (!code) throw new Error('Sync code is required.');
  const pushedAt = new Date().toISOString();
  const envelope: CloudSnapshotEnvelope = {
    version: 2,
    syncCode: code,
    deviceId: config.deviceId,
    pushedAt,
    lastClearedAt: config.lastClearedAt,
    deletedIds: config.deletedIds,
    state,
  };

  const url = buildSyncTargetUrl(config, code);
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(envelope),
  });
  if (!res.ok) {
    throw new Error(`Cloud sync push failed (HTTP ${res.status})`);
  }
  return pushedAt;
}

export async function pullCloudSnapshot(
  config: CloudSyncConfig
): Promise<CloudSnapshotEnvelope | null> {
  const code = normalizeSyncCode(config.syncCode);
  if (!code) return null;

  const url = buildSyncTargetUrl(config, code);
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) return null;
  const data = await res.json();
  if (data && data.version === 2 && data.state) return data as CloudSnapshotEnvelope;
  if (data?.snapshot && data.snapshot.version === 2 && data.snapshot.state) {
    return data.snapshot as CloudSnapshotEnvelope;
  }
  return null;
}
