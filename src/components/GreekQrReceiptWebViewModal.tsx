import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppLanguage } from '../domain/types';
import { Radii, Spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

let NativeWebView: any = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NativeWebView = require('react-native-webview').WebView;
  } catch {
    NativeWebView = null;
  }
}

export function isNativeWebViewAvailable(): boolean {
  return Platform.OS !== 'web' && Boolean(NativeWebView);
}

const EXTRACT_JS = `
(function() {
  try {
    function send(obj) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }
    function collectDocs(rootDoc) {
      var docs = [rootDoc];
      try {
        var frames = rootDoc.querySelectorAll('iframe');
        for (var i = 0; i < frames.length; i++) {
          try { if (frames[i].contentDocument) docs.push(frames[i].contentDocument); } catch (e) {}
        }
      } catch (e) {}
      return docs;
    }
    var docs = collectDocs(document);
    var pdfLines = [];
    for (var d = 0; d < docs.length; d++) {
      var spans = docs[d].querySelectorAll('.textLayer span, .textLayer div');
      if (spans && spans.length >= 10) {
        var items = [];
        for (var s = 0; s < spans.length; s++) {
          var t = (spans[s].textContent || '').trim();
          if (!t) continue;
          var r = spans[s].getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          items.push({ t: t, y: Math.round(r.top / 4) * 4, x: Math.round(r.left) });
        }
        items.sort(function(a, b) { return a.y - b.y || a.x - b.x; });
        var curY = null, curLine = [];
        for (var k = 0; k < items.length; k++) {
          if (curY === null || Math.abs(items[k].y - curY) <= 6) {
            curLine.push(items[k].t);
            if (curY === null) curY = items[k].y;
          } else {
            pdfLines.push(curLine.join(' '));
            curLine = [items[k].t];
            curY = items[k].y;
          }
        }
        if (curLine.length) pdfLines.push(curLine.join(' '));
      }
    }
    var pdfText = pdfLines.join('\\n').trim();
    if (pdfText.length >= 40 && /\\d+[,.]\\d{2}/.test(pdfText)) {
      send({ type: 'text', text: pdfText });
      return;
    }
    var bodyTexts = [];
    for (var d2 = 0; d2 < docs.length; d2++) {
      var txt = (docs[d2].body && docs[d2].body.innerText) ? docs[d2].body.innerText.trim() : '';
      if (txt) bodyTexts.push(txt);
    }
    var combinedText = bodyTexts.join('\\n').trim();
    var priceMatches = combinedText.match(/\\b\\d{1,3}[,.]\\d{2}\\b/g) || [];
    var looksLikeCloudflare = /verify you are human|just a moment|checking your browser|cloudflare|turnstile/i.test(combinedText);
    if (!looksLikeCloudflare && combinedText.length >= 50 && priceMatches.length >= 2) {
      send({ type: 'text', text: combinedText });
      return;
    }
    var bestCanvas = null, bestArea = 0;
    for (var d3 = 0; d3 < docs.length; d3++) {
      var canvases = docs[d3].querySelectorAll('canvas');
      for (var c = 0; c < canvases.length; c++) {
        var cv = canvases[c];
        var area = (cv.width || 0) * (cv.height || 0);
        if (area > bestArea && cv.width >= 200 && cv.height >= 200) {
          bestArea = area;
          bestCanvas = cv;
        }
      }
    }
    if (bestCanvas) {
      try {
        var dataUrl = bestCanvas.toDataURL('image/jpeg', 0.88);
        if (dataUrl && dataUrl.length > 2000) {
          send({ type: 'image', base64: dataUrl.replace(/^data:image\\/[\\w+.-]+;base64,/, '') });
          return;
        }
      } catch (e) {}
    }
    send({ type: 'empty', looksLikeCloudflare: looksLikeCloudflare });
  } catch (err) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: String(err) }));
    }
  }
})();
true;
`;

interface Props {
  visible: boolean;
  url: string | null;
  providerLabel?: string;
  language: AppLanguage;
  onClose: () => void;
  onExtracted: (payload: { type: 'text'; text: string } | { type: 'image'; base64: string }) => void;
}

