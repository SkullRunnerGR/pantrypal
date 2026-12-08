import { AppLanguage, MealType, ProductCategory, StorageLocation } from '../domain/types';

export function formatEur(amount: number, lang: AppLanguage = 'el'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (lang === 'el') return `${safe.toFixed(2).replace('.', ',')} €`;
  return `€${safe.toFixed(2)}`;
}

export const GREEK_PRODUCT_NAMES: Record<string, { el: string; en: string; brandEl?: string }> = {
  "prod_milk": {
    "el": "Φρέσκο Γάλα Πλήρες 3.5%",
    "en": "Fresh Greek Whole Milk 3.5%",
    "brandEl": "Όλυμπος"
  },
  "prod_yogurt": {
    "el": "Στραγγιστό Γιαούρτι 2%",
    "en": "Greek Strained Yogurt 2%",
    "brandEl": "ΦΑΓΕ Total"
  },
  "prod_eggs": {
    "el": "Αυγά Ελευθέρας Βοσκής (L)",
    "en": "Greek Free-Range Large Eggs",
    "brandEl": "Χρυσά Αυγά"
  },
  "prod_feta": {
    "el": "Φέτα ΠΟΠ Βαρελίσια",
    "en": "Greek Feta PDO Cheese",
    "brandEl": "Δωδώνη"
  },
  "prod_graviera": {
    "el": "Γραβιέρα Κρήτης ΠΟΠ",
    "en": "Cretan Graviera PDO Cheese",
    "brandEl": "Καλογεράκη"
  },
  "prod_kasseri": {
    "el": "Κασέρι ΠΟΠ Μυτιλήνης",
    "en": "Greek Kasseri PDO Cheese",
    "brandEl": "Ήπειρος"
  },
  "prod_spinach": {
    "el": "Φρέσκο Σπανάκι Πλυμένο",
    "en": "Fresh Greek Baby Spinach",
    "brandEl": "Φρεσκούλης"
  },
  "prod_tomatoes": {
    "el": "Ντομάτες Κρήτης",
    "en": "Fresh Cretan Tomatoes",
    "brandEl": "Ελληνική Γη"
  },
  "prod_cucumbers": {
    "el": "Αγγούρια Κρήτης",
    "en": "Fresh Greek Cucumbers",
    "brandEl": "Ελληνική Γη"
  },
  "prod_blueberries": {
    "el": "Μύρτιλα Φρέσκα",
    "en": "Fresh Blueberries",
    "brandEl": "Ελληνικά Μύρτιλα"
  },
  "prod_avocado": {
    "el": "Αβοκάντο Χανίων Κρήτης",
    "en": "Cretan Chania Avocados",
    "brandEl": "Κρήτη"
  },
  "prod_bananas": {
    "el": "Μπανάνες",
    "en": "Fresh Bananas",
    "brandEl": "Εισαγωγής / Κρήτης"
  },
  "prod_oranges": {
    "el": "Πορτοκάλια Λακωνίας",
    "en": "Greek Laconia Oranges",
    "brandEl": "Λακωνία"
  },
  "prod_apples": {
    "el": "Μήλα Ζαγοράς Πηλίου ΠΟΠ",
    "en": "Zagora Pelion PDO Apples",
    "brandEl": "Ζαγορίν"
  },
  "prod_chicken": {
    "el": "Φιλέτο Στήθος Κοτόπουλο",
    "en": "Greek Chicken Breast Fillet",
    "brandEl": "Πίνδος"
  },
  "prod_beef_mince": {
    "el": "Κιμάς Μοσχαρίσιος Άπαχος",
    "en": "Lean Ground Beef Mince",
    "brandEl": "Ελληνική Φάρμα"
  },
  "prod_salmon": {
    "el": "Φιλέτο Σολομού / Τσιπούρα",
    "en": "Fresh Salmon / Sea Bream Fillet",
    "brandEl": "Νιρεύς"
  },
  "prod_oats": {
    "el": "Νιφάδες Βρώμης Ολικής",
    "en": "Wholegrain Rolled Oats",
    "brandEl": "Μύλοι Αγίου Γεωργίου"
  },
  "prod_rice": {
    "el": "Ρύζι Καρολίνα Σερρών",
    "en": "Greek Carolina Rice (Serres)",
    "brandEl": "Agrino"
  },
  "prod_pasta": {
    "el": "Μακαρόνια Σπαγγέτι Νο6",
    "en": "Greek Spaghetti Pasta No.6",
    "brandEl": "Μέλισσα / Misko"
  },
  "prod_lentils": {
    "el": "Φακές Ψιλές Ελληνικές",
    "en": "Greek Fine Lentils",
    "brandEl": "3 Άλφα"
  },
  "prod_bread": {
    "el": "Ψωμί Προζυμένιο Ολικής",
    "en": "Sourdough Wholegrain Bread",
    "brandEl": "Καραμολέγκος"
  },
  "prod_rusks": {
    "el": "Παξιμάδια Κριθαρένια Κρήτης (Ντάκος)",
    "en": "Cretan Barley Rusks (Dakos)",
    "brandEl": "Το Μάννα Τσατσαρωνάκη"
  },
  "prod_olive_oil": {
    "el": "Εξαιρετικό Παρθένο Ελαιόλαδο Κρήτης",
    "en": "Greek Extra Virgin Olive Oil",
    "brandEl": "Άλτις / Μινέρβα"
  },
  "prod_honey": {
    "el": "Μέλι Θυμαρίσιο Ελληνικό",
    "en": "Greek Thyme Honey",
    "brandEl": "Αττική"
  },
  "prod_tahini": {
    "el": "Ταχίνι Ολικής Άλεσης",
    "en": "Greek Wholegrain Tahini",
    "brandEl": "Μακεδονικός Χαλβάς"
  },
  "prod_olives": {
    "el": "Ελιές Καλαμών ΠΟΠ",
    "en": "Kalamata PDO Olives",
    "brandEl": "Καλαμάτα"
  },
  "prod_coffee": {
    "el": "Καφές Εσπρέσο / Ελληνικός",
    "en": "Espresso & Greek Coffee Roast",
    "brandEl": "Λουμίδης / Dimello"
  },
  "prod_almonds": {
    "el": "Αμύγδαλα Ψημένα Αλμυρά/Ωμά",
    "en": "Greek Roasted Almonds",
    "brandEl": "Θεσσαλίας"
  },
  "prod_oat_milk": {
    "el": "Ρόφημα Βρώμης Barista",
    "en": "Oat Drink Barista",
    "brandEl": "Δέλτα Φυτικό"
  }
};

