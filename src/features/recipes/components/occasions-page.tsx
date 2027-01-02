"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { RecipeView } from "@/features/recipes/service";
import { BackButton, Page, Sheet, Visual } from "./common";
import { RecipeGrid } from "./recipe-grid";

/** Les recettes qu'on ne fait pas tout le temps (apéro, fêtes), rangées hors de l'accueil. */
export function OccasionsPage({
  recipes,
  loading,
  onBack,
  onOpen,
  onDelete,
  onOccasional,
}: {
  recipes: RecipeView[];
  loading: boolean;
  onBack: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
  /** `quiet` : sans message, quand la coche suffit. */
  onOccasional: (id: string, next: boolean, quiet?: boolean) => void;
}) {
  const [sorting, setSorting] = useState(false);
  const shown = recipes.filter((r) => r.isOccasional);

  return (
    <Page wide>
      <BackButton onClick={onBack} />
      <h1 className="titre px-1">Occasions</h1>
      <p className="-mt-2 px-1 text-gris">Apéro, fêtes : elles ne s&apos;affichent pas sur l&apos;accueil.</p>

      {loading && recipes.length === 0 ? (
        <Loader2 className="mx-auto mt-24 size-8 animate-spin text-gris" aria-label="Chargement" />
      ) : (
        <>
          <button type="button" onClick={() => setSorting(true)} className="bouton-clair">
            Choisir les recettes
          </button>
          {shown.length === 0 ? (
            <p className="px-1 py-6 text-gris">Aucune recette rangée ici pour l&apos;instant.</p>
          ) : (
            <RecipeGrid recipes={shown} onOpen={onOpen} onDelete={onDelete} onOccasional={onOccasional} />
          )}
        </>
      )}

      {sorting && (
        <Sheet
          title="Ranger dans Occasions"
          onClose={() => setSorting(false)}
          footer={
            <button type="button" onClick={() => setSorting(false)} className="bouton">
              Terminé
            </button>
          }
        >
          <ul className="flex flex-col gap-2">
            {recipes.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={r.isOccasional}
                  onClick={() => onOccasional(r.id!, !r.isOccasional, true)}
                  className="flex w-full items-center gap-3 rounded-[18px] bg-white p-2 pr-4 text-left"
                >
                  <Visual recipe={r} width={240} className="size-12 flex-none rounded-xl" />
                  <span className="min-w-0 flex-1 font-bold leading-5 [overflow-wrap:anywhere]">{r.title}</span>
                  <span
                    className={cn(
                      "grid size-7 flex-none place-items-center rounded-lg",
                      r.isOccasional ? "bg-encre text-white" : "bg-vide",
                    )}
                  >
                    {r.isOccasional && <Check className="size-4" strokeWidth={3.5} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </Page>
  );
}
