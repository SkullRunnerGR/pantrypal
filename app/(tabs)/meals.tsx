import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AiFoodPhotoScanner } from '@/src/components/AiFoodPhotoScanner';
import { Badge } from '@/src/components/Badge';
import { CalorieRing } from '@/src/components/CalorieRing';
import { GlassCard } from '@/src/components/GlassCard';
import { KeyboardAwareContainer } from '@/src/components/KeyboardAwareContainer';
import { LiquidBackground } from '@/src/components/LiquidBackground';
import { DEFAULT_PRODUCTS } from '@/src/domain/catalog';
import { MealLog, MealType, Product } from '@/src/domain/types';
import { localizeMealType, localizeProductName, UI_STRINGS } from '@/src/i18n/localization';
import { AiChefRecipe, generateAiChefRecipes } from '@/src/services/aiChefService';
import { toDateKey } from '@/src/ml/depletionForecaster';
import {
  DEFAULT_WATER_GOAL_ML,
  FavoriteMeal,
  loadFavoriteMeals,
  loadTodayWaterMl,
  mealLogToFavorite,
  saveFavoriteMeals,
  saveTodayWaterMl,
} from '@/src/services/favoritesAndWaterService';
import { calculateProductNutrition, formatQuantity, sumNutrition } from '@/src/ml/nutritionCalculator';
import { usePantry } from '@/src/store/PantryContext';
import { Radii, Spacing } from '@/src/theme/tokens';
import { useResponsiveLayout } from '@/src/theme/useResponsiveLayout';
import { useTheme } from '@/src/theme/useTheme';

const MEAL_TYPE_OPTIONS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

