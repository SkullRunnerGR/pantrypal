import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MealType } from '../domain/types';
import { localizeMealType } from '../i18n/localization';
import {
  analyzeFoodPhoto,
  calculateDishNutrition,
  candidateToPrediction,
  FOOD_DISH_CATALOG,
  FoodDishCandidate,
  FoodDishProfile,
  FoodPhotoNonFoodResult,
  FoodPhotoPrediction,
  isSiglip2Supported,
  profileToPrediction,
  searchFoodByName,
} from '../services/foodPhotoAiService';
import { usePantry } from '../store/PantryContext';
import { Radii } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Badge } from './Badge';
import { GlassCard } from './GlassCard';
import { WebCameraCaptureModal } from './WebCameraCaptureModal';

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function AiFoodPhotoScanner({
  onMealLogged,
}: {
  onMealLogged?: (name: string, kcal: number) => void;
}) {
  const { palette } = useTheme();
  const { language, logMeal } = usePantry();
  const isEl = language === 'el';
  const siglipSupported = isSiglip2Supported();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [webCamOpen, setWebCamOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [stage, setStage] = useState<'detecting' | 'nutrition'>('detecting');
  const [useLightVlm, setUseLightVlm] = useState(true);
  const [vlmProgress, setVlmProgress] = useState<number | null>(null);
  const [prediction, setPrediction] = useState<FoodPhotoPrediction | null>(null);
  const [nonFood, setNonFood] = useState<FoodPhotoNonFoodResult | null>(null);
  const [dishName, setDishName] = useState('');
  const [portionText, setPortionText] = useState('280');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [kcalOverride, setKcalOverride] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [catTab, setCatTab] = useState<'greek' | 'sweets' | 'bakery' | 'global'>('greek');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchHits, setSearchHits] = useState<FoodPhotoPrediction[]>([]);

  const portionG = Math.max(10, parseFloat(portionText) || 220);

  const visibleDishes = useMemo(() => {
    if (catTab === 'sweets') return FOOD_DISH_CATALOG.filter((d) => d.category === 'greek_sweet');
    if (catTab === 'bakery') return FOOD_DISH_CATALOG.filter((d) => d.category === 'pastry' || d.category === 'drink');
    if (catTab === 'global') return FOOD_DISH_CATALOG.filter((d) => d.category === 'global');
    return FOOD_DISH_CATALOG.filter(
      (d) => d.category === 'greek_main' || d.category === 'grill_seafood' || d.category === 'meze'
    );
  }, [catTab]);

  const computedNutrition = useMemo(() => {
    if (!prediction) return { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 };
    const base = calculateDishNutrition(prediction, portionG);
    if (kcalOverride !== null && kcalOverride.trim() !== '') {
      const ov = parseFloat(kcalOverride);
      if (Number.isFinite(ov) && ov >= 0) return { ...base, kcal: Math.round(ov) };
    }
    return base;
  }, [prediction, portionG, kcalOverride]);

  const selectPrediction = (pred: FoodPhotoPrediction) => {
    setNonFood(null);
    setPrediction(pred);
    setDishName(isEl ? pred.nameEl : pred.nameEn);
    setPortionText(String(pred.portionG));
    setMealType(pred.defaultMealType);
    setKcalOverride(null);
    setSearchHits([]);
  };

  const selectCandidate = (cand: FoodDishCandidate) => {
    const cands = prediction?.candidates ?? [cand];
    selectPrediction(candidateToPrediction(cand, cands, prediction?.engineLabel));
  };

  const quickLogCandidate = async (cand: FoodDishCandidate) => {
    const name = isEl ? cand.nameEl : cand.nameEn;
    const nut = calculateDishNutrition(cand, cand.portionG);
    await logMeal({
      mealType: cand.defaultMealType,
      title: `${name} (${cand.portionG}g)`,
      deductFromPantry: false,
      ingredients: [{ productId: null, name, quantity: cand.portionG, unit: 'g', customNutrition: nut }],
    });
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setStatusMsg(`${name} · +${nut.kcal} kcal`);
    onMealLogged?.(name, nut.kcal);
  };

  const runAnalysis = async (uri: string, base64?: string | null, fileName?: string | null) => {
    setPhotoUri(uri);
    setAnalyzing(true);
    setStage('detecting');
    setVlmProgress(null);
    setStatusMsg(null);
    setNonFood(null);
    setPrediction(null);
    setSearchHits([]);
    try {
      const result = await analyzeFoodPhoto(uri, {
        base64,
        fileName,
        lang: language,
        useLightVlm,
        onProgress: (st) => setStage(st),
        onVlmDownloadProgress: (pct) => setVlmProgress(pct < 100 ? pct : null),
      });
      if (result.isFood) selectPrediction(result);
      else setNonFood(result);
    } catch {
      setNonFood({
        isFood: false,
        detectedLabel: 'unknown',
        confidence: 0,
        engineLabel: 'PantryPal AI',
        reasonEl: 'Δεν ήταν δυνατή η ανάλυση. Δοκιμάστε πιο κοντινή λήψη.',
        reasonEn: 'Could not analyze photo. Try a closer shot.',
      });
    } finally {
      setVlmProgress(null);
      setAnalyzing(false);
    }
  };

  const handleCameraPress = async () => {
    if (Platform.OS === 'web') {
      setWebCamOpen(true);
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.72,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runAnalysis(res.assets[0].uri, res.assets[0].base64, res.assets[0].fileName);
    }
  };

  const handleGalleryPress = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.72,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runAnalysis(res.assets[0].uri, res.assets[0].base64, res.assets[0].fileName);
    }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    setStatusMsg(null);
    try {
      const hits = await searchFoodByName(q, language);
      if (hits.length === 1) selectPrediction(hits[0]);
      else if (hits.length > 1) setSearchHits(hits.slice(0, 6));
      else setStatusMsg(isEl ? `Δεν βρέθηκε: «${q}»` : `No match for "${q}"`);
    } finally {
      setSearching(false);
    }
  };

  const selectCatalogDish = (dish: FoodDishProfile) => {
    selectPrediction(profileToPrediction(dish, 95, 'PantryPal AI'));
  };

  const stepPortion = (delta: number) => {
    setPortionText(String(Math.max(20, Math.round(portionG + delta))));
    setKcalOverride(null);
  };

  const loadingText =
    vlmProgress !== null && vlmProgress < 100
      ? isEl
        ? `Φόρτωση SigLIP 2 AI... ${vlmProgress}%`
        : `Loading SigLIP 2 AI... ${vlmProgress}%`
      : stage === 'nutrition'
        ? isEl
          ? 'Υπολογισμός θερμίδων & μακροθρεπτικών...'
          : 'Fetching calories & macros...'
        : isEl
          ? 'Αναγνώριση φαγητού & γλυκών (Cloudflare AI)...'
          : 'Identifying food & sweets (Cloudflare AI)...';

  const candidates = prediction?.candidates ?? [];

  return (
    <GlassCard>
      <View style={styles.headerRow}>
        <View style={[styles.iconCircle, { backgroundColor: palette.primarySoft }]}>
          <Ionicons name="sparkles" size={19} color={palette.primary} />
        </View>
        <Text style={[styles.title, { color: palette.text, flex: 1 }]}>
          {isEl ? 'AI Θερμίδες' : 'AI Calorie Scan'}
        </Text>
        {siglipSupported && (
          <Pressable
            onPress={() => setUseLightVlm((v) => !v)}
            style={[
              styles.vlmPill,
              {
                backgroundColor: useLightVlm ? palette.primarySoft : 'rgba(255, 255, 255, 0.64)',
                borderColor: useLightVlm ? palette.primary : 'rgba(255, 255, 255, 0.92)',
              },
            ]}
          >
            <Ionicons
              name={useLightVlm ? 'flash' : 'flash-outline'}
              size={12}
              color={useLightVlm ? palette.primary : palette.textMuted}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: useLightVlm ? palette.primary : palette.textMuted,
              }}
            >
              SigLIP 2
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.actionRow}>
        <Pressable
          onPress={handleCameraPress}
          style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
        >
          <Ionicons name="camera" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>{isEl ? 'Κάμερα' : 'Camera'}</Text>
        </Pressable>
        <Pressable onPress={handleGalleryPress} style={styles.secondaryBtn}>
          <Ionicons name="images-outline" size={18} color={palette.text} />
          <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
            {isEl ? 'Συλλογή' : 'Photo'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.lookupRow}>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
          placeholder={
            isEl ? 'Αναζήτηση φαγητού ή γλυκού...' : 'Search Greek dish, sweet, or food...'
          }
          placeholderTextColor={palette.textMuted}
          style={[styles.lookupInput, { color: palette.text }]}
        />
        <Pressable
          onPress={handleSearch}
          disabled={searching}
          style={[styles.lookupSearchBtn, { backgroundColor: palette.accent }]}
        >
          {searching ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="search" size={17} color="#FFFFFF" />
          )}
        </Pressable>
      </View>

      {searchHits.length > 0 && (
        <View style={{ gap: 6 }}>
          {searchHits.map((hit) => (
            <Pressable
              key={hit.id}
              onPress={() => selectPrediction(hit)}
              style={styles.matchRow}
            >
              <Text style={[styles.matchName, { color: palette.text }]} numberOfLines={1}>
                {isEl ? hit.nameEl : hit.nameEn}
              </Text>
              <Badge label={`${hit.kcalPer100} kcal/100g`} tone="primary" />
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.tabRow}>
        {(
          [
            { key: 'greek', labelEl: 'Ελληνικά', labelEn: 'Greek' },
            { key: 'sweets', labelEl: 'Γλυκά', labelEn: 'Sweets' },
            { key: 'bakery', labelEl: 'Φούρνος', labelEn: 'Bakery' },
            { key: 'global', labelEl: 'Διεθνή', labelEn: 'Global' },
          ] as const
        ).map((tab) => {
          const active = catTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setCatTab(tab.key)}
              style={[
                styles.catTab,
                {
                  backgroundColor: active ? palette.accent : 'rgba(255, 255, 255, 0.62)',
                  borderColor: active ? palette.accent : 'rgba(255, 255, 255, 0.92)',
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: active ? '#FFFFFF' : palette.textSecondary,
                }}
              >
                {isEl ? tab.labelEl : tab.labelEn}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {visibleDishes.map((dish) => {
          const active = prediction?.id === dish.id;
          return (
            <Pressable
              key={dish.id}
              onPress={() => selectCatalogDish(dish)}
              style={[
                styles.dishChip,
                {
                  backgroundColor: active ? palette.primary : 'rgba(255, 255, 255, 0.72)',
                  borderColor: active ? palette.primary : 'rgba(255, 255, 255, 0.94)',
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.text,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {isEl ? dish.nameEl : dish.nameEn}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {analyzing && (
        <View style={[styles.loadingBox, { backgroundColor: palette.primarySoft }]}>
          <ActivityIndicator color={palette.primary} />
          <Text style={{ color: palette.primary, fontWeight: '800', fontSize: 13, flex: 1 }}>
            {loadingText}
          </Text>
        </View>
      )}

      {statusMsg && (
        <View style={[styles.statusBox, { backgroundColor: palette.successSoft }]}>
          <Ionicons name="checkmark-circle" size={18} color={palette.success} />
          <Text style={{ color: palette.success, fontWeight: '700', fontSize: 13, flex: 1 }}>
            {statusMsg}
          </Text>
        </View>
      )}

      {nonFood && !analyzing && (
        <View
          style={[
            styles.resultBox,
            { backgroundColor: palette.warningSoft, borderColor: 'rgba(249, 115, 22, 0.32)' },
          ]}
        >
          {photoUri && (
            <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="alert-circle" size={19} color={palette.warning} />
            <Text style={{ color: palette.warning, fontWeight: '800', fontSize: 14 }}>
              {isEl ? 'Δεν εντοπίστηκε φαγητό' : 'No food detected'}
            </Text>
          </View>
          <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
            {isEl ? nonFood.reasonEl : nonFood.reasonEn}
          </Text>
        </View>
      )}

      {prediction && !analyzing && (
        <View style={styles.resultBox}>
          {photoUri && (
            <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
          )}
          {candidates.length > 0 && (
            <View style={{ gap: 7 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: palette.textSecondary }}>
                  {isEl ? 'Αποτελέσματα AI' : 'AI Matches'}
                </Text>
                <Badge label={prediction.engineLabel} tone="primary" />
              </View>
              {candidates.map((cand) => {
                const selected = prediction.id === cand.id;
                const nut = calculateDishNutrition(cand, cand.portionG);
                return (
                  <Pressable
                    key={cand.id}
                    onPress={() => selectCandidate(cand)}
                    style={[
                      styles.candidateCard,
                      selected && {
                        borderColor: palette.primary,
                        backgroundColor: 'rgba(0, 196, 154, 0.12)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.candScoreBox,
                        {
                          backgroundColor: selected
                            ? palette.primary
                            : 'rgba(14, 165, 233, 0.14)',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: selected ? '#FFFFFF' : palette.accent,
                        }}
                      >
                        {cand.confidence}%
                      </Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text
                        style={{ fontSize: 13, fontWeight: '800', color: palette.text }}
                        numberOfLines={1}
                      >
                        {isEl ? cand.nameEl : cand.nameEn}
                      </Text>
                      <Text
                        style={{ fontSize: 11, fontWeight: '700', color: palette.textSecondary }}
                        numberOfLines={1}
                      >
                        {nut.kcal} kcal · {cand.portionG}g · {isEl ? 'Π' : 'P'} {nut.proteinG}g ·{' '}
                        {isEl ? 'Υ' : 'C'} {nut.carbsG}g · {isEl ? 'Λ' : 'F'} {nut.fatG}g
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => quickLogCandidate(cand)}
                      style={[styles.quickAddBtn, { backgroundColor: palette.primary }]}
                    >
                      <Ionicons name="add" size={18} color="#FFFFFF" />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          )}

          <View style={styles.rowBetween}>
            <TextInput
              value={dishName}
              onChangeText={setDishName}
              placeholder={isEl ? 'Όνομα πιάτου' : 'Dish name'}
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text, flex: 1 }]}
            />
            <Badge label={`${computedNutrition.kcal} kcal`} tone="success" />
          </View>

          <View style={styles.portionRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                {isEl ? 'Μερίδα (g)' : 'Portion (g)'}
              </Text>
              <View style={styles.stepperRow}>
                <Pressable onPress={() => stepPortion(-50)} style={styles.stepBtn}>
                  <Text style={{ color: palette.text, fontWeight: '800', fontSize: 12 }}>-50</Text>
                </Pressable>
                <TextInput
                  value={portionText}
                  onChangeText={(t) => {
                    setPortionText(t);
                    setKcalOverride(null);
                  }}
                  keyboardType="numeric"
                  style={[styles.gramInput, { color: palette.text }]}
                />
                <Pressable onPress={() => stepPortion(50)} style={styles.stepBtn}>
                  <Text style={{ color: palette.text, fontWeight: '800', fontSize: 12 }}>+50</Text>
                </Pressable>
              </View>
            </View>

            <View style={{ width: 96, gap: 4 }}>
              <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>kcal</Text>
              <TextInput
                value={kcalOverride !== null ? kcalOverride : String(computedNutrition.kcal)}
                onChangeText={setKcalOverride}
                keyboardType="numeric"
                style={[
                  styles.gramInput,
                  { color: palette.primary, borderColor: palette.primary, fontWeight: '800' },
                ]}
              />
            </View>
          </View>

          <View style={styles.macroStrip}>
            <View style={styles.macroCol}>
              <Text style={[styles.macroVal, { color: palette.protein }]}>
                {computedNutrition.proteinG}g
              </Text>
              <Text style={[styles.macroLbl, { color: palette.textMuted }]}>
                {isEl ? 'Πρ.' : 'P'}
              </Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={[styles.macroVal, { color: palette.carbs }]}>
                {computedNutrition.carbsG}g
              </Text>
              <Text style={[styles.macroLbl, { color: palette.textMuted }]}>
                {isEl ? 'Υδ.' : 'C'}
              </Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={[styles.macroVal, { color: palette.fat }]}>
                {computedNutrition.fatG}g
              </Text>
              <Text style={[styles.macroLbl, { color: palette.textMuted }]}>
                {isEl ? 'Λιπ.' : 'F'}
              </Text>
            </View>
          </View>

          <View style={styles.mealTypeRow}>
            {MEAL_TYPES.map((mt) => {
              const active = mealType === mt;
              return (
                <Pressable
                  key={mt}
                  onPress={() => setMealType(mt)}
                  style={[
                    styles.mealTypeChip,
                    {
                      backgroundColor: active ? palette.primary : 'rgba(255, 255, 255, 0.72)',
                      borderColor: active ? palette.primary : 'rgba(255, 255, 255, 0.94)',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.textSecondary,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {localizeMealType(mt, language)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={async () => {
              if (!prediction) return;
              const title = dishName.trim() || (isEl ? prediction.nameEl : prediction.nameEn);
              await logMeal({
                mealType,
                title: `${title} (${portionG}g)`,
                deductFromPantry: false,
                ingredients: [
                  {
                    productId: null,
                    name: title,
                    quantity: portionG,
                    unit: 'g',
                    customNutrition: computedNutrition,
                  },
                ],
              });
              if (Platform.OS !== 'web') {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              }
              setStatusMsg(`${title} · +${computedNutrition.kcal} kcal`);
              onMealLogged?.(title, computedNutrition.kcal);
            }}
            style={[styles.logBtn, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
            <Text style={styles.logBtnText}>
              {isEl
                ? `Προσθήκη στη Μέρα (+${computedNutrition.kcal} kcal)`
                : `Add to Day (+${computedNutrition.kcal} kcal)`}
            </Text>
          </Pressable>
        </View>
      )}

      <WebCameraCaptureModal
        visible={webCamOpen}
        language={language}
        title={isEl ? 'Φωτογραφία Φαγητού' : 'Food Photo'}
        quality={0.78}
        onClose={() => setWebCamOpen(false)}
        onCaptured={(dataUrl, b64) => {
          setWebCamOpen(false);
          runAnalysis(dataUrl, b64, 'webcam-food.jpg');
        }}
        onFallbackGallery={handleGalleryPress}
      />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircle: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  vlmPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  actionRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
  },
  secondaryBtnText: { fontWeight: '700', fontSize: 13 },
  lookupRow: { flexDirection: 'row', gap: 7 },
  lookupInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: Radii.md,
    paddingHorizontal: 11,
    fontSize: 13,
    fontWeight: '600',
  },
  lookupSearchBtn: { width: 40, height: 40, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  tabRow: { flexDirection: 'row', gap: 6 },
  catTab: { flex: 1, paddingVertical: 6, borderRadius: Radii.full, borderWidth: 1, alignItems: 'center' },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.80)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  matchName: { fontSize: 13, fontWeight: '700', flex: 1 },
  dishChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1 },
  candidateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  candScoreBox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  quickAddBtn: { width: 34, height: 34, borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center' },
  loadingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radii.md },
  statusBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: Radii.md },
  resultBox: {
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    padding: 12,
    gap: 10,
  },
  previewImage: { width: '100%', height: 155, borderRadius: Radii.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fieldLabel: { fontSize: 11, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
  },
  portionRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  gramInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderRadius: Radii.md,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  macroStrip: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  macroCol: { alignItems: 'center' },
  macroVal: { fontSize: 15, fontWeight: '800' },
  macroLbl: { fontSize: 11, fontWeight: '700' },
  mealTypeRow: { flexDirection: 'row', gap: 6 },
  mealTypeChip: { flex: 1, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1, alignItems: 'center' },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  logBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
