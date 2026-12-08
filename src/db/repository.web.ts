import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBlankDataset, createSeedDataset, SeedDataset } from './seedData';

const WEB_STORAGE_KEY = 'pantrypulse_state_v2';

export interface PersistedState extends SeedDataset {
  checkedShoppingMap: Record<string, boolean>;
}

/**
 * Web-specific PantryRepository backed by AsyncStorage/localStorage.
 * Avoids pulling in expo-sqlite's wa-sqlite.wasm worker during static web exports.
 */
class WebPantryRepository {
  private initialized = false;

  async loadOrSeed(): Promise<PersistedState> {
    try {
      const raw = await AsyncStorage.getItem(WEB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && parsed.profile && Array.isArray(parsed.products)) {
          this.initialized = true;
          return parsed;
        }
      }
    } catch {
      // Fall through to blank state
    }
    const blank: PersistedState = {
      ...createBlankDataset(new Date()),
      checkedShoppingMap: {},
    };
    await this.saveAll(blank);
    this.initialized = true;
    return blank;
  }

  async saveAll(state: PersistedState): Promise<void> {
    await AsyncStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(state));
  }

  async clearAllData(): Promise<PersistedState> {
    const blank: PersistedState = {
      ...createBlankDataset(new Date()),
      checkedShoppingMap: {},
    };
    await this.saveAll(blank);
    return blank;
  }

  async resetToDemo(): Promise<PersistedState> {
    const fresh: PersistedState = {
      ...createSeedDataset(new Date()),
      checkedShoppingMap: {},
    };
    await this.saveAll(fresh);
    return fresh;
  }

  isReady(): boolean {
    return this.initialized;
  }
}

export const pantryRepository = new WebPantryRepository();