export function GreekQrReceiptWebViewModal({
  visible,
  url,
  providerLabel,
  language,
  onClose,
  onExtracted,
}: Props) {
  const { palette } = useTheme();
  const isEl = language === 'el';
  const webRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  if (!visible || !url) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={palette.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[styles.headerTitle, { color: palette.text }]}>
              {providerLabel || (isEl ? 'Ψηφιακή Απόδειξη QR' : 'Digital QR Receipt')}
            </Text>
            <Text numberOfLines={1} style={[styles.headerSub, { color: palette.textMuted }]}>
              {isEl ? 'Ολοκληρώστε τον έλεγχο & πατήστε Εισαγωγή' : 'Complete check & tap Import'}
            </Text>
          </View>
          <Pressable
            onPress={() => Linking.openURL(url).catch(() => {})}
            style={styles.iconBtn}
            accessibilityLabel="Open in browser"
          >
            <Ionicons name="open-outline" size={20} color={palette.primary} />
          </Pressable>
        </View>

        {NativeWebView ? (
          <>
            <View style={styles.webWrap}>
              <NativeWebView
                ref={webRef}
                source={{ uri: url }}
                javaScriptEnabled
                domStorageEnabled
                sharedCookiesEnabled
                thirdPartyCookiesEnabled
                originWhitelist={['*']}
                setSupportMultipleWindows={false}
                userAgent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
                onLoadStart={() => setLoading(true)}
                onLoadEnd={() => setLoading(false)}
                onMessage={(ev: any) => {
                  setExtracting(false);
                  try {
                    const msg = JSON.parse(ev.nativeEvent.data);
                    if (msg?.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
                      onExtracted({ type: 'text', text: msg.text.trim() });
                      return;
                    }
                    if (msg?.type === 'image' && typeof msg.base64 === 'string' && msg.base64.length > 200) {
                      onExtracted({ type: 'image', base64: msg.base64 });
                      return;
                    }
                    setHint(
                      msg?.looksLikeCloudflare
                        ? isEl
                          ? 'Ολοκληρώστε πρώτα τον έλεγχο ασφαλείας και περιμένετε να εμφανιστεί η απόδειξη.'
                          : 'Complete the security check first and wait for the receipt to appear.'
                        : isEl
                          ? 'Η απόδειξη φορτώνει ακόμα. Περιμένετε 2-3 δευτ. και πατήστε ξανά «Εισαγωγή».'
                          : 'Receipt is still loading. Wait 2-3 seconds and tap "Import" again.'
                    );
                  } catch {
                    setHint(
                      isEl
                        ? 'Δεν βρέθηκαν δεδομένα ακόμα. Περιμένετε να ανοίξει η απόδειξη.'
                        : 'No receipt data yet. Wait for the receipt to finish loading.'
                    );
                  }
                }}
                style={{ flex: 1 }}
              />
              {loading && (
                <View style={styles.loadingPill}>
                  <ActivityIndicator size="small" color={palette.primary} />
                  <Text style={[styles.loadingText, { color: palette.text }]}>
                    {isEl ? 'Φόρτωση...' : 'Loading...'}
                  </Text>
                </View>
              )}
            </View>

            {hint && (
              <View style={[styles.hintBar, { backgroundColor: 'rgba(245, 158, 11, 0.14)' }]}>
                <Ionicons name="information-circle-outline" size={16} color={palette.warning} />
                <Text style={[styles.hintText, { color: palette.text }]}>{hint}</Text>
              </View>
            )}

            <View style={[styles.footer, { borderTopColor: palette.border }]}>
              <Pressable
                onPress={() => {
                  if (webRef.current && !extracting) {
                    setExtracting(true);
                    setHint(null);
                    webRef.current.injectJavaScript(EXTRACT_JS);
                    setTimeout(() => setExtracting(false), 6000);
                  }
                }}
                disabled={extracting}
                style={[styles.importBtn, { backgroundColor: palette.primary, opacity: extracting ? 0.65 : 1 }]}
              >
                {extracting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="download-outline" size={19} color="#FFFFFF" />
                )}
                <Text style={styles.importBtnText}>
                  {isEl ? 'Εισαγωγή Απόδειξης' : 'Import Receipt'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.fallbackBox}>
            <Ionicons name="globe-outline" size={44} color={palette.primary} />
            <Text style={[styles.fallbackTitle, { color: palette.text }]}>
              {isEl ? 'Άνοιγμα στον Browser' : 'Open Receipt in Browser'}
            </Text>
            <Text style={[styles.fallbackSub, { color: palette.textSecondary }]}>
              {isEl
                ? 'Ανοίξτε τον σύνδεσμο απόδειξης στον browser για προβολή ή αντιγραφή.'
                : 'Open the receipt link in your browser to view or copy items.'}
            </Text>
            <Pressable
              onPress={() => Linking.openURL(url).catch(() => {})}
              style={[styles.importBtn, { backgroundColor: palette.primary, paddingHorizontal: 24 }]}
            >
              <Ionicons name="open-outline" size={18} color="#FFFFFF" />
              <Text style={styles.importBtnText}>
                {isEl ? 'Άνοιγμα στον Browser' : 'Open in Browser'}
              </Text>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.06)',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 168, 132, 0.12)',
  },
  headerTitle: { fontSize: 15, fontWeight: '800' },
  headerSub: { fontSize: 11.5, fontWeight: '600' },
  webWrap: { flex: 1, position: 'relative' },
  loadingPill: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  loadingText: { fontSize: 12, fontWeight: '700' },
  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  hintText: { flex: 1, fontSize: 12, fontWeight: '600' },
  footer: { padding: Spacing.md, borderTopWidth: 1 },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radii.full,
  },
  importBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  fallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 14,
  },
  fallbackTitle: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  fallbackSub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
});