export default function MealsScreen() {
  const { palette } = useTheme();
  const { isDesktop, contentMaxWidth } = useResponsiveLayout();
  const {
    profile,
    products,
    forecasts,
    todayMeals,
    todayNutrition,
    weeklyCalories,
    zeroWasteMeals,
    logMeal,
    deleteMeal,
    language,
  } = usePantry();
  const isEl = language === 'el';
  const strings = UI_STRINGS[language];
  const todayKey = toDateKey(new Date());

  const [modalOpen, setModalOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType>('dinner');
  const [mealTitle, setMealTitle] = useState('');
  const [deductFromPantry, setDeductFromPantry] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [draftItems, setDraftItems] = useState<
    Array<{ product: Product; quantity: number; isCustom?: boolean }>
  >([]);
  const [customName, setCustomName] = useState('');
  const [customKcal, setCustomKcal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [waterMl, setWaterMl] = useState(0);
  const [favorites, setFavorites] = useState<FavoriteMeal[]>([]);
  const [chefRecipes, setChefRecipes] = useState<AiChefRecipe[]>([]);
  const [chefBusy, setChefBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadTodayWaterMl(todayKey).then(setWaterMl);
    loadFavoriteMeals().then(setFavorites);
  }, [todayKey]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const adjustWater = async (delta: number) => {
    const next = await saveTodayWaterMl(todayKey, waterMl + delta);
    setWaterMl(next);
  };

  const logFavorite = async (fav: FavoriteMeal) => {
    await logMeal({
      mealType: fav.mealType,
      title: fav.title,
      deductFromPantry: false,
      ingredients: [
        {
          productId: null,
          name: fav.title,
          quantity: 1,
          unit: 'count',
          customNutrition: {
            kcal: fav.totalKcal,
            proteinG: fav.totalProteinG,
            carbsG: fav.totalCarbsG,
            fatG: fav.totalFatG,
            fiberG: fav.totalFiberG,
          },
        },
      ],
    });
    showToast(`+ ${fav.title} (${fav.totalKcal} kcal)`);
  };

  const toggleFavorite = async (meal: MealLog) => {
    const favObj = mealLogToFavorite(meal);
    const exists = favorites.some((f) => f.title.toLowerCase() === meal.title.toLowerCase());
    const next = exists
      ? favorites.filter((f) => f.title.toLowerCase() !== meal.title.toLowerCase())
      : [favObj, ...favorites];
    setFavorites(next);
    await saveFavoriteMeals(next);
    showToast(
      exists
        ? isEl
          ? 'Αφαιρέθηκε από τα Αγαπημένα'
          : 'Removed from Favorites'
        : isEl
          ? `★ Αποθηκεύτηκε: ${meal.title}`
          : `★ Saved: ${meal.title}`
    );
  };

  const removeFavorite = async (favId: string) => {
    const next = favorites.filter((f) => f.id !== favId);
    setFavorites(next);
    await saveFavoriteMeals(next);
  };

  const cookChefRecipe = async (rec: AiChefRecipe) => {
    const matched = rec.ingredients.filter((i) => Boolean(i.productId));
    await logMeal({
      mealType: rec.mealType,
      title: rec.title,
      deductFromPantry: matched.length > 0,
      ingredients:
        matched.length > 0
          ? matched.map((ing, idx) => ({
              productId: ing.productId,
              name: ing.name,
              quantity: ing.quantity,
              unit: ing.unit,
              ...(idx === 0 && matched.length === 1
                ? {
                    customNutrition: {
                      kcal: rec.kcal,
                      proteinG: rec.proteinG,
                      carbsG: rec.carbsG,
                      fatG: rec.fatG,
                      fiberG: rec.fiberG,
                    },
                  }
                : {}),
            }))
          : [
              {
                productId: null,
                name: rec.title,
                quantity: 1,
                unit: 'count',
                customNutrition: {
                  kcal: rec.kcal,
                  proteinG: rec.proteinG,
                  carbsG: rec.carbsG,
                  fatG: rec.fatG,
                  fiberG: rec.fiberG,
                },
              },
            ],
    });
    showToast(
      isEl
        ? `Μαγειρεύτηκε: ${rec.title} (${rec.kcal} kcal)`
        : `Logged: ${rec.title} (${rec.kcal} kcal)`
    );
  };

  const draftTotals = useMemo(
    () => sumNutrition(draftItems.map((d) => calculateProductNutrition(d.product, d.quantity))),
    [draftItems]
  );

  const pantryIdSet = useMemo(() => new Set(products.map((p) => p.id)), [products]);
  const pickerList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...products, ...DEFAULT_PRODUCTS.filter((p) => !pantryIdSet.has(p.id))]
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          localizeProductName(p, language).toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const inA = pantryIdSet.has(a.id) ? 1 : 0;
        const inB = pantryIdSet.has(b.id) ? 1 : 0;
        if (inA !== inB) return inB - inA;
        return (forecasts[b.id]?.currentStock ?? 0) - (forecasts[a.id]?.currentStock ?? 0);
      });
  }, [products, pantryIdSet, forecasts, searchQuery, language]);

  if (!profile) return null;

  const maxWeeklyKcal = Math.max(
    1.15 * profile.dailyCalorieGoal,
    ...weeklyCalories.map((d) => d.kcal),
    1500
  );

  const stepDraftQty = (productId: string, delta: number) => {
    setDraftItems((prev) =>
      prev
        .map((d) =>
          d.product.id === productId
            ? { ...d, quantity: Math.round(10 * Math.max(0, d.quantity + delta)) / 10 }
            : d
        )
        .filter((d) => d.quantity > 0)
    );
  };

  return (
    <View style={styles.safe}>
      <KeyboardAwareContainer
        style={{ backgroundColor: 'transparent' }}
        contentContainerStyle={[
          styles.scroll,
          isDesktop && {
            maxWidth: contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: 28,
            paddingTop: 26,
            gap: 20,
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>
            {strings.mealsAndCaloriesTitle}
          </Text>
          <Pressable
            onPress={() => setModalOpen(true)}
            style={[styles.addBtn, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>{strings.logMealBtn}</Text>
          </Pressable>
        </View>

        {toast && (
          <GlassCard variant="soft" contentStyle={styles.toastRow}>
            <Ionicons name="checkmark-circle" size={18} color={palette.primary} />
            <Text style={[styles.toastText, { color: palette.primary }]}>{toast}</Text>
          </GlassCard>
        )}

        <View
          style={{
            flexDirection: isDesktop ? 'row' : 'column',
            gap: isDesktop ? 20 : 14,
            alignItems: 'flex-start',
          }}
        >
          <View style={{ flex: isDesktop ? 1 : undefined, width: isDesktop ? undefined : '100%', gap: 14 }}>
            <GlassCard>
              <CalorieRing consumed={todayNutrition} profile={profile} />
            </GlassCard>

            <GlassCard>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="water" size={18} color="#0EA5E9" />
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {isEl ? 'Νερό' : 'Water'}
                  </Text>
                </View>
                <Text style={[styles.goalHint, { color: '#0284C7' }]}>
                  {waterMl} / {DEFAULT_WATER_GOAL_ML} ml
                </Text>
              </View>
              <View style={styles.waterTrack}>
                <View
                  style={[
                    styles.waterFill,
                    { width: `${Math.min(100, Math.round((waterMl / DEFAULT_WATER_GOAL_ML) * 100))}%` },
                  ]}
                />
              </View>
              <View style={styles.waterBtnRow}>
                <Pressable onPress={() => adjustWater(-250)} style={styles.waterMinorBtn}>
                  <Ionicons name="remove" size={16} color={palette.textSecondary} />
                  <Text style={[styles.waterMinorText, { color: palette.textSecondary }]}>
                    250 ml
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => adjustWater(250)}
                  style={[styles.waterAddBtn, { backgroundColor: '#0EA5E9' }]}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.waterAddText}>+250 ml</Text>
                </Pressable>
              </View>
            </GlassCard>

            <GlassCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {strings.intakeTrend7d}
                </Text>
                <Text style={[styles.goalHint, { color: palette.textMuted }]}>
                  {profile.dailyCalorieGoal} kcal
                </Text>
              </View>
              <View style={styles.trendBars}>
                {weeklyCalories.map((day) => {
                  const pct = Math.max(4, Math.round((day.kcal / maxWeeklyKcal) * 100));
                  const isToday = day.label === 'Today' || day.label === 'Σήμερα';
                  return (
                    <View key={day.dateKey} style={styles.trendCol}>
                      <Text style={[styles.trendVal, { color: palette.textMuted }]}>
                        {day.kcal > 0 ? day.kcal : '—'}
                      </Text>
                      <View style={styles.trendSlot}>
                        <View
                          style={[
                            styles.trendFill,
                            {
                              height: `${pct}%`,
                              backgroundColor: isToday ? palette.primary : palette.accent,
                              opacity: isToday ? 1 : 0.6,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}
                        style={[
                          styles.trendDay,
                          {
                            color: isToday ? palette.primary : palette.textSecondary,
                            fontWeight: isToday ? '800' : '600',
                          },
                        ]}
                      >
                        {day.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </GlassCard>
          </View>

          <View style={{ flex: isDesktop ? 1.15 : undefined, width: isDesktop ? undefined : '100%', gap: 14 }}>
            <AiFoodPhotoScanner />

            <GlassCard>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Ionicons name="restaurant-outline" size={18} color={palette.primary} />
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {isEl ? 'AI Σεφ · Τι να μαγειρέψω;' : 'AI Chef · What to Cook?'}
                  </Text>
                </View>
                <Pressable
                  onPress={async () => {
                    if (!profile || chefBusy) return;
                    setChefBusy(true);
                    try {
                      const remKcal = Math.max(0, profile.dailyCalorieGoal - todayNutrition.kcal);
                      const remProt = Math.max(0, profile.proteinGoalG - todayNutrition.proteinG);
                      const res = await generateAiChefRecipes({
                        products,
                        forecasts,
                        zeroWasteFallback: zeroWasteMeals,
                        remainingKcal: remKcal,
                        remainingProteinG: remProt,
                        language,
                      });
                      setChefRecipes(res);
                    } finally {
                      setChefBusy(false);
                    }
                  }}
                  disabled={chefBusy}
                  style={[styles.chefBtn, { backgroundColor: palette.primary, opacity: chefBusy ? 0.65 : 1 }]}
                >
                  {chefBusy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                  )}
                  <Text style={styles.chefBtnText}>
                    {chefRecipes.length > 0
                      ? isEl
                        ? 'Νέες ιδέες'
                        : 'Refresh'
                      : isEl
                        ? 'Πρότεινε 3'
                        : 'Suggest 3'}
                  </Text>
                </Pressable>
              </View>

              {chefRecipes.length === 0 ? (
                <Text style={[styles.chefHint, { color: palette.textSecondary }]}>
                  {isEl
                    ? `Cloudflare Workers AI · Χρησιμοποιεί τα υλικά που λήγουν σύντομα + τις ${Math.max(0, Math.round(profile.dailyCalorieGoal - todayNutrition.kcal))} kcal που σου μένουν.`
                    : `Cloudflare Workers AI · Uses your expiring pantry items + your remaining ${Math.max(0, Math.round(profile.dailyCalorieGoal - todayNutrition.kcal))} kcal budget.`}
                </Text>
              ) : (
                <View style={{ gap: 10 }}>
                  {chefRecipes.map((rec) => (
                    <View key={rec.id} style={styles.chefCard}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.chefTitle, { color: palette.text, flex: 1 }]}>
                          {rec.title}
                        </Text>
                        <Text style={[styles.chefKcal, { color: palette.primary }]}>
                          {rec.kcal} kcal
                        </Text>
                      </View>
                      {rec.summary ? (
                        <Text style={[styles.chefSummary, { color: palette.textSecondary }]}>
                          {rec.summary}
                        </Text>
                      ) : null}
                      <View style={styles.rowBetween}>
                        <Text style={[styles.macroLine, { color: palette.textMuted }]}>
                          ⏱ {rec.prepMinutes}′ · {isEl ? `Πρ. ${rec.proteinG}g` : `P ${rec.proteinG}g`}
                          {rec.rescuedNames.length > 0 ? ` · ♻️ ${rec.rescuedNames[0]}` : ''}
                        </Text>
                        <Pressable
                          onPress={() => cookChefRecipe(rec)}
                          style={[styles.cookBtn, { backgroundColor: palette.primarySoft }]}
                        >
                          <Ionicons name="checkmark" size={14} color={palette.primary} />
                          <Text style={[styles.cookBtnText, { color: palette.primary }]}>
                            {isEl ? 'Μαγείρεψέ το' : 'Cook & Log'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </GlassCard>
          </View>
        </View>

        {favorites.length > 0 && (
          <View style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {isEl ? 'Αγαπημένα (1 πάτημα)' : 'Favorites (1-Tap)'}
              </Text>
              <Text style={[styles.goalHint, { color: palette.textMuted }]}>
                {isEl ? 'Πάτα για καταγραφή' : 'Tap to log'}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
            >
              {favorites.map((fav) => (
                <Pressable
                  key={fav.id}
                  onPress={() => logFavorite(fav)}
                  onLongPress={() => removeFavorite(fav.id)}
                  style={styles.favChip}
                >
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <View>
                    <Text numberOfLines={1} style={[styles.favChipTitle, { color: palette.text }]}>
                      {fav.title}
                    </Text>
                    <Text style={[styles.favChipMeta, { color: palette.textMuted }]}>
                      {fav.totalKcal} kcal · {isEl ? `Πρ. ${fav.totalProteinG}g` : `P ${fav.totalProteinG}g`}
                    </Text>
                  </View>
                  <Ionicons name="add-circle" size={18} color={palette.primary} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>{strings.todayLog}</Text>
          <Text style={[styles.goalHint, { color: palette.textMuted }]}>{todayMeals.length}</Text>
        </View>

        {todayMeals.length === 0 ? (
          <GlassCard contentStyle={{ alignItems: 'center', paddingVertical: 20 }}>
            <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
              {isEl ? 'Κανένα γεύμα σήμερα.' : 'No meals logged today.'}
            </Text>
          </GlassCard>
        ) : (
          <View style={{ gap: 12 }}>
            {todayMeals.map((meal) => {
              const isFav = favorites.some(
                (f) => f.title.toLowerCase() === meal.title.toLowerCase()
              );
              return (
                <GlassCard key={meal.id}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.mealTitleRow}>
                        <Badge label={localizeMealType(meal.mealType, language)} tone="primary" />
                        <Text style={[styles.mealTime, { color: palette.textMuted }]}>
                          {new Date(meal.loggedAt).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>
                      <Text style={[styles.mealName, { color: palette.text }]}>{meal.title}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Text style={[styles.mealKcal, { color: palette.text }]}>
                        {Math.round(meal.totalKcal)} kcal
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Pressable onPress={() => toggleFavorite(meal)} hitSlop={8}>
                          <Ionicons
                            name={isFav ? 'star' : 'star-outline'}
                            size={17}
                            color={isFav ? '#F59E0B' : palette.textMuted}
                          />
                        </Pressable>
                        <Pressable onPress={() => deleteMeal(meal.id)} hitSlop={8}>
                          <Ionicons name="trash-outline" size={16} color={palette.danger} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.macroLine, { color: palette.textSecondary }]}>
                    {isEl
                      ? `Πρ. ${meal.totalProteinG}g · Υδ. ${meal.totalCarbsG}g · Λιπ. ${meal.totalFatG}g`
                      : `P ${meal.totalProteinG}g · C ${meal.totalCarbsG}g · F ${meal.totalFatG}g`}
                  </Text>
                </GlassCard>
              );
            })}
          </View>
        )}
      </KeyboardAwareContainer>

      <Modal
        visible={modalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalOpen(false)}
      >
        <LiquidBackground>
          <SafeAreaView style={styles.modalSafe}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setModalOpen(false)}>
                <Text style={[styles.cancelText, { color: palette.textSecondary }]}>
                  {isEl ? 'Άκυρο' : 'Cancel'}
                </Text>
              </Pressable>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                {isEl ? 'Νέο Γεύμα' : 'Log Meal'}
              </Text>
              <Pressable
                onPress={async () => {
                  if (draftItems.length === 0) return;
                  const title =
                    mealTitle.trim() ||
                    draftItems
                      .slice(0, 2)
                      .map((d) =>
                        localizeProductName(d.product, language).split(' ').slice(0, 2).join(' ')
                      )
                      .join(' & ');
                  await logMeal({
                    mealType,
                    title,
                    deductFromPantry,
                    ingredients: draftItems.map((d) => ({
                      productId: d.isCustom ? null : d.product.id,
                      name: localizeProductName(d.product, language),
                      quantity: d.quantity,
                      unit: d.product.defaultUnit,
                      customNutrition: d.isCustom
                        ? calculateProductNutrition(d.product, d.quantity)
                        : undefined,
                    })),
                  });
                  setModalOpen(false);
                  setMealTitle('');
                  setDraftItems([]);
                  setSearchQuery('');
                  setCustomName('');
                  setCustomKcal('');
                  setCustomProtein('');
                }}
                disabled={draftItems.length === 0}
                style={{ opacity: draftItems.length === 0 ? 0.4 : 1 }}
              >
                <Text style={[styles.saveText, { color: palette.primary }]}>
                  {isEl ? 'Αποθήκευση' : 'Save'}
                </Text>
              </Pressable>
            </View>

            <KeyboardAwareContainer
              style={{ backgroundColor: 'transparent' }}
              contentContainerStyle={styles.modalBody}
            >
              <GlassCard
                variant="hero"
                contentStyle={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <View>
                  <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>
                    {draftTotals.kcal} kcal
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600' }}>
                    P {draftTotals.proteinG}g · C {draftTotals.carbsG}g · F {draftTotals.fatG}g
                  </Text>
                </View>
                <View style={styles.countPill}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                    {draftItems.length}
                  </Text>
                </View>
              </GlassCard>

              <View style={styles.typeRow}>
                {MEAL_TYPE_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.key}
                    onPress={() => setMealType(opt.key)}
                    style={[
                      styles.typeChip,
                      {
                        backgroundColor:
                          mealType === opt.key ? palette.primary : 'rgba(255, 255, 255, 0.72)',
                        borderColor:
                          mealType === opt.key ? palette.primary : 'rgba(255, 255, 255, 0.94)',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: mealType === opt.key ? '#FFFFFF' : palette.textSecondary,
                      }}
                    >
                      {localizeMealType(opt.key, language)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={mealTitle}
                onChangeText={setMealTitle}
                placeholder={isEl ? 'Όνομα γεύματος' : 'Meal name'}
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text }]}
              />

              <GlassCard
                contentStyle={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                }}
              >
                <Text style={{ color: palette.text, fontSize: 14, fontWeight: '700' }}>
                  {isEl ? 'Αφαίρεση από αποθήκη' : 'Deduct from pantry'}
                </Text>
                <Switch
                  value={deductFromPantry}
                  onValueChange={setDeductFromPantry}
                  trackColor={{ true: palette.primary, false: 'rgba(14,116,144,0.18)' }}
                />
              </GlassCard>

              {draftItems.length > 0 && (
                <GlassCard>
                  {draftItems.map((d) => {
                    const nut = calculateProductNutrition(d.product, d.quantity);
                    const step =
                      d.product.defaultUnit === 'count'
                        ? 0.5
                        : Math.max(10, Math.round(d.product.servingSize / 2));
                    return (
                      <View key={d.product.id} style={styles.draftRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.draftName, { color: palette.text }]}>
                            {localizeProductName(d.product, language)}
                          </Text>
                          <Text style={[styles.draftSub, { color: palette.textSecondary }]}>
                            {formatQuantity(d.quantity, d.product.defaultUnit)} · {nut.kcal} kcal
                          </Text>
                        </View>
                        <View style={styles.stepper}>
                          <Pressable
                            onPress={() => stepDraftQty(d.product.id, -step)}
                            style={styles.stepBtn}
                          >
                            <Ionicons name="remove" size={16} color={palette.text} />
                          </Pressable>
                          <Pressable
                            onPress={() => stepDraftQty(d.product.id, step)}
                            style={[styles.stepBtn, { backgroundColor: palette.primarySoft }]}
                          >
                            <Ionicons name="add" size={16} color={palette.primary} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </GlassCard>
              )}

              <GlassCard>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {isEl ? 'Ελεύθερη Καταχώριση' : 'Custom Food'}
                </Text>
                <TextInput
                  value={customName}
                  onChangeText={setCustomName}
                  placeholder={isEl ? 'Όνομα' : 'Food name'}
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text }]}
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={customKcal}
                    onChangeText={setCustomKcal}
                    keyboardType="numeric"
                    placeholder="kcal"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, flex: 1 }]}
                  />
                  <TextInput
                    value={customProtein}
                    onChangeText={setCustomProtein}
                    keyboardType="numeric"
                    placeholder={isEl ? 'Πρ. (g)' : 'Protein (g)'}
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, flex: 1 }]}
                  />
                  <Pressable
                    onPress={() => {
                      const n = customName.trim();
                      const k = Math.max(0, parseFloat(customKcal) || 0);
                      if (!n || k <= 0) return;
                      const p = Math.max(0, parseFloat(customProtein) || 0);
                      const customProd: Product = {
                        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                        barcode: null,
                        name: n,
                        brand: null,
                        category: 'pantry',
                        defaultUnit: 'count',
                        defaultPackageQty: 1,
                        servingSize: 1,
                        servingLabel: '1 serving',
                        kcalPer100: k,
                        proteinPer100: p,
                        carbsPer100: 0,
                        fatPer100: 0,
                        fiberPer100: 0,
                        defaultShelfLifeDays: 1,
                        storageLocation: 'pantry',
                        avgUnitPrice: 0,
                        aisle: 'Custom',
                        isStaple: false,
                        updatedAt: new Date().toISOString(),
                      };
                      setDraftItems((prev) => [...prev, { product: customProd, quantity: 1, isCustom: true }]);
                      setCustomName('');
                      setCustomKcal('');
                      setCustomProtein('');
                    }}
                    style={[styles.addBtn, { backgroundColor: palette.primary, borderRadius: Radii.md }]}
                  >
                    <Text style={styles.addBtnText}>{isEl ? '+' : 'Add'}</Text>
                  </Pressable>
                </View>
              </GlassCard>

              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={isEl ? 'Αναζήτηση τροφίμων...' : 'Search foods...'}
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text }]}
              />

              <View style={{ gap: 8 }}>
                {pickerList.map((prod) => {
                  const nut = calculateProductNutrition(prod, prod.servingSize);
                  return (
                    <Pressable
                      key={prod.id}
                      onPress={() =>
                        setDraftItems((prev) =>
                          prev.find((d) => d.product.id === prod.id)
                            ? prev.map((d) =>
                                d.product.id === prod.id
                                  ? { ...d, quantity: Math.round(10 * (d.quantity + prod.servingSize)) / 10 }
                                  : d
                              )
                            : [...prev, { product: prod, quantity: prod.servingSize }]
                        )
                      }
                      style={styles.pickerRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.draftName, { color: palette.text }]}>
                          {localizeProductName(prod, language)}
                        </Text>
                        <Text style={[styles.draftSub, { color: palette.textSecondary }]}>
                          {prod.servingLabel} · {nut.kcal} kcal
                        </Text>
                      </View>
                      <Ionicons name="add-circle" size={24} color={palette.primary} />
                    </Pressable>
                  );
                })}
              </View>
            </KeyboardAwareContainer>
          </SafeAreaView>
        </LiquidBackground>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radii.full },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  toastRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  toastText: { fontSize: 13, fontWeight: '700', flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  goalHint: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  waterTrack: { height: 10, borderRadius: 99, backgroundColor: 'rgba(14, 165, 233, 0.14)', overflow: 'hidden' },
  waterFill: { height: '100%', borderRadius: 99, backgroundColor: '#0EA5E9' },
  waterBtnRow: { flexDirection: 'row', gap: 8 },
  waterMinorBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: Radii.full, backgroundColor: 'rgba(255, 255, 255, 0.72)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.94)' },
  waterMinorText: { fontSize: 12.5, fontWeight: '700' },
  waterAddBtn: { flex: 1.4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: Radii.full },
  waterAddText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  trendBars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 4, paddingTop: 4 },
  trendCol: { flex: 1, alignItems: 'center', gap: 4 },
  trendVal: { fontSize: 10, fontWeight: '600', fontVariant: ['tabular-nums'] },
  trendSlot: { width: '100%', maxWidth: 26, height: 76, borderRadius: 8, backgroundColor: 'rgba(14, 116, 144, 0.10)', justifyContent: 'flex-end', overflow: 'hidden' },
  trendFill: { width: '100%', borderRadius: 8 },
  trendDay: { fontSize: 10.5, textAlign: 'center', width: '100%' },
  chefBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radii.full },
  chefBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  chefHint: { fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  chefCard: { padding: 12, borderRadius: Radii.md, backgroundColor: 'rgba(255, 255, 255, 0.76)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.95)', gap: 6 },
  chefTitle: { fontSize: 14, fontWeight: '800' },
  chefKcal: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  chefSummary: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
  cookBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radii.full },
  cookBtnText: { fontSize: 11.5, fontWeight: '800' },
  favChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: Radii.full, backgroundColor: 'rgba(255, 255, 255, 0.78)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.96)', maxWidth: 250 },
  favChipTitle: { fontSize: 12.5, fontWeight: '800', maxWidth: 150 },
  favChipMeta: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  emptyText: { fontSize: 13, fontWeight: '600' },
  mealTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mealTime: { fontSize: 11, fontWeight: '600' },
  mealName: { fontSize: 15, fontWeight: '800' },
  mealKcal: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  macroLine: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  modalSafe: { flex: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: 14 },
  cancelText: { fontSize: 15, fontWeight: '600' },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  saveText: { fontSize: 15, fontWeight: '800' },
  modalBody: { padding: Spacing.lg, paddingBottom: 44, gap: 14 },
  countPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.24)' },
  typeRow: { flexDirection: 'row', gap: 6 },
  typeChip: { flex: 1, paddingVertical: 8, borderRadius: Radii.full, borderWidth: 1, alignItems: 'center' },
  input: { borderWidth: 1.25, borderColor: 'rgba(255, 255, 255, 0.94)', backgroundColor: 'rgba(255, 255, 255, 0.78)', borderRadius: Radii.md, paddingHorizontal: 12, height: 44, fontSize: 14, fontWeight: '600' },
  draftRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  draftName: { fontSize: 14, fontWeight: '700' },
  draftSub: { fontSize: 12, fontWeight: '600' },
  stepper: { flexDirection: 'row', gap: 6 },
  stepBtn: { width: 32, height: 32, borderRadius: Radii.full, backgroundColor: 'rgba(255, 255, 255, 0.78)', alignItems: 'center', justifyContent: 'center' },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: Radii.md, backgroundColor: 'rgba(255, 255, 255, 0.72)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.94)' },
});
