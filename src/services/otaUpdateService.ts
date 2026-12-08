import { Platform } from 'react-native';

export interface OtaInfo {
  supported: boolean;
  channel: string;
  updateId: string | null;
  runtimeVersion: string;
}

export function getOtaInfo(): OtaInfo {
  if (Platform.OS === 'web') {
    return {
      supported: false,
      channel: 'web',
      updateId: null,
      runtimeVersion: '2.1.0',
    };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates');
    return {
      supported: Boolean(Updates.isEnabled),
      channel: Updates.channel || 'production',
      updateId: Updates.updateId ? String(Updates.updateId).slice(0, 8) : null,
      runtimeVersion: String(Updates.runtimeVersion || '2.1.0'),
    };
  } catch {
    return {
      supported: false,
      channel: 'production',
      updateId: null,
      runtimeVersion: '2.1.0',
    };
  }
}

export async function checkAndApplyOtaUpdate(isEl: boolean): Promise<{
  status: 'updated' | 'up_to_date' | 'unsupported' | 'error';
  title: string;
  message: string;
}> {
  if (Platform.OS === 'web') {
    return {
      status: 'unsupported',
      title: isEl ? 'Έκδοση Web' : 'Web App',
      message: isEl
        ? 'Η έκδοση Web ενημερώνεται αυτόματα με ανανέωση της σελίδας.'
        : 'The Web app updates automatically when you refresh.',
    };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates');
    if (!Updates.isEnabled) {
      return {
        status: 'unsupported',
        title: 'OTA Updates',
        message: isEl ? 'Εκτελείται σε τοπική έκδοση.' : 'Running in local/dev build.',
      };
    }
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up_to_date',
        title: isEl ? 'Ενημερωμένο' : 'Up to date',
        message: isEl ? 'Έχετε την πιο πρόσφατη έκδοση (v2.1.0).' : 'You are on the latest version (v2.1.0).',
      };
    }
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync();
    return {
      status: 'updated',
      title: isEl ? 'Ενημερώθηκε!' : 'Updated!',
      message: isEl ? 'Επανεκκίνηση με τη νέα έκδοση...' : 'Reloading with the latest update...',
    };
  } catch (err: any) {
    return {
      status: 'error',
      title: isEl ? 'Σφάλμα' : 'Update check failed',
      message: String(err?.message || 'Could not check for updates.'),
    };
  }
}
