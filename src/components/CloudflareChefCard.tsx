import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge } from './Badge';
import { AiChefRecipe, generateAiChefRecipes } from '../services/aiChefService';
import { usePantry } from '../store/PantryContext';
import { Radii, Spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function CloudflareChefCard() {
  const { palette } = useTheme();
  const { products, forecasts, language, profile, todayNutrition, logMeal } = usePantry();
  const isEl = language === 'el';

  const [busy, setBusy] = useState(false);
  const [recipes, setRecipes] = useState<AiChefRecipe[]>([]);
  const [engineLabel, setEngineLabel] = useState<string | null>(null);
  const [loggedId, setLoggedId] = useState<string | null>(null);

  const handleGenerate = async () => {
    setBusy(true);
    setLoggedId(null);
    try {
      const remaining = Math.max(350, Math.min(900, (profile?.dailyCalorieGoal ?? 2000) - todayNutrition.kcal));
      const res = await generateAiChefRecipes({
        products,
        forecasts,
        lang: language,
        targetKcal: remaining,
      });
      setRecipes(res.recipes);
      setEngineLabel(res.engineLabel);
    } finally {
      setBusy(false);
    }
  };

  const handleLogRecipe = async (recipe: AiChefRecipe) => {
    await logMeal({
      mealType: recipe.mealType,
      title: recipe.title,
      deductFromPantry: false,
      ingredients: [
        {
          productId: null,
          name: recipe.title,
          quantity: 1,
          unit: 'count',
          customNutrition: {
            kcal: recipe.kcal,
            proteinG: recipe.proteinG,
            carbsG: recipe.carbsG,
            fatG: recipe.fatG,
            fiberG: recipe.fiberG,
          },
        },
      ],
    });
    setLoggedId(recipe.id);
  };

  return (
    <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: palette.text }]}>
            {isEl ? 'AI Chef Μηδενικής Σπατάλης' : 'AI Zero-Waste Chef'}
          </Text>
          <Text style={[styles.sub, { color: palette.textSecondary }]}>
            {isEl
              ? 'Δημιουργεί 3 συνταγές από τα υλικά που λήγουν σύντομα.'
              : 'Generates 3 custom recipes from your soonest-expiring pantry items.'}
          </Text>
        </View>
        <Badge label="Workers AI" tone="primary" />
      </View>

      <Pressable
        onPress={handleGenerate}
        disabled={busy}
        style={[styles.btn, { backgroundColor: palette.primary, opacity: busy ? 0.7 : 1 }]}>
        {busy ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons name="sparkles" size={17} color="#FFFFFF" />
        )}
        <Text style={styles.btnText}>
          {busy
            ? isEl
              ? 'Ο Cloudflare AI Chef μαγειρεύει ιδέες...'
              : 'Cloudflare AI Chef is cooking up ideas...'
            : isEl
              ? 'Πρότεινε 3 Συνταγές από το Ντουλάπι'
              : 'Generate 3 Pantry Recipes'}
        </Text>
      </Pressable>

      {engineLabel && recipes.length > 0 && (
        <View style={{ gap: 10 }}>
          {recipes.map((r) => (
            <View
              key={r.id}
              style={[styles.recipeCard, { backgroundColor: palette.background, borderColor: palette.borderSubtle }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.recipeTitle, { color: palette.text }]}>{r.title}</Text>
                <Text style={{ color: palette.primary, fontWeight: '800', fontSize: 13 }}>
                  {r.kcal} kcal · {r.prepMinutes}m
                </Text>
              </View>
              <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                P {r.proteinG}g · C {r.carbsG}g · F {r.fatG}g
                {r.usedIngredients.length > 0
                  ? ` · ${r.usedIngredients.map((i) => i.name).join(', ')}`
                  : ''}
              </Text>
              {r.steps.slice(0, 3).map((step, idx) => (
                <Text key={idx} style={{ color: palette.textMuted, fontSize: 12 }}>
                  {idx + 1}. {step}
                </Text>
              ))}
              <Pressable
                onPress={() => handleLogRecipe(r)}
                style={[
                  styles.logBtn,
                  { backgroundColor: loggedId === r.id ? palette.successSoft : palette.primarySoft },
                ]}>
                <Text
                  style={{
                    color: loggedId === r.id ? palette.success : palette.primary,
                    fontWeight: '700',
                    fontSize: 12.5,
                  }}>
                  {loggedId === r.id
                    ? isEl
                      ? '✓ Καταχωρήθηκε στα Γεύματα!'
                      : '✓ Logged to Today’s Meals!'
                    : isEl
                      ? '+ Καταγραφή αυτής της συνταγής'
                      : '+ Log This AI Meal'}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 12.5, marginTop: 2 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  recipeCard: {
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  recipeTitle: { fontSize: 14.5, fontWeight: '800', flex: 1 },
  logBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    marginTop: 4,
  },
});
