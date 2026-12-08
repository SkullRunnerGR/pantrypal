import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Badge } from './Badge';
import { MealType } from '../domain/types';
import {
  analyzeFoodPhoto,
  calculateDishNutrition,
  FOOD_DISH_CATALOG,
  FoodDishProfile,
  FoodPhotoPrediction,
} from '../services/foodPhotoAiService';
import { usePantry } from '../store/PantryContext';
import { Radii, Spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function AiFoodPhotoScanner({
  onMealLogged,
}: {
  onMealLogged?: (title: string, kcal: number) => void;
}) {
  const { palette } = useTheme();
  const { language, logMeal } = usePantry();
  const isEl = language === 'el';

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [prediction, setPrediction] = useState<FoodPhotoPrediction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dishTitle, setDishTitle] = useState('');
  const [portionG, setPortionG] = useState('280');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [loggedBanner, setLoggedBanner] = useState<string | null>(null);

  const numericPortion = Math.max(15, parseFloat(portionG) || 250);

  const computedNutrition = useMemo(() => {
    if (!prediction) return { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 };
    return calculateDishNutrition(prediction, numericPortion);
  }, [prediction, numericPortion]);

  const selectDish = (dish: FoodDishProfile, engineLabel = 'Quick Dish') => {
    setErrorMsg(null);
    setPrediction({
      ...dish,
      isFood: true,
      confidence: 1,
      engineLabel,
    });
    setDishTitle(isEl ? dish.nameEl : dish.nameEn);
    setPortionG(String(dish.portionG));
    setMealType(dish.defaultMealType);
  };

  const runAnalysis = async (uri: string, base64?: string | null) => {
    setPhotoUri(uri);
    setBusy(true);
    setErrorMsg(null);
    setPrediction(null);
    setLoggedBanner(null);

    try {
      const res = await analyzeFoodPhoto(uri, { base64, lang: language });
      if (res.isFood) {
        setPrediction(res);
        setDishTitle(isEl ? res.nameEl : res.nameEn);
        setPortionG(String(res.portionG));
        setMealType(res.defaultMealType);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      } else {
        setErrorMsg(isEl ? res.reasonEl || 'Δεν εντοπίστηκε φαγητό.' : res.reasonEn || 'No food detected.');
      }
    } catch {
      setErrorMsg(
        isEl
          ? 'Αποτυχία ανάλυσης. Δοκιμάστε ξανά ή επιλέξτε Γρήγορο Πιάτο.'
          : 'Analysis failed. Try again or pick a Quick Dish below.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCamera = async () => {
    if (Platform.OS === 'web') return handleGallery();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setErrorMsg(isEl ? 'Απαιτείται άδεια κάμερας.' : 'Camera permission is required.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.72,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runAnalysis(res.assets[0].uri, res.assets[0].base64);
    }
  };

  const handleGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.72,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runAnalysis(res.assets[0].uri, res.assets[0].base64);
    }
  };

  const handleLogPrediction = async () => {
    if (!prediction) return;
    const label = dishTitle.trim() || (isEl ? prediction.nameEl : prediction.nameEn);
    await logMeal({
      mealType,
      title: `${label} (${Math.round(numericPortion)}g)`,
      deductFromPantry: false,
      ingredients: [
        {
          productId: null,
          name: label,
          quantity: Math.round(numericPortion),
          unit: 'g',
          customNutrition: computedNutrition,
        },
      ],
    });
    setLoggedBanner(`${label} · +${computedNutrition.kcal} kcal`);
    onMealLogged?.(label, computedNutrition.kcal);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: palette.text }]}>
            {isEl ? 'AI Ανάλυση Φωτογραφίας Φαγητού' : 'AI Food Photo Calorie Scanner'}
          </Text>
          <Text style={[styles.sub, { color: palette.textSecondary }]}>
            {isEl
              ? 'Φωτογραφίστε το πιάτο σας για άμεση εκτίμηση θερμίδων & μακροθρεπτικών.'
              : 'Snap any plate for instant calorie, protein, carb & fat estimation.'}
          </Text>
        </View>
        <Badge label="Cloudflare AI" tone="primary" />
      </View>

      <View style={styles.btnRow}>
        <Pressable onPress={handleCamera} style={[styles.primaryBtn, { backgroundColor: palette.primary }]}>
          <Ionicons name="camera" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>{isEl ? 'Κάμερα' : 'Take Photo'}</Text>
        </Pressable>
        <Pressable
          onPress={handleGallery}
          style={[styles.secondaryBtn, { backgroundColor: palette.primarySoft, borderColor: palette.primary }]}>
          <Ionicons name="images-outline" size={18} color={palette.primary} />
          <Text style={[styles.secondaryBtnText, { color: palette.primary }]}>
            {isEl ? 'Συλλογή' : 'Upload Photo'}
          </Text>
        </Pressable>
      </View>

      {photoUri && (
        <Image source={{ uri: photoUri }} style={styles.preview} resizeMode="cover" />
      )}

      {busy && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={palette.primary} />
          <Text style={{ color: palette.textSecondary, fontWeight: '600', fontSize: 13 }}>
            {isEl ? 'Ανάλυση με Cloudflare Workers AI Vision...' : 'Analyzing with Cloudflare Workers AI Vision...'}
          </Text>
        </View>
      )}

      {errorMsg && (
        <View style={[styles.banner, { backgroundColor: palette.warningSoft }]}>
          <Text style={{ color: palette.warning, fontWeight: '600', fontSize: 13 }}>{errorMsg}</Text>
        </View>
      )}

      {loggedBanner && (
        <View style={[styles.banner, { backgroundColor: palette.successSoft }]}>
          <Text style={{ color: palette.success, fontWeight: '700', fontSize: 13 }}>
            ✓ {isEl ? 'Καταχωρήθηκε:' : 'Logged:'} {loggedBanner}
          </Text>
        </View>
      )}

      {prediction && (
        <View style={[styles.resultBox, { backgroundColor: palette.background, borderColor: palette.borderSubtle }]}>
          <View style={styles.headerRow}>
            <Badge label={prediction.engineLabel} tone="success" />
            <Text style={{ color: palette.primary, fontWeight: '800', fontSize: 18 }}>
              {computedNutrition.kcal} kcal
            </Text>
          </View>

          <View style={styles.inputRow}>
            <TextInput
              value={dishTitle}
              onChangeText={setDishTitle}
              style={[styles.input, { flex: 2, color: palette.text, borderColor: palette.borderSubtle }]}
              placeholder={isEl ? 'Όνομα πιάτου' : 'Dish name'}
              placeholderTextColor={palette.textMuted}
            />
            <TextInput
              value={portionG}
              onChangeText={setPortionG}
              keyboardType="numeric"
              style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.borderSubtle }]}
              placeholder="g"
              placeholderTextColor={palette.textMuted}
            />
          </View>

          <View style={styles.macroRow}>
            <Text style={[styles.macroTxt, { color: palette.protein }]}>P {computedNutrition.proteinG}g</Text>
            <Text style={[styles.macroTxt, { color: palette.carbs }]}>C {computedNutrition.carbsG}g</Text>
            <Text style={[styles.macroTxt, { color: palette.fat }]}>F {computedNutrition.fatG}g</Text>
            <Text style={[styles.macroTxt, { color: palette.fiber }]}>Fib {computedNutrition.fiberG}g</Text>
          </View>

          {prediction.detectedIngredients && prediction.detectedIngredients.length > 0 && (
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              {isEl ? 'Υλικά: ' : 'Detected: '}
              {prediction.detectedIngredients.join(', ')}
            </Text>
          )}

          <Pressable onPress={handleLogPrediction} style={[styles.primaryBtn, { backgroundColor: palette.primary }]}>
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              {isEl ? 'Καταγραφή Γεύματος' : 'Log AI Meal'}
            </Text>
          </Pressable>
        </View>
      )}

      <Text style={[styles.quickLabel, { color: palette.textMuted }]}>
        {isEl ? 'Γρήγορα Ελληνικά & Μεσογειακά Πιάτα (1 πάτημα)' : 'Quick Greek & Mediterranean Dishes (1-tap)'}
      </Text>
      <View style={styles.chipWrap}>
        {FOOD_DISH_CATALOG.slice(0, 8).map((dish) => (
          <Pressable
            key={dish.id}
            onPress={() => selectDish(dish)}
            style={[styles.chip, { backgroundColor: palette.surfaceMuted, borderColor: palette.borderSubtle }]}>
            <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>
              {isEl ? dish.nameEl : dish.nameEn}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 12.5, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  secondaryBtnText: { fontWeight: '700', fontSize: 14 },
  preview: { width: '100%', height: 180, borderRadius: Radii.md },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  banner: { padding: 10, borderRadius: Radii.sm },
  resultBox: { borderRadius: Radii.md, borderWidth: 1, padding: 12, gap: 10 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  macroTxt: { fontSize: 13, fontWeight: '700' },
  quickLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1 },
});
