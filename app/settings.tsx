import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Badge } from '@/src/components/Badge';
import { FlagIcon } from '@/src/components/FlagIcon';
import { GlassCard } from '@/src/components/GlassCard';
import { KeyboardAwareContainer } from '@/src/components/KeyboardAwareContainer';
import { LiquidBackground } from '@/src/components/LiquidBackground';
import { PantryPalBrand } from '@/src/components/PantryPalBrand';
import { SyncQrCode } from '@/src/components/SyncQrCode';
import { checkCloudflareEdgeHealth } from '@/src/services/cloudflareConfig';
import { buildSyncShareUrl, extractSyncCodeFromInput } from '@/src/services/cloudSyncService';
import {
  getSavedGeminiApiKey,
  getSavedOpenVlmConfig,
  saveGeminiApiKey,
  saveOpenVlmConfig,
} from '@/src/services/foodPhotoAiService';
import {
  checkAndApplyOtaUpdate,
  getOtaInfo,
  OtaCheckResult,
  reloadForOtaUpdate,
} from '@/src/services/otaUpdateService';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EL_DAYS = ['Κυρ', 'Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

export default function SettingsScreen() {
  const { palette } = useTheme();
  const { isDesktop } = useResponsiveLayout();
  const router = useRouter();
  const {
    profile,
    updateProfile,
    clearAllData,
    resetDemoData,
    syncConfig,
    syncStatus,
    enableCloudSync,
    disableCloudSync,
    syncNow,
    language,
    setLanguage,
  } = usePantry();
  const isEl = language === 'el';

  const [name, setName] = useState(profile?.name ?? '');
  const [kcal, setKcal] = useState(String(profile?.dailyCalorieGoal ?? 2000));
  const [protein, setProtein] = useState(String(profile?.proteinGoalG ?? 130));
  const [carbs, setCarbs] = useState(String(profile?.carbsGoalG ?? 220));
  const [fat, setFat] = useState(String(profile?.fatGoalG ?? 65));

  const [syncCodeInput, setSyncCodeInput] = useState(syncConfig?.syncCode ?? '');
  const [customEndpoint, setCustomEndpoint] = useState(syncConfig?.customEndpointUrl ?? '');
  const [showAdvanced, setShowAdvanced] = useState(Boolean(syncConfig?.customEndpointUrl));
  const [qrOpen, setQrOpen] = useState(false);
  const [camPerm, requestCamPerm] = useCameraPermissions();

  const [geminiKey, setGeminiKey] = useState('');
  const [openVlmKey, setOpenVlmKey] = useState('');
  const [otaPopup, setOtaPopup] = useState<OtaCheckResult | null>(null);
  const [otaChecking, setOtaChecking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [edgeInfo, setEdgeInfo] = useState<{ ok: boolean; region?: string; latencyMs: number } | null>(
    null
  );

  const otaInfo = useMemo(() => getOtaInfo(), []);

  useEffect(() => {
    Promise.all([getSavedGeminiApiKey(), getSavedOpenVlmConfig()]).then(([gk, vlm]) => {
      setGeminiKey(gk);
      setOpenVlmKey(vlm.endpointOrKey);
    });
    checkCloudflareEdgeHealth().then(setEdgeInfo).catch(() => {});
  }, []);

  useEffect(() => {
    if (syncConfig?.syncCode) setSyncCodeInput(syncConfig.syncCode);
  }, [syncConfig?.syncCode]);

  if (!profile) return null;

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleLinkSync = async (useInput: boolean, overrideCode?: string) => {
    try {
      const code = await enableCloudSync(
        overrideCode ?? (useInput ? syncCodeInput : ''),
        customEndpoint
      );
      setSyncCodeInput(code);
      notify(`Sync: ${code}`);
    } catch (err: any) {
      notify(err?.message || 'Sync error');
    }
  };

  const handleScannedQr = async (raw: string) => {
    const code = extractSyncCodeFromInput(raw);
    if (!code) return;
    setQrOpen(false);
    await handleLinkSync(true, code);
  };

  const toggleShopDay = async (dow: number) => {
    const next = profile.preferredShopDays.includes(dow)
      ? profile.preferredShopDays.filter((d) => d !== dow)
      : [...profile.preferredShopDays, dow].sort((a, b) => a - b);
    if (next.length > 0) await updateProfile({ preferredShopDays: next });
  };

  const shareUrl =
    syncConfig?.enabled && syncConfig.syncCode ? buildSyncShareUrl(syncConfig.syncCode) : null;

  return (
    <LiquidBackground>
      <KeyboardAwareContainer
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={[
          styles.scroll,
          isDesktop && {
            maxWidth: 820,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: 28,
            paddingTop: 24,
          },
        ]}
      >
        <Stack.Screen options={{ title: isEl ? 'Ρυθμίσεις' : 'Settings' }} />

        <View style={[styles.brandRow, styles.rowBetween]}>
          <PantryPalBrand size="md" />
          <Badge
            label={
              edgeInfo?.ok
                ? `Cloudflare ${edgeInfo.region ?? 'Edge'} · ${edgeInfo.latencyMs}ms`
                : 'Cloudflare Edge'
            }
            tone={edgeInfo?.ok ? 'success' : 'primary'}
          />
        </View>

        {toast && (
          <GlassCard variant="soft" contentStyle={{ alignItems: 'center', paddingVertical: 10 }}>
            <Text style={{ color: palette.success, fontWeight: '800', fontSize: 13 }}>{toast}</Text>
          </GlassCard>
        )}

        <GlassCard>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {isEl ? 'Γλώσσα' : 'Language'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setLanguage('el')}
              style={[
                styles.saveBtn,
                {
                  flex: 1,
                  flexDirection: 'row',
                  gap: 8,
                  backgroundColor: isEl ? palette.primary : 'rgba(255, 255, 255, 0.72)',
                },
              ]}
            >
              <FlagIcon lang="el" size={18} />
              <Text style={[styles.saveBtnText, { color: isEl ? '#FFFFFF' : palette.text }]}>
                Ελληνικά
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setLanguage('en')}
              style={[
                styles.saveBtn,
                {
                  flex: 1,
                  flexDirection: 'row',
                  gap: 8,
                  backgroundColor: isEl ? 'rgba(255, 255, 255, 0.72)' : palette.primary,
                },
              ]}
            >
              <FlagIcon lang="en" size={18} />
              <Text style={[styles.saveBtnText, { color: isEl ? palette.text : '#FFFFFF' }]}>
                English
              </Text>
            </Pressable>
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Cloud Sync (Cloudflare D1)
            </Text>
            <Badge
              label={
                syncConfig?.enabled
                  ? syncStatus === 'syncing'
                    ? 'Syncing'
                    : syncStatus === 'error'
                      ? 'Error'
                      : 'Live'
                  : 'Off'
              }
              tone={
                syncConfig?.enabled ? (syncStatus === 'error' ? 'danger' : 'success') : 'neutral'
              }
            />
          </View>

          {shareUrl && syncConfig?.syncCode ? (
            <View
              style={[
                styles.syncActiveContainer,
                isDesktop && { flexDirection: 'row', alignItems: 'center' },
              ]}
            >
              <SyncQrCode value={shareUrl} size={146} />
              <View style={{ flex: 1, alignItems: isDesktop ? 'flex-start' : 'center', gap: 10 }}>
                <Text
                  selectable
                  style={{
                    fontSize: 28,
                    fontWeight: '800',
                    color: palette.primary,
                    letterSpacing: 3,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {syncConfig.syncCode}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: isDesktop ? 'flex-start' : 'center',
                  }}
                >
                  <Pressable
                    onPress={async () => {
                      const ok = await syncNow();
                      notify(ok ? (isEl ? 'Συγχρονίστηκε!' : 'Synced!') : isEl ? 'Αποτυχία' : 'Sync failed');
                    }}
                    style={[styles.syncBtn, { backgroundColor: palette.primary }]}
                  >
                    {syncStatus === 'syncing' ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="sync" size={15} color="#FFFFFF" />
                    )}
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                      {isEl ? 'Συγχρ.' : 'Sync'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      const url = buildSyncShareUrl(syncConfig.syncCode);
                      if (typeof navigator !== 'undefined' && navigator.clipboard) {
                        try {
                          await navigator.clipboard.writeText(url);
                          notify(isEl ? 'Αντιγράφηκε ο σύνδεσμος!' : 'Sync link copied!');
                          return;
                        } catch {
                          // fallback
                        }
                      }
                      try {
                        await Share.share({
                          message: `PantryPal Sync (${syncConfig.syncCode}): ${url}`,
                          url,
                        });
                      } catch {
                        notify(syncConfig.syncCode);
                      }
                    }}
                    style={styles.syncSecondaryBtn}
                  >
                    <Ionicons name="copy-outline" size={15} color={palette.text} />
                    <Text style={{ color: palette.text, fontWeight: '700', fontSize: 12 }}>
                      {isEl ? 'Αντιγραφή' : 'Copy'}
                    </Text>
                  </Pressable>
                  <Pressable onPress={disableCloudSync} style={styles.syncSecondaryBtn}>
                    <Ionicons name="pause-outline" size={15} color={palette.textSecondary} />
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}

          {qrOpen && (
            <View style={styles.qrCameraBox}>
              <CameraView
                style={StyleSheet.absoluteFill}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => {
                  if (data) handleScannedQr(data);
                }}
              />
              <View style={styles.qrReticle} />
              <Pressable onPress={() => setQrOpen(false)} style={styles.closeQrBtn}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                  {isEl ? 'Κλείσιμο' : 'Close'}
                </Text>
              </Pressable>
            </View>
          )}

          <View style={styles.fieldRow}>
            <TextInput
              value={syncCodeInput}
              onChangeText={setSyncCodeInput}
              autoCapitalize="characters"
              placeholder="K7M9X4"
              maxLength={14}
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text, flex: 1, letterSpacing: 1.5 }]}
            />
            {Platform.OS !== 'web' && (
              <Pressable
                onPress={async () => {
                  if (!camPerm?.granted) {
                    const res = await requestCamPerm();
                    if (!res.granted) return;
                  }
                  setQrOpen((v) => !v);
                }}
                style={styles.qrIconBtn}
              >
                <Ionicons name="qr-code-outline" size={20} color={palette.primary} />
              </Pressable>
            )}
            <Pressable
              onPress={() => handleLinkSync(true)}
              style={[styles.saveBtn, { backgroundColor: palette.primary, paddingHorizontal: 16 }]}
            >
              <Text style={[styles.saveBtnText, { color: '#FFFFFF', fontSize: 13 }]}>
                {syncCodeInput.trim() ? (isEl ? 'Σύνδεση' : 'Link') : isEl ? 'Νέος' : 'Create'}
              </Text>
            </Pressable>
          </View>

          <Pressable onPress={() => setShowAdvanced((v) => !v)}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.primary }}>
              {showAdvanced
                ? isEl
                  ? 'Απόκρυψη προχωρημένων'
                  : 'Hide advanced'
                : isEl
                  ? 'Προχωρημένα (Custom Endpoint / AI Keys)'
                  : 'Advanced (Custom Endpoint / AI Keys)'}
            </Text>
          </Pressable>

          {showAdvanced && (
            <View style={{ gap: 10 }}>
              <TextInput
                value={customEndpoint}
                onChangeText={setCustomEndpoint}
                autoCapitalize="none"
                placeholder="Custom Sync URL (default: Cloudflare D1)"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text }]}
              />
              <TextInput
                value={openVlmKey}
                onChangeText={setOpenVlmKey}
                placeholder="Optional OpenRouter Key / Ollama Qwen2.5-VL URL"
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                style={[styles.input, { color: palette.text }]}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={geminiKey}
                  onChangeText={setGeminiKey}
                  placeholder="Optional Gemini API Key"
                  placeholderTextColor={palette.textMuted}
                  autoCapitalize="none"
                  style={[styles.input, { color: palette.text, flex: 1 }]}
                />
                <Pressable
                  onPress={async () => {
                    await Promise.all([
                      saveGeminiApiKey(geminiKey),
                      saveOpenVlmConfig({ endpointOrKey: openVlmKey }),
                    ]);
                    notify(isEl ? 'Αποθηκεύτηκε!' : 'Saved!');
                  }}
                  style={[styles.saveBtn, { backgroundColor: palette.primary, paddingHorizontal: 14 }]}
                >
                  <Text style={[styles.saveBtnText, { color: '#FFFFFF', fontSize: 13 }]}>
                    {isEl ? 'OK' : 'Save'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </GlassCard>

        <GlassCard>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {isEl ? 'Στόχοι' : 'Goals'}
          </Text>
          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: palette.text }]}>
              {isEl ? 'Άτομα' : 'Household'}
            </Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => updateProfile({ householdSize: Math.max(1, profile.householdSize - 1) })}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color={palette.text} />
              </Pressable>
              <Text style={[styles.stepVal, { color: palette.text }]}>{profile.householdSize}</Text>
              <Pressable
                onPress={() => updateProfile({ householdSize: Math.min(8, profile.householdSize + 1) })}
                style={[styles.stepBtn, { backgroundColor: palette.primarySoft }]}
              >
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
                placeholder={isEl ? 'Όνομα' : 'Name'}
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>kcal</Text>
              <TextInput
                value={kcal}
                onChangeText={setKcal}
                keyboardType="numeric"
                style={[styles.input, { color: palette.text }]}
              />
            </View>
          </View>

          <View style={styles.fieldRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>
                {isEl ? 'Πρωτεΐνη' : 'Protein'}
              </Text>
              <TextInput
                value={protein}
                onChangeText={setProtein}
                keyboardType="numeric"
                style={[styles.input, { color: palette.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>
                {isEl ? 'Υδατ.' : 'Carbs'}
              </Text>
              <TextInput
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="numeric"
                style={[styles.input, { color: palette.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>
                {isEl ? 'Λιπαρά' : 'Fat'}
              </Text>
              <TextInput
                value={fat}
                onChangeText={setFat}
                keyboardType="numeric"
                style={[styles.input, { color: palette.text }]}
              />
            </View>
          </View>

          <Pressable
            onPress={async () => {
              await updateProfile({
                name: name.trim(),
                dailyCalorieGoal: Math.max(1000, parseInt(kcal, 10) || 2000),
                proteinGoalG: Math.max(30, parseInt(protein, 10) || 130),
                carbsGoalG: Math.max(30, parseInt(carbs, 10) || 220),
                fatGoalG: Math.max(20, parseInt(fat, 10) || 65),
              });
              notify(isEl ? 'Αποθηκεύτηκε!' : 'Saved!');
            }}
            style={[styles.saveBtn, { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.saveBtnText, { color: '#FFFFFF' }]}>
              {isEl ? 'Αποθήκευση' : 'Save'}
            </Text>
          </Pressable>
        </GlassCard>

        <GlassCard>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {isEl ? 'Πρόγραμμα' : 'Schedule'}
          </Text>
          <View style={styles.dowRow}>
            {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
              const label = (isEl ? EL_DAYS : EN_DAYS)[dow];
              const active = profile.preferredShopDays.includes(dow);
              return (
                <Pressable
                  key={label}
                  onPress={() => toggleShopDay(dow)}
                  style={[
                    styles.dowChip,
                    { backgroundColor: active ? palette.primary : 'rgba(255, 255, 255, 0.72)' },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: active ? '#FFFFFF' : palette.textSecondary,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: palette.text }]}>
              {isEl ? 'Πρόβλεψη (ημ.)' : 'Lookahead'}
            </Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() =>
                  updateProfile({ shopLookaheadDays: Math.max(3, profile.shopLookaheadDays - 1) })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color={palette.text} />
              </Pressable>
              <Text style={[styles.stepVal, { color: palette.text }]}>
                {profile.shopLookaheadDays}
                {isEl ? 'ημ' : 'd'}
              </Text>
              <Pressable
                onPress={() =>
                  updateProfile({ shopLookaheadDays: Math.min(12, profile.shopLookaheadDays + 1) })
                }
                style={[styles.stepBtn, { backgroundColor: palette.primarySoft }]}
              >
                <Ionicons name="add" size={16} color={palette.primary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: palette.text }]}>
              {isEl ? 'Ειδοποιήσεις' : 'Notifications'}
            </Text>
            <Switch
              value={profile.remindersEnabled}
              onValueChange={(v) => updateProfile({ remindersEnabled: v })}
              trackColor={{ true: palette.primary, false: 'rgba(14, 116, 144, 0.18)' }}
            />
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: palette.text }]}>
              PantryPal v{otaInfo.runtimeVersion}
              {otaInfo.updateId ? ` · ${otaInfo.updateId}` : ''}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={async () => {
                    setOtaChecking(true);
                    try {
                      const res = await checkAndApplyOtaUpdate(isEl);
                      setOtaPopup(res);
                    } finally {
                      setOtaChecking(false);
                    }
                  }}
                  disabled={otaChecking}
                  style={styles.syncSecondaryBtn}
                >
                  {otaChecking ? (
                    <ActivityIndicator size="small" color={palette.primary} />
                  ) : (
                    <Ionicons name="cloud-download-outline" size={15} color={palette.primary} />
                  )}
                  <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 12 }}>
                    {isEl ? 'Ενημερώσεις' : 'Updates'}
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => Linking.openURL('https://pantrypal-gr.web.app/privacy').catch(() => {})}
                style={styles.syncSecondaryBtn}
              >
                <Ionicons name="shield-checkmark-outline" size={15} color={palette.textSecondary} />
                <Text style={{ color: palette.textSecondary, fontWeight: '700', fontSize: 12 }}>
                  {isEl ? 'Απόρρητο' : 'Privacy'}
                </Text>
              </Pressable>
            </View>
          </View>
        </GlassCard>

        <View style={styles.fieldRow}>
          <Pressable
            onPress={async () => {
              await resetDemoData();
              notify(isEl ? 'Φορτώθηκαν δείγματα.' : 'Demo data loaded.');
              setTimeout(() => router.back(), 500);
            }}
            style={[styles.resetBtn, { flex: 1 }]}
          >
            <Ionicons name="flask-outline" size={16} color={palette.textSecondary} />
            <Text style={{ color: palette.textSecondary, fontWeight: '700', fontSize: 13 }}>
              {isEl ? 'Δείγματα' : 'Demo Data'}
            </Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              await clearAllData();
              setName('');
              setKcal('2000');
              setProtein('130');
              setCarbs('220');
              setFat('65');
              notify(isEl ? 'Διαγράφηκαν όλα.' : 'All data cleared.');
              setTimeout(() => router.back(), 500);
            }}
            style={[styles.resetBtn, { flex: 1, backgroundColor: palette.dangerSoft }]}
          >
            <Ionicons name="trash-outline" size={16} color={palette.danger} />
            <Text style={{ color: palette.danger, fontWeight: '800', fontSize: 13 }}>
              {isEl ? 'Διαγραφή Όλων' : 'Clear Data'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAwareContainer>

      <Modal
        visible={Boolean(otaPopup)}
        transparent
        animationType="fade"
        onRequestClose={() => setOtaPopup(null)}
      >
        <Pressable style={styles.popupBackdrop} onPress={() => setOtaPopup(null)}>
          <Pressable style={styles.popupCard} onPress={() => {}}>
            <View
              style={[
                styles.popupIconCircle,
                {
                  backgroundColor:
                    otaPopup?.status === 'updated' || otaPopup?.status === 'up_to_date'
                      ? palette.primarySoft
                      : palette.warningSoft,
                },
              ]}
            >
              <Ionicons
                name={
                  otaPopup?.status === 'updated'
                    ? 'cloud-done'
                    : otaPopup?.status === 'up_to_date'
                      ? 'checkmark-circle'
                      : 'alert-circle'
                }
                size={30}
                color={
                  otaPopup?.status === 'updated' || otaPopup?.status === 'up_to_date'
                    ? palette.primary
                    : palette.warning
                }
              />
            </View>
            <Text style={[styles.popupTitle, { color: palette.text }]}>{otaPopup?.title}</Text>
            <Text style={[styles.popupMessage, { color: palette.textSecondary }]}>
              {otaPopup?.message}
            </Text>
            <View style={styles.popupBtnRow}>
              {otaPopup?.status === 'updated' ? (
                <>
                  <Pressable
                    onPress={() => setOtaPopup(null)}
                    style={[styles.popupSecondaryBtn, { flex: 1 }]}
                  >
                    <Text style={{ color: palette.textSecondary, fontWeight: '700', fontSize: 14 }}>
                      {isEl ? 'Αργότερα' : 'Later'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      setOtaPopup(null);
                      await reloadForOtaUpdate();
                    }}
                    style={[styles.saveBtn, { backgroundColor: palette.primary, flex: 1 }]}
                  >
                    <Text style={[styles.saveBtnText, { color: '#FFFFFF' }]}>
                      {isEl ? 'Επανεκκίνηση' : 'Restart Now'}
                    </Text>
                  </Pressable>
                </>
              ) : (
                <Pressable
                  onPress={() => setOtaPopup(null)}
                  style={[styles.saveBtn, { backgroundColor: palette.primary, flex: 1 }]}
                >
                  <Text style={[styles.saveBtnText, { color: '#FFFFFF' }]}>OK</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </LiquidBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  brandRow: { paddingHorizontal: 2, paddingBottom: 2 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  label: { fontSize: 14, fontWeight: '700' },
  syncActiveContainer: {
    backgroundColor: 'rgba(0, 196, 154, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    padding: 16,
    borderRadius: Radii.md,
    alignItems: 'center',
    gap: 16,
  },
  syncBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 9, borderRadius: Radii.full },
  syncSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  qrCameraBox: { height: 210, borderRadius: Radii.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' },
  qrReticle: { width: 148, height: 148, borderWidth: 2, borderColor: '#00E0A4', borderRadius: 16 },
  closeQrBtn: { position: 'absolute', bottom: 10, backgroundColor: 'rgba(0,0,0,0.68)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 99 },
  qrIconBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.84)',
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldRow: { flexDirection: 'row', gap: 8 },
  fieldLbl: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: Radii.md,
    paddingHorizontal: 11,
    height: 42,
    fontSize: 14,
    fontWeight: '700',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 32, height: 32, borderRadius: Radii.full, backgroundColor: 'rgba(255, 255, 255, 0.78)', alignItems: 'center', justifyContent: 'center' },
  stepVal: { fontSize: 15, fontWeight: '800', minWidth: 28, textAlign: 'center', fontVariant: ['tabular-nums'] },
  saveBtn: { height: 42, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { fontSize: 14, fontWeight: '800' },
  dowRow: { flexDirection: 'row', gap: 6 },
  dowChip: { flex: 1, paddingVertical: 9, borderRadius: Radii.sm, alignItems: 'center' },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
  },
  popupBackdrop: { flex: 1, backgroundColor: 'rgba(9, 32, 48, 0.42)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  popupCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: 'rgba(245, 252, 255, 0.97)',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.98)',
    padding: 22,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#0E7490',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  popupIconCircle: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  popupTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  popupMessage: { fontSize: 14, fontWeight: '600', textAlign: 'center', lineHeight: 20, marginBottom: 8 },
  popupBtnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  popupSecondaryBtn: { height: 42, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(14, 116, 144, 0.10)' },
});
