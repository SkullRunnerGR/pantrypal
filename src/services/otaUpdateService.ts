import { Platform } from 'react-native';

export interface OtaInfo {
  supported: boolean;
  channel: string;
  updateId: string | null;
  runtimeVersion: string;
}

export interface OtaCheckResult {
  status: 'updated' | 'up_to_date' | 'unsupported' | 'error';
  updated: boolean;
  title: string;
  message: string;
  versionLabel: string;
}

export function getOtaInfo(): OtaInfo {
  if (Platform.OS === 'web') {
    return { supported: false, channel: 'web', updateId: null, runtimeVersion: '2.1.0' };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates');
    return {
      supported: Boolean(Updates?.isEnabled),
      channel: Updates?.channel || 'production',
      updateId: Updates?.updateId ? String(Updates.updateId).slice(0, 8) : null,
      runtimeVersion: Updates?.runtimeVersion || '2.1.0',
    };
  } catch {
    return { supported: false, channel: 'standalone', updateId: null, runtimeVersion: '2.1.0' };
  }
}

export async function checkAndApplyOtaUpdate(isEl = false): Promise<OtaCheckResult> {
  const info = getOtaInfo();
  const versionLabel = `v${info.runtimeVersion}${info.updateId ? ` · ${info.updateId}` : ''}`;

  if (Platform.OS === 'web' || !info.supported) {
    return {
      status: 'unsupported',
      updated: false,
      title: isEl ? 'Έκδοση Web' : 'Web App',
      message: isEl
        ? 'Η έκδοση Web ενημερώνεται αυτόματα με ανανέωση της σελίδας.'
        : 'The Web app updates automatically when you refresh.',
      versionLabel,
    };
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates');
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up_to_date',
        updated: false,
        title: isEl ? 'Ενημερωμένο' : 'Up to date',
        message: isEl
          ? `Έχετε ήδη την τελευταία έκδοση (${versionLabel}).`
          : `You already have the latest version (${versionLabel}).`,
        versionLabel,
      };
    }
    await Updates.fetchUpdateAsync();
    return {
      status: 'updated',
      updated: true,
      title: isEl ? 'Διαθέσιμη ενημέρωση' : 'Update ready',
      message: isEl
        ? 'Η νέα έκδοση κατέβηκε. Πατήστε Ενημέρωση για επανεκκίνηση.'
        : 'New update downloaded. Tap Update to restart.',
      versionLabel,
    };
  } catch {
    return {
      status: 'error',
      updated: false,
      title: isEl ? 'Σφάλμα ελέγχου' : 'Check failed',
      message: isEl
        ? 'Δεν ήταν δυνατός ο έλεγχος ενημερώσεων.'
        : 'Could not check for updates right now.',
      versionLabel,
    };
  }
}

export async function reloadForOtaUpdate(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates');
    await Updates.reloadAsync();
  } catch {
    // ignore
  }
}
