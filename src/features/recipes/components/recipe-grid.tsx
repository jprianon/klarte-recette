"use client";

import { useState } from "react";
import { Heart, House, PartyPopper, Trash2 } from "lucide-react";

import type { RecipeView } from "@/features/recipes/service";
import { DeleteSheet, recipeFacts, Sheet, Visual } from "./common";
import { useLongPress } from "./use-long-press";

/** Grandes cartes ; un appui long propose de ranger la recette ou de la supprimer. */
export function RecipeGrid({
  recipes,
  facts = recipeFacts,
  onOpen,
  onDelete,
  onOccasional,
}: {
  recipes: RecipeView[];
  facts?: (r: RecipeView) => string;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
  onOccasional: (id: string, next: boolean) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const press = useLongPress((id) => {
    setDeleting(false);
    setChosen(id);
  });
  const target = recipes.find((r) => r.id === chosen);
  const close = () => setChosen(null);

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {recipes.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              {...press(r.id!, () => onOpen(r.id!))}
              className="relative select-none [-webkit-touch-callout:none] flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-white text-left transition-transform active:scale-[.98]"
            >
              <Visual recipe={r} width={480} className="aspect-[173/124] w-full" />
              {r.isFavorite && (
                <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white">
                  <Heart className="size-4 fill-piste text-piste" aria-label="Favori" />
                </span>
              )}
              <span className="flex flex-col gap-0.5 px-3 pb-3 pt-2.5">
                <span className="line-clamp-2 text-[15px] font-bold leading-[19px] [overflow-wrap:anywhere]">{r.title}</span>
                <span className="text-[13px] leading-[17px] text-gris">{facts(r)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {target && !deleting && (
        <Sheet title={target.title} onClose={close}>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                close();
                onOccasional(target.id!, !target.isOccasional);
              }}
              className="bouton-clair"
            >
              {target.isOccasional ? <House className="size-5" /> : <PartyPopper className="size-5" />}
              {target.isOccasional ? "Remettre sur l'accueil" : "Ranger dans Occasions"}
            </button>
            <button type="button" onClick={() => setDeleting(true)} className="bouton-clair !text-piste-texte">
              <Trash2 className="size-5" /> Supprimer
            </button>
          </div>
        </Sheet>
      )}
      {target && deleting && (
        <DeleteSheet
          title={target.title}
          onClose={close}
          onDelete={async () => {
            await onDelete(target.id!);
            close();
          }}
        />
      )}
    </>
  );
}
