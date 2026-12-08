import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AiFoodPhotoScanner } from '@/src/components/AiFoodPhotoScanner';
import { GlassCard } from '@/src/components/GlassCard';
import {
  GreekQrReceiptWebViewModal,
  isNativeWebViewAvailable,
} from '@/src/components/GreekQrReceiptWebViewModal';
import { KeyboardAwareContainer } from '@/src/components/KeyboardAwareContainer';
import { WebCameraCaptureModal } from '@/src/components/WebCameraCaptureModal';
import { CATEGORY_PRIORS, DEFAULT_PRODUCTS } from '@/src/domain/catalog';
import { BaseUnit, FoodCategory, ParsedReceipt, Product, StorageLocation } from '@/src/domain/types';
import { formatEur, localizeCategory, localizeProductName } from '@/src/i18n/localization';
import { DEMO_BARCODES, lookupBarcode } from '@/src/services/barcodeService';
import { extractSyncCodeFromInput } from '@/src/services/cloudSyncService';
import { addDays } from '@/src/ml/depletionForecaster';
import {
  fetchAndParseGreekQrReceipt,
  GreekQrReceiptResult,
} from '@/src/services/greekQrReceiptService';
import { formatQuantity } from '@/src/ml/nutritionCalculator';
import {
  extractReceiptFromImage,
  parseAndEnrichManualReceiptText,
  SAMPLE_RECEIPTS,
} from '@/src/services/ocrService';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

type ScanMode = 'barcode' | 'receipt' | 'ai_food' | 'manual';