export function localizeProductName(product: { id: string; name: string }, lang: AppLanguage): string {
  const entry = GREEK_PRODUCT_NAMES[product.id];
  if (entry) return lang === 'el' ? entry.el : entry.en;
  return product.name;
}

export function localizeCategory(category: ProductCategory | string, lang: AppLanguage): string {
  if (lang === 'el') {
    return (
      ({
        produce: 'Μανάβικο',
        dairy: 'Γαλακτοκομικά & Τυριά',
        protein: 'Κρέας & Ψάρια',
        grains: 'Ζυμαρικά & Όσπρια',
        pantry: 'Παντοπωλείο & Λάδι',
        beverages: 'Καφές & Ροφήματα',
        frozen: 'Κατεψυγμένα',
        snacks: 'Ξηροί Καρποί & Σνακ',
        bakery: 'Αρτοποιείο & Παξιμάδια',
      } as Record<string, string>)[category] || category
    );
  }
  return (
    ({
      produce: 'Produce',
      dairy: 'Dairy & Cheese',
      protein: 'Meat & Fish',
      grains: 'Pasta & Legumes',
      pantry: 'Pantry & Oil',
      beverages: 'Coffee & Drinks',
      frozen: 'Frozen',
      snacks: 'Nuts & Snacks',
      bakery: 'Bakery & Rusks',
    } as Record<string, string>)[category] || category
  );
}

export function localizeStorage(location: StorageLocation | string, lang: AppLanguage): string {
  if (lang === 'el') {
    return (
      ({
        fridge: 'Ψυγείο',
        pantry: 'Ντουλάπι',
        freezer: 'Κατάψυξη',
        counter: 'Πάγκος',
      } as Record<string, string>)[location] || location
    );
  }
  return (
    ({
      fridge: 'Fridge',
      pantry: 'Pantry',
      freezer: 'Freezer',
      counter: 'Counter',
    } as Record<string, string>)[location] || location
  );
}

