/** Types métier du carnet de recettes. */

export type RecipeDifficulty = "facile" | "moyen" | "difficile";

/** Origine d'une recette : mise en forme par l'IA ou saisie à la main. */
export type RecipeSource = "ai" | "manual";

export interface RecipeIngredient {
  qty: string | null;
  unit: string | null;
  item: string;
}

/** Une recette telle que stockée (table `recipes`, voir src/lib/db.ts). */
export interface Recipe {
  id: string;
  title: string;
  category_name: string | null;
  servings: number | null;
  time_minutes: number | null;
  prep_minutes: number | null;
  rest_minutes: number | null;
  cook_minutes: number | null;
  kcal: number | null;
  carbs_g: number | null;
  protein_g: number | null;
  fat_g: number | null;
  difficulty: RecipeDifficulty | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  rating: number;
  is_favorite: boolean;
  /** Rangée dans « Occasions » : absente de l'accueil et des idées de repas. */
  is_occasional: boolean;
  raw_note: string | null;
  source: RecipeSource;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

/** Fiche avant enregistrement. Les macros valent pour la recette ENTIÈRE. */
export interface RecipeDraft {
  title: string;
  categoryName: string;
  servings: number | null;
  prepMinutes: number | null;
  restMinutes: number | null;
  cookMinutes: number | null;
  difficulty: RecipeDifficulty | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  kcal: number | null;
  carbsG: number | null;
  proteinG: number | null;
  fatG: number | null;
}
