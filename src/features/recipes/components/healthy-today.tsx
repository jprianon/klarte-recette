"use client";

import { healthyDraft, healthyId, healthyOf } from "@/features/healthy/healthy";
import { norm } from "@/features/recipes/quantities";
import { draftToView, type RecipeView } from "@/features/recipes/service";
import { localTime } from "@/features/reminders/reminders";
import { recipeFacts, Visual } from "./common";

const SLOT = { matin: "Petit-déj", midi: "Midi", soir: "Soir" } as const;

/** « Healthy aujourd'hui » : trois recettes par jour, en haut de la liste. */
export function HealthyToday({ recipes, onOpen }: { recipes: RecipeView[]; onOpen: (id: string) => void }) {
  return (
    <section aria-labelledby="healthy" className="flex flex-col gap-2.5">
      <h2 id="healthy" className="sous-titre px-1">
        Healthy aujourd&apos;hui
      </h2>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {healthyOf(localTime(Date.now()).date).map((h, i) => {
          // Déjà gardée : on montre sa fiche, avec sa photo et ses changements.
          const own = recipes.find((r) => norm(r.title) === norm(h.title));
          const r = own ?? draftToView(healthyDraft(h));
          return (
            <li key={h.id} className="w-[62%] max-w-[260px] flex-none snap-start animate-monte sm:w-auto sm:max-w-none" style={{ animationDelay: `${i * 70}ms`, animationFillMode: "backwards" }}>
              <button
                type="button"
                onClick={() => onOpen(own?.id ?? healthyId(h))}
                className="flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-white text-left transition-transform active:scale-[.98]"
              >
                <Visual recipe={r} width={480} className="aspect-[173/100] w-full" />
                <span className="flex flex-col gap-0.5 px-3 pb-3 pt-2.5">
                  <span className="text-[13px] font-bold leading-[17px] text-piste-texte">{SLOT[h.slot]}</span>
                  <span className="line-clamp-2 text-[15px] font-bold leading-[19px]">{r.title}</span>
                  <span className="text-[13px] leading-[17px] text-gris">{recipeFacts(r)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
