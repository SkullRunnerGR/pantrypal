import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Badge } from '@/src/components/Badge';
import { FlagIcon } from '@/src/components/FlagIcon';
import { PantryPalBrand } from '@/src/components/PantryPalBrand';
import { SyncQrCode } from '@/src/components/SyncQrCode';
import {
  checkCloudflareEdgeHealth,
  CloudflareEdgeHealth,
  PANTRYPAL_CLOUD_URL,
} from '@/src/services/cloudflareConfig';
import { buildSyncShareUrl } from '@/src/services/cloudSyncService';
import { checkAndApplyOtaUpdate, getOtaInfo } from '@/src/services/otaUpdateService';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_EL = ['Κυρ', 'Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

export default function SettingsModal() {
  const { palette } = useTheme();
  const router = useRouter();
  const {
    profile,
    updateProfile,
    clearAllData,
    resetDemoData,
    language,
    setLanguage,
    syncConfig,
    syncStatus,
    syncMessage,
    enableCloudSync,
    disableCloudSync,
    syncNow,
  } = usePantry();
  const isEl = language === 'el';

  const [name, setName] = useState(profile?.name ?? '');
  const [kcalGoal, setKcalGoal] = useState(String(profile?.dailyCalorieGoal ?? 2000));
  const [proteinGoal, setProteinGoal] = useState(String(profile?.proteinGoalG ?? 130));
  const [carbsGoal, setCarbsGoal] = useState(String(profile?.carbsGoalG ?? 220));
  const [fatGoal, setFatGoal] = useState(String(profile?.fatGoalG ?? 65));
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Cloudflare Edge health & D1 sync state
  const [edgeHealth, setEdgeHealth] = useState<CloudflareEdgeHealth | null>(null);
  const [syncCodeInput, setSyncCodeInput] = useState(syncConfig?.syncCode ?? '');
  const [customEndpointInput, setCustomEndpointInput] = useState(
    syncConfig?.customEndpointUrl ?? ''
  );
  const [showAdvancedSync, setShowAdvancedSync] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);

  const otaInfo = getOtaInfo();

  useEffect(() => {
    checkCloudflareEdgeHealth().then(setEdgeHealth);
  }, []);

  useEffect(() => {
    if (syncConfig?.syncCode && !syncCodeInput) {
      setSyncCodeInput(syncConfig.syncCode);
    }
  }, [syncConfig?.syncCode, syncCodeInput]);

  if (!profile) return null;

  const toast = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 2600);
  };

  const handleSaveGoals = async () => {
    await updateProfile({
      name: name.trim(),
      dailyCalorieGoal: Math.max(1000, parseInt(kcalGoal, 10) || 2000),
      proteinGoalG: Math.max(30, parseInt(proteinGoal, 10) || 130),
      carbsGoalG: Math.max(30, parseInt(carbsGoal, 10) || 220),
      fatGoalG: Math.max(20, parseInt(fatGoal, 10) || 65),
    });
    toast(isEl ? 'Οι ρυθμίσεις αποθηκεύτηκαν!' : 'Preferences saved!');
  };

  const handleEnableSync = async (useExistingInput: boolean) => {
    setSyncBusy(true);
    try {
      const code = await enableCloudSync(
        useExistingInput ? syncCodeInput : '',
        customEndpointInput
      );
      setSyncCodeInput(code);
      toast(
        isEl
          ? `Συγχρονισμός Cloudflare D1 ενεργός (${code})`
          : `Cloudflare D1 Sync active (${code})`
      );
    } catch (err: any) {
      toast(err?.message || 'Sync failed');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncBusy(true);
    const ok = await syncNow();
    setSyncBusy(false);
    toast(
      ok
        ? isEl
          ? 'Συγχρονίστηκε με Cloudflare D1!'
          : 'Synced with Cloudflare D1!'
        : isEl
          ? 'Αποτυχία συγχρονισμού'
          : 'Sync failed'
    );
  };

  const toggleDay = async (dow: number) => {
    const exists = profile.preferredShopDays.includes(dow);
    const next = exists
      ? profile.preferredShopDays.filter((d) => d !== dow)
      : [...profile.preferredShopDays, dow].sort((a, b) => a - b);
    if (next.length === 0) return;
    await updateProfile({ preferredShopDays: next });
  };

  const handleClearAll = async () => {
    await clearAllData();
    setName('');
    setKcalGoal('2000');
    setProteinGoal('130');
    setCarbsGoal('220');
    setFatGoal('65');
    toast(isEl ? 'Όλα τα δεδομένα διαγράφηκαν!' : 'All data cleared!');
    setTimeout(() => router.back(), 600);
  };

  const handleLoadDemo = async () => {
    await resetDemoData();
    toast(isEl ? 'Φορτώθηκαν δοκιμαστικά δεδομένα!' : 'Sample demo data loaded!');
    setTimeout(() => router.back(), 600);
  };

  const handleCheckOta = async () => {
    const res = await checkAndApplyOtaUpdate(isEl);
    toast(`${res.title}: ${res.message}`);
  };

  const shareUrl = syncConfig?.syncCode ? buildSyncShareUrl(syncConfig.syncCode) : null;
  const weekdays = isEl ? WEEKDAYS_EL : WEEKDAYS_EN;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.scroll}>
      <View style={styles.brandHeader}>
        <PantryPalBrand size="md" />
        <Badge
          label={
            edgeHealth?.ok
              ? `Cloudflare Edge · ${edgeHealth.region || 'LIVE'} (${edgeHealth.latencyMs}ms)`
              : edgeHealth === null
                ? 'Checking Edge...'
                : 'Offline Mode'
          }
          tone={edgeHealth?.ok ? 'success' : 'neutral'}
        />
      </View>

      {savedMsg && (
        <View style={[styles.toast, { backgroundColor: palette.successSoft }]}>
          <Text style={{ color: palette.success, fontWeight: '700', fontSize: 13 }}>{savedMsg}</Text>
        </View>
      )}

      {/* Language Toggle */}
      <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {isEl ? 'Γλώσσα / Language' : 'Language / Γλώσσα'}
        </Text>
        <View style={styles.langRow}>
          {(['el', 'en'] as const).map((lng) => {
            const active = language === lng;
            return (
              <Pressable
                key={lng}
                onPress={() => setLanguage(lng)}
                style={[
                  styles.langBtn,
                  {
                    backgroundColor: active ? palette.primary : palette.surfaceMuted,
                    borderColor: active ? palette.primary : palette.borderSubtle,
                  },
                ]}>
                <FlagIcon lang={lng} size={18} />
                <Text style={{ color: active ? '#FFFFFF' : palette.text, fontWeight: '700', fontSize: 14 }}>
                  {lng === 'el' ? 'Ελληνικά' : 'English'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Cloudflare D1 Household Cloud Sync */}
      <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {isEl ? 'Cloudflare D1 Συγχρονισμός' : 'Cloudflare D1 Household Sync'}
            </Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>
              {isEl
                ? 'Ιδιωτικός συγχρονισμός σε Android, iOS & Web μέσω Cloudflare Workers + D1.'
                : 'Private real-time vault sync across Android, iOS & Web via Cloudflare Workers + D1.'}
            </Text>
          </View>
          <Badge
            label={
              syncConfig?.enabled
                ? syncStatus === 'syncing'
                  ? 'Syncing'
                  : syncStatus === 'error'
                    ? 'Error'
                    : 'Active'
                : 'Off'
            }
            tone={
              syncConfig?.enabled
                ? syncStatus === 'error'
                  ? 'danger'
                  : 'success'
                : 'neutral'
            }
          />
        </View>

        <View style={styles.fieldRow}>
          <TextInput
            value={syncCodeInput}
            onChangeText={(t) => setSyncCodeInput(t.toUpperCase())}
            placeholder={isEl ? 'Κωδικός (π.χ. K7M9X4)' : 'Sync code (e.g. K7M9X4)'}
            placeholderTextColor={palette.textMuted}
            autoCapitalize="characters"
            style={[
              styles.input,
              { flex: 1, backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text },
            ]}
          />
          <Pressable
            onPress={() => handleEnableSync(Boolean(syncCodeInput.trim()))}
            disabled={syncBusy}
            style={[styles.inlineBtn, { backgroundColor: palette.primary }]}>
            {syncBusy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                {syncCodeInput.trim()
                  ? isEl
                    ? 'Σύνδεση'
                    : 'Connect'
                  : isEl
                    ? 'Δημιουργία'
                    : 'Create'}
              </Text>
            )}
          </Pressable>
        </View>

        {syncConfig?.enabled && shareUrl && (
          <View style={styles.qrBox}>
            <SyncQrCode value={shareUrl} size={150} />
            <Text style={{ color: palette.text, fontWeight: '800', fontSize: 16 }}>
              {syncConfig.syncCode}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 11.5, textAlign: 'center' }}>
              {isEl
                ? 'Σαρώστε το QR από άλλη συσκευή ή ανοίξτε το PantryPal Web για άμεσο συγχρονισμό.'
                : 'Scan this QR from another device or open PantryPal Web to sync instantly.'}
            </Text>
            <View style={styles.fieldRow}>
              <Pressable
                onPress={handleSyncNow}
                style={[styles.smallBtn, { backgroundColor: palette.primarySoft }]}>
                <Ionicons name="sync" size={15} color={palette.primary} />
                <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 13 }}>
                  {isEl ? 'Συγχρονισμός τώρα' : 'Sync Now'}
                </Text>
              </Pressable>
              <Pressable
                onPress={disableCloudSync}
                style={[styles.smallBtn, { backgroundColor: palette.dangerSoft }]}>
                <Ionicons name="pause-circle-outline" size={15} color={palette.danger} />
                <Text style={{ color: palette.danger, fontWeight: '700', fontSize: 13 }}>
                  {isEl ? 'Παύση' : 'Pause'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {syncMessage && (
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>{syncMessage}</Text>
        )}

        <Pressable onPress={() => setShowAdvancedSync((v) => !v)}>
          <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 12.5 }}>
            {showAdvancedSync
              ? isEl
                ? '▲ Απόκρυψη προχωρημένων'
                : '▲ Hide Advanced Endpoint'
              : isEl
                ? '▼ Προχωρημένα (Cloudflare Endpoint)'
                : '▼ Advanced (Cloudflare Endpoint)'}
          </Text>
        </Pressable>

        {showAdvancedSync && (
          <View style={{ gap: 6 }}>
            <Text style={{ color: palette.textMuted, fontSize: 11.5 }}>
              Default: {PANTRYPAL_CLOUD_URL}/sync
            </Text>
            <TextInput
              value={customEndpointInput}
              onChangeText={setCustomEndpointInput}
              placeholder={`${PANTRYPAL_CLOUD_URL}/sync`}
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              style={[
                styles.input,
                { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text },
              ]}
            />
          </View>
        )}
      </View>

      {/* Household & Nutrition Targets */}
      <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {isEl ? 'Νοικοκυριό & Διατροφικοί Στόχοι' : 'Household & Nutrition Goals'}
        </Text>

        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: palette.text }]}>
              {isEl ? 'Άτομα Νοικοκυριού' : 'Household Size'}
            </Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>
              {isEl ? 'Προσαρμόζει τις προβλέψεις κατανάλωσης' : 'Scales ML consumption priors (H^0.85)'}
            </Text>
          </View>
          <View style={styles.stepper}>
            <Pressable
              onPress={() =>
                updateProfile({ householdSize: Math.max(1, profile.householdSize - 1) })
              }
              style={[styles.stepBtn, { backgroundColor: palette.surfaceMuted }]}>
              <Ionicons name="remove" size={16} color={palette.text} />
            </Pressable>
            <Text style={[styles.stepVal, { color: palette.text }]}>{profile.householdSize}</Text>
            <Pressable
              onPress={() =>
                updateProfile({ householdSize: Math.min(8, profile.householdSize + 1) })
              }
              style={[styles.stepBtn, { backgroundColor: palette.primarySoft }]}>
              <Ionicons name="add" size={16} color={palette.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.fieldRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>
              {isEl ? 'Όνομα' : 'Name'}
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={isEl ? 'Το όνομά σας' : 'Your name'}
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text }]}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>
              {isEl ? 'Θερμίδες/ημέρα' : 'Daily Calories'}
            </Text>
            <TextInput
              value={kcalGoal}
              onChangeText={setKcalGoal}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text }]}
            />
          </View>
        </View>

        <View style={styles.fieldRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.fieldLbl, { color: palette.protein }]}>
              {isEl ? 'Πρωτεΐνη (g)' : 'Protein (g)'}
            </Text>
            <TextInput
              value={proteinGoal}
              onChangeText={setProteinGoal}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text }]}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.fieldLbl, { color: palette.carbs }]}>
              {isEl ? 'Υδατ. (g)' : 'Carbs (g)'}
            </Text>
            <TextInput
              value={carbsGoal}
              onChangeText={setCarbsGoal}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text }]}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.fieldLbl, { color: palette.fat }]}>
              {isEl ? 'Λιπαρά (g)' : 'Fat (g)'}
            </Text>
            <TextInput
              value={fatGoal}
              onChangeText={setFatGoal}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: '#FFFFFF', borderColor: palette.borderSubtle, color: palette.text }]}
            />
          </View>
        </View>

        <Pressable onPress={handleSaveGoals} style={[styles.saveBtn, { backgroundColor: palette.primary }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>
            {isEl ? 'Αποθήκευση Στόχων' : 'Save Goals'}
          </Text>
        </Pressable>
      </View>

      {/* Shopping Schedule & Reminders */}
      <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {isEl ? 'Πρόγραμμα Αγορών & Ειδοποιήσεις' : 'Shopping Schedule & Reminders'}
        </Text>
        <View style={styles.daysRow}>
          {weekdays.map((lbl, idx) => {
            const active = profile.preferredShopDays.includes(idx);
            return (
              <Pressable
                key={idx}
                onPress={() => toggleDay(idx)}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: active ? palette.primary : palette.surfaceMuted,
                  },
                ]}>
                <Text style={{ color: active ? '#FFFFFF' : palette.textSecondary, fontWeight: '700', fontSize: 12 }}>
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.rowBetween}>
          <Text style={[styles.label, { color: palette.text }]}>
            {isEl ? 'Ειδοποιήσεις Λήξης & Αγορών' : 'Expiry & Shopping Reminders'}
          </Text>
          <Switch
            value={profile.remindersEnabled}
            onValueChange={(v) => updateProfile({ remindersEnabled: v })}
            trackColor={{ false: palette.borderSubtle, true: palette.primarySoft }}
            thumbColor={profile.remindersEnabled ? palette.primary : palette.textMuted}
          />
        </View>
      </View>

      {/* Data, Updates & Privacy */}
      <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {isEl ? 'Δεδομένα, Ενημερώσεις & Απόρρητο' : 'Data, Updates & Privacy'}
        </Text>

        <View style={styles.fieldRow}>
          <Pressable
            onPress={handleLoadDemo}
            style={[styles.smallBtn, { flex: 1, backgroundColor: palette.primarySoft }]}>
            <Ionicons name="sparkles-outline" size={16} color={palette.primary} />
            <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 13 }}>
              {isEl ? 'Δοκιμαστικά' : 'Demo Data'}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleClearAll}
            style={[styles.smallBtn, { flex: 1, backgroundColor: palette.dangerSoft }]}>
            <Ionicons name="trash-outline" size={16} color={palette.danger} />
            <Text style={{ color: palette.danger, fontWeight: '700', fontSize: 13 }}>
              {isEl ? 'Καθαρισμός' : 'Clear Data'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.fieldRow}>
          <Pressable
            onPress={handleCheckOta}
            style={[styles.smallBtn, { flex: 1, backgroundColor: palette.surfaceMuted }]}>
            <Ionicons name="cloud-download-outline" size={16} color={palette.text} />
            <Text style={{ color: palette.text, fontWeight: '700', fontSize: 13 }}>
              v{otaInfo.runtimeVersion} {isEl ? 'Έλεγχος' : 'Check Update'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => WebBrowser.openBrowserAsync('https://pantrypal-gr.web.app/privacy')}
            style={[styles.smallBtn, { flex: 1, backgroundColor: palette.surfaceMuted }]}>
            <Ionicons name="shield-checkmark-outline" size={16} color={palette.primary} />
            <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 13 }}>
              {isEl ? 'Πολιτική Απορρήτου' : 'Privacy Policy'}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.md, gap: 14, paddingBottom: 44 },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  toast: { padding: 12, borderRadius: Radii.md },
  card: { borderRadius: Radii.lg, borderWidth: 1, padding: Spacing.md, gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  label: { fontSize: 14, fontWeight: '700' },
  sub: { fontSize: 12, marginTop: 2 },
  langRow: { flexDirection: 'row', gap: 10 },
  langBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  fieldRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  fieldLbl: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  inlineBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBox: { alignItems: 'center', gap: 8, paddingTop: 6 },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepVal: { fontSize: 16, fontWeight: '800', minWidth: 20, textAlign: 'center' },
  saveBtn: { paddingVertical: 13, borderRadius: Radii.md, alignItems: 'center' },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  dayPill: { flex: 1, paddingVertical: 9, borderRadius: Radii.sm, alignItems: 'center' },
});
