import { MealType } from '../domain/types';

export type FoodDishCategory =
  | 'greek_main'
  | 'grill_seafood'
  | 'meze'
  | 'pastry'
  | 'drink'
  | 'greek_sweet'
  | 'global';

export interface FoodDishProfile {
  id: string;
  nameEl: string;
  nameEn: string;
  category: FoodDishCategory;
  defaultMealType: MealType;
  defaultPortionG: number;
  kcalPer100: number;
  proteinPer100: number;
  carbsPer100: number;
  fatPer100: number;
  fiberPer100: number;
  ingredientsEl: string[];
  ingredientsEn: string[];
  keywords: string[];
  modelLabels?: string[];
}

export const GREEK_FOOD_DATABASE: FoodDishProfile[] = [
  {
    "id": "dish_moussaka",
    "nameEl": "Μουσακάς Παραδοσιακός",
    "nameEn": "Greek Moussaka",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 330,
    "kcalPer100": 168,
    "proteinPer100": 9.2,
    "carbsPer100": 11.4,
    "fatPer100": 9.8,
    "fiberPer100": 2.1,
    "ingredientsEl": [
      "Μελιτζάνες",
      "Πατάτες",
      "Μοσχαρίσιος κιμάς",
      "Μπεσαμέλ",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Eggplant",
      "Potatoes",
      "Beef ragu",
      "Béchamel sauce",
      "Olive oil"
    ],
    "keywords": [
      "moussaka",
      "mousaka",
      "μουσακα",
      "μουσακά"
    ],
    "modelLabels": [
      "moussaka"
    ]
  },
  {
    "id": "dish_pastitsio",
    "nameEl": "Παστίτσιο Φούρνου",
    "nameEn": "Greek Pastitsio",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 330,
    "kcalPer100": 178,
    "proteinPer100": 10.1,
    "carbsPer100": 17.5,
    "fatPer100": 7.4,
    "fiberPer100": 1.4,
    "ingredientsEl": [
      "Μακαρόνια παστίτσιου",
      "Μοσχαρίσιος κιμάς",
      "Κρέμα μπεσαμέλ",
      "Κεφαλοτύρι"
    ],
    "ingredientsEn": [
      "Tubular pasta",
      "Spiced beef ragu",
      "Béchamel",
      "Kefalotyri cheese"
    ],
    "keywords": [
      "pastitsio",
      "pasticcio",
      "παστιτσιο",
      "παστίτσιο"
    ],
    "modelLabels": [
      "pastitsio"
    ]
  },
  {
    "id": "dish_gemista",
    "nameEl": "Γεμιστά (Ντομάτες & Πιπεριές)",
    "nameEn": "Gemista (Stuffed Peppers & Tomatoes)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 340,
    "kcalPer100": 112,
    "proteinPer100": 2.8,
    "carbsPer100": 14.5,
    "fatPer100": 4.8,
    "fiberPer100": 2.4,
    "ingredientsEl": [
      "Ντομάτες & πιπεριές",
      "Ρύζι καρολίνα",
      "Μαϊντανός & δυόσμος",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Tomatoes & peppers",
      "Rice",
      "Herbs",
      "Olive oil"
    ],
    "keywords": [
      "gemista",
      "yemista",
      "γεμιστα",
      "γεμιστά",
      "stuffed pepper",
      "stuffed tomato"
    ],
    "modelLabels": [
      "stuffed peppers",
      "stuffed tomatoes"
    ]
  },
  {
    "id": "dish_kolokithakia_gemista",
    "nameEl": "Κολοκυθάκια Γεμιστά Αυγολέμονο",
    "nameEn": "Stuffed Zucchini Avgolemono",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 320,
    "kcalPer100": 108,
    "proteinPer100": 6.4,
    "carbsPer100": 8.6,
    "fatPer100": 5.2,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Κολοκυθάκια",
      "Κιμάς & ρύζι",
      "Σάλτσα αυγολέμονο"
    ],
    "ingredientsEn": [
      "Zucchini",
      "Minced meat & rice",
      "Avgolemono sauce"
    ],
    "keywords": [
      "kolokithakia",
      "κολοκυθακια γεμιστα",
      "κολοκυθάκια γεμιστά",
      "stuffed squash",
      "stuffed zucchini"
    ],
    "modelLabels": [
      "stuffed squash"
    ]
  },
  {
    "id": "dish_dolmadakia",
    "nameEl": "Ντολμαδάκια Γιαλαντζί",
    "nameEn": "Dolmadakia (Stuffed Vine Leaves)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 200,
    "kcalPer100": 148,
    "proteinPer100": 3.1,
    "carbsPer100": 18.2,
    "fatPer100": 7,
    "fiberPer100": 2.6,
    "ingredientsEl": [
      "Αμπελόφυλλα",
      "Ρύζι",
      "Άνηθος & δυόσμος",
      "Ελαιόλαδο & λεμόνι"
    ],
    "ingredientsEn": [
      "Vine leaves",
      "Rice",
      "Dill & mint",
      "Olive oil & lemon"
    ],
    "keywords": [
      "dolma",
      "dolmadakia",
      "ντολμαδακια",
      "ντολμαδάκια",
      "sarmadakia",
      "σαρμαδακια"
    ],
    "modelLabels": [
      "dolma",
      "sarma"
    ]
  },
  {
    "id": "dish_papoutsakia",
    "nameEl": "Παπουτσάκια (Μελιτζάνες με Κιμά)",
    "nameEn": "Papoutsakia (Stuffed Eggplants)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 156,
    "proteinPer100": 8.4,
    "carbsPer100": 9.2,
    "fatPer100": 9.6,
    "fiberPer100": 2.5,
    "ingredientsEl": [
      "Μελιτζάνες ψητές",
      "Κιμάς κοκκινιστός",
      "Μπεσαμέλ",
      "Τυρί"
    ],
    "ingredientsEn": [
      "Baked eggplant",
      "Tomato meat sauce",
      "Béchamel",
      "Cheese"
    ],
    "keywords": [
      "papoutsakia",
      "παπουτσακια",
      "παπουτσάκια",
      "imam",
      "ιμαμ",
      "ιμάμ"
    ],
    "modelLabels": [
      "imam bayildi",
      "karniyarik",
      "fried eggplant"
    ]
  },
  {
    "id": "dish_briam",
    "nameEl": "Μπριάμ (Λαχανικά Φούρνου Λαδερά)",
    "nameEn": "Greek Briam (Roasted Vegetables)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 96,
    "proteinPer100": 2.2,
    "carbsPer100": 11.4,
    "fatPer100": 4.8,
    "fiberPer100": 3.1,
    "ingredientsEl": [
      "Κολοκυθάκια",
      "Μελιτζάνες",
      "Πατάτες",
      "Ντομάτα & ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Zucchini",
      "Eggplant",
      "Potatoes",
      "Tomato & olive oil"
    ],
    "keywords": [
      "briam",
      "μπριαμ",
      "μπριάμ",
      "tourlou",
      "τουρλου",
      "ratatouille"
    ],
    "modelLabels": [
      "ratatouille",
      "briam"
    ]
  },
  {
    "id": "dish_fasolakia",
    "nameEl": "Φασολάκια Λαδερά",
    "nameEn": "Greek Green Beans (Fasolakia)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 88,
    "proteinPer100": 2.4,
    "carbsPer100": 9.2,
    "fatPer100": 4.6,
    "fiberPer100": 3.4,
    "ingredientsEl": [
      "Φασολάκια φρέσκα",
      "Πατάτες",
      "Σάλτσα ντομάτας",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Green beans",
      "Potatoes",
      "Tomato sauce",
      "Olive oil"
    ],
    "keywords": [
      "fasolakia",
      "φασολακια",
      "φασολάκια",
      "green bean"
    ],
    "modelLabels": [
      "green bean casserole"
    ]
  },
  {
    "id": "dish_spanakorizo",
    "nameEl": "Σπανακόρυζο",
    "nameEn": "Spanakorizo (Greek Spinach Rice)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 104,
    "proteinPer100": 2.8,
    "carbsPer100": 14.2,
    "fatPer100": 4.1,
    "fiberPer100": 2.4,
    "ingredientsEl": [
      "Φρέσκο σπανάκι",
      "Ρύζι καρολίνα",
      "Άνηθος",
      "Ελαιόλαδο & λεμόνι"
    ],
    "ingredientsEn": [
      "Fresh spinach",
      "Rice",
      "Dill",
      "Olive oil & lemon"
    ],
    "keywords": [
      "spanakorizo",
      "σπανακορυζο",
      "σπανακόρυζο",
      "spinach rice"
    ]
  },
  {
    "id": "dish_gigantes",
    "nameEl": "Γίγαντες Πλακί στον Φούρνο",
    "nameEn": "Gigantes Plaki (Baked Giant Beans)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 132,
    "proteinPer100": 6.8,
    "carbsPer100": 16.5,
    "fatPer100": 4.2,
    "fiberPer100": 5.4,
    "ingredientsEl": [
      "Φασόλια γίγαντες",
      "Σάλτσα ντομάτας",
      "Σέλινο & καρότο",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Giant beans",
      "Tomato sauce",
      "Celery & carrot",
      "Olive oil"
    ],
    "keywords": [
      "gigantes",
      "γιγαντες",
      "γίγαντες",
      "plaki",
      "πλακι",
      "baked beans"
    ],
    "modelLabels": [
      "boston baked beans",
      "cowboy beans"
    ]
  },
  {
    "id": "dish_fasolada",
    "nameEl": "Φασολάδα Παραδοσιακή",
    "nameEn": "Greek Fasolada (Bean Soup)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 360,
    "kcalPer100": 95,
    "proteinPer100": 5.4,
    "carbsPer100": 12.6,
    "fatPer100": 2.5,
    "fiberPer100": 4.8,
    "ingredientsEl": [
      "Λευκά φασόλια",
      "Καρότο & σέλινο",
      "Ντομάτα",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "White beans",
      "Carrots & celery",
      "Tomato",
      "Olive oil"
    ],
    "keywords": [
      "fasolada",
      "φασολαδα",
      "φασολάδα",
      "bean soup"
    ],
    "modelLabels": [
      "fasolada",
      "senate bean soup",
      "jókai bean soup"
    ]
  },
  {
    "id": "dish_fakes",
    "nameEl": "Φακές Σούπα",
    "nameEn": "Greek Lentil Soup (Fakes)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 360,
    "kcalPer100": 92,
    "proteinPer100": 6.2,
    "carbsPer100": 12.8,
    "fatPer100": 1.9,
    "fiberPer100": 4.5,
    "ingredientsEl": [
      "Φακές",
      "Κρεμμύδι & σκόρδο",
      "Δάφνη",
      "Ελαιόλαδο & ξύδι"
    ],
    "ingredientsEn": [
      "Lentils",
      "Onion & garlic",
      "Bay leaf",
      "Olive oil & vinegar"
    ],
    "keywords": [
      "fakes",
      "φακες",
      "φακές",
      "lentil soup",
      "lentils"
    ],
    "modelLabels": [
      "lentil soup"
    ]
  },
  {
    "id": "dish_revithada",
    "nameEl": "Ρεβυθάδα / Ρεβύθια Σούπα",
    "nameEn": "Greek Chickpea Soup (Revithada)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 350,
    "kcalPer100": 118,
    "proteinPer100": 6,
    "carbsPer100": 15.8,
    "fatPer100": 3.4,
    "fiberPer100": 4.6,
    "ingredientsEl": [
      "Ρεβύθια",
      "Κρεμμύδι",
      "Ελαιόλαδο",
      "Λεμόνι & δενδρολίβανο"
    ],
    "ingredientsEn": [
      "Chickpeas",
      "Onion",
      "Olive oil",
      "Lemon & rosemary"
    ],
    "keywords": [
      "revithia",
      "revithada",
      "ρεβυθια",
      "ρεβύθια",
      "ρεβυθαδα",
      "chickpea soup"
    ]
  },
  {
    "id": "dish_avgolemono",
    "nameEl": "Κοτόσουπα Αυγολέμονο",
    "nameEn": "Greek Chicken Avgolemono Soup",
    "category": "greek_main",
    "defaultMealType": "dinner",
    "defaultPortionG": 360,
    "kcalPer100": 78,
    "proteinPer100": 6.4,
    "carbsPer100": 7.2,
    "fatPer100": 2.4,
    "fiberPer100": 0.4,
    "ingredientsEl": [
      "Κοτόπουλο",
      "Ρύζι",
      "Αυγό & λεμόνι",
      "Ζωμός"
    ],
    "ingredientsEn": [
      "Chicken",
      "Rice",
      "Egg & lemon",
      "Broth"
    ],
    "keywords": [
      "avgolemono",
      "kotosoupa",
      "αυγολεμονο",
      "αυγολέμονο",
      "κοτοσουπα",
      "κοτόσουπα"
    ],
    "modelLabels": [
      "avgolemono"
    ]
  },
  {
    "id": "dish_giouvarlakia",
    "nameEl": "Γιουβαρλάκια Αυγολέμονο",
    "nameEn": "Giouvarlakia (Meatball Avgolemono Soup)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 350,
    "kcalPer100": 116,
    "proteinPer100": 8.6,
    "carbsPer100": 8.4,
    "fatPer100": 5.2,
    "fiberPer100": 0.5,
    "ingredientsEl": [
      "Κεφτεδάκια με ρύζι",
      "Αυγολέμονο",
      "Μαϊντανός & άνηθος"
    ],
    "ingredientsEn": [
      "Rice meatballs",
      "Avgolemono sauce",
      "Herbs"
    ],
    "keywords": [
      "giouvarlakia",
      "youvarlakia",
      "γιουβαρλακια",
      "γιουβαρλάκια"
    ]
  },
  {
    "id": "dish_kokkinisto",
    "nameEl": "Μοσχάρι Κοκκινιστό",
    "nameEn": "Greek Beef Kokkinisto",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 260,
    "kcalPer100": 158,
    "proteinPer100": 18.2,
    "carbsPer100": 5.4,
    "fatPer100": 7,
    "fiberPer100": 0.9,
    "ingredientsEl": [
      "Μοσχαράκι",
      "Σάλτσα ντομάτας",
      "Κανέλα & μπαχάρι",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Braised beef",
      "Tomato sauce",
      "Cinnamon & allspice",
      "Olive oil"
    ],
    "keywords": [
      "kokkinisto",
      "κοκκινιστο",
      "κοκκινιστό",
      "beef stew",
      "μοσχαρι"
    ]
  },
  {
    "id": "dish_stifado",
    "nameEl": "Μοσχάρι Στιφάδο",
    "nameEn": "Greek Beef Stifado",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 280,
    "kcalPer100": 152,
    "proteinPer100": 16.4,
    "carbsPer100": 7.6,
    "fatPer100": 6.2,
    "fiberPer100": 1.3,
    "ingredientsEl": [
      "Μοσχάρι",
      "Κρεμμυδάκια στιφάδου",
      "Κόκκινο κρασί & ντομάτα",
      "Δάφνη"
    ],
    "ingredientsEn": [
      "Beef",
      "Pearl onions",
      "Red wine & tomato",
      "Bay leaf"
    ],
    "keywords": [
      "stifado",
      "στιφαδο",
      "στιφάδο"
    ]
  },
  {
    "id": "dish_giouvetsi",
    "nameEl": "Γιουβέτσι Μοσχάρι με Κριθαράκι",
    "nameEn": "Greek Giouvetsi (Beef & Orzo)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 330,
    "kcalPer100": 155,
    "proteinPer100": 11.4,
    "carbsPer100": 16.8,
    "fatPer100": 4.8,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Μοσχάρι κοκκινιστό",
      "Κριθαράκι",
      "Κεφαλοτύρι"
    ],
    "ingredientsEn": [
      "Braised beef",
      "Orzo pasta",
      "Grated kefalotyri"
    ],
    "keywords": [
      "giouvetsi",
      "youvetsi",
      "γιουβετσι",
      "γιουβέτσι",
      "kritharaki",
      "κριθαρακι",
      "orzo"
    ]
  },
  {
    "id": "dish_lemonato",
    "nameEl": "Χοιρινό / Μοσχάρι Λεμονάτο",
    "nameEn": "Greek Lemonato Braised Meat",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 260,
    "kcalPer100": 165,
    "proteinPer100": 19.2,
    "carbsPer100": 3.4,
    "fatPer100": 8.2,
    "fiberPer100": 0.4,
    "ingredientsEl": [
      "Κρέας λεμονάτο",
      "Χυμός λεμονιού",
      "Ρίγανη",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Braised pork/beef",
      "Lemon juice",
      "Oregano",
      "Olive oil"
    ],
    "keywords": [
      "lemonato",
      "λεμονατο",
      "λεμονάτο",
      "χοιρινο"
    ]
  },
  {
    "id": "dish_soutzoukakia",
    "nameEl": "Σουτζουκάκια Σμυρνέικα",
    "nameEn": "Soutzoukakia (Smyrna Meatballs)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 260,
    "kcalPer100": 188,
    "proteinPer100": 13.8,
    "carbsPer100": 9.8,
    "fatPer100": 10.4,
    "fiberPer100": 1.1,
    "ingredientsEl": [
      "Μοσχαρίσιος κιμάς",
      "Κύμινο & σκόρδο",
      "Σάλτσα ντομάτας"
    ],
    "ingredientsEn": [
      "Spiced beef meatballs",
      "Cumin & garlic",
      "Tomato sauce"
    ],
    "keywords": [
      "soutzoukakia",
      "σουτζουκακια",
      "σουτζουκάκια",
      "smyrna meatballs"
    ],
    "modelLabels": [
      "smyrna meatballs"
    ]
  },
  {
    "id": "dish_keftedakia",
    "nameEl": "Κεφτεδάκια Τηγανητά",
    "nameEn": "Keftedakia (Greek Meatballs)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 200,
    "kcalPer100": 235,
    "proteinPer100": 15.6,
    "carbsPer100": 10.4,
    "fatPer100": 14.5,
    "fiberPer100": 0.9,
    "ingredientsEl": [
      "Κιμάς",
      "Δυόσμος & ρίγανη",
      "Ψωμί & κρεμμύδι"
    ],
    "ingredientsEn": [
      "Minced beef",
      "Mint & oregano",
      "Breadcrumbs & onion"
    ],
    "keywords": [
      "keftedakia",
      "keftedes",
      "κεφτεδακια",
      "κεφτεδάκια",
      "κεφτεδες",
      "meatball",
      "kofta"
    ],
    "modelLabels": [
      "meatball",
      "kofta",
      "steamed meatball"
    ]
  },
  {
    "id": "dish_bifteki",
    "nameEl": "Μπιφτέκι Μοσχαρίσιο Σχάρας",
    "nameEn": "Greek Grilled Bifteki",
    "category": "greek_main",
    "defaultMealType": "dinner",
    "defaultPortionG": 230,
    "kcalPer100": 215,
    "proteinPer100": 19.8,
    "carbsPer100": 6.2,
    "fatPer100": 12.2,
    "fiberPer100": 0.7,
    "ingredientsEl": [
      "Μοσχαρίσιος κιμάς",
      "Μυρωδικά",
      "Φέτα (προαιρετικά)"
    ],
    "ingredientsEn": [
      "Grilled beef patty",
      "Greek herbs",
      "Optional feta filling"
    ],
    "keywords": [
      "bifteki",
      "μπιφτεκι",
      "μπιφτέκι",
      "μπιφτεκια"
    ]
  },
  {
    "id": "dish_chicken_potatoes",
    "nameEl": "Κοτόπουλο Φούρνου με Πατάτες Λεμονάτες",
    "nameEn": "Greek Roast Chicken & Lemon Potatoes",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 340,
    "kcalPer100": 154,
    "proteinPer100": 15.2,
    "carbsPer100": 11.8,
    "fatPer100": 5.2,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Κοτόπουλο φούρνου",
      "Πατάτες λεμονάτες",
      "Ρίγανη & ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Roast chicken",
      "Lemon potatoes",
      "Oregano & olive oil"
    ],
    "keywords": [
      "kotopoulo fournou",
      "κοτοπουλο φουρνου",
      "κοτόπουλο φούρνου",
      "πατατες φουρνου",
      "roast chicken"
    ]
  },
  {
    "id": "dish_paidakia_lamb",
    "nameEl": "Αρνίσια Παϊδάκια / Κλέφτικο",
    "nameEn": "Greek Lamb Chops / Kleftiko",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 250,
    "kcalPer100": 245,
    "proteinPer100": 22.8,
    "carbsPer100": 0.5,
    "fatPer100": 16.8,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Αρνίσια παϊδάκια",
      "Λεμόνι & ρίγανη",
      "Αλάτι"
    ],
    "ingredientsEn": [
      "Grilled lamb chops",
      "Lemon & oregano",
      "Sea salt"
    ],
    "keywords": [
      "paidakia",
      "kleftiko",
      "παϊδακια",
      "παϊδάκια",
      "κλεφτικο",
      "αρνι",
      "lamb chop"
    ]
  },
  {
    "id": "dish_kokoretsi",
    "nameEl": "Κοκορέτσι Σούβλας",
    "nameEn": "Greek Kokoretsi",
    "category": "grill_seafood",
    "defaultMealType": "lunch",
    "defaultPortionG": 220,
    "kcalPer100": 240,
    "proteinPer100": 21.5,
    "carbsPer100": 1.2,
    "fatPer100": 16.2,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Εντόσθια αρνιού",
      "Ρίγανη",
      "Λεμόνι"
    ],
    "ingredientsEn": [
      "Spit-roasted lamb offal",
      "Oregano",
      "Lemon"
    ],
    "keywords": [
      "kokoretsi",
      "κοκορετσι",
      "κοκορέτσι"
    ],
    "modelLabels": [
      "kokoretsi"
    ]
  },
  {
    "id": "dish_makaronia_kima",
    "nameEl": "Μακαρόνια με Κιμά",
    "nameEn": "Spaghetti Bolognese (Makaronia me Kima)",
    "category": "greek_main",
    "defaultMealType": "lunch",
    "defaultPortionG": 340,
    "kcalPer100": 162,
    "proteinPer100": 9.8,
    "carbsPer100": 21.4,
    "fatPer100": 4.2,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "Σπαγγέτι",
      "Μοσχαρίσιος κιμάς κοκκινιστός",
      "Τριμμένο κεφαλοτύρι"
    ],
    "ingredientsEn": [
      "Spaghetti",
      "Greek spiced beef sauce",
      "Grated cheese"
    ],
    "keywords": [
      "makaronia",
      "μακαρονια",
      "μακαρόνια",
      "spaghetti",
      "bolognese",
      "κιμα"
    ],
    "modelLabels": [
      "spaghetti",
      "bolognese",
      "spaghetti bolognese"
    ]
  },
  {
    "id": "dish_gyros_pork",
    "nameEl": "Γύρος Χοιρινός σε Πίτα",
    "nameEn": "Pork Gyros Pita Wrap",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 280,
    "kcalPer100": 242,
    "proteinPer100": 13.5,
    "carbsPer100": 23,
    "fatPer100": 10.6,
    "fiberPer100": 2,
    "ingredientsEl": [
      "Πίτα σουβλακιού",
      "Γύρος χοιρινός",
      "Τζατζίκι",
      "Ντομάτα & κρεμμύδι",
      "Πατάτες"
    ],
    "ingredientsEn": [
      "Pita bread",
      "Pork gyros",
      "Tzatziki",
      "Tomato & onion",
      "Fries"
    ],
    "keywords": [
      "gyro",
      "gyros",
      "γυρος",
      "γύρος",
      "πιτογυρο",
      "πιτόγυρο",
      "shawarma",
      "doner"
    ],
    "modelLabels": [
      "gyro",
      "shawarma",
      "doner kebab",
      "shami kebab"
    ]
  },
  {
    "id": "dish_gyros_chicken",
    "nameEl": "Γύρος Κοτόπουλο σε Πίτα",
    "nameEn": "Chicken Gyros Pita Wrap",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 270,
    "kcalPer100": 212,
    "proteinPer100": 15.2,
    "carbsPer100": 22.8,
    "fatPer100": 6.8,
    "fiberPer100": 1.9,
    "ingredientsEl": [
      "Πίτα",
      "Γύρος κοτόπουλο",
      "Σως μουστάρδας",
      "Ντομάτα & μαρούλι",
      "Πατάτες"
    ],
    "ingredientsEn": [
      "Pita bread",
      "Chicken gyros",
      "Mustard yogurt sauce",
      "Tomato & lettuce",
      "Fries"
    ],
    "keywords": [
      "gyros kotopoulo",
      "γυρος κοτοπουλο",
      "γύρος κοτόπουλο",
      "chicken gyro"
    ]
  },
  {
    "id": "dish_souvlaki_pork",
    "nameEl": "Καλαμάκι Χοιρινό (Σουβλάκι)",
    "nameEn": "Pork Souvlaki Skewer",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 110,
    "kcalPer100": 196,
    "proteinPer100": 23.5,
    "carbsPer100": 1,
    "fatPer100": 10.8,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Χοιρινό καλαμάκι",
      "Λεμόνι & ρίγανη"
    ],
    "ingredientsEn": [
      "Grilled pork skewer",
      "Lemon & oregano"
    ],
    "keywords": [
      "souvlaki",
      "kalamaki",
      "σουβλακι",
      "σουβλάκι",
      "καλαμακι",
      "καλαμάκι",
      "kebab",
      "skewer"
    ],
    "modelLabels": [
      "souvlaki",
      "cherry kebab",
      "alinazik kebab",
      "shish kebab"
    ]
  },
  {
    "id": "dish_souvlaki_chicken",
    "nameEl": "Καλαμάκι Κοτόπουλο (Σουβλάκι)",
    "nameEn": "Chicken Souvlaki Skewer",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 110,
    "kcalPer100": 156,
    "proteinPer100": 25.8,
    "carbsPer100": 0.8,
    "fatPer100": 5.2,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Κοτόπουλο καλαμάκι",
      "Λεμόνι & ρίγανη"
    ],
    "ingredientsEn": [
      "Grilled chicken skewer",
      "Lemon & oregano"
    ],
    "keywords": [
      "kalamaki kotopoulo",
      "καλαμακι κοτοπουλο",
      "καλαμάκι κοτόπουλο",
      "chicken souvlaki"
    ]
  },
  {
    "id": "dish_skepasti",
    "nameEl": "Σκεπαστή Γύρος",
    "nameEn": "Greek Skepasti (Double Pita Melt)",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 420,
    "kcalPer100": 265,
    "proteinPer100": 14,
    "carbsPer100": 24.5,
    "fatPer100": 12.4,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "2 Πίτες",
      "Γύρος",
      "Λιωμένο τυρί",
      "Τζατζίκι / Σως",
      "Ντομάτα"
    ],
    "ingredientsEn": [
      "2 Pita breads",
      "Gyros",
      "Melted cheese",
      "Sauce",
      "Tomato"
    ],
    "keywords": [
      "skepasti",
      "σκεπαστη",
      "σκεπαστή"
    ]
  },
  {
    "id": "dish_peinirli",
    "nameEl": "Πεϊνιρλί με Τυρί",
    "nameEn": "Greek Peinirli Cheese Boat",
    "category": "pastry",
    "defaultMealType": "lunch",
    "defaultPortionG": 240,
    "kcalPer100": 285,
    "proteinPer100": 11.4,
    "carbsPer100": 32,
    "fatPer100": 12.2,
    "fiberPer100": 1.7,
    "ingredientsEl": [
      "Ζύμη ψωμιού",
      "Κασέρι & γκούντα",
      "Βούτυρο"
    ],
    "ingredientsEn": [
      "Bread dough",
      "Kasseri & gouda cheese",
      "Butter"
    ],
    "keywords": [
      "peinirli",
      "πεϊνιρλι",
      "πεϊνιρλί",
      "pide",
      "khachapuri"
    ],
    "modelLabels": [
      "khachapuri",
      "pide"
    ]
  },
  {
    "id": "dish_tsipoura_fish",
    "nameEl": "Τσιπούρα / Λαβράκι Ψητό",
    "nameEn": "Grilled Sea Bream / Sea Bass",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 250,
    "kcalPer100": 126,
    "proteinPer100": 22,
    "carbsPer100": 0.4,
    "fatPer100": 4,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Φρέσκια τσιπούρα / λαβράκι",
      "Λαδολέμονο",
      "Ρίγανη"
    ],
    "ingredientsEn": [
      "Fresh grilled fish",
      "Olive oil & lemon",
      "Oregano"
    ],
    "keywords": [
      "tsipoura",
      "lavraki",
      "τσιπουρα",
      "τσιπούρα",
      "λαβρακι",
      "λαβράκι",
      "ψαρι",
      "ψάρι",
      "sea bream"
    ]
  },
  {
    "id": "dish_kalamari",
    "nameEl": "Καλαμαράκια Τηγανητά / Ψητά",
    "nameEn": "Calamari (Squid)",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 200,
    "kcalPer100": 198,
    "proteinPer100": 15.8,
    "carbsPer100": 11.4,
    "fatPer100": 9.8,
    "fiberPer100": 0.4,
    "ingredientsEl": [
      "Καλαμαράκια",
      "Αλεύρι",
      "Λεμόνι"
    ],
    "ingredientsEn": [
      "Squid rings",
      "Light flour coating",
      "Lemon"
    ],
    "keywords": [
      "kalamari",
      "kalamarakia",
      "καλαμαρι",
      "καλαμάρι",
      "καλαμαρακια",
      "καλαμαράκια",
      "squid",
      "calamari"
    ],
    "modelLabels": [
      "squid",
      "calamari",
      "squid tongseng"
    ]
  },
  {
    "id": "dish_octopus",
    "nameEl": "Χταπόδι Ψητό Σχάρας",
    "nameEn": "Grilled Greek Octopus",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 180,
    "kcalPer100": 118,
    "proteinPer100": 21.2,
    "carbsPer100": 2.2,
    "fatPer100": 2.4,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Χταπόδι σχάρας",
      "Ξύδι & ελαιόλαδο",
      "Ρίγανη"
    ],
    "ingredientsEn": [
      "Chargrilled octopus",
      "Vinegar & olive oil",
      "Oregano"
    ],
    "keywords": [
      "octopus",
      "htapodi",
      "xtapodi",
      "χταποδι",
      "χταπόδι"
    ],
    "modelLabels": [
      "octopus"
    ]
  },
  {
    "id": "dish_garides_saganaki",
    "nameEl": "Γαρίδες Σαγανάκι με Φέτα",
    "nameEn": "Greek Shrimp Saganaki",
    "category": "grill_seafood",
    "defaultMealType": "dinner",
    "defaultPortionG": 260,
    "kcalPer100": 142,
    "proteinPer100": 14.6,
    "carbsPer100": 5.2,
    "fatPer100": 6.8,
    "fiberPer100": 0.9,
    "ingredientsEl": [
      "Γαρίδες",
      "Σάλτσα ντομάτας",
      "Φέτα ΠΟΠ",
      "Ούζο & ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Shrimp",
      "Tomato sauce",
      "Feta cheese",
      "Ouzo & olive oil"
    ],
    "keywords": [
      "garides",
      "γαριδες",
      "γαρίδες",
      "shrimp",
      "prawn"
    ],
    "modelLabels": [
      "garlic butter shrimp",
      "shrimp creole",
      "fried shrimp",
      "white boiled shrimp"
    ]
  },
  {
    "id": "dish_sardeles_gavros",
    "nameEl": "Σαρδέλες / Γαύρος Ψητός",
    "nameEn": "Grilled Sardines / Anchovies",
    "category": "grill_seafood",
    "defaultMealType": "lunch",
    "defaultPortionG": 180,
    "kcalPer100": 165,
    "proteinPer100": 21.8,
    "carbsPer100": 0.5,
    "fatPer100": 8.4,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Φρέσκος γαύρος / σαρδέλες",
      "Ελαιόλαδο & λεμόνι",
      "Ρίγανη"
    ],
    "ingredientsEn": [
      "Fresh sardines / anchovies",
      "Olive oil & lemon",
      "Oregano"
    ],
    "keywords": [
      "sardeles",
      "gavros",
      "σαρδελες",
      "σαρδέλες",
      "γαυρος",
      "γαύρος",
      "sardine",
      "anchovy"
    ]
  },
  {
    "id": "dish_greek_salad",
    "nameEl": "Χωριάτικη Σαλάτα",
    "nameEn": "Greek Village Salad",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 108,
    "proteinPer100": 3.6,
    "carbsPer100": 5.4,
    "fatPer100": 8.2,
    "fiberPer100": 2,
    "ingredientsEl": [
      "Ντομάτα",
      "Αγγούρι",
      "Φέτα ΠΟΠ",
      "Ελιές Καλαμών",
      "Ελαιόλαδο & ρίγανη"
    ],
    "ingredientsEn": [
      "Tomato",
      "Cucumber",
      "Feta PDO",
      "Kalamata olives",
      "Olive oil & oregano"
    ],
    "keywords": [
      "greek salad",
      "choriatiki",
      "horiatiki",
      "χωριατικη",
      "χωριάτικη",
      "σαλατα"
    ],
    "modelLabels": [
      "greek salad"
    ]
  },
  {
    "id": "dish_dakos",
    "nameEl": "Κρητικός Ντάκος",
    "nameEn": "Cretan Dakos (Barley Rusk & Feta)",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 240,
    "kcalPer100": 168,
    "proteinPer100": 5.4,
    "carbsPer100": 17.5,
    "fatPer100": 8.6,
    "fiberPer100": 3.4,
    "ingredientsEl": [
      "Κριθαρένιο παξιμάδι",
      "Τριμμένη ντομάτα",
      "Μυζήθρα / Φέτα",
      "Ελαιόλαδο & κάππαρη"
    ],
    "ingredientsEn": [
      "Barley rusk",
      "Grated tomato",
      "Mizithra / Feta",
      "Olive oil & capers"
    ],
    "keywords": [
      "dakos",
      "ntakos",
      "ντακος",
      "ντάκος",
      "παξιμαδι"
    ]
  },
  {
    "id": "dish_caesar_salad",
    "nameEl": "Σαλάτα Caesar με Κοτόπουλο",
    "nameEn": "Chicken Caesar Salad",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 280,
    "kcalPer100": 152,
    "proteinPer100": 11.4,
    "carbsPer100": 8.2,
    "fatPer100": 8.4,
    "fiberPer100": 2.1,
    "ingredientsEl": [
      "Μαρούλι iceberg",
      "Κοτόπουλο σχάρας",
      "Παρμεζάνα",
      "Κρουτόν & Caesar dressing"
    ],
    "ingredientsEn": [
      "Romaine lettuce",
      "Grilled chicken",
      "Parmesan",
      "Croutons & dressing"
    ],
    "keywords": [
      "caesar",
      "καισαρα",
      "καίσαρα",
      "salad"
    ],
    "modelLabels": [
      "caesar salad",
      "caprese salad",
      "waldorf salad"
    ]
  },
  {
    "id": "dish_tzatziki",
    "nameEl": "Τζατζίκι",
    "nameEn": "Greek Tzatziki Dip",
    "category": "meze",
    "defaultMealType": "dinner",
    "defaultPortionG": 100,
    "kcalPer100": 95,
    "proteinPer100": 4.8,
    "carbsPer100": 3.6,
    "fatPer100": 6.8,
    "fiberPer100": 0.4,
    "ingredientsEl": [
      "Στραγγιστό γιαούρτι",
      "Αγγούρι",
      "Σκόρδο",
      "Ελαιόλαδο & άνηθος"
    ],
    "ingredientsEn": [
      "Greek yogurt",
      "Cucumber",
      "Garlic",
      "Olive oil & dill"
    ],
    "keywords": [
      "tzatziki",
      "τζατζικι",
      "τζατζίκι"
    ],
    "modelLabels": [
      "tzatziki"
    ]
  },
  {
    "id": "dish_taramosalata",
    "nameEl": "Ταραμοσαλάτα",
    "nameEn": "Greek Taramosalata",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 90,
    "kcalPer100": 265,
    "proteinPer100": 4.2,
    "carbsPer100": 14.5,
    "fatPer100": 21,
    "fiberPer100": 0.8,
    "ingredientsEl": [
      "Ταραμάς",
      "Ψωμί / πατάτα",
      "Ελαιόλαδο",
      "Λεμόνι"
    ],
    "ingredientsEn": [
      "Fish roe",
      "Bread / potato",
      "Olive oil",
      "Lemon"
    ],
    "keywords": [
      "tarama",
      "taramosalata",
      "ταραμας",
      "ταραμοσαλατα",
      "ταραμοσαλάτα"
    ],
    "modelLabels": [
      "tarama"
    ]
  },
  {
    "id": "dish_melitzanosalata",
    "nameEl": "Μελιτζανοσαλάτα",
    "nameEn": "Greek Eggplant Dip (Melitzanosalata)",
    "category": "meze",
    "defaultMealType": "dinner",
    "defaultPortionG": 120,
    "kcalPer100": 115,
    "proteinPer100": 1.6,
    "carbsPer100": 7.4,
    "fatPer100": 9,
    "fiberPer100": 2.8,
    "ingredientsEl": [
      "Ψητή μελιτζάνα",
      "Ελαιόλαδο",
      "Σκόρδο & λεμόνι",
      "Μαϊντανός"
    ],
    "ingredientsEn": [
      "Roasted eggplant",
      "Olive oil",
      "Garlic & lemon",
      "Parsley"
    ],
    "keywords": [
      "melitzanosalata",
      "μελιτζανοσαλατα",
      "μελιτζανοσαλάτα",
      "eggplant salad",
      "baba ghanoush"
    ],
    "modelLabels": [
      "eggplant salad",
      "baba ghanoush"
    ]
  },
  {
    "id": "dish_tirokafteri",
    "nameEl": "Τυροκαυτερή (Χτυπητή)",
    "nameEn": "Tirokafteri (Spicy Feta Dip)",
    "category": "meze",
    "defaultMealType": "dinner",
    "defaultPortionG": 100,
    "kcalPer100": 245,
    "proteinPer100": 11.2,
    "carbsPer100": 3.4,
    "fatPer100": 20.8,
    "fiberPer100": 0.5,
    "ingredientsEl": [
      "Φέτα ΠΟΠ",
      "Καυτερή πιπεριά",
      "Γιαούρτι",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Feta cheese",
      "Chili pepper",
      "Yogurt",
      "Olive oil"
    ],
    "keywords": [
      "tirokafteri",
      "htipiti",
      "τυροκαυτερη",
      "τυροκαυτερή",
      "χτυπητη"
    ]
  },
  {
    "id": "dish_skordalia",
    "nameEl": "Σκορδαλιά",
    "nameEn": "Greek Skordalia (Garlic Potato Dip)",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 110,
    "kcalPer100": 162,
    "proteinPer100": 2.4,
    "carbsPer100": 17.5,
    "fatPer100": 9.2,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "Πατάτα / ψωμί",
      "Σκόρδο",
      "Ελαιόλαδο",
      "Ξύδι"
    ],
    "ingredientsEn": [
      "Potato / bread",
      "Garlic",
      "Olive oil",
      "Vinegar"
    ],
    "keywords": [
      "skordalia",
      "σκορδαλια",
      "σκορδαλιά"
    ],
    "modelLabels": [
      "skordalia"
    ]
  },
  {
    "id": "dish_fava",
    "nameEl": "Φάβα Σαντορίνης",
    "nameEn": "Santorini Fava (Split Pea Puree)",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 180,
    "kcalPer100": 138,
    "proteinPer100": 7.4,
    "carbsPer100": 17.2,
    "fatPer100": 4.2,
    "fiberPer100": 5.2,
    "ingredientsEl": [
      "Φάβα (λαθούρι)",
      "Κρεμμύδι",
      "Ελαιόλαδο & λεμόνι",
      "Κάππαρη"
    ],
    "ingredientsEn": [
      "Yellow split peas",
      "Onion",
      "Olive oil & lemon",
      "Capers"
    ],
    "keywords": [
      "fava",
      "φαβα",
      "φάβα"
    ]
  },
  {
    "id": "dish_saganaki",
    "nameEl": "Σαγανάκι Τυρί",
    "nameEn": "Greek Cheese Saganaki",
    "category": "meze",
    "defaultMealType": "dinner",
    "defaultPortionG": 130,
    "kcalPer100": 335,
    "proteinPer100": 19.5,
    "carbsPer100": 7.2,
    "fatPer100": 25.4,
    "fiberPer100": 0.2,
    "ingredientsEl": [
      "Κεφαλογραβιέρα / Κεφαλοτύρι",
      "Αλεύρι",
      "Λεμόνι"
    ],
    "ingredientsEn": [
      "Pan-fried kefalograviera",
      "Flour dusting",
      "Lemon"
    ],
    "keywords": [
      "saganaki",
      "σαγανακι",
      "σαγανάκι"
    ]
  },
  {
    "id": "dish_halloumi",
    "nameEl": "Χαλούμι Ψητό",
    "nameEn": "Grilled Halloumi Cheese",
    "category": "meze",
    "defaultMealType": "dinner",
    "defaultPortionG": 110,
    "kcalPer100": 320,
    "proteinPer100": 22.4,
    "carbsPer100": 2.2,
    "fatPer100": 24.8,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Χαλούμι Κύπρου",
      "Δυόσμος"
    ],
    "ingredientsEn": [
      "Grilled halloumi",
      "Mint"
    ],
    "keywords": [
      "halloumi",
      "haloumi",
      "χαλουμι",
      "χαλούμι"
    ]
  },
  {
    "id": "dish_kolokithokeftedes",
    "nameEl": "Κολοκυθοκεφτέδες",
    "nameEn": "Kolokithokeftedes (Zucchini Fritters)",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 180,
    "kcalPer100": 195,
    "proteinPer100": 6.4,
    "carbsPer100": 16.2,
    "fatPer100": 11.4,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "Κολοκυθάκι",
      "Φέτα",
      "Δυόσμος & άνηθος",
      "Αυγό & αλεύρι"
    ],
    "ingredientsEn": [
      "Zucchini",
      "Feta cheese",
      "Mint & dill",
      "Egg & flour"
    ],
    "keywords": [
      "kolokithokeftedes",
      "κολοκυθοκεφτεδες",
      "κολοκυθοκεφτέδες",
      "ντοματοκεφτεδες",
      "fritter"
    ]
  },
  {
    "id": "dish_horta",
    "nameEl": "Χόρτα Βραστά (Βλήτα / Ραδίκια)",
    "nameEn": "Greek Boiled Greens (Horta)",
    "category": "meze",
    "defaultMealType": "lunch",
    "defaultPortionG": 220,
    "kcalPer100": 68,
    "proteinPer100": 2.4,
    "carbsPer100": 3.8,
    "fatPer100": 4.8,
    "fiberPer100": 2.6,
    "ingredientsEl": [
      "Χόρτα εποχής",
      "Ελαιόλαδο",
      "Λεμόνι"
    ],
    "ingredientsEn": [
      "Boiled wild greens",
      "Olive oil",
      "Lemon"
    ],
    "keywords": [
      "horta",
      "xorta",
      "χορτα",
      "χόρτα",
      "βλητα",
      "ραδικια"
    ]
  },
  {
    "id": "dish_fries",
    "nameEl": "Πατάτες Τηγανητές",
    "nameEn": "French Fries",
    "category": "meze",
    "defaultMealType": "dinner",
    "defaultPortionG": 180,
    "kcalPer100": 312,
    "proteinPer100": 3.4,
    "carbsPer100": 41,
    "fatPer100": 14.8,
    "fiberPer100": 3.8,
    "ingredientsEl": [
      "Πατάτες",
      "Ελαιόλαδο / φυτικό έλαιο",
      "Ρίγανη & αλάτι"
    ],
    "ingredientsEn": [
      "Potatoes",
      "Frying oil",
      "Oregano & salt"
    ],
    "keywords": [
      "fries",
      "patates",
      "πατατες",
      "πατάτες",
      "τηγανητες"
    ],
    "modelLabels": [
      "french fries",
      "cheese fries"
    ]
  },
  {
    "id": "dish_tiropita",
    "nameEl": "Τυρόπιτα Κουρού / Φύλλου",
    "nameEn": "Tiropita (Greek Cheese Pie)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 180,
    "kcalPer100": 310,
    "proteinPer100": 10.6,
    "carbsPer100": 28.5,
    "fatPer100": 17.2,
    "fiberPer100": 1.4,
    "ingredientsEl": [
      "Φύλλο / ζύμη κουρού",
      "Φέτα ΠΟΠ & μυζήθρα",
      "Αυγό",
      "Ελαιόλαδο / βούτυρο"
    ],
    "ingredientsEn": [
      "Phyllo / kourou dough",
      "Feta & mizithra",
      "Egg",
      "Olive oil / butter"
    ],
    "keywords": [
      "tiropita",
      "tyropita",
      "τυροπιτα",
      "τυρόπιτα",
      "κουρου",
      "cheese pie",
      "borek",
      "börek"
    ],
    "modelLabels": [
      "tiropita",
      "börek",
      "burek",
      "banitsa"
    ]
  },
  {
    "id": "dish_spanakopita",
    "nameEl": "Σπανακόπιτα / Σπανακοτυρόπιτα",
    "nameEn": "Spanakopita (Spinach & Feta Pie)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 200,
    "kcalPer100": 255,
    "proteinPer100": 8.6,
    "carbsPer100": 24.5,
    "fatPer100": 13.6,
    "fiberPer100": 2.9,
    "ingredientsEl": [
      "Χωριάτικο φύλλο",
      "Σπανάκι",
      "Φέτα ΠΟΠ",
      "Άνηθος & ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Crispy phyllo",
      "Spinach",
      "Feta cheese",
      "Dill & olive oil"
    ],
    "keywords": [
      "spanakopita",
      "σπανακοπιτα",
      "σπανακόπιτα",
      "σπανακοτυροπιτα",
      "spinach pie"
    ],
    "modelLabels": [
      "spanakopita"
    ]
  },
  {
    "id": "dish_bougatsa_cream",
    "nameEl": "Μπουγάτσα με Κρέμα (Άχνη & Κανέλα)",
    "nameEn": "Greek Bougatsa (Custard Phyllo Pie)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 220,
    "kcalPer100": 295,
    "proteinPer100": 5.8,
    "carbsPer100": 38,
    "fatPer100": 13.4,
    "fiberPer100": 1.1,
    "ingredientsEl": [
      "Φύλλο μπουγάτσας",
      "Κρέμα σιμιγδαλιού",
      "Ζάχαρη άχνη",
      "Κανέλα"
    ],
    "ingredientsEn": [
      "Phyllo pastry",
      "Semolina custard",
      "Powdered sugar",
      "Cinnamon"
    ],
    "keywords": [
      "bougatsa",
      "mpougatsa",
      "μπουγατσα",
      "μπουγάτσα"
    ],
    "modelLabels": [
      "bougatsa"
    ]
  },
  {
    "id": "dish_kolokythopita",
    "nameEl": "Κολοκυθόπιτα",
    "nameEn": "Greek Kolokythopita (Squash / Zucchini Pie)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 200,
    "kcalPer100": 228,
    "proteinPer100": 6.2,
    "carbsPer100": 25,
    "fatPer100": 11.4,
    "fiberPer100": 2.2,
    "ingredientsEl": [
      "Φύλλο",
      "Κολοκυθάκι / κολοκύθα",
      "Φέτα / μυρωδικά",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Phyllo",
      "Zucchini / pumpkin",
      "Feta / herbs",
      "Olive oil"
    ],
    "keywords": [
      "kolokythopita",
      "kolokithopita",
      "κολοκυθοπιτα",
      "κολοκυθόπιτα"
    ],
    "modelLabels": [
      "kolokythopita",
      "bundevara"
    ]
  },
  {
    "id": "dish_zambonotiropita",
    "nameEl": "Ζαμπονοτυρόπιτα / Λουκανικόπιτα",
    "nameEn": "Ham & Cheese / Sausage Puff Pie",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 180,
    "kcalPer100": 325,
    "proteinPer100": 10.2,
    "carbsPer100": 29,
    "fatPer100": 18.6,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Σφολιάτα",
      "Ζαμπόν / Λουκάνικο",
      "Κασέρι / Γκούντα"
    ],
    "ingredientsEn": [
      "Puff pastry",
      "Ham / Sausage",
      "Melted cheese"
    ],
    "keywords": [
      "zambonotiropita",
      "loukanikopita",
      "ζαμπονοτυροπιτα",
      "λουκανικοπιτα",
      "λουκανικόπιτα",
      "sausage roll"
    ],
    "modelLabels": [
      "sausage roll",
      "pork roll",
      "bagel dog"
    ]
  },
  {
    "id": "dish_koulouri",
    "nameEl": "Κουλούρι Θεσσαλονίκης",
    "nameEn": "Koulouri Thessalonikis (Sesame Ring)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 100,
    "kcalPer100": 318,
    "proteinPer100": 10.2,
    "carbsPer100": 56,
    "fatPer100": 5.8,
    "fiberPer100": 3.6,
    "ingredientsEl": [
      "Αλεύρι σίτου",
      "Σουσάμι",
      "Μαγιά & πετιμέζι"
    ],
    "ingredientsEn": [
      "Wheat flour",
      "Toasted sesame seeds",
      "Yeast"
    ],
    "keywords": [
      "koulouri",
      "κουλουρι",
      "κουλούρι",
      "simit",
      "bagel"
    ],
    "modelLabels": [
      "simit",
      "bagel",
      "pretzel"
    ]
  },
  {
    "id": "dish_tsoureki",
    "nameEl": "Τσουρέκι Πολίτικο",
    "nameEn": "Greek Tsoureki (Sweet Brioche)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 90,
    "kcalPer100": 355,
    "proteinPer100": 8.4,
    "carbsPer100": 54,
    "fatPer100": 11.8,
    "fiberPer100": 2,
    "ingredientsEl": [
      "Αλεύρι",
      "Μαχλέπι & μαστίχα",
      "Βούτυρο & αυγά",
      "Αμύγδαλο φιλέ"
    ],
    "ingredientsEn": [
      "Flour",
      "Mahlab & mastic",
      "Butter & eggs",
      "Sliced almonds"
    ],
    "keywords": [
      "tsoureki",
      "τσουρεκι",
      "τσουρέκι",
      "brioche",
      "challah"
    ],
    "modelLabels": [
      "tsoureki",
      "challah",
      "brioche",
      "babka"
    ]
  },
  {
    "id": "dish_toast",
    "nameEl": "Τόστ Ζαμπόν-Τυρί",
    "nameEn": "Ham & Cheese Toast",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 150,
    "kcalPer100": 268,
    "proteinPer100": 13.8,
    "carbsPer100": 28,
    "fatPer100": 10.6,
    "fiberPer100": 2.2,
    "ingredientsEl": [
      "Ψωμί του τόστ",
      "Κασέρι / Γκούντα",
      "Γαλοπούλα / Ζαμπόν"
    ],
    "ingredientsEn": [
      "Toast bread",
      "Cheese",
      "Turkey / Ham"
    ],
    "keywords": [
      "toast",
      "τοστ",
      "τόστ",
      "grilled cheese",
      "sandwich"
    ],
    "modelLabels": [
      "grilled cheese",
      "panini",
      "croque monsieur"
    ]
  },
  {
    "id": "dish_club_sandwich",
    "nameEl": "Club Sandwich",
    "nameEn": "Club Sandwich",
    "category": "pastry",
    "defaultMealType": "lunch",
    "defaultPortionG": 310,
    "kcalPer100": 262,
    "proteinPer100": 12.6,
    "carbsPer100": 24.5,
    "fatPer100": 12.6,
    "fiberPer100": 1.9,
    "ingredientsEl": [
      "Ψωμί τόστ",
      "Κοτόπουλο / μπέικον",
      "Τυρί & μαγιονέζα",
      "Ντομάτα & μαρούλι"
    ],
    "ingredientsEn": [
      "Toasted bread",
      "Chicken / bacon",
      "Cheese & mayo",
      "Tomato & lettuce"
    ],
    "keywords": [
      "club sandwich",
      "κλαμπ",
      "σαντουιτς",
      "σάντουιτς"
    ],
    "modelLabels": [
      "club sandwich",
      "chicken sandwich",
      "blt"
    ]
  },
  {
    "id": "dish_omelette_feta",
    "nameEl": "Ομελέτα με Φέτα & Λαχανικά",
    "nameEn": "Greek Feta Omelette",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 220,
    "kcalPer100": 168,
    "proteinPer100": 12.4,
    "carbsPer100": 2.6,
    "fatPer100": 11.8,
    "fiberPer100": 0.6,
    "ingredientsEl": [
      "Αυγά",
      "Φέτα ΠΟΠ",
      "Πιπεριά & ντομάτα",
      "Ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Eggs",
      "Feta cheese",
      "Bell pepper & tomato",
      "Olive oil"
    ],
    "keywords": [
      "omelette",
      "omelet",
      "ομελετα",
      "ομελέτα",
      "αυγα",
      "αυγά",
      "eggs"
    ],
    "modelLabels": [
      "omelette",
      "frittata",
      "scrambled eggs"
    ]
  },
  {
    "id": "dish_strapatsada",
    "nameEl": "Στραπατσάδα (Καγιανάς)",
    "nameEn": "Greek Strapatsada (Tomato Scrambled Eggs)",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 250,
    "kcalPer100": 126,
    "proteinPer100": 8.2,
    "carbsPer100": 4.4,
    "fatPer100": 8.6,
    "fiberPer100": 1,
    "ingredientsEl": [
      "Φρέσκια ντομάτα",
      "Αυγά",
      "Φέτα",
      "Ελαιόλαδο & ρίγανη"
    ],
    "ingredientsEn": [
      "Fresh tomato",
      "Eggs",
      "Feta",
      "Olive oil & oregano"
    ],
    "keywords": [
      "strapatsada",
      "kagianas",
      "στραπατσαδα",
      "στραπατσάδα",
      "καγιανας",
      "καγιανάς",
      "shakshuka"
    ],
    "modelLabels": [
      "shakshuka",
      "menemen"
    ]
  },
  {
    "id": "dish_yogurt_honey",
    "nameEl": "Στραγγιστό Γιαούρτι με Μέλι & Καρύδια",
    "nameEn": "Greek Yogurt with Honey & Walnuts",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 230,
    "kcalPer100": 148,
    "proteinPer100": 8.2,
    "carbsPer100": 13.5,
    "fatPer100": 6.4,
    "fiberPer100": 1,
    "ingredientsEl": [
      "Στραγγιστό γιαούρτι 2%",
      "Θυμαρίσιο μέλι",
      "Καρύδια"
    ],
    "ingredientsEn": [
      "Greek strained yogurt",
      "Thyme honey",
      "Walnuts"
    ],
    "keywords": [
      "yogurt",
      "γιαουρτι",
      "γιαούρτι",
      "μελι",
      "honey"
    ],
    "modelLabels": [
      "parfait",
      "yogurt"
    ]
  },
  {
    "id": "dish_oats_bowl",
    "nameEl": "Βρώμη (Porridge) με Φρούτα & Μέλι",
    "nameEn": "Oatmeal Bowl with Fruit",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 280,
    "kcalPer100": 115,
    "proteinPer100": 4.4,
    "carbsPer100": 18.8,
    "fatPer100": 2.6,
    "fiberPer100": 3.1,
    "ingredientsEl": [
      "Νιφάδες βρώμης",
      "Γάλα",
      "Μπανάνα / μούρα",
      "Μέλι & κανέλα"
    ],
    "ingredientsEn": [
      "Rolled oats",
      "Milk",
      "Banana / berries",
      "Honey & cinnamon"
    ],
    "keywords": [
      "oats",
      "oatmeal",
      "porridge",
      "βρωμη",
      "βρώμη",
      "δημητριακα",
      "granola"
    ],
    "modelLabels": [
      "porridge",
      "oatmeal",
      "muesli"
    ]
  },
  {
    "id": "dish_croissant",
    "nameEl": "Κρουασάν Βουτύρου / Σοκολάτας",
    "nameEn": "Butter / Chocolate Croissant",
    "category": "pastry",
    "defaultMealType": "breakfast",
    "defaultPortionG": 85,
    "kcalPer100": 412,
    "proteinPer100": 8,
    "carbsPer100": 46.5,
    "fatPer100": 21.8,
    "fiberPer100": 2.4,
    "ingredientsEl": [
      "Ζύμη κρουασάν",
      "Βούτυρο",
      "Γέμιση σοκολάτας (προαιρετικά)"
    ],
    "ingredientsEn": [
      "Croissant pastry",
      "Butter",
      "Optional chocolate filling"
    ],
    "keywords": [
      "croissant",
      "κρουασαν",
      "κρουασάν",
      "pain au chocolat"
    ],
    "modelLabels": [
      "croissant",
      "pain au chocolat"
    ]
  },
  {
    "id": "sweet_baklava",
    "nameEl": "Μπακλαβάς Παραδοσιακός",
    "nameEn": "Greek Baklava",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 110,
    "kcalPer100": 428,
    "proteinPer100": 6.8,
    "carbsPer100": 51.5,
    "fatPer100": 22.8,
    "fiberPer100": 2.4,
    "ingredientsEl": [
      "Φύλλο κρούστας",
      "Καρύδι & φιστίκι Αιγίνης",
      "Βούτυρο",
      "Σιρόπι μελιού"
    ],
    "ingredientsEn": [
      "Phyllo layers",
      "Walnuts & pistachios",
      "Butter",
      "Honey syrup"
    ],
    "keywords": [
      "baklava",
      "μπακλαβας",
      "μπακλαβάς",
      "μπακλαβαδακι",
      "σιροπιαστο"
    ],
    "modelLabels": [
      "baklava"
    ]
  },
  {
    "id": "sweet_galaktoboureko",
    "nameEl": "Γαλακτομπούρεκο Σιροπιαστό",
    "nameEn": "Greek Galaktoboureko",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 180,
    "kcalPer100": 295,
    "proteinPer100": 5.4,
    "carbsPer100": 41.2,
    "fatPer100": 12.2,
    "fiberPer100": 0.7,
    "ingredientsEl": [
      "Τραγανό φύλλο κρούστας",
      "Κρέμα σιμιγδαλιού & γάλακτος",
      "Βούτυρο",
      "Αρωματικό σιρόπι"
    ],
    "ingredientsEn": [
      "Crispy phyllo",
      "Semolina milk custard",
      "Butter",
      "Citrus syrup"
    ],
    "keywords": [
      "galaktoboureko",
      "γαλακτομπουρεκο",
      "γαλακτομπούρεκο"
    ],
    "modelLabels": [
      "galaktoboureko"
    ]
  },
  {
    "id": "sweet_kataifi",
    "nameEl": "Κανταΐφι με Καρύδι & Μέλι",
    "nameEn": "Greek Kataifi Pastry",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 120,
    "kcalPer100": 405,
    "proteinPer100": 6.2,
    "carbsPer100": 53,
    "fatPer100": 19.6,
    "fiberPer100": 2.1,
    "ingredientsEl": [
      "Φύλλο κανταΐφι",
      "Καρύδια & κανέλα",
      "Βούτυρο",
      "Σιρόπι"
    ],
    "ingredientsEn": [
      "Shredded kataifi phyllo",
      "Walnuts & cinnamon",
      "Butter",
      "Syrup"
    ],
    "keywords": [
      "kataifi",
      "kantaifi",
      "κανταιφι",
      "κανταΐφι",
      "kunefe",
      "knafeh"
    ],
    "modelLabels": [
      "knafeh",
      "kunefe",
      "kataifi"
    ]
  },
  {
    "id": "sweet_karydopita",
    "nameEl": "Καρυδόπιτα Σιροπιαστή",
    "nameEn": "Greek Karydopita (Walnut Syrup Cake)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 140,
    "kcalPer100": 348,
    "proteinPer100": 6.4,
    "carbsPer100": 44.5,
    "fatPer100": 16.4,
    "fiberPer100": 2.5,
    "ingredientsEl": [
      "Καρύδια",
      "Φρυγανιά & αυγά",
      "Κανέλα & γαρύφαλλο",
      "Σιρόπι"
    ],
    "ingredientsEn": [
      "Walnuts",
      "Breadcrumbs & eggs",
      "Cinnamon & clove",
      "Syrup"
    ],
    "keywords": [
      "karydopita",
      "karidopita",
      "καρυδοπιτα",
      "καρυδόπιτα"
    ],
    "modelLabels": [
      "karydopita"
    ]
  },
  {
    "id": "sweet_portokalopita",
    "nameEl": "Πορτοκαλόπιτα Σιροπιαστή",
    "nameEn": "Greek Portokalopita (Orange Phyllo Cake)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 150,
    "kcalPer100": 312,
    "proteinPer100": 4.8,
    "carbsPer100": 45.2,
    "fatPer100": 12.6,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Φύλλο κρούστας",
      "Φρέσκο πορτοκάλι",
      "Γιαούρτι & αυγά",
      "Σιρόπι πορτοκαλιού"
    ],
    "ingredientsEn": [
      "Shredded phyllo",
      "Fresh orange",
      "Yogurt & eggs",
      "Orange syrup"
    ],
    "keywords": [
      "portokalopita",
      "πορτοκαλοπιτα",
      "πορτοκαλόπιτα",
      "orange cake"
    ]
  },
  {
    "id": "sweet_ravani",
    "nameEl": "Ραβανί / Σάμαλι",
    "nameEn": "Greek Ravani / Samali (Semolina Syrup Cake)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 145,
    "kcalPer100": 325,
    "proteinPer100": 5.2,
    "carbsPer100": 52,
    "fatPer100": 10.8,
    "fiberPer100": 1.1,
    "ingredientsEl": [
      "Σιμιγδάλι",
      "Γιαούρτι & αυγά",
      "Μαστίχα / βανίλια",
      "Σιρόπι"
    ],
    "ingredientsEn": [
      "Semolina",
      "Yogurt & eggs",
      "Mastic / vanilla",
      "Syrup"
    ],
    "keywords": [
      "ravani",
      "revani",
      "samali",
      "ραβανι",
      "ραβανί",
      "ρεβανι",
      "σαμαλι",
      "σάμαλι",
      "basbousa"
    ],
    "modelLabels": [
      "basbousa",
      "revani"
    ]
  },
  {
    "id": "sweet_ekmek",
    "nameEl": "Εκμέκ Κανταΐφι",
    "nameEn": "Greek Ekmek Kataifi (Custard & Whipped Cream)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 180,
    "kcalPer100": 335,
    "proteinPer100": 5.4,
    "carbsPer100": 42,
    "fatPer100": 16.5,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Σιροπιαστό κανταΐφι",
      "Κρέμα πατισερί",
      "Σαντιγί",
      "Φιστίκι Αιγίνης & κανέλα"
    ],
    "ingredientsEn": [
      "Syrup kataifi base",
      "Pastry cream",
      "Whipped cream",
      "Pistachio & cinnamon"
    ],
    "keywords": [
      "ekmek",
      "εκμεκ",
      "εκμέκ"
    ]
  },
  {
    "id": "sweet_trigona",
    "nameEl": "Τρίγωνα Πανοράματος",
    "nameEn": "Trigona Panoramatos (Custard Phyllo Cones)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 140,
    "kcalPer100": 342,
    "proteinPer100": 5.6,
    "carbsPer100": 44,
    "fatPer100": 16.2,
    "fiberPer100": 0.8,
    "ingredientsEl": [
      "Σιροπιαστά τρίγωνα φύλλου",
      "Κρέμα βανίλιας"
    ],
    "ingredientsEn": [
      "Syrup phyllo cones",
      "Rich vanilla custard"
    ],
    "keywords": [
      "trigona",
      "τριγωνα",
      "τρίγωνα",
      "πανοραματος"
    ]
  },
  {
    "id": "sweet_loukoumades",
    "nameEl": "Λουκουμάδες με Μέλι & Κανέλα",
    "nameEn": "Greek Loukoumades (Honey Dough Balls)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 160,
    "kcalPer100": 318,
    "proteinPer100": 5.2,
    "carbsPer100": 48,
    "fatPer100": 12,
    "fiberPer100": 1.4,
    "ingredientsEl": [
      "Τραγανοί λουκουμάδες",
      "Θυμαρίσιο μέλι",
      "Κανέλα & καρύδια"
    ],
    "ingredientsEn": [
      "Fried dough puffs",
      "Greek honey",
      "Cinnamon & walnuts"
    ],
    "keywords": [
      "loukoumades",
      "λουκουμαδες",
      "λουκουμάδες",
      "lokma",
      "beignet"
    ],
    "modelLabels": [
      "lokma",
      "beignet",
      "gulab jamun"
    ]
  },
  {
    "id": "sweet_touloumpakia",
    "nameEl": "Τουλουμπάκια Σιροπιαστά",
    "nameEn": "Greek Touloumpakia (Syrup Churros)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 120,
    "kcalPer100": 368,
    "proteinPer100": 4.5,
    "carbsPer100": 56,
    "fatPer100": 14.2,
    "fiberPer100": 1,
    "ingredientsEl": [
      "Ζύμη σου τηγανητή",
      "Σιρόπι λεμονιού"
    ],
    "ingredientsEn": [
      "Fried choux pastry",
      "Lemon sugar syrup"
    ],
    "keywords": [
      "touloumpakia",
      "tulumba",
      "τουλουμπακια",
      "τουλουμπάκια",
      "τουλουμπα"
    ],
    "modelLabels": [
      "tulumba",
      "churro"
    ]
  },
  {
    "id": "sweet_melomakarona",
    "nameEl": "Μελομακάρονα",
    "nameEn": "Greek Melomakarona (Honey Walnut Cookies)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 90,
    "kcalPer100": 415,
    "proteinPer100": 5.4,
    "carbsPer100": 55,
    "fatPer100": 19.8,
    "fiberPer100": 2.6,
    "ingredientsEl": [
      "Ελαιόλαδο",
      "Πορτοκάλι & κανέλα",
      "Μέλι",
      "Τριμμένο καρύδι"
    ],
    "ingredientsEn": [
      "Olive oil dough",
      "Orange & cinnamon",
      "Honey syrup",
      "Crushed walnuts"
    ],
    "keywords": [
      "melomakarono",
      "melomakarona",
      "μελομακαρονο",
      "μελομακάρονο",
      "μελομακαρονα",
      "μελομακάρονα"
    ],
    "modelLabels": [
      "melomakarono"
    ]
  },
  {
    "id": "sweet_kourabiedes",
    "nameEl": "Κουραμπιέδες",
    "nameEn": "Greek Kourabiedes (Almond Butter Cookies)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 80,
    "kcalPer100": 465,
    "proteinPer100": 6.2,
    "carbsPer100": 52,
    "fatPer100": 26.2,
    "fiberPer100": 2,
    "ingredientsEl": [
      "Φρέσκο βούτυρο",
      "Καβουρδισμένα αμύγδαλα",
      "Ζάχαρη άχνη",
      "Ανθόνερο"
    ],
    "ingredientsEn": [
      "Butter",
      "Roasted almonds",
      "Powdered sugar",
      "Rosewater"
    ],
    "keywords": [
      "kourabie",
      "kourampie",
      "κουραμπιες",
      "κουραμπιές",
      "κουραμπιεδες",
      "κουραμπιέδες"
    ],
    "modelLabels": [
      "russian tea cake",
      "almond biscuit",
      "polvoron"
    ]
  },
  {
    "id": "sweet_diples",
    "nameEl": "Δίπλες με Μέλι & Καρύδι",
    "nameEn": "Greek Diples (Crispy Honey Pastries)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 100,
    "kcalPer100": 392,
    "proteinPer100": 6,
    "carbsPer100": 53.5,
    "fatPer100": 17.5,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Λεπτή τηγανητή ζύμη",
      "Μέλι",
      "Καρύδι & κανέλα"
    ],
    "ingredientsEn": [
      "Crisp fried pastry ribbons",
      "Honey",
      "Walnuts & cinnamon"
    ],
    "keywords": [
      "diples",
      "διπλες",
      "δίπλες"
    ]
  },
  {
    "id": "sweet_vasilopita",
    "nameEl": "Βασιλόπιτα",
    "nameEn": "Greek Vasilopita (New Year Cake)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 110,
    "kcalPer100": 345,
    "proteinPer100": 6.4,
    "carbsPer100": 49,
    "fatPer100": 13.8,
    "fiberPer100": 1.4,
    "ingredientsEl": [
      "Αλεύρι & αυγά",
      "Πορτοκάλι & μαχλέπι",
      "Βούτυρο",
      "Ζάχαρη άχνη"
    ],
    "ingredientsEn": [
      "Flour & eggs",
      "Orange & mahlab",
      "Butter",
      "Icing sugar"
    ],
    "keywords": [
      "vasilopita",
      "βασιλοπιτα",
      "βασιλόπιτα"
    ],
    "modelLabels": [
      "vasilopita",
      "king cake"
    ]
  },
  {
    "id": "sweet_halva_simigdalenios",
    "nameEl": "Χαλβάς Σιμιγδαλένιος",
    "nameEn": "Greek Semolina Halva",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 140,
    "kcalPer100": 310,
    "proteinPer100": 4.2,
    "carbsPer100": 48,
    "fatPer100": 11.4,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "Σιμιγδάλι",
      "Ελαιόλαδο",
      "Σιρόπι κανέλας",
      "Αμύγδαλα & σταφίδες"
    ],
    "ingredientsEn": [
      "Semolina",
      "Olive oil",
      "Cinnamon syrup",
      "Almonds & raisins"
    ],
    "keywords": [
      "halva",
      "xalvas",
      "χαλβας",
      "χαλβάς",
      "σιμιγδαλενιος"
    ],
    "modelLabels": [
      "halva"
    ]
  },
  {
    "id": "sweet_halva_tahini",
    "nameEl": "Χαλβάς Ταχινιού (Μακεδονικός)",
    "nameEn": "Greek Tahini Halva",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 70,
    "kcalPer100": 515,
    "proteinPer100": 12.8,
    "carbsPer100": 46,
    "fatPer100": 31.2,
    "fiberPer100": 4.5,
    "ingredientsEl": [
      "Ταχίνι (σουσάμι)",
      "Σιρόπι γλυκόζης",
      "Κακάο / Αμύγδαλα"
    ],
    "ingredientsEn": [
      "Sesame tahini",
      "Syrup",
      "Cocoa / Almonds"
    ],
    "keywords": [
      "halvas tahini",
      "μακεδονικος",
      "ταχινι",
      "tahini halva"
    ]
  },
  {
    "id": "sweet_ryzogalo",
    "nameEl": "Ρυζόγαλο με Κανέλα",
    "nameEn": "Greek Rice Pudding (Ryzogalo)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 200,
    "kcalPer100": 132,
    "proteinPer100": 3.6,
    "carbsPer100": 22.8,
    "fatPer100": 3,
    "fiberPer100": 0.3,
    "ingredientsEl": [
      "Γάλα φρέσκο",
      "Ρύζι γλασέ",
      "Βανίλια",
      "Κανέλα"
    ],
    "ingredientsEn": [
      "Fresh milk",
      "Short-grain rice",
      "Vanilla",
      "Cinnamon"
    ],
    "keywords": [
      "ryzogalo",
      "rizogalo",
      "ρυζογαλο",
      "ρυζόγαλο",
      "rice pudding"
    ],
    "modelLabels": [
      "rice pudding"
    ]
  },
  {
    "id": "sweet_creme_caramel",
    "nameEl": "Κρέμα Καραμελέ / Καραμελωμένη Κρέμα",
    "nameEn": "Crème Caramel / Crème Brûlée",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 170,
    "kcalPer100": 158,
    "proteinPer100": 4.5,
    "carbsPer100": 23,
    "fatPer100": 5.2,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Γάλα & αυγά",
      "Βανίλια",
      "Καραμέλα"
    ],
    "ingredientsEn": [
      "Milk & eggs",
      "Vanilla",
      "Caramel sauce"
    ],
    "keywords": [
      "creme caramel",
      "creme brulee",
      "flan",
      "κρεμα καραμελε",
      "κρέμα καραμελέ"
    ],
    "modelLabels": [
      "crème caramel",
      "crème brûlée",
      "flan"
    ]
  },
  {
    "id": "sweet_pasteli",
    "nameEl": "Παστέλι με Σουσάμι & Μέλι",
    "nameEn": "Greek Pasteli (Sesame Honey Bar)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 55,
    "kcalPer100": 495,
    "proteinPer100": 13.5,
    "carbsPer100": 46,
    "fatPer100": 29,
    "fiberPer100": 5.8,
    "ingredientsEl": [
      "Καβουρδισμένο σουσάμι",
      "Ελληνικό μέλι"
    ],
    "ingredientsEn": [
      "Roasted sesame seeds",
      "Greek honey"
    ],
    "keywords": [
      "pasteli",
      "παστελι",
      "παστέλι",
      "sesame bar"
    ]
  },
  {
    "id": "sweet_loukoumi",
    "nameEl": "Λουκούμια (Σύρου / Τριαντάφυλλο)",
    "nameEn": "Greek Loukoumi (Turkish Delight)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 60,
    "kcalPer100": 345,
    "proteinPer100": 0.3,
    "carbsPer100": 85,
    "fatPer100": 0.2,
    "fiberPer100": 0.2,
    "ingredientsEl": [
      "Άμυλο",
      "Ζάχαρη",
      "Μαστίχα / τριαντάφυλλο",
      "Άχνη"
    ],
    "ingredientsEn": [
      "Starch",
      "Sugar",
      "Mastic / rose",
      "Powdered sugar"
    ],
    "keywords": [
      "loukoumi",
      "loukoumia",
      "λουκουμι",
      "λουκούμι",
      "λουκουμια"
    ],
    "modelLabels": [
      "turkish delight",
      "loukoum"
    ]
  },
  {
    "id": "sweet_profiterole",
    "nameEl": "Προφιτερόλ Σοκολάτας",
    "nameEn": "Chocolate Profiterole",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 190,
    "kcalPer100": 285,
    "proteinPer100": 5.6,
    "carbsPer100": 31.5,
    "fatPer100": 15.2,
    "fiberPer100": 1.6,
    "ingredientsEl": [
      "Σουδάκια με κρέμα",
      "Σάλτσα σοκολάτας",
      "Σαντιγί"
    ],
    "ingredientsEn": [
      "Cream puffs",
      "Rich chocolate ganache",
      "Whipped cream"
    ],
    "keywords": [
      "profiterole",
      "προφιτερολ",
      "προφιτερόλ",
      "σουδακια"
    ],
    "modelLabels": [
      "profiterole",
      "chocolate pudding",
      "dirt cake"
    ]
  },
  {
    "id": "sweet_millefeuille",
    "nameEl": "Μιλφέιγ (Mille-feuille)",
    "nameEn": "Mille-feuille Custard Pastry",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 170,
    "kcalPer100": 325,
    "proteinPer100": 4.8,
    "carbsPer100": 36,
    "fatPer100": 18.2,
    "fiberPer100": 0.9,
    "ingredientsEl": [
      "Καραμελωμένη σφολιάτα",
      "Κρέμα πατισερί",
      "Άχνη & αμύγδαλο"
    ],
    "ingredientsEn": [
      "Caramelized puff pastry",
      "Vanilla pastry cream",
      "Icing sugar"
    ],
    "keywords": [
      "millefeuille",
      "mille-feuille",
      "μιλφειγ",
      "μιλφέιγ",
      "napoleon"
    ],
    "modelLabels": [
      "mille-feuille",
      "napoleon"
    ]
  },
  {
    "id": "sweet_eclair",
    "nameEl": "Εκλέρ Σοκολάτας",
    "nameEn": "Chocolate Éclair",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 110,
    "kcalPer100": 305,
    "proteinPer100": 6.2,
    "carbsPer100": 33,
    "fatPer100": 16.5,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Ζύμη σου",
      "Κρέμα βανίλιας / σοκολάτας",
      "Γλάσο σοκολάτας"
    ],
    "ingredientsEn": [
      "Choux pastry",
      "Custard cream",
      "Chocolate glaze"
    ],
    "keywords": [
      "eclair",
      "εκλερ",
      "εκλέρ",
      "εκλερακι"
    ],
    "modelLabels": [
      "éclair",
      "eclair"
    ]
  },
  {
    "id": "sweet_sokolatina",
    "nameEl": "Πάστα Σοκολατίνα / Τούρτα Σοκολάτας",
    "nameEn": "Chocolate Pastry Cake (Sokolatina)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 150,
    "kcalPer100": 365,
    "proteinPer100": 5.5,
    "carbsPer100": 42.5,
    "fatPer100": 19.6,
    "fiberPer100": 2.4,
    "ingredientsEl": [
      "Παντεσπάνι κακάο",
      "Μους / Γκανάς σοκολάτας",
      "Σιρόπι"
    ],
    "ingredientsEn": [
      "Chocolate sponge",
      "Chocolate ganache",
      "Syrup"
    ],
    "keywords": [
      "sokolatina",
      "pasta",
      "tourta",
      "σοκολατινα",
      "σοκολατίνα",
      "παστα",
      "πάστα",
      "τουρτα",
      "τούρτα",
      "chocolate cake"
    ],
    "modelLabels": [
      "chocolate cake",
      "kladdkaka",
      "chocolate gateau",
      "chocolate mousse",
      "devil's food cake",
      "german chocolate cake",
      "sachertorte",
      "dobos torte",
      "black forest cake",
      "doberge cake"
    ]
  },
  {
    "id": "sweet_mosaiko",
    "nameEl": "Κορμός Σοκολάτας (Μωσαϊκό)",
    "nameEn": "Greek Chocolate Biscuit Roll (Mosaiko)",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 100,
    "kcalPer100": 438,
    "proteinPer100": 5.8,
    "carbsPer100": 52,
    "fatPer100": 23,
    "fiberPer100": 2.8,
    "ingredientsEl": [
      "Μπισκότα πτι-μπερ",
      "Κουβερτούρα & κακάο",
      "Βούτυρο",
      "Καρύδια"
    ],
    "ingredientsEn": [
      "Petit-beurre biscuits",
      "Dark chocolate & cocoa",
      "Butter",
      "Walnuts"
    ],
    "keywords": [
      "mosaiko",
      "kormos",
      "μωσαικο",
      "μωσαϊκό",
      "κορμος",
      "κορμός",
      "chocolate salami"
    ]
  },
  {
    "id": "sweet_tiramisu",
    "nameEl": "Τιραμισού",
    "nameEn": "Tiramisu",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 160,
    "kcalPer100": 288,
    "proteinPer100": 5.4,
    "carbsPer100": 29,
    "fatPer100": 16.5,
    "fiberPer100": 0.9,
    "ingredientsEl": [
      "Σαβαγιάρ",
      "Μασκαρπόνε",
      "Εσπρέσο",
      "Κακάο"
    ],
    "ingredientsEn": [
      "Ladyfingers",
      "Mascarpone cream",
      "Espresso",
      "Cocoa powder"
    ],
    "keywords": [
      "tiramisu",
      "τιραμισου",
      "τιραμισού"
    ],
    "modelLabels": [
      "tiramisu"
    ]
  },
  {
    "id": "sweet_cheesecake",
    "nameEl": "Cheesecake (Φράουλα / Βύσσινο)",
    "nameEn": "Cheesecake",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 155,
    "kcalPer100": 325,
    "proteinPer100": 5.8,
    "carbsPer100": 29.5,
    "fatPer100": 20.6,
    "fiberPer100": 0.8,
    "ingredientsEl": [
      "Βάση μπισκότου",
      "Τυρί κρέμα",
      "Μαρμελάδα φράουλα / βύσσινο"
    ],
    "ingredientsEn": [
      "Biscuit crust",
      "Cream cheese filling",
      "Berry topping"
    ],
    "keywords": [
      "cheesecake",
      "τσιζκεικ",
      "τσίζκεϊκ"
    ],
    "modelLabels": [
      "cheesecake",
      "key lime pie"
    ]
  },
  {
    "id": "sweet_brownie",
    "nameEl": "Brownie / Σουφλέ Σοκολάτας",
    "nameEn": "Chocolate Brownie / Lava Cake",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 120,
    "kcalPer100": 415,
    "proteinPer100": 5.8,
    "carbsPer100": 50,
    "fatPer100": 21.8,
    "fiberPer100": 3.1,
    "ingredientsEl": [
      "Μαύρη σοκολάτα",
      "Βούτυρο & αυγά",
      "Κακάο & καρύδια"
    ],
    "ingredientsEn": [
      "Dark chocolate",
      "Butter & eggs",
      "Cocoa & walnuts"
    ],
    "keywords": [
      "brownie",
      "soufle",
      "μπραουνι",
      "μπράουνι",
      "σουφλε",
      "σουφλέ",
      "fudge"
    ],
    "modelLabels": [
      "chocolate brownie",
      "fudge",
      "choco pie",
      "molten chocolate cake"
    ]
  },
  {
    "id": "sweet_panna_cotta",
    "nameEl": "Πανακότα (Panna Cotta)",
    "nameEn": "Panna Cotta",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 150,
    "kcalPer100": 215,
    "proteinPer100": 3.2,
    "carbsPer100": 19.5,
    "fatPer100": 13.8,
    "fiberPer100": 0.4,
    "ingredientsEl": [
      "Κρέμα γάλακτος",
      "Βανίλια",
      "Σάλτσα φρούτων του δάσους"
    ],
    "ingredientsEn": [
      "Sweet cream",
      "Vanilla",
      "Berry coulis"
    ],
    "keywords": [
      "panna cotta",
      "πανακοτα",
      "πανακότα"
    ],
    "modelLabels": [
      "panna cotta"
    ]
  },
  {
    "id": "sweet_waffle",
    "nameEl": "Βάφλα με Πραλίνα & Παγωτό",
    "nameEn": "Belgian Waffle with Praline",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 210,
    "kcalPer100": 332,
    "proteinPer100": 6.5,
    "carbsPer100": 42,
    "fatPer100": 15.2,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "Φρέσκια βάφλα",
      "Πραλίνα φουντουκιού",
      "Μπισκότο / Παγωτό"
    ],
    "ingredientsEn": [
      "Fresh waffle",
      "Hazelnut praline",
      "Biscuit / Ice cream"
    ],
    "keywords": [
      "waffle",
      "βαφλα",
      "βάφλα"
    ],
    "modelLabels": [
      "waffle",
      "chicken and waffles"
    ]
  },
  {
    "id": "sweet_crepe",
    "nameEl": "Κρέπα Σοκολάτα-Μπισκότο",
    "nameEn": "Sweet Chocolate Crepe",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 210,
    "kcalPer100": 295,
    "proteinPer100": 6.2,
    "carbsPer100": 38.5,
    "fatPer100": 12.8,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Φύλλο κρέπας",
      "Πραλίνα σοκολάτας",
      "Τριμμένο μπισκότο / μπανάνα"
    ],
    "ingredientsEn": [
      "Crepe batter",
      "Chocolate hazelnut spread",
      "Crushed biscuit / banana"
    ],
    "keywords": [
      "crepe",
      "κρεπα",
      "κρέπα"
    ],
    "modelLabels": [
      "crêpe",
      "crepe",
      "palatschinke"
    ]
  },
  {
    "id": "sweet_pancakes",
    "nameEl": "Pancakes με Σοκολάτα / Μέλι",
    "nameEn": "Pancakes with Honey / Chocolate",
    "category": "greek_sweet",
    "defaultMealType": "breakfast",
    "defaultPortionG": 190,
    "kcalPer100": 265,
    "proteinPer100": 6.8,
    "carbsPer100": 38,
    "fatPer100": 9.2,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Pancakes",
      "Μέλι / πραλίνα",
      "Μπανάνα / φράουλες"
    ],
    "ingredientsEn": [
      "Pancakes",
      "Honey / chocolate spread",
      "Banana / berries"
    ],
    "keywords": [
      "pancake",
      "pancakes",
      "τηγανιτες",
      "τηγανίτες",
      "french toast",
      "αυγοφετες"
    ],
    "modelLabels": [
      "pancake",
      "french toast",
      "pannenkoek"
    ]
  },
  {
    "id": "sweet_donut",
    "nameEl": "Ντόνατ (Donut)",
    "nameEn": "Chocolate / Glazed Donut",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 85,
    "kcalPer100": 418,
    "proteinPer100": 5.4,
    "carbsPer100": 50,
    "fatPer100": 21.8,
    "fiberPer100": 1.6,
    "ingredientsEl": [
      "Ζύμη ντόνατ",
      "Γλάσο σοκολάτας / ζάχαρης"
    ],
    "ingredientsEn": [
      "Fried donut dough",
      "Chocolate / sugar glaze"
    ],
    "keywords": [
      "donut",
      "doughnut",
      "ντονατ",
      "ντόνατ"
    ],
    "modelLabels": [
      "doughnut",
      "boston cream doughnut",
      "maple bacon donut",
      "iced bun"
    ]
  },
  {
    "id": "sweet_cake",
    "nameEl": "Κέικ Σπιτικό / Τούρτα",
    "nameEn": "Cake / Sponge Cake / Cupcake",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 110,
    "kcalPer100": 368,
    "proteinPer100": 5.2,
    "carbsPer100": 52,
    "fatPer100": 15.8,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Αλεύρι",
      "Ζάχαρη",
      "Βούτυρο & αυγά",
      "Βανίλια / Κακάο"
    ],
    "ingredientsEn": [
      "Flour",
      "Sugar",
      "Butter & eggs",
      "Vanilla / Cocoa"
    ],
    "keywords": [
      "cake",
      "cupcake",
      "muffin",
      "κεικ",
      "κέικ",
      "μαφιν",
      "γλυκο"
    ],
    "modelLabels": [
      "pound cake",
      "cupcake",
      "red velvet cake",
      "shortcake",
      "chiffon pie",
      "chantilly cake",
      "snack cake",
      "poppyseed muffin",
      "lady baltimore cake",
      "gooey butter cake"
    ]
  },
  {
    "id": "sweet_cookies",
    "nameEl": "Μπισκότα Σοκολάτας / Βουτύρου",
    "nameEn": "Chocolate Chip / Butter Cookies",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 60,
    "kcalPer100": 485,
    "proteinPer100": 5.8,
    "carbsPer100": 63,
    "fatPer100": 23.2,
    "fiberPer100": 2.5,
    "ingredientsEl": [
      "Αλεύρι",
      "Βούτυρο",
      "Σταγόνες σοκολάτας",
      "Ζάχαρη"
    ],
    "ingredientsEn": [
      "Flour",
      "Butter",
      "Chocolate chips",
      "Sugar"
    ],
    "keywords": [
      "cookie",
      "cookies",
      "biscuit",
      "μπισκοτο",
      "μπισκότο",
      "μπισκοτα",
      "μπισκότα"
    ],
    "modelLabels": [
      "chocolate chip cookie",
      "butter cookie",
      "peanut butter cookie",
      "black and white cookie",
      "marie biscuit",
      "moravian spice cookies"
    ]
  },
  {
    "id": "sweet_apple_pie",
    "nameEl": "Μηλόπιτα / Τάρτα Φρούτων",
    "nameEn": "Apple Pie / Fruit Tart",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 150,
    "kcalPer100": 268,
    "proteinPer100": 3.2,
    "carbsPer100": 39,
    "fatPer100": 11.4,
    "fiberPer100": 2.1,
    "ingredientsEl": [
      "Ζύμη τάρτας",
      "Μήλα & κανέλα",
      "Βούτυρο & ζάχαρη"
    ],
    "ingredientsEn": [
      "Pastry crust",
      "Spiced apples",
      "Butter & sugar"
    ],
    "keywords": [
      "apple pie",
      "strudel",
      "tart",
      "μηλοπιτα",
      "μηλόπιτα",
      "ταρτα",
      "τάρτα"
    ],
    "modelLabels": [
      "apple pie",
      "apple strudel",
      "strudel",
      "tarte tatin",
      "cherry pie",
      "tart",
      "bakewell tart",
      "pumpkin pie"
    ]
  },
  {
    "id": "sweet_ice_cream",
    "nameEl": "Παγωτό (Gelato / Χωνάκι)",
    "nameEn": "Ice Cream / Gelato",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 130,
    "kcalPer100": 212,
    "proteinPer100": 3.8,
    "carbsPer100": 24.5,
    "fatPer100": 11.2,
    "fiberPer100": 0.5,
    "ingredientsEl": [
      "Γάλα & κρέμα",
      "Ζάχαρη",
      "Βανίλια / Σοκολάτα / Φιστίκι"
    ],
    "ingredientsEn": [
      "Milk & cream",
      "Sugar",
      "Vanilla / Chocolate / Pistachio"
    ],
    "keywords": [
      "ice cream",
      "gelato",
      "sorbet",
      "sundae",
      "παγωτο",
      "παγωτό"
    ],
    "modelLabels": [
      "sundae",
      "ice cream cake",
      "fried ice cream",
      "sorbetes",
      "gelato"
    ]
  },
  {
    "id": "sweet_chocolate",
    "nameEl": "Σοκολάτα Γάλακτος / Υγείας",
    "nameEn": "Milk / Dark Chocolate Bar",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 50,
    "kcalPer100": 545,
    "proteinPer100": 7.4,
    "carbsPer100": 55,
    "fatPer100": 32.5,
    "fiberPer100": 4.5,
    "ingredientsEl": [
      "Κακαόμαζα",
      "Βούτυρο κακάο",
      "Γάλα / Ζάχαρη"
    ],
    "ingredientsEn": [
      "Cocoa mass",
      "Cocoa butter",
      "Milk / Sugar"
    ],
    "keywords": [
      "chocolate",
      "σοκολατα",
      "σοκολάτα",
      "κουβερτουρα",
      "κακαο"
    ],
    "modelLabels": [
      "chocolate",
      "caramel"
    ]
  },
  {
    "id": "sweet_cinnamon_macaron",
    "nameEl": "Cinnamon Roll / Μακαρόν",
    "nameEn": "Cinnamon Roll / Macaron Pastry",
    "category": "greek_sweet",
    "defaultMealType": "snack",
    "defaultPortionG": 95,
    "kcalPer100": 395,
    "proteinPer100": 6,
    "carbsPer100": 54,
    "fatPer100": 17.5,
    "fiberPer100": 1.8,
    "ingredientsEl": [
      "Αφράτη ζύμη / αμύγδαλο",
      "Κανέλα & γλάσο",
      "Βούτυρο"
    ],
    "ingredientsEn": [
      "Sweet dough / almond",
      "Cinnamon & glaze",
      "Butter"
    ],
    "keywords": [
      "cinnamon roll",
      "macaron",
      "μακαρον",
      "μακαρόν",
      "ρολο κανελας"
    ],
    "modelLabels": [
      "cinnamon roll",
      "macaron",
      "meringue"
    ]
  },
  {
    "id": "drink_freddo",
    "nameEl": "Freddo Espresso / Cappuccino",
    "nameEn": "Greek Freddo Espresso / Cappuccino",
    "category": "drink",
    "defaultMealType": "breakfast",
    "defaultPortionG": 240,
    "kcalPer100": 32,
    "proteinPer100": 1.2,
    "carbsPer100": 5.2,
    "fatPer100": 0.8,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Διπλός εσπρέσο",
      "Πάγος",
      "Αφρόγαλα / ζάχαρη"
    ],
    "ingredientsEn": [
      "Double espresso",
      "Ice",
      "Milk foam / sugar"
    ],
    "keywords": [
      "freddo",
      "espresso",
      "cappuccino",
      "coffee",
      "καφες",
      "καφές",
      "φρεντο",
      "φρέντο",
      "latte"
    ]
  },
  {
    "id": "drink_frappe",
    "nameEl": "Φραπέ (Μέτριος με Γάλα)",
    "nameEn": "Greek Iced Frappe",
    "category": "drink",
    "defaultMealType": "breakfast",
    "defaultPortionG": 250,
    "kcalPer100": 38,
    "proteinPer100": 1,
    "carbsPer100": 6.4,
    "fatPer100": 0.9,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Στιγμιαίος καφές",
      "Γάλα εβαπορέ",
      "Ζάχαρη & πάγος"
    ],
    "ingredientsEn": [
      "Instant coffee",
      "Evaporated milk",
      "Sugar & ice"
    ],
    "keywords": [
      "frappe",
      "φραπε",
      "φραπέ",
      "nescafe"
    ]
  },
  {
    "id": "drink_greek_coffee",
    "nameEl": "Ελληνικός Καφές",
    "nameEn": "Traditional Greek Coffee",
    "category": "drink",
    "defaultMealType": "breakfast",
    "defaultPortionG": 80,
    "kcalPer100": 18,
    "proteinPer100": 0.2,
    "carbsPer100": 4.2,
    "fatPer100": 0,
    "fiberPer100": 0,
    "ingredientsEl": [
      "Ελληνικός καφές",
      "Νερό",
      "Ζάχαρη (μέτριος)"
    ],
    "ingredientsEn": [
      "Greek coffee",
      "Water",
      "Sugar"
    ],
    "keywords": [
      "ellinikos",
      "ελληνικος καφες",
      "ελληνικός καφές",
      "turkish coffee"
    ]
  },
  {
    "id": "drink_smoothie_juice",
    "nameEl": "Φυσικός Χυμός Πορτοκάλι / Smoothie",
    "nameEn": "Fresh Orange Juice / Fruit Smoothie",
    "category": "drink",
    "defaultMealType": "snack",
    "defaultPortionG": 280,
    "kcalPer100": 52,
    "proteinPer100": 1,
    "carbsPer100": 11.8,
    "fatPer100": 0.2,
    "fiberPer100": 0.8,
    "ingredientsEl": [
      "Φρέσκα πορτοκάλια / φρούτα"
    ],
    "ingredientsEn": [
      "Fresh squeezed oranges / fruit"
    ],
    "keywords": [
      "juice",
      "smoothie",
      "χυμος",
      "χυμός",
      "πορτοκαλαδα"
    ]
  },
  {
    "id": "dish_pizza",
    "nameEl": "Πίτσα Μαργαρίτα / Πεπερόνι",
    "nameEn": "Pizza Margherita / Pepperoni",
    "category": "global",
    "defaultMealType": "dinner",
    "defaultPortionG": 260,
    "kcalPer100": 268,
    "proteinPer100": 11.4,
    "carbsPer100": 31.8,
    "fatPer100": 10.6,
    "fiberPer100": 2.2,
    "ingredientsEl": [
      "Ζύμη πίτσας",
      "Σάλτσα ντομάτας",
      "Μοτσαρέλα",
      "Πεπερόνι / βασιλικός"
    ],
    "ingredientsEn": [
      "Pizza dough",
      "Tomato sauce",
      "Mozzarella",
      "Pepperoni / basil"
    ],
    "keywords": [
      "pizza",
      "πιτσα",
      "πίτσα",
      "margherita",
      "pepperoni"
    ],
    "modelLabels": [
      "neapolitan pizza",
      "chicago-style pizza",
      "st. louis-style pizza",
      "pepperoni",
      "pizza bagel",
      "pizza"
    ]
  },
  {
    "id": "dish_burger",
    "nameEl": "Μπέργκερ / Cheeseburger",
    "nameEn": "Burger / Cheeseburger",
    "category": "global",
    "defaultMealType": "dinner",
    "defaultPortionG": 250,
    "kcalPer100": 264,
    "proteinPer100": 14.5,
    "carbsPer100": 23,
    "fatPer100": 12.6,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Ψωμάκι μπριός",
      "Μοσχαρίσιο μπιφτέκι",
      "Τυρί τσένταρ",
      "Σως & λαχανικά"
    ],
    "ingredientsEn": [
      "Brioche bun",
      "Beef patty",
      "Cheddar cheese",
      "Sauce & veggies"
    ],
    "keywords": [
      "burger",
      "cheeseburger",
      "hamburger",
      "μπεργκερ",
      "μπέργκερ"
    ],
    "modelLabels": [
      "cheeseburger",
      "ciabatta bacon cheeseburger",
      "afghani burger",
      "veggie burger",
      "hamburger"
    ]
  },
  {
    "id": "dish_carbonara",
    "nameEl": "Μακαρόνια Καρμπονάρα",
    "nameEn": "Spaghetti Carbonara",
    "category": "global",
    "defaultMealType": "lunch",
    "defaultPortionG": 320,
    "kcalPer100": 196,
    "proteinPer100": 9.6,
    "carbsPer100": 22.8,
    "fatPer100": 7.4,
    "fiberPer100": 1.3,
    "ingredientsEl": [
      "Σπαγγέτι",
      "Μπέικον / πανσέτα",
      "Παρμεζάνα & αυγό"
    ],
    "ingredientsEn": [
      "Spaghetti",
      "Pancetta / bacon",
      "Parmesan & egg"
    ],
    "keywords": [
      "carbonara",
      "καρμποναρα",
      "καρμπονάρα"
    ],
    "modelLabels": [
      "carbonara",
      "macaroni and cheese"
    ]
  },
  {
    "id": "dish_lasagna",
    "nameEl": "Λαζάνια Φούρνου",
    "nameEn": "Baked Lasagna",
    "category": "global",
    "defaultMealType": "lunch",
    "defaultPortionG": 320,
    "kcalPer100": 165,
    "proteinPer100": 10.2,
    "carbsPer100": 14.8,
    "fatPer100": 7.2,
    "fiberPer100": 1.5,
    "ingredientsEl": [
      "Φύλλα λαζάνια",
      "Κιμάς μπολονέζ",
      "Μπεσαμέλ & μοτσαρέλα"
    ],
    "ingredientsEn": [
      "Lasagna sheets",
      "Bolognese ragu",
      "Béchamel & mozzarella"
    ],
    "keywords": [
      "lasagna",
      "lasagne",
      "λαζανια",
      "λαζάνια"
    ],
    "modelLabels": [
      "lasagne",
      "lasagna"
    ]
  },
  {
    "id": "dish_risotto",
    "nameEl": "Ριζότο Μανιταριών / Κοτόπουλου",
    "nameEn": "Creamy Risotto",
    "category": "global",
    "defaultMealType": "lunch",
    "defaultPortionG": 300,
    "kcalPer100": 148,
    "proteinPer100": 4.8,
    "carbsPer100": 21.5,
    "fatPer100": 4.6,
    "fiberPer100": 1,
    "ingredientsEl": [
      "Ρύζι αρμπόριο",
      "Μανιτάρια",
      "Παρμεζάνα & βούτυρο"
    ],
    "ingredientsEn": [
      "Arborio rice",
      "Mushrooms",
      "Parmesan & butter"
    ],
    "keywords": [
      "risotto",
      "ριζοτο",
      "ριζότο",
      "pilaf",
      "πιλαφι"
    ],
    "modelLabels": [
      "risotto",
      "pilaf"
    ]
  },
  {
    "id": "dish_sushi",
    "nameEl": "Σούσι (Sushi Rolls)",
    "nameEn": "Sushi Rolls",
    "category": "global",
    "defaultMealType": "dinner",
    "defaultPortionG": 220,
    "kcalPer100": 145,
    "proteinPer100": 6.4,
    "carbsPer100": 24,
    "fatPer100": 2.5,
    "fiberPer100": 1.2,
    "ingredientsEl": [
      "Ρύζι σούσι",
      "Σολομός / τόνος",
      "Αβοκάντο & φύκι nori"
    ],
    "ingredientsEn": [
      "Sushi rice",
      "Salmon / tuna",
      "Avocado & nori"
    ],
    "keywords": [
      "sushi",
      "maki",
      "nigiri",
      "σουσι",
      "σούσι"
    ],
    "modelLabels": [
      "sushi"
    ]
  },
  {
    "id": "dish_ramen",
    "nameEl": "Ράμεν / Noodles",
    "nameEn": "Ramen / Stir-Fry Noodles",
    "category": "global",
    "defaultMealType": "dinner",
    "defaultPortionG": 400,
    "kcalPer100": 112,
    "proteinPer100": 6.4,
    "carbsPer100": 14.2,
    "fatPer100": 3.4,
    "fiberPer100": 1.3,
    "ingredientsEl": [
      "Noodles",
      "Ζωμός",
      "Κοτόπουλο / χοιρινό & αυγό"
    ],
    "ingredientsEn": [
      "Noodles",
      "Savory broth",
      "Meat & soft egg"
    ],
    "keywords": [
      "ramen",
      "noodles",
      "ραμεν",
      "ράμεν",
      "νουντλς"
    ],
    "modelLabels": [
      "ramen",
      "miso soup"
    ]
  },
  {
    "id": "dish_tacos",
    "nameEl": "Τάκος / Μπουρίτο",
    "nameEn": "Tacos / Burrito",
    "category": "global",
    "defaultMealType": "dinner",
    "defaultPortionG": 260,
    "kcalPer100": 214,
    "proteinPer100": 10.6,
    "carbsPer100": 22.8,
    "fatPer100": 8.8,
    "fiberPer100": 3.2,
    "ingredientsEl": [
      "Τορτίγια",
      "Κοτόπουλο / μοσχάρι",
      "Φασόλια & γουακαμόλε"
    ],
    "ingredientsEn": [
      "Tortilla",
      "Spiced meat",
      "Beans & guacamole"
    ],
    "keywords": [
      "taco",
      "tacos",
      "burrito",
      "τακος",
      "τάκος",
      "μπουριτο",
      "enchilada"
    ],
    "modelLabels": [
      "taco",
      "burrito",
      "enchilada",
      "quesadilla"
    ]
  },
  {
    "id": "dish_falafel",
    "nameEl": "Φαλάφελ με Χούμους",
    "nameEn": "Falafel & Hummus",
    "category": "global",
    "defaultMealType": "lunch",
    "defaultPortionG": 190,
    "kcalPer100": 278,
    "proteinPer100": 11.4,
    "carbsPer100": 28.5,
    "fatPer100": 13.4,
    "fiberPer100": 6,
    "ingredientsEl": [
      "Ρεβύθια",
      "Μυρωδικά",
      "Χούμους & ταχίνι"
    ],
    "ingredientsEn": [
      "Chickpeas",
      "Fresh herbs",
      "Hummus & tahini"
    ],
    "keywords": [
      "falafel",
      "hummus",
      "φαλαφελ",
      "φαλάφελ",
      "χουμους",
      "χούμους"
    ],
    "modelLabels": [
      "falafel",
      "hummus"
    ]
  },
  {
    "id": "dish_chicken_rice",
    "nameEl": "Κοτόπουλο Σχάρας με Ρύζι",
    "nameEn": "Grilled Chicken & Rice",
    "category": "global",
    "defaultMealType": "lunch",
    "defaultPortionG": 320,
    "kcalPer100": 146,
    "proteinPer100": 18.4,
    "carbsPer100": 13.2,
    "fatPer100": 2.2,
    "fiberPer100": 0.6,
    "ingredientsEl": [
      "Φιλέτο κοτόπουλο σχάρας",
      "Ρύζι μπασμάτι",
      "Λεμόνι & ρίγανη"
    ],
    "ingredientsEn": [
      "Grilled chicken breast",
      "Basmati rice",
      "Lemon & herbs"
    ],
    "keywords": [
      "chicken rice",
      "κοτοπουλο ρυζι",
      "κοτόπουλο ρύζι",
      "φιλετο κοτοπουλο",
      "fried chicken",
      "chicken"
    ],
    "modelLabels": [
      "fried chicken",
      "crispy fried chicken",
      "butter chicken",
      "tandoori chicken",
      "chicken curry",
      "chicken nugget"
    ]
  },
  {
    "id": "dish_salmon_veggies",
    "nameEl": "Σολομός Ψητός με Λαχανικά",
    "nameEn": "Grilled Salmon & Vegetables",
    "category": "global",
    "defaultMealType": "dinner",
    "defaultPortionG": 260,
    "kcalPer100": 168,
    "proteinPer100": 19.8,
    "carbsPer100": 3.4,
    "fatPer100": 8.6,
    "fiberPer100": 1.4,
    "ingredientsEl": [
      "Φιλέτο σολομού",
      "Μπρόκολο / σπαράγγια",
      "Λεμόνι & ελαιόλαδο"
    ],
    "ingredientsEn": [
      "Salmon fillet",
      "Steamed greens",
      "Lemon & olive oil"
    ],
    "keywords": [
      "salmon",
      "σολομος",
      "σολομός"
    ],
    "modelLabels": [
      "salmon"
    ]
  },
  {
    "id": "dish_chips_snack",
    "nameEl": "Πατατάκια / Αλμυρά Σνακ",
    "nameEn": "Potato Chips / Crisps",
    "category": "global",
    "defaultMealType": "snack",
    "defaultPortionG": 55,
    "kcalPer100": 536,
    "proteinPer100": 6.6,
    "carbsPer100": 53,
    "fatPer100": 34,
    "fiberPer100": 4.4,
    "ingredientsEl": [
      "Πατάτες",
      "Φυτικό έλαιο",
      "Αλάτι / ρίγανη"
    ],
    "ingredientsEn": [
      "Potatoes",
      "Oil",
      "Salt / oregano"
    ],
    "keywords": [
      "chips",
      "crisps",
      "πατατακια",
      "πατατάκια",
      "γαριδακια"
    ]
  },
  {
    "id": "dish_protein_bar",
    "nameEl": "Μπάρα Πρωτεΐνης / Δημητριακών",
    "nameEn": "Protein / Cereal Bar",
    "category": "global",
    "defaultMealType": "snack",
    "defaultPortionG": 60,
    "kcalPer100": 372,
    "proteinPer100": 31,
    "carbsPer100": 36,
    "fatPer100": 11.4,
    "fiberPer100": 7.2,
    "ingredientsEl": [
      "Πρωτεΐνη γάλακτος",
      "Βρώμη / κακάο",
      "Ξηροί καρποί"
    ],
    "ingredientsEn": [
      "Milk protein",
      "Oats / cocoa",
      "Nuts"
    ],
    "keywords": [
      "protein bar",
      "μπαρα πρωτεινης",
      "μπάρα πρωτεΐνης",
      "μπαρα δημητριακων"
    ]
  }
];

export function matchModelLabelToGreekDish(label: string): FoodDishProfile | null {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return null;
  for (const dish of GREEK_FOOD_DATABASE) {
    if (dish.modelLabels?.some((m) => m.toLowerCase() === normalized)) return dish;
  }
  for (const dish of GREEK_FOOD_DATABASE) {
    if (
      dish.modelLabels?.some(
        (m) => m.length >= 4 && (normalized.includes(m.toLowerCase()) || m.toLowerCase().includes(normalized))
      )
    ) {
      return dish;
    }
  }
  for (const dish of GREEK_FOOD_DATABASE) {
    if (dish.keywords.some((k) => k.length >= 4 && normalized.includes(k.toLowerCase()))) {
      return dish;
    }
  }
  return null;
}