export default function ScanScreen() {
  const { palette } = useTheme();
  const { isDesktop } = useResponsiveLayout();
  const { products, addInventoryBatch, importParsedReceipt, enableCloudSync, language } = usePantry();
  const isEl = language === 'el';

  const fullCatalog = useMemo(() => {
    const ids = new Set(products.map((p) => p.id));
    return [...products, ...DEFAULT_PRODUCTS.filter((p) => !ids.has(p.id))];
  }, [products]);

  const [mode, setMode] = useState<ScanMode>('barcode');
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [barcodeCamOpen, setBarcodeCamOpen] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [foundProduct, setFoundProduct] = useState<Product | null>(null);
  const [qtyInput, setQtyInput] = useState('');
  const [daysInput, setDaysInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [rapidFire, setRapidFire] = useState(false);
  const [rapidCount, setRapidCount] = useState(0);
  const [rapidLast, setRapidLast] = useState<string | null>(null);
  const lastScanRef = useRef({ code: '', at: 0 });

  const [receiptText, setReceiptText] = useState('');
  const [parsedReceipt, setParsedReceipt] = useState<ParsedReceipt | null>(null);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [qrCamOpen, setQrCamOpen] = useState(false);
  const [qrNotice, setQrNotice] = useState<GreekQrReceiptResult | null>(null);
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [webViewProvider, setWebViewProvider] = useState<string | undefined>(undefined);
  const [webCamOpen, setWebCamOpen] = useState(false);

  const [manualName, setManualName] = useState('');
  const [manualCat, setManualCat] = useState<FoodCategory>('produce');
  const [manualQty, setManualQty] = useState('500');
  const [manualUnit, setManualUnit] = useState<BaseUnit>('g');
  const [manualKcal, setManualKcal] = useState('120');
  const [manualDays, setManualDays] = useState('7');
  const [manualZone, setManualZone] = useState<StorageLocation>('fridge');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleBarcodeLookup = async (raw: string) => {
    const code = raw.trim();
    if (!code) return;
    setBarcodeBusy(true);
    setBarcodeCamOpen(false);
    const res = await lookupBarcode(code, products, language);
    setBarcodeBusy(false);
    if (res.found && res.product) {
      setFoundProduct(res.product);
      setQtyInput(String(res.product.defaultPackageQty));
      setDaysInput(String(res.product.defaultShelfLifeDays));
    } else {
      setFoundProduct(null);
      notify(isEl ? `Δεν βρέθηκε: ${code}` : `Not found: ${code}`);
    }
  };

  const handleRapidScan = async (raw: string) => {
    const code = raw.trim();
    if (!code) return;
    const now = Date.now();
    if (lastScanRef.current.code === code && now - lastScanRef.current.at < 1800) return;
    lastScanRef.current = { code, at: now };
    setBarcodeBusy(true);
    try {
      const res = await lookupBarcode(code, products, language);
      if (res.found && res.product) {
        await addInventoryBatch({
          product: res.product,
          quantity: res.product.defaultPackageQty,
          expiresAt: addDays(new Date(), res.product.defaultShelfLifeDays).toISOString(),
        });
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
        const loc = localizeProductName(res.product, language);
        setRapidCount((c) => c + 1);
        setRapidLast(`+1 ${loc}`);
        notify(`⚡ +1 ${loc}`);
      } else {
        setRapidLast(isEl ? `Άγνωστο: ${code}` : `Unknown: ${code}`);
      }
    } finally {
      setBarcodeBusy(false);
    }
  };

  const runReceiptImage = async (uri: string, base64?: string | null) => {
    setReceiptBusy(true);
    setQrNotice(null);
    try {
      const res = await extractReceiptFromImage(uri, fullCatalog, { base64, lang: language });
      setReceiptText(res.rawText);
      setParsedReceipt(res.parsed);
      const label = res.engine === 'vlm_receipt_ocr' ? 'Vision AI' : res.engineLabel;
      notify(
        isEl
          ? `Βρέθηκαν ${res.parsed.lines.length} προϊόντα (${label})`
          : `Found ${res.parsed.lines.length} items (${label})`
      );
    } catch (err: any) {
      notify(err?.message || (isEl ? 'Σφάλμα ανάγνωσης.' : 'Could not read receipt.'));
    } finally {
      setReceiptBusy(false);
    }
  };

  const handleQrReceipt = async (raw: string) => {
    const val = raw.trim();
    if (!val || receiptBusy) return;
    setQrCamOpen(false);
    setBarcodeCamOpen(false);
    setReceiptBusy(true);
    setQrNotice(null);
    setReceiptText(val);
    try {
      const res = await fetchAndParseGreekQrReceipt(val, fullCatalog, language);
      if (res.status === 'parsed' && res.parsed) {
        setReceiptText(res.rawText || val);
        setParsedReceipt(res.parsed);
        notify(isEl ? res.messageEl : res.messageEn);
      } else {
        setParsedReceipt(null);
        setQrNotice(res);
        if (res.sourceUrl && /^https?:\/\//i.test(res.sourceUrl) && isNativeWebViewAvailable()) {
          setWebViewProvider(res.providerLabel);
          setWebViewUrl(res.sourceUrl);
        } else {
          notify(isEl ? res.messageEl : res.messageEn);
        }
      }
    } catch {
      notify(isEl ? 'Αποτυχία ανάγνωσης QR απόδειξης.' : 'Could not read receipt QR.');
    } finally {
      setReceiptBusy(false);
    }
  };

  const handleReceiptCamera = async () => {
    if (Platform.OS === 'web') {
      setWebCamOpen(true);
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      notify(isEl ? 'Απαιτείται άδεια κάμερας.' : 'Camera permission required.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.65,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runReceiptImage(res.assets[0].uri, res.assets[0].base64);
    }
  };

  const handleReceiptGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.55,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runReceiptImage(res.assets[0].uri, res.assets[0].base64);
    }
  };

  const handleParseText = async (overrideText?: string) => {
    const text = (overrideText ?? receiptText).trim();
    if (!text) return;
    if (/^https?:\/\/\S+$/i.test(text)) {
      await handleQrReceipt(text);
      return;
    }
    setQrNotice(null);
    setReceiptBusy(true);
    try {
      const parsed = await parseAndEnrichManualReceiptText(text, fullCatalog);
      setParsedReceipt(parsed);
    } finally {
      setReceiptBusy(false);
    }
  };

  return (
    <View style={styles.safe}>
      <KeyboardAwareContainer
        style={{ backgroundColor: 'transparent' }}
        contentContainerStyle={[
          styles.scroll,
          isDesktop && {
            maxWidth: 920,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: 28,
            paddingTop: 26,
            gap: 18,
          },
        ]}
      >
        <Text style={[styles.title, { color: palette.text }]}>{isEl ? 'Σάρωση' : 'Scan'}</Text>

        {toast && (
          <GlassCard variant="soft" contentStyle={styles.toastRow}>
            <Ionicons name="checkmark-circle" size={18} color={palette.primary} />
            <Text style={[styles.toastText, { color: palette.primary }]}>{toast}</Text>
          </GlassCard>
        )}

        <GlassCard noPadding style={styles.segmentShell} contentStyle={styles.segmentBar}>
          {(
            [
              { key: 'barcode', label: 'Barcode', icon: 'barcode-outline' },
              { key: 'receipt', label: isEl ? 'Απόδειξη' : 'Receipt', icon: 'receipt-outline' },
              { key: 'ai_food', label: isEl ? 'AI Φωτό' : 'AI Photo', icon: 'sparkles-outline' },
              { key: 'manual', label: isEl ? 'Νέο' : 'Manual', icon: 'add-circle-outline' },
            ] as const
          ).map((seg) => {
            const active = mode === seg.key;
            return (
              <Pressable
                key={seg.key}
                onPress={() => setMode(seg.key)}
                style={[styles.segmentBtn, active && { backgroundColor: palette.primary }]}
              >
                <Ionicons
                  name={seg.icon}
                  size={15}
                  color={active ? '#FFFFFF' : palette.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentLabel,
                    { color: active ? '#FFFFFF' : palette.textSecondary },
                  ]}
                >
                  {seg.label}
                </Text>
              </Pressable>
            );
          })}
        </GlassCard>

        {mode === 'ai_food' && <AiFoodPhotoScanner />}

        {mode === 'barcode' && (
          <View style={{ gap: 14 }}>
            <GlassCard>
              {barcodeCamOpen ? (
                <View style={styles.cameraBox}>
                  <CameraView
                    style={StyleSheet.absoluteFill}
                    barcodeScannerSettings={{
                      barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'],
                    }}
                    onBarcodeScanned={({ data, type }) => {
                      if (barcodeBusy || !data) return;
                      if (type === 'qr' || /[?&]sync=/i.test(data)) {
                        const code = extractSyncCodeFromInput(data);
                        if (code) {
                          setBarcodeCamOpen(false);
                          enableCloudSync(code)
                            .then((c) => notify(isEl ? `Cloud Sync: ${c}` : `Synced: ${c}`))
                            .catch(() => {});
                          return;
                        }
                      }
                      if (rapidFire) {
                        handleRapidScan(data);
                      } else {
                        setBarcodeInput(data);
                        handleBarcodeLookup(data);
                      }
                    }}
                  />
                  <View style={styles.reticle} />
                  {rapidFire && (
                    <View style={styles.rapidBanner}>
                      <Text style={{ color: '#38BDF8', fontWeight: '800', fontSize: 12 }}>
                        ⚡ {isEl ? `Συνεχές (+${rapidCount})` : `Rapid-Fire (+${rapidCount})`}
                      </Text>
                      {rapidLast ? (
                        <Text
                          numberOfLines={1}
                          style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11.5, maxWidth: 165 }}
                        >
                          {rapidLast}
                        </Text>
                      ) : null}
                    </View>
                  )}
                  <Pressable onPress={() => setBarcodeCamOpen(false)} style={styles.closeCamBtn}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
                      {isEl ? 'Κλείσιμο' : 'Close'}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={async () => {
                    try {
                      if (!camPerm?.granted) {
                        const res = await requestCamPerm();
                        if (!res.granted) {
                          notify(isEl ? 'Απαιτείται άδεια κάμερας.' : 'Camera permission required.');
                          return;
                        }
                      }
                      setBarcodeCamOpen(true);
                    } catch {
                      notify(isEl ? 'Η κάμερα δεν είναι διαθέσιμη.' : 'Camera unavailable.');
                    }
                  }}
                  style={[styles.cameraPrompt, { backgroundColor: palette.primarySoft }]}
                >
                  <Ionicons name="camera" size={28} color={palette.primary} />
                  <Text style={[styles.cameraPromptTitle, { color: palette.primary }]}>
                    {isEl ? 'Κάμερα Barcode' : 'Scan Barcode'}
                  </Text>
                </Pressable>
              )}

              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={() => {
                    setRapidFire((v) => !v);
                    setRapidCount(0);
                    setRapidLast(null);
                  }}
                  style={[
                    styles.secondaryBtn,
                    rapidFire && {
                      backgroundColor: palette.primarySoft,
                      borderColor: palette.primary,
                    },
                  ]}
                >
                  <Ionicons
                    name="flash"
                    size={16}
                    color={rapidFire ? palette.primary : palette.textSecondary}
                  />
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      { color: rapidFire ? palette.primary : palette.textSecondary },
                    ]}
                  >
                    {rapidFire
                      ? isEl
                        ? 'Συνεχής Σάρωση: ΕΝΕΡΓΗ'
                        : 'Rapid-Fire Mode: ON'
                      : isEl
                        ? 'Συνεχής Σάρωση (πολλά προϊόντα)'
                        : 'Rapid-Fire Mode (multi-scan)'}
                  </Text>
                </Pressable>
              )}

              <View style={styles.inputRow}>
                <TextInput
                  value={barcodeInput}
                  onChangeText={setBarcodeInput}
                  placeholder={isEl ? 'Barcode (520...)' : 'Enter barcode...'}
                  placeholderTextColor={palette.textMuted}
                  keyboardType="numeric"
                  style={[styles.input, { color: palette.text, flex: 1 }]}
                />
                <Pressable
                  onPress={() => handleBarcodeLookup(barcodeInput)}
                  style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
                >
                  {barcodeBusy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>{isEl ? 'Αναζήτηση' : 'Lookup'}</Text>
                  )}
                </Pressable>
              </View>

              <View style={styles.demoWrap}>
                {DEMO_BARCODES.map((b) => (
                  <Pressable
                    key={b.barcode}
                    onPress={() => {
                      setBarcodeInput(b.barcode);
                      handleBarcodeLookup(b.barcode);
                    }}
                    style={styles.demoChip}
                  >
                    <Text style={[styles.demoChipText, { color: palette.text }]}>{b.label}</Text>
                  </Pressable>
                ))}
              </View>
            </GlassCard>

            {foundProduct && (
              <GlassCard style={{ borderColor: palette.primary }}>
                <View style={{ gap: 2 }}>
                  <Text style={[styles.prodTitle, { color: palette.text }]}>
                    {localizeProductName(foundProduct, language)}
                  </Text>
                  <Text style={[styles.prodSub, { color: palette.textSecondary }]}>
                    {formatEur(foundProduct.avgUnitPrice, language)} · {foundProduct.kcalPer100}{' '}
                    kcal
                  </Text>
                </View>
                <View style={styles.fieldRow}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                      {isEl ? 'Ποσότητα' : 'Quantity'} ({foundProduct.defaultUnit})
                    </Text>
                    <TextInput
                      value={qtyInput}
                      onChangeText={setQtyInput}
                      keyboardType="numeric"
                      style={[styles.input, { color: palette.text }]}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                      {isEl ? 'Ημέρες' : 'Days'}
                    </Text>
                    <TextInput
                      value={daysInput}
                      onChangeText={setDaysInput}
                      keyboardType="numeric"
                      style={[styles.input, { color: palette.text }]}
                    />
                  </View>
                </View>
                <Pressable
                  onPress={async () => {
                    const qty = Math.max(1, parseFloat(qtyInput) || foundProduct.defaultPackageQty);
                    const days = Math.max(1, parseInt(daysInput, 10) || foundProduct.defaultShelfLifeDays);
                    await addInventoryBatch({
                      product: { ...foundProduct, defaultPackageQty: qty, defaultShelfLifeDays: days },
                      quantity: qty,
                      expiresAt: addDays(new Date(), days).toISOString(),
                    });
                    notify(
                      `+ ${localizeProductName(foundProduct, language)} (${formatQuantity(qty, foundProduct.defaultUnit)})`
                    );
                    setFoundProduct(null);
                    setBarcodeInput('');
                  }}
                  style={[styles.fullBtn, { backgroundColor: palette.primary }]}
                >
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {isEl ? 'Προσθήκη' : 'Add to Pantry'}
                  </Text>
                </Pressable>
              </GlassCard>
            )}
          </View>
        )}

        {mode === 'receipt' && (
          <View style={{ gap: 14 }}>
            <GlassCard>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {isEl ? 'Απόδειξη (Cloudflare AI OCR + QR)' : 'Receipt (Cloudflare AI OCR + QR)'}
              </Text>

              {qrCamOpen && Platform.OS !== 'web' && (
                <View style={styles.cameraBox}>
                  <CameraView
                    style={StyleSheet.absoluteFill}
                    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                    onBarcodeScanned={({ data }) => {
                      if (data && !receiptBusy) handleQrReceipt(data);
                    }}
                  />
                  <View style={styles.reticle} />
                  <Pressable onPress={() => setQrCamOpen(false)} style={styles.closeCamBtn}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
                      {isEl ? 'Κλείσιμο' : 'Close'}
                    </Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.fieldRow}>
                <Pressable
                  onPress={handleReceiptCamera}
                  disabled={receiptBusy}
                  style={[
                    styles.fullBtn,
                    { flex: 1, backgroundColor: palette.primary, opacity: receiptBusy ? 0.6 : 1 },
                  ]}
                >
                  {receiptBusy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="camera-outline" size={17} color="#FFFFFF" />
                  )}
                  <Text style={styles.primaryBtnText}>{isEl ? 'Κάμερα' : 'Camera'}</Text>
                </Pressable>

                {Platform.OS !== 'web' && (
                  <Pressable
                    onPress={async () => {
                      if (!camPerm?.granted) {
                        const res = await requestCamPerm();
                        if (!res.granted) return;
                      }
                      setQrCamOpen((v) => !v);
                    }}
                    disabled={receiptBusy}
                    style={[styles.secondaryBtn, { flex: 0.85, opacity: receiptBusy ? 0.6 : 1 }]}
                  >
                    <Ionicons name="qr-code-outline" size={17} color={palette.primary} />
                    <Text style={[styles.secondaryBtnText, { color: palette.primary }]}>QR</Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={handleReceiptGallery}
                  disabled={receiptBusy}
                  style={[styles.secondaryBtn, { flex: 1, opacity: receiptBusy ? 0.6 : 1 }]}
                >
                  <Ionicons name="image-outline" size={17} color={palette.text} />
                  <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
                    {isEl ? 'Συλλογή' : 'Photo'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.demoWrap}>
                {SAMPLE_RECEIPTS.map((sr) => (
                  <Pressable
                    key={sr.id}
                    onPress={() => {
                      setReceiptText(sr.rawText);
                      handleParseText(sr.rawText);
                    }}
                    style={styles.demoChip}
                  >
                    <Text style={[styles.demoChipText, { color: palette.text }]}>{sr.label}</Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={receiptText}
                onChangeText={setReceiptText}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                placeholder={
                  isEl
                    ? 'Κείμενο απόδειξης ή link QR (π.χ. epsilondata.gr)...'
                    : 'Paste receipt text or QR link (e.g. epsilondata.gr)...'
                }
                placeholderTextColor={palette.textMuted}
                style={[styles.receiptInput, { color: palette.text }]}
              />

              <Pressable
                onPress={() => handleParseText()}
                disabled={receiptBusy}
                style={[
                  styles.fullBtn,
                  { backgroundColor: palette.primary, opacity: receiptBusy ? 0.6 : 1 },
                ]}
              >
                {receiptBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="sparkles" size={16} color="#FFFFFF" />
                )}
                <Text style={styles.primaryBtnText}>{isEl ? 'Ανάλυση' : 'Parse'}</Text>
              </Pressable>
            </GlassCard>

            {qrNotice && (
              <GlassCard style={{ borderColor: palette.warning }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="qr-code-outline" size={20} color={palette.warning} />
                  <Text style={[styles.cardTitle, { color: palette.text, flex: 1 }]}>
                    {qrNotice.providerLabel}
                  </Text>
                </View>
                <Text style={{ color: palette.textSecondary, fontSize: 13, fontWeight: '600' }}>
                  {isEl ? qrNotice.messageEl : qrNotice.messageEn}
                </Text>
                {qrNotice.sourceUrl ? (
                  <View style={styles.fieldRow}>
                    {isNativeWebViewAvailable() && (
                      <Pressable
                        onPress={() => {
                          setWebViewProvider(qrNotice.providerLabel);
                          setWebViewUrl(qrNotice.sourceUrl);
                        }}
                        style={[styles.fullBtn, { flex: 1, backgroundColor: palette.primary }]}
                      >
                        <Ionicons name="browsers-outline" size={16} color="#FFFFFF" />
                        <Text style={styles.primaryBtnText}>WebView</Text>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() => Linking.openURL(qrNotice.sourceUrl).catch(() => {})}
                      style={[styles.secondaryBtn, { flex: 1, borderColor: palette.primary }]}
                    >
                      <Ionicons name="open-outline" size={16} color={palette.primary} />
                      <Text style={[styles.secondaryBtnText, { color: palette.primary }]}>
                        Browser
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </GlassCard>
            )}

            {parsedReceipt && (
              <GlassCard style={{ borderColor: palette.primary }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {parsedReceipt.merchantName}
                  </Text>
                  <Text style={[styles.priceText, { color: palette.primary }]}>
                    {formatEur(parsedReceipt.total, language)}
                  </Text>
                </View>

                <View style={{ gap: 8 }}>
                  {parsedReceipt.lines.map((line) => (
                    <Pressable
                      key={line.id}
                      onPress={() =>
                        setParsedReceipt((prev) =>
                          prev
                            ? {
                                ...prev,
                                lines: prev.lines.map((l) =>
                                  l.id === line.id ? { ...l, selected: !l.selected } : l
                                ),
                              }
                            : null
                        )
                      }
                      style={[styles.parsedRow, { opacity: line.selected ? 1 : 0.45 }]}
                    >
                      <Ionicons
                        name={line.selected ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={line.selected ? palette.primary : palette.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.parsedName, { color: palette.text }]}>
                          {line.matchedProductId
                            ? localizeProductName(
                                { id: line.matchedProductId, name: line.normalizedName },
                                language
                              )
                            : line.normalizedName}
                        </Text>
                        <Text style={[styles.parsedSub, { color: palette.textSecondary }]}>
                          {formatQuantity(line.quantity, line.unit)}
                        </Text>
                      </View>
                      <Text style={[styles.priceText, { color: palette.text }]}>
                        {formatEur(line.price, language)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={async () => {
                    const count = await importParsedReceipt(parsedReceipt, receiptText);
                    notify(isEl ? `Προστέθηκαν ${count} προϊόντα` : `Added ${count} items`);
                    setParsedReceipt(null);
                  }}
                  style={[styles.fullBtn, { backgroundColor: palette.primary }]}
                >
                  <Ionicons name="download-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {isEl
                      ? `Εισαγωγή (${parsedReceipt.lines.filter((l) => l.selected).length})`
                      : `Import (${parsedReceipt.lines.filter((l) => l.selected).length})`}
                  </Text>
                </Pressable>
              </GlassCard>
            )}
          </View>
        )}

        {mode === 'manual' && (
          <GlassCard>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {isEl ? 'Νέο Προϊόν' : 'New Item'}
            </Text>
            <TextInput
              value={manualName}
              onChangeText={setManualName}
              placeholder={isEl ? 'Όνομα προϊόντος' : 'Item name'}
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text }]}
            />
            <View style={styles.demoWrap}>
              {(
                ['produce', 'dairy', 'protein', 'grains', 'bakery', 'beverages', 'pantry'] as FoodCategory[]
              ).map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => {
                    setManualCat(cat);
                    setManualZone(CATEGORY_PRIORS[cat].defaultStorage);
                    setManualDays(String(CATEGORY_PRIORS[cat].defaultShelfLifeDays));
                    setManualKcal(String(CATEGORY_PRIORS[cat].defaultKcalPer100));
                  }}
                  style={[
                    styles.demoChip,
                    manualCat === cat && {
                      backgroundColor: palette.primary,
                      borderColor: palette.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.demoChipText,
                      { color: manualCat === cat ? '#FFFFFF' : palette.text },
                    ]}
                  >
                    {localizeCategory(cat, language)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.fieldRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                  {isEl ? 'Ποσότητα' : 'Quantity'}
                </Text>
                <TextInput
                  value={manualQty}
                  onChangeText={setManualQty}
                  keyboardType="numeric"
                  style={[styles.input, { color: palette.text }]}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                  {isEl ? 'Μονάδα' : 'Unit'}
                </Text>
                <View style={styles.unitRow}>
                  {(['g', 'ml', 'count'] as BaseUnit[]).map((u) => (
                    <Pressable
                      key={u}
                      onPress={() => setManualUnit(u)}
                      style={[
                        styles.unitBtn,
                        {
                          backgroundColor:
                            manualUnit === u ? palette.primary : 'rgba(255, 255, 255, 0.72)',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: manualUnit === u ? '#FFFFFF' : palette.text,
                        }}
                      >
                        {u === 'count' && isEl ? 'τεμ' : u}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
            <View style={styles.fieldRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>kcal</Text>
                <TextInput
                  value={manualKcal}
                  onChangeText={setManualKcal}
                  keyboardType="numeric"
                  style={[styles.input, { color: palette.text }]}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                  {isEl ? 'Ημέρες' : 'Days'}
                </Text>
                <TextInput
                  value={manualDays}
                  onChangeText={setManualDays}
                  keyboardType="numeric"
                  style={[styles.input, { color: palette.text }]}
                />
              </View>
            </View>
            <Pressable
              onPress={async () => {
                if (!manualName.trim()) {
                  notify(isEl ? 'Εισάγετε όνομα.' : 'Enter an item name.');
                  return;
                }
                const prior = CATEGORY_PRIORS[manualCat];
                const qty = Math.max(1, parseFloat(manualQty) || 1);
                const days = Math.max(1, parseInt(manualDays, 10) || prior.defaultShelfLifeDays);
                const kcal = Math.max(0, parseFloat(manualKcal) || prior.defaultKcalPer100);
                const prod: Product = {
                  id: `prod_custom_${Date.now()}`,
                  barcode: null,
                  name: manualName.trim(),
                  brand: isEl ? 'Δικό μου' : 'Custom',
                  category: manualCat,
                  defaultUnit: manualUnit,
                  defaultPackageQty: qty,
                  servingSize: manualUnit === 'count' ? 1 : Math.round(qty / 4),
                  servingLabel: manualUnit === 'count' ? '1 τεμ.' : '1 μερίδα',
                  kcalPer100: kcal,
                  proteinPer100: 8,
                  carbsPer100: 15,
                  fatPer100: 4,
                  fiberPer100: 2,
                  defaultShelfLifeDays: days,
                  storageLocation: manualZone,
                  avgUnitPrice: 2.8,
                  aisle: prior.defaultAisle,
                  isStaple: false,
                  updatedAt: new Date().toISOString(),
                };
                await addInventoryBatch({
                  product: prod,
                  quantity: qty,
                  storageLocation: manualZone,
                  expiresAt: addDays(new Date(), days).toISOString(),
                });
                notify(`+ ${prod.name}`);
                setManualName('');
              }}
              style={[styles.fullBtn, { backgroundColor: palette.primary }]}
            >
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>{isEl ? 'Αποθήκευση' : 'Save'}</Text>
            </Pressable>
          </GlassCard>
        )}
      </KeyboardAwareContainer>

      <GreekQrReceiptWebViewModal
        visible={Boolean(webViewUrl)}
        url={webViewUrl}
        providerLabel={webViewProvider}
        language={language}
        onClose={() => setWebViewUrl(null)}
        onExtracted={async (payload) => {
          setWebViewUrl(null);
          setQrNotice(null);
          if (payload.type === 'text') {
            setReceiptText(payload.text);
            setReceiptBusy(true);
            try {
              const parsed = await parseAndEnrichManualReceiptText(payload.text, fullCatalog);
              setParsedReceipt(parsed);
              notify(
                isEl
                  ? `Βρέθηκαν ${parsed.lines.length} προϊόντα (QR WebView)`
                  : `Found ${parsed.lines.length} items (QR WebView)`
              );
            } finally {
              setReceiptBusy(false);
            }
          } else if (payload.type === 'image') {
            await runReceiptImage(`data:image/jpeg;base64,${payload.base64}`, payload.base64);
          }
        }}
      />

      <WebCameraCaptureModal
        visible={webCamOpen}
        language={language}
        title={isEl ? 'Φωτογραφία Απόδειξης' : 'Receipt Photo'}
        quality={0.65}
        onClose={() => setWebCamOpen(false)}
        onCaptured={(dataUrl, b64) => {
          setWebCamOpen(false);
          runReceiptImage(dataUrl, b64);
        }}
        onFallbackGallery={handleReceiptGallery}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  toastRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  toastText: { fontSize: 13, fontWeight: '700', flex: 1 },
  segmentShell: { borderRadius: Radii.md },
  segmentBar: { flexDirection: 'row', padding: 5, gap: 4 },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: Radii.sm + 2,
  },
  segmentLabel: { fontSize: 12, fontWeight: '800' },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cameraBox: {
    height: 210,
    borderRadius: Radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  reticle: { width: '72%', height: 92, borderWidth: 2, borderColor: '#00E0A4', borderRadius: 12 },
  rapidBanner: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  closeCamBtn: {
    position: 'absolute',
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
  },
  cameraPrompt: { borderRadius: Radii.md, paddingVertical: 22, alignItems: 'center', gap: 6 },
  cameraPromptTitle: { fontSize: 15, fontWeight: '800' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    fontWeight: '500',
  },
  primaryBtn: { paddingHorizontal: 16, height: 44, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.76)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
  fullBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 44, borderRadius: Radii.md },
  demoWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  demoChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  demoChipText: { fontSize: 12, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  prodTitle: { fontSize: 16, fontWeight: '800' },
  prodSub: { fontSize: 12, fontWeight: '600' },
  fieldRow: { flexDirection: 'row', gap: 10 },
  fieldLabel: { fontSize: 11, fontWeight: '700' },
  receiptInput: {
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.76)',
    borderRadius: Radii.md,
    padding: 12,
    minHeight: 110,
    fontSize: 13,
    fontFamily: 'monospace',
  },
  parsedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
  },
  parsedName: { fontSize: 14, fontWeight: '700' },
  parsedSub: { fontSize: 12, fontWeight: '600' },
  priceText: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unitRow: { flexDirection: 'row', gap: 6, height: 44 },
  unitBtn: { flex: 1, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
});
