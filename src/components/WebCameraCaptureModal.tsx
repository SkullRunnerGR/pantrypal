import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppLanguage } from '../domain/types';
import { Radii, Spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

interface Props {
  visible: boolean;
  language: AppLanguage;
  title?: string;
  quality?: number;
  onClose: () => void;
  onCaptured: (dataUrl: string, base64: string) => void;
  onFallbackGallery?: () => void;
}

export function WebCameraCaptureModal({
  visible,
  language,
  title,
  quality = 0.78,
  onClose,
  onCaptured,
  onFallbackGallery,
}: Props) {
  const { palette } = useTheme();
  const isEl = language === 'el';
  const videoRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) {
      stopStream();
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      stopStream();
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setLoading(false);
        setError(
          isEl
            ? 'Ο browser δεν υποστηρίζει ζωντανή κάμερα.'
            : 'This browser does not support live camera access.'
        );
        return;
      }
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facing }, width: { ideal: 1600 }, height: { ideal: 1200 } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play?.().catch(() => {});
        }
        setLoading(false);
      } catch {
        if (!cancelled) {
          setLoading(false);
          setError(
            isEl
              ? 'Δεν δόθηκε πρόσβαση στην κάμερα. Ελέγξτε τις άδειες του browser.'
              : 'Camera permission denied or no camera found.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [visible, facing, isEl]);

  if (!visible || Platform.OS !== 'web') return null;

  const handleClose = () => {
    stopStream();
    onClose();
  };

  const handleCapture = () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) return;
    const scale = Math.min(1, 1600 / Math.max(vid.videoWidth, vid.videoHeight));
    const w = Math.round(vid.videoWidth * scale);
    const h = Math.round(vid.videoHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const b64 = dataUrl.replace(/^data:image\/[\w+.-]+;base64,/, '');
    stopStream();
    onCaptured(dataUrl, b64);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>{title || (isEl ? 'Κάμερα' : 'Camera')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
                style={styles.iconBtn}
                accessibilityLabel="Switch camera"
              >
                <Ionicons name="camera-reverse-outline" size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable onPress={handleClose} style={styles.iconBtn}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          <View style={styles.videoBox}>
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="videocam-off-outline" size={38} color="#F87171" />
                <Text style={styles.errorText}>{error}</Text>
                {onFallbackGallery && (
                  <Pressable
                    onPress={() => {
                      handleClose();
                      onFallbackGallery();
                    }}
                    style={[styles.captureBtn, { backgroundColor: palette.primary, paddingHorizontal: 20 }]}
                  >
                    <Ionicons name="image-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.captureText}>
                      {isEl ? 'Επιλογή από Συλλογή' : 'Choose from Gallery'}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <>
                {React.createElement('video', {
                  ref: videoRef,
                  autoPlay: true,
                  playsInline: true,
                  muted: true,
                  style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
                })}
                {loading && (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#FFFFFF" />
                    <Text style={styles.loadingText}>
                      {isEl ? 'Άνοιγμα κάμερας...' : 'Opening camera...'}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>

          {!error && (
            <View style={styles.footer}>
              <Pressable onPress={handleClose} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{isEl ? 'Άκυρο' : 'Cancel'}</Text>
              </Pressable>
              <Pressable
                onPress={handleCapture}
                disabled={loading}
                style={[styles.captureBtn, { backgroundColor: palette.primary, opacity: loading ? 0.55 : 1 }]}
              >
                <Ionicons name="camera" size={20} color="#FFFFFF" />
                <Text style={styles.captureText}>{isEl ? 'Λήψη' : 'Capture'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: '#0F172A',
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBox: {
    width: '100%',
    aspectRatio: 4 / 3,
    maxHeight: 460,
    backgroundColor: '#020617',
    position: 'relative',
    overflow: 'hidden',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(2, 6, 23, 0.6)',
  },
  loadingText: { color: '#E2E8F0', fontSize: 13, fontWeight: '700' },
  errorBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  errorText: { color: '#F8FAFC', fontSize: 14, textAlign: 'center', lineHeight: 20 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: Spacing.md,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  cancelText: { color: '#E2E8F0', fontSize: 14, fontWeight: '700' },
  captureBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radii.full,
  },
  captureText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
