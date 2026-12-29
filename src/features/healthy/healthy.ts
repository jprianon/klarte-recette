import type { RecipeDraft } from "@/types";
import { parseIngredientLine } from "../recipes/quantities.ts";
import { HEALTHY, type HealthyRecipe } from "./catalogue.ts";

/** Trois recettes healthy par jour : un petit-déj, un midi, un soir. */

export const HEALTHY_SLOTS = ["matin", "midi", "soir"] as const;
const PREFIX = "healthy-";

/**
 * Les trois du jour, les mêmes sur tous les téléphones. Chaque repas tourne sur
 * sa propre liste : aucun plat ne revient avant que toute sa liste soit passée.
 */
export function healthyOf(date: string): HealthyRecipe[] {
  const day = Math.floor(Date.parse(date) / 86400_000);
  return HEALTHY_SLOTS.map((slot) => {
    const list = HEALTHY.filter((r) => r.slot === slot);
    return list[day % list.length]!;
  });
}

/** Identifiant dans l'URL et les minuteurs, tant que la recette n'est pas dans le carnet. */
export const healthyId = (r: HealthyRecipe) => PREFIX + r.id;
export const healthyById = (id: string | null) =>
  id?.startsWith(PREFIX) ? (HEALTHY.find((r) => healthyId(r) === id) ?? null) : null;

export function healthyDraft(r: HealthyRecipe): RecipeDraft {
  return {
    title: r.title,
    categoryName: r.slot === "matin" ? "Petit-déj" : "Plat",
    servings: 2,
    prepMinutes: r.prep,
    restMinutes: null,
    cookMinutes: r.cook || null,
    difficulty: "facile",
    ingredients: r.ingredients.map(parseIngredientLine),
    steps: r.steps,
    tags: ["healthy"],
    kcal: r.kcal,
    carbsG: r.carbs,
    proteinG: r.protein,
    fatG: r.fat,
  };
}
