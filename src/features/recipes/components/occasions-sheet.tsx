"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { RecipeView } from "@/features/recipes/service";
import { Sheet, Visual } from "./common";

/** Coche les recettes qu'on ne fait pas tout le temps (apéro, fêtes), à sortir de l'accueil. */
export function OccasionsSheet({
  recipes,
  onClose,
  onOccasional,
}: {
  recipes: RecipeView[];
  onClose: () => void;
  /** `quiet` : sans message, quand la coche suffit. */
  onOccasional: (id: string, next: boolean, quiet?: boolean) => void;
}) {
  return (
    <Sheet
      title="Ranger dans Occasions"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="bouton">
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
  );
}
