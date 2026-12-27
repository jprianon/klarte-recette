import { norm } from "@/features/recipes/quantities";
import type { RecipeView } from "@/features/recipes/service";
import type { Slot } from "./reminders";

/** Idées de repas : ses recettes d'abord, complétées par quelques plats simples. */

export interface StarterIdea {
  title: string;
  note: string;
  slots: Slot[];
  ingredients: string[];
}

/** Petit-déj : des œufs, et ça se prépare la veille. Pas de charcuterie. Pour 2 aux repas. */
export const STARTERS: StarterIdea[] = [
  { title: "Œufs durs, avoine, miel et chia", note: "10 min la veille, avoine au frigo", slots: ["matin"], ingredients: ["4 œufs", "60 g flocons d'avoine", "1 c. à s. miel", "1 c. à s. graines de chia", "200 ml lait"] },
  { title: "Muffins aux œufs et légumes", note: "30 min la veille, se mangent froids", slots: ["matin"], ingredients: ["4 œufs", "1 poivron", "50 g fromage râpé", "50 g flocons d'avoine"] },
  { title: "Omelette roulée, pain", note: "10 min la veille, à emporter", slots: ["matin"], ingredients: ["4 œufs", "2 tranches pain"] },
  { title: "Wraps poulet crudités", note: "20 min, à préparer la veille", slots: ["midi"], ingredients: ["300 g poulet", "4 tortillas", "1 salade", "2 tomates", "1 yaourt"] },
  { title: "Riz sauté poulet et légumes", note: "25 min, se réchauffe bien", slots: ["midi", "soir"], ingredients: ["300 g poulet", "150 g riz", "1 poivron", "1 courgette", "2 œufs"] },
  { title: "Pâtes au thon et tomate", note: "15 min", slots: ["midi", "soir"], ingredients: ["200 g pâtes", "1 boîte thon", "400 g tomates concassées", "1 oignon"] },
  { title: "Salade de lentilles, œufs durs", note: "15 min, à préparer la veille", slots: ["midi"], ingredients: ["1 boîte lentilles", "4 œufs", "2 tomates", "1 oignon"] },
  { title: "Saumon au four, riz, brocoli", note: "25 min", slots: ["soir"], ingredients: ["2 pavés de saumon", "150 g riz", "1 brocoli", "1 citron"] },
  { title: "Cari poulet, riz", note: "45 min", slots: ["soir"], ingredients: ["500 g poulet", "3 tomates", "2 oignons", "4 gousses ail", "1 c. à c. curcuma", "150 g riz"] },
  { title: "Boulettes de bœuf, semoule, courgettes", note: "30 min", slots: ["soir"], ingredients: ["300 g bœuf haché", "150 g semoule", "2 courgettes", "1 oignon"] },
  { title: "Dahl de lentilles corail, riz", note: "30 min, se réchauffe bien", slots: ["midi", "soir"], ingredients: ["200 g lentilles corail", "400 ml lait de coco", "1 oignon", "1 c. à s. curry", "150 g riz"] },
];
export const starter = (title: string) => STARTERS.find((s) => s.title === title);

export type Idea = { kind: "recipe"; recipe: RecipeView } | { kind: "starter"; starter: StarterIdea };
export const ideaTitle = (i: Idea) => (i.kind === "recipe" ? i.recipe.title : i.starter.title);

const text = (r: RecipeView) => norm([r.title, r.categoryName, ...r.tags].join(" "));
const BREAKFAST = /petit.?dej|breakfast|porridge|overnight|granola|\bskyr\b|oeuf|omelette|pancake|muffin/;
const NOT_A_MEAL =
  /dessert|gouter|boisson|smoothie|shake|cocktail|apero|petit.?dej|cookie|biscuit|gateau|\bcake\b|brownie|muffin|crepe|\bpains?\b|brioche|granola|porridge|overnight|\bskyr\b|confiture|glace|sauce/;

export function fits(r: RecipeView, slot: Slot): boolean {
  const t = text(r);
  if (slot === "matin") return BREAKFAST.test(t);
  if (slot === "encas") return true;
  return !NOT_A_MEAL.test(t);
}

/** Ordre stable pour un jour donné, différent d'un jour à l'autre. */
function shuffle(title: string, seed: string): number {
  let h = 2166136261;
  for (const c of seed + title) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 2 ** 32;
}

/**
 * Toutes les idées d'un repas, de la meilleure à la moins bonne : ses recettes
 * (favoris et protéines devant), puis les plats simples. `avoid` : déjà prévus ces jours-ci.
 */
export function ideasFor(slot: Slot, date: string, recipes: RecipeView[], avoid: Set<string>): Idea[] {
  const score = (r: RecipeView) => {
    const protein = r.servings && r.proteinG ? r.proteinG / r.servings : 0;
    const quick = r.totalMinutes != null && r.totalMinutes <= (slot === "matin" ? 40 : 45);
    return (r.isFavorite ? 0.35 : 0) + (protein >= 20 ? 0.35 : 0) + (quick ? 0.25 : 0) + shuffle(r.title, date + slot);
  };
  const own: Idea[] = recipes
    .filter((r) => fits(r, slot) && !avoid.has(norm(r.title)))
    .sort((a, b) => score(b) - score(a))
    .map((recipe) => ({ kind: "recipe", recipe }));
  const simple: Idea[] = STARTERS.filter((s) => s.slots.includes(slot) && !avoid.has(norm(s.title)))
    .sort((a, b) => shuffle(b.title, date + slot) - shuffle(a.title, date + slot))
    .map((s) => ({ kind: "starter", starter: s }));
  if (slot !== "matin") return [...own, ...simple];
  // Le matin, ses protéines viennent toujours des œufs : le reste passe après.
  const eggs = (i: Idea) =>
    i.kind === "recipe" && /oeuf/.test(norm([i.recipe.title, ...i.recipe.ingredients.map((x) => x.item)].join(" ")));
  return [...own.filter(eggs), ...simple, ...own.filter((i) => !eggs(i))];
}
