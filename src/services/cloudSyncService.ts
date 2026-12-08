import AsyncStorage from '@react-native-async-storage/async-storage';
import { CloudSyncConfig, PersistedPantryState } from '../domain/types';
import { PANTRYPAL_DEFAULT_SYNC_ENDPOINT } from './cloudflareConfig';

const SYNC_CONFIG_KEY = 'pantrypulse_cloud_sync_v1';
export const PANTRYPAL_WEB_URL = 'https://pantrypal-gr.web.app';

export interface CloudSyncSnapshot {
  version: number;
  syncCode: string;
  deviceId: string;
  pushedAt: string;
  revision?: number;
  lastClearedAt: string | null;
  deletedIds: string[];
  state: PersistedPantryState;
  backend?: string;
}

export function generateSyncCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function extractSyncCodeFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const qMatch = trimmed.match(/[?&]sync=([A-Za-z0-9-]+)/i);
  if (qMatch?.[1]) return qMatch[1];
  const pMatch = trimmed.match(/\/sync\/([A-Za-z0-9-]+)/i);
  return pMatch?.[1] ?? trimmed;
}

export function normalizeSyncCode(input: string): string {
  const raw = extractSyncCodeFromInput(input)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!raw) return '';
  if (raw.startsWith('PP') && raw.length === 10) {
    const rest = raw.slice(2);
    return `PP-${rest.slice(0, 4)}-${rest.slice(4, 8)}`;
  }
  return raw;
}

export function buildSyncShareUrl(syncCode: string): string {
  const norm = normalizeSyncCode(syncCode);
  return `${PANTRYPAL_WEB_URL}/?sync=${encodeURIComponent(norm)}`;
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
    // ignore corrupted storage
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

function mergeByUpdatedAt<T extends { id: string; updatedAt: string }>(
  local: T[],
  remote: T[],
  deleted: Set<string>,
  clearedAt: string | null
): T[] {
  const map = new Map<string, T>();
  for (const item of [...local, ...remote]) {
    if (deleted.has(item.id)) continue;
    if (clearedAt && item.updatedAt < clearedAt) continue;
    const prev = map.get(item.id);
    if (!prev || item.updatedAt >= prev.updatedAt) {
      map.set(item.id, item);
    }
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

  const deletedSet = new Set([...localDeletedIds, ...remoteDeletedIds]);

  let profile =
    remote.profile.updatedAt > local.profile.updatedAt ? remote.profile : local.profile;
  if (!profile.name.trim() && (local.profile.name.trim() || remote.profile.name.trim())) {
    profile = {
      ...profile,
      name: local.profile.name.trim() || remote.profile.name.trim(),
    };
  }

  const products = mergeByUpdatedAt(local.products, remote.products, deletedSet, mergedClearedAt);
  const batches = mergeByUpdatedAt(local.batches, remote.batches, deletedSet, mergedClearedAt).sort(
    (a, b) => a.expiresAt.localeCompare(b.expiresAt)
  );
  const meals = mergeByUpdatedAt(local.meals, remote.meals, deletedSet, mergedClearedAt).sort(
    (a, b) => b.loggedAt.localeCompare(a.loggedAt)
  );

  const eventMap = new Map<string, PersistedPantryState['events'][number]>();
  for (const ev of [...local.events, ...remote.events]) {
    if (deletedSet.has(ev.id) || (ev.mealLogId && deletedSet.has(ev.mealLogId))) continue;
    if (mergedClearedAt && ev.occurredAt < mergedClearedAt) continue;
    eventMap.set(ev.id, ev);
  }
  const events = Array.from(eventMap.values()).sort((a, b) =>
    b.occurredAt.localeCompare(a.occurredAt)
  );

  const receiptMap = new Map<string, PersistedPantryState['receipts'][number]>();
  for (const rc of [...local.receipts, ...remote.receipts]) {
    if (deletedSet.has(rc.id)) continue;
    if (mergedClearedAt && rc.purchasedAt < mergedClearedAt) continue;
    receiptMap.set(rc.id, rc);
  }
  const receipts = Array.from(receiptMap.values()).sort((a, b) =>
    b.purchasedAt.localeCompare(a.purchasedAt)
  );

  const manualMap = new Map<string, PersistedPantryState['manualShoppingItems'][number]>();
  for (const item of [...local.manualShoppingItems, ...remote.manualShoppingItems]) {
    if (deletedSet.has(item.id)) continue;
    manualMap.set(item.id, item);
  }

  return {
    mergedState: {
      profile,
      products,
      batches,
      events,
      meals,
      receipts,
      manualShoppingItems: Array.from(manualMap.values()),
      checkedShoppingMap: { ...local.checkedShoppingMap, ...remote.checkedShoppingMap },
    },
    mergedClearedAt,
    mergedDeletedIds: Array.from(deletedSet).slice(-300),
  };
}

function resolveSyncEndpointUrl(config: CloudSyncConfig, syncCode: string): string {
  const custom = (config.customEndpointUrl || '').trim().replace(/\/+$/, '');
  if (custom) {
    if (custom.includes('firebaseio.com') || custom.includes('firebasedatabase.app')) {
      return `${custom}/pantrypulse/${encodeURIComponent(syncCode)}.json`;
    }
    return `${custom}/${encodeURIComponent(syncCode)}`;
  }
  return `${PANTRYPAL_DEFAULT_SYNC_ENDPOINT}/${encodeURIComponent(syncCode)}`;
}

/**
 * Pushes the household snapshot to PantryPal's private Cloudflare Worker + D1 vault
 * (or a user-supplied custom REST / Firebase RTDB endpoint).
 */
export async function pushCloudSnapshot(
  config: CloudSyncConfig,
  state: PersistedPantryState
): Promise<string> {
  const code = normalizeSyncCode(config.syncCode);
  if (!code) throw new Error('Sync code is required.');

  const pushedAt = new Date().toISOString();
  const payload: CloudSyncSnapshot = {
    version: 2,
    syncCode: code,
    deviceId: config.deviceId,
    pushedAt,
    lastClearedAt: config.lastClearedAt,
    deletedIds: config.deletedIds,
    state,
  };

  const url = resolveSyncEndpointUrl(config, code);
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Id': config.deviceId,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Cloudflare D1 sync push failed (HTTP ${res.status})`);
  }

  try {
    const body = await res.json();
    if (body?.pushedAt) return String(body.pushedAt);
  } catch {
    // non-JSON custom endpoint
  }
  return pushedAt;
}

/**
 * Pulls the latest merged household snapshot from Cloudflare Worker + D1.
 */
export async function pullCloudSnapshot(
  config: CloudSyncConfig
): Promise<CloudSyncSnapshot | null> {
  const code = normalizeSyncCode(config.syncCode);
  if (!code) return null;

  const url = resolveSyncEndpointUrl(config, code);
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (res.status === 404 || !res.ok) return null;

  const parsed = await res.json().catch(() => null);
  if (parsed && parsed.version === 2 && parsed.state) {
    return parsed as CloudSyncSnapshot;
  }
  return null;
}
