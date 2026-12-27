"use client";

import { useMemo } from "react";
import { ChevronLeft, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { toVisualStep } from "@/features/recipes/kitchen";
import { ingredientsByStep, itemName, measure, stepDurations } from "@/features/recipes/quantities";
import type { RecipeView } from "@/features/recipes/service";
import { Page, Visual } from "./common";
import { IngredientArt } from "./ingredient-art";
import { StepChips, StepTools } from "./recipe-page";
import { clock, type Timers } from "./use-timers";

const COLORS = ["#FFD257", "#F58A6B", "#5FC9C0", "#9CC9EA"];
const MAX_TIMER = 4 * 3600; // au-delà (une nuit au frigo), un minuteur n'a pas de sens

/** Mode cuisine : une étape à la fois, en grand, avec ses quantités et ses minuteurs. */
export function CookPage({
  view,
  factor,
  step,
  onStep,
  onClose,
  timers,
  raised,
}: {
  view: RecipeView;
  factor: number;
  step: number;
  onStep: (n: number) => void;
  onClose: () => void;
  timers: Timers;
  /** Une barre flotte au-dessus du bouton : on lui laisse la place. */
  raised: boolean;
}) {
  const steps = useMemo(() => view.steps.map(toVisualStep), [view.steps]);
  const uses = useMemo(() => ingredientsByStep(view.steps, view.ingredients), [view.steps, view.ingredients]);
  const i = Math.min(step, steps.length - 1);
  const s = steps[i];
  if (!s) return null;
  const last = i === steps.length - 1;
  const items = (uses[i] ?? []).map((n) => view.ingredients[n]!);
  const durations = stepDurations(s.text).filter((d) => d.seconds <= MAX_TIMER);

  return (
    <div className="bg-white">
      <Page
        footer={
          <>
            {i > 0 && (
              <button
                type="button"
                onClick={() => onStep(i - 1)}
                aria-label="Étape précédente"
                className="grid h-14 w-16 flex-none place-items-center rounded-[18px] bg-fond"
              >
                <ChevronLeft className="size-6" strokeWidth={2.5} />
              </button>
            )}
            <button type="button" onClick={() => (last ? onClose() : onStep(i + 1))} className="bouton">
              {last ? "C'est prêt" : "Étape suivante"}
            </button>
          </>
        }
      >
        <div className="flex items-center gap-3.5">
          <button type="button" onClick={onClose} aria-label="Quitter le mode cuisine" className="carre !bg-fond">
            <X className="size-[22px]" strokeWidth={2.5} />
          </button>
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {steps.map((x, n) => (
              <span key={x.index} className={cn("h-1.5 flex-1 rounded-full", n <= i ? "bg-piste" : "bg-vide")} />
            ))}
          </div>
          <span className="text-[15px] font-bold">
            {i + 1} sur {steps.length}
          </span>
        </div>

        <div
          key={i}
          className="grid h-[30dvh] min-h-[150px] max-h-[260px] flex-none animate-monte place-items-center overflow-hidden rounded-[28px]"
          style={{ background: COLORS[i % COLORS.length] }}
        >
          {s.tools.length > 0 ? (
            <StepTools step={s} size={150} />
          ) : items.length > 0 ? (
            <span className="flex gap-4">
              {items.slice(0, 3).map((ing) => (
                <IngredientArt key={ing.item} item={ing.item} size={items.length > 2 ? 78 : 104} />
              ))}
            </span>
          ) : (
            <Visual recipe={view} width={800} className="h-full w-full" />
          )}
        </div>

        <div className="flex flex-col gap-3 px-1" aria-live="polite">
          {s.day != null && <p className="font-extrabold text-piste-texte">Jour {s.day}</p>}
          <p className="text-[22px] font-semibold leading-[30px] [overflow-wrap:anywhere]">{s.text}</p>
          <StepChips step={s} />
          {items.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {items.map((ing) => (
                <li key={ing.item} className="flex gap-2 text-[18px] leading-6">
                  <span className="font-extrabold">{measure(ing, factor)}</span>
                  <span>{itemName(ing, factor)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={cn("mt-auto flex flex-col gap-2.5 pt-2", raised ? "pb-20" : "pb-3")}>
          {durations.map((d) => {
            const key = `${view.id}:${i}:${d.seconds}`;
            const t = timers.timers.find((x) => x.key === key);
            const done = t && (t.rung || t.end <= timers.now);
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  t ? timers.stop(key) : timers.start({ key, recipeId: view.id!, step: i }, d.seconds)
                }
                className={cn(
                  "flex items-center justify-between rounded-3xl px-5 py-4",
                  done ? "bg-piste text-white" : "bg-fond",
                )}
              >
                <span className="text-[44px] font-extrabold tabular-nums leading-[48px] [font-stretch:112%]">
                  {done ? "Prêt !" : clock(t ? t.end - timers.now : d.seconds * 1000)}
                </span>
                <span className={cn("text-[17px] font-bold", !done && "text-piste-texte")}>
                  {done ? "OK" : t ? "Arrêter" : "Lancer"}
                </span>
              </button>
            );
          })}
        </div>
      </Page>
    </div>
  );
}
