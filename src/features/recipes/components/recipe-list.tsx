"use client";

import { useMemo, useState } from "react";
import { Heart, Plus, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { isChicken, norm } from "@/features/recipes/quantities";
import { perServing } from "@/features/recipes/kitchen";
import { draftToView, type RecipeView } from "@/features/recipes/service";
import { HEALTHY } from "@/features/healthy/catalogue";
import { healthyDraft, healthyId } from "@/features/healthy/healthy";
import { HealthyToday } from "./healthy-today";
import { Page, Segments, Visual } from "./common";
import { OccasionsSheet } from "./occasions-sheet";
import { RecipeGrid } from "./recipe-grid";

export type Filter = "tout" | "proteines" | "glucides" | "poulet" | "rapide" | "avance" | "occasions";
const FILTERS: { id: Filter; name: string }[] = [
  { id: "tout", name: "Tout" },
  { id: "proteines", name: "Protéines" },
  { id: "glucides", name: "Glucides" },
  { id: "poulet", name: "Poulet" },
  { id: "rapide", name: "15 min" },
  { id: "avance", name: "À l'avance" },
  { id: "occasions", name: "Occasions" },
];
export const PROTEIN_MIN = 20;
export const CARBS_MIN = 50;

/** Glucides par personne ; null si la fiche ne permet pas de le savoir. */
const carbs = (r: RecipeView) => (r.servings != null ? perServing(r.carbsG, r.servings) : null);

function passes(r: RecipeView, f: Filter): boolean {
  if (f === "proteines") {
    return r.servings != null && (perServing(r.proteinG, r.servings) ?? 0) >= PROTEIN_MIN;
  }
  if (f === "glucides") return (carbs(r) ?? 0) >= CARBS_MIN;
  if (f === "poulet") {
    return isChicken([r.title, r.categoryName, ...r.tags].join(" "), r.ingredients.map((i) => i.item));
  }
  if (f === "occasions") return r.isOccasional;
  if (f === "rapide") return r.totalMinutes != null && r.totalMinutes > 0 && r.totalMinutes <= 15;
  if (f === "avance") {
    return (
      (r.restMinutes ?? 0) >= 120 ||
      r.steps.some((s) => /^\s*jour\s*[2-9]/i.test(s)) ||
      /batch|avance|congel|meal ?prep/.test(norm([r.categoryName, ...r.tags].join(" ")))
    );
  }
  return true;
}

const EMPTY: Record<Filter, string> = {
  tout: "Aucune recette trouvée.",
  proteines: `Aucune recette à ${PROTEIN_MIN} g de protéines par personne. Vérifie les portions et les protéines dans « Modifier ».`,
  glucides: `Aucune recette à ${CARBS_MIN} g de glucides par personne. Vérifie les portions et les glucides dans « Modifier ».`,
  poulet: "Aucune recette au poulet.",
  occasions: "Aucune recette rangée ici pour l'instant.",
  rapide: "Aucune recette de 15 minutes ou moins.",
  avance: "Aucune recette à préparer à l'avance.",
};

/** Recherche sur le titre, la catégorie, les tags et les ingrédients. */
export function matches(r: RecipeView, query: string): boolean {
  const text = norm(
    [r.title, r.categoryName, ...r.tags, ...r.ingredients.map((i) => i.item)].filter(Boolean).join(" "),
  );
  return norm(query)
    .split(/\s+/)
    .every((w) => text.includes(w));
}

export function RecipeList({
  recipes,
  loading,
  configured,
  onOpen,
  onAdd,
  onDelete,
  onOccasional,
  filter,
  onFilter,
}: {
  recipes: RecipeView[];
  loading: boolean;
  configured: boolean;
  onOpen: (id: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => Promise<void>;
  onOccasional: (id: string, next: boolean, quiet?: boolean) => void;
  filter: Filter;
  onFilter: (f: Filter) => void;
}) {
  const [sorting, setSorting] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [group, setGroup] = useState<string | null>(null);
  // « Occasions » n'apparaît que sous son filtre ; la recherche, elle, trouve tout.
  const everyday = useMemo(() => recipes.filter((r) => !r.isOccasional), [recipes]);

  // Rangements proposés pendant la recherche : favoris, catégories puis tags.
  const groups = useMemo(() => {
    const names = new Map<string, { name: string; count: number }>();
    for (const r of everyday) {
      for (const g of new Set([r.categoryName, ...r.tags].filter(Boolean).map((t) => t!.trim()))) {
        const k = norm(g);
        const cur = names.get(k);
        if (cur) cur.count += 1;
        else names.set(k, { name: g, count: 1 });
      }
    }
    return [...names.values()]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr"))
      .slice(0, 24)
      .map((g) => g.name);
  }, [everyday]);

  const shown = useMemo(() => {
    const inGroup = (r: RecipeView) =>
      !group ||
      (group === "Favoris"
        ? r.isFavorite
        : [r.categoryName, ...r.tags].some((t) => t && norm(t) === norm(group)));
    return (query.trim() || filter === "occasions" ? recipes : everyday)
      .filter((r) => passes(r, filter) && inGroup(r) && (!query.trim() || matches(r, query)))
      .sort((a, b) =>
        filter === "glucides"
          ? (carbs(b) ?? 0) - (carbs(a) ?? 0)
          : Number(b.isFavorite) - Number(a.isFavorite),
      );
  }, [recipes, everyday, filter, query, group]);

  // Onglet Glucides : complété par les recettes de l'appli pas encore dans le carnet.
  const ideas = useMemo(() => {
    if (filter !== "glucides" || group) return [];
    const own = new Set(recipes.map((r) => norm(r.title)));
    return HEALTHY.filter((h) => !own.has(norm(h.title)))
      .map((h) => ({ id: healthyId(h), view: draftToView(healthyDraft(h)) }))
      .filter(({ view }) => passes(view, filter) && (!query.trim() || matches(view, query)))
      .sort((a, b) => (carbs(b.view) ?? 0) - (carbs(a.view) ?? 0));
  }, [recipes, filter, query, group]);

  const suggest = searching && !query.trim();
  // Le haut de l'écran ne dépend pas du filtre : toucher un filtre ne change que la liste.
  const home = !searching && !query.trim() && !group;

  return (
    <Page wide>
      <div className="flex items-center justify-between px-1">
        <h1 className="titre">Recettes</h1>
        <button
          type="button"
          onClick={onAdd}
          aria-label="Ajouter une recette"
          className="carre !bg-piste text-white"
        >
          <Plus className="size-6" strokeWidth={2.75} />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <label className="flex h-12 flex-1 items-center gap-2.5 rounded-2xl bg-white px-3.5">
          <Search className="size-5 flex-none text-gris" />
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearching(true)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            aria-label="Chercher une recette"
            placeholder="Un plat, un ingrédient"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gris [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        {searching && (
          <button
            type="button"
            onClick={() => {
              setSearching(false);
              setQuery("");
            }}
            className="h-12 px-1.5 text-[15px] font-bold"
          >
            Annuler
          </button>
        )}
      </div>

      {home && !loading && (
        <>
          <HealthyToday recipes={recipes} onOpen={onOpen} />
          <h2 className="sous-titre px-1 pt-1">Tes recettes</h2>
        </>
      )}

      {suggest ? (
        <div className="flex flex-wrap gap-2">
          {["Favoris", ...groups].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGroup(g);
                setSearching(false);
              }}
              className="flex min-h-11 items-center gap-1.5 rounded-[14px] bg-white px-4 text-[15px] font-bold"
            >
              {g === "Favoris" && <Heart className="size-4 fill-piste text-piste" />}
              {g}
            </button>
          ))}
        </div>
      ) : (
        <Segments label="Filtrer" wrap options={FILTERS} value={filter} onChange={onFilter} />
      )}

      {/* Hauteur minimale : une liste courte ne fait pas remonter la page sous le doigt. */}
      <div className={cn("flex flex-col gap-3.5", home && "min-h-dvh")}>
        {filter === "occasions" && !suggest && recipes.length > 0 && (
          <button type="button" onClick={() => setSorting(true)} className="bouton-clair">
            Choisir les recettes
          </button>
        )}

        {group && !suggest && (
          <button
            type="button"
            onClick={() => setGroup(null)}
            aria-label={`Retirer le filtre ${group}`}
            className="flex h-11 items-center gap-2 self-start rounded-[14px] bg-encre pl-4 pr-3 text-[15px] font-bold text-white"
          >
            {group}
            <X className="size-4" strokeWidth={3} />
          </button>
        )}

        {!suggest &&
          (loading && recipes.length === 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 sm:grid-cols-3 lg:grid-cols-4" aria-label="Chargement">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="aspect-[173/186] animate-pulse rounded-[22px] bg-white" />
              ))}
            </div>
          ) : recipes.length === 0 ? (
            <div className="carte flex flex-col gap-4 p-5">
              <p className="text-[17px] font-bold">
                {configured ? "Aucune recette pour l'instant." : "Les recettes sont injoignables."}
              </p>
              {configured && (
                <button type="button" onClick={onAdd} className="bouton">
                  Ajouter une recette
                </button>
              )}
            </div>
          ) : shown.length === 0 ? (
            <p className="px-1 py-6 text-gris">{home && filter === "tout" ? "Toutes tes recettes sont dans Occasions." : query.trim() || group ? EMPTY.tout : EMPTY[filter]}</p>
          ) : (
            <RecipeGrid
              recipes={shown}
              facts={filter === "glucides" ? (r) => `${carbs(r)} g de glucides` : undefined}
              onOpen={onOpen}
              onDelete={onDelete}
              onOccasional={onOccasional}
            />
          ))}

        {!suggest && !loading && ideas.length > 0 && (
          <>
            <h2 className="sous-titre px-1 pt-1">À essayer</h2>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {ideas.map(({ id, view }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onOpen(id)}
                    className="flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-white text-left transition-transform active:scale-[.98]"
                  >
                    <Visual recipe={view} width={480} className="aspect-[173/124] w-full" />
                    <span className="flex flex-col gap-0.5 px-3 pb-3 pt-2.5">
                      <span className="line-clamp-2 text-[15px] font-bold leading-[19px]">{view.title}</span>
                      <span className="text-[13px] leading-[17px] text-gris">{carbs(view)} g de glucides</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {sorting && (
        <OccasionsSheet recipes={recipes} onClose={() => setSorting(false)} onOccasional={onOccasional} />
      )}
    </Page>
  );
}