export function localizeMealType(mealType: MealType | string, lang: AppLanguage): string {
  if (lang === 'el') {
    return (
      ({
        breakfast: 'Πρωινό',
        lunch: 'Μεσημεριανό',
        dinner: 'Βραδινό',
        snack: 'Σνακ',
      } as Record<string, string>)[mealType] || mealType
    );
  }
  return (
    ({
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      snack: 'Snack',
    } as Record<string, string>)[mealType] || mealType
  );
}

export const UI_STRINGS: Record<AppLanguage, Record<string, string>> = {
  "en": {
    "tabDashboard": "Home",
    "tabPantry": "Pantry",
    "tabScan": "Scan",
    "tabMeals": "Meals",
    "tabShop": "Shop",
    "greetingMorning": "Good morning",
    "greetingAfternoon": "Good afternoon",
    "greetingEvening": "Good evening",
    "blankWelcomeTitle": "Ready to stock up",
    "blankWelcomeSub": "Scan a barcode, receipt, or meal photo.",
    "scanGroceriesBtn": "Scan",
    "aiFoodPhotoBtn": "AI Photo",
    "logMealBtn": "Log Meal",
    "mealsAndCaloriesTitle": "Meals",
    "mealsAndCaloriesSub": "",
    "aiPhotoScannerCta": "AI Calorie Scan",
    "aiPhotoScannerSub": "",
    "takeFoodPhoto": "Camera",
    "uploadFoodPhoto": "Photo",
    "analyzingFoodPhoto": "Analyzing photo...",
    "aiGuessedDish": "Dish",
    "portionGrams": "Portion (g)",
    "logAiMealNow": "Log Meal",
    "otherPossibleDishes": "Quick Dishes",
    "todayLog": "Today",
    "intakeTrend7d": "7-Day Trend",
    "goalLabel": "Goal",
    "smartShoppingTitle": "Shop",
    "smartShoppingSub": "",
    "estTotalEur": "Estimated Total",
    "restockChecked": "Restock",
    "completeTrip": "Complete Trip",
    "settingsTitle": "Settings",
    "languageTitle": "Language",
    "languageSub": ""
  },
  "el": {
    "tabDashboard": "Αρχική",
    "tabPantry": "Αποθήκη",
    "tabScan": "Σάρωση",
    "tabMeals": "Γεύματα",
    "tabShop": "Ψώνια",
    "greetingMorning": "Καλημέρα",
    "greetingAfternoon": "Καλό μεσημέρι",
    "greetingEvening": "Καλησπέρα",
    "blankWelcomeTitle": "Έτοιμοι να ξεκινήσετε",
    "blankWelcomeSub": "Σαρώστε barcode, απόδειξη ή φωτογραφία φαγητού.",
    "scanGroceriesBtn": "Σάρωση",
    "aiFoodPhotoBtn": "AI Φωτό",
    "logMealBtn": "Καταγραφή",
    "mealsAndCaloriesTitle": "Γεύματα",
    "mealsAndCaloriesSub": "",
    "aiPhotoScannerCta": "AI Θερμίδες",
    "aiPhotoScannerSub": "",
    "takeFoodPhoto": "Κάμερα",
    "uploadFoodPhoto": "Φωτό",
    "analyzingFoodPhoto": "Ανάλυση φωτογραφίας...",
    "aiGuessedDish": "Πιάτο",
    "portionGrams": "Μερίδα (g)",
    "logAiMealNow": "Καταγραφή",
    "otherPossibleDishes": "Γρήγορα Πιάτα",
    "todayLog": "Σήμερα",
    "intakeTrend7d": "7 Ημέρες",
    "goalLabel": "Στόχος",
    "smartShoppingTitle": "Ψώνια",
    "smartShoppingSub": "",
    "estTotalEur": "Εκτ. Σύνολο",
    "restockChecked": "Αποθήκευση",
    "completeTrip": "Ολοκλήρωση",
    "settingsTitle": "Ρυθμίσεις",
    "languageTitle": "Γλώσσα",
    "languageSub": ""
  }
};
