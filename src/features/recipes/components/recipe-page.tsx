"use client";

import { useMemo, useState } from "react";
import { BookmarkPlus, CalendarPlus, Check, Heart, Pencil, ShoppingBasket } from "lucide-react";

import { cn, formatDuration } from "@/lib/utils";
import {
  perServing,
  STEP_TOOL_LABEL,
  COMPANION_TOOL_LABEL,
  toVisualStep,
  type VisualStep,
} from "@/features/recipes/kitchen";
import { ingredientLine, itemName, measure, neverBought, scaleQty } from "@/features/recipes/quantities";
import type { RecipeView, Slot } from "@/features/recipes/service";
import { BackButton, Page, Sheet, Stepper, Visual } from "./common";
import { IngredientArt } from "./ingredient-art";
import { CompanionToolPicto, ToolPicto } from "./pictos";
import { addDays, dayName, ymd } from "./week-dates";

export function RecipePage({
  view,
  servings,
  onServings,
  imageVersion,
  onKeep,
  onBack,
  onCook,
  onEdit,
  onToggleFavorite,
  onAddToShopping,
  onPlan,
}: {
  view: RecipeView;
  servings: number;
  onServings: (n: number) => void;
  imageVersion: number;
  /** Recette proposée, pas encore dans le carnet : on la garde au lieu de la modifier. */
  onKeep?: () => Promise<void>;
  onBack: () => void;
  onCook: () => void;
  onEdit: () => void;
  onToggleFavorite: () => void;
  onAddToShopping: (labels: string[]) => void;
  onPlan: (date: string, slot: Slot) => Promise<void>;
}) {
  const [ready, setReady] = useState<Set<number>>(new Set());
  const [planning, setPlanning] = useState(false);
  const [keeping, setKeeping] = useState(false);
  const factor = view.servings ? servings / view.servings : 1;
  const steps = useMemo(() => view.steps.map(toVisualStep), [view.steps]);

  const per = (v: number | null) => perServing(v, view.servings);
  const facts = [
    { v: view.totalMinutes ? formatDuration(view.totalMinutes) : null, l: "au total" },
    { v: view.proteinG != null ? `${per(view.proteinG)} g` : null, l: "protéines" },
    { v: view.carbsG != null ? `${per(view.carbsG)} g` : null, l: "glucides" },
    { v: view.kcal != null ? String(per(view.kcal)) : null, l: "kcal" },
  ].filter((f) => f.v);
  const hasMacros = view.proteinG != null || view.carbsG != null || view.kcal != null;

  return (
    <Page
      bleed
      footer={
        steps.length > 0 && (
          <>
            {onKeep && (
              <button
                type="button"
                disabled={keeping}
                onClick={() => {
                  setKeeping(true);
                  void onKeep().finally(() => setKeeping(false));
                }}
                className="bouton-clair !min-h-[56px] !bg-fond"
              >
                <BookmarkPlus className="size-5" /> Garder
              </button>
            )}
            <button type="button" onClick={onCook} className="bouton">
              Cuisiner
            </button>
          </>
        )
      }
    >
      <div className="relative sm:px-4 sm:pt-4">
        <Visual
          recipe={view}
          width={1200}
          version={imageVersion}
          className="aspect-[173/116] w-full sm:rounded-[28px]"
        />
        <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] flex justify-between sm:inset-x-8 sm:top-8">
          <BackButton onClick={onBack} />
          {!onKeep && (
            <span className="flex gap-2">
              <button type="button" onClick={onEdit} aria-label="Modifier" className="carre">
                <Pencil className="size-5" strokeWidth={2.25} />
              </button>
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-pressed={view.isFavorite}
                aria-label="Favori"
                className="carre"
              >
                <Heart className={cn("size-[22px]", view.isFavorite && "fill-piste text-piste")} strokeWidth={2.25} />
              </button>
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3.5 px-4 pt-1">
        <h1 className="titre px-1 !text-[30px] !leading-[34px]">{view.title}</h1>

        {facts.length > 0 && (
          <div className="flex flex-wrap gap-x-7 gap-y-2 px-1">
            {facts.map((f) => (
              <div key={f.l} className="flex flex-col">
                <span className="text-[22px] font-extrabold leading-[26px]">{f.v}</span>
                <span className="text-[13px] leading-[17px] text-gris">{f.l}</span>
              </div>
            ))}
          </div>
        )}
        {hasMacros && (
          <p className="-mt-2 px-1 text-[13px] leading-[17px] text-gris">
            {view.servings ? "Estimation par personne" : "Estimation pour toute la recette"}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => setPlanning(true)} className="bouton-clair">
            <CalendarPlus className="size-5" /> Semaine
          </button>
          <button
            type="button"
            disabled={view.ingredients.length === 0}
            onClick={() =>
              onAddToShopping(
                view.ingredients
                  .filter((i, n) => !ready.has(n) && !neverBought(i.item))
                  .map((i) => ingredientLine({ ...i, qty: scaleQty(i.qty, factor) })),
              )
            }
            className="bouton-clair"
          >
            <ShoppingBasket className="size-5" /> Courses
          </button>
        </div>

        {view.ingredients.length > 0 && (
          <>
            <h2 className="sous-titre px-1 pt-2">Ingrédients</h2>
            {view.servings != null && (
              <div className="flex items-center justify-between rounded-[18px] bg-white py-2 pl-4 pr-2">
                <span className="font-bold">
                  {servings} {servings > 1 ? "personnes" : "personne"}
                </span>
                <Stepper value={servings} min={1} onChange={onServings} less="Une personne de moins" more="Une personne de plus" />
              </div>
            )}
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {view.ingredients.map((ing, i) => {
                const on = ready.has(i);
                return (
                  <li key={i}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setReady((prev) => {
                          const next = new Set(prev);
                          if (!next.delete(i)) next.add(i);
                          return next;
                        })
                      }
                      className="relative flex h-full w-full flex-col items-center gap-1 rounded-[18px] bg-white px-1.5 py-3 text-center"
                    >
                      <span className={cn("flex flex-col items-center gap-1", on && "opacity-40")}>
                        <IngredientArt item={ing.item} />
                        <span className="text-[17px] font-extrabold leading-[21px]">{measure(ing, factor)}</span>
                        <span className="text-[13px] leading-4 text-gris [overflow-wrap:anywhere]">{itemName(ing, factor)}</span>
                      </span>
                      {on && (
                        <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-lg bg-encre text-white">
                          <Check className="size-4" strokeWidth={3.5} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {steps.length > 0 && (
          <>
            <h2 className="sous-titre px-1 pt-2">Étapes</h2>
            <ol className="flex flex-col gap-2.5">
              {steps.map((s, i) => (
                <li key={s.index} className="flex flex-col gap-2.5">
                  {s.day != null && s.day !== steps[i - 1]?.day && (
                    <span className="px-1 pt-1 text-[16px] font-extrabold text-piste-texte">Jour {s.day}</span>
                  )}
                  <div className="flex items-start gap-3.5 rounded-[18px] bg-white p-3.5">
                    <StepTools step={s} size={46} fallback={i + 1} />
                    <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
                      <p className="leading-[23px] [overflow-wrap:anywhere]">{s.text}</p>
                      <StepChips step={s} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      {planning && (
        <PlanSheet
          onClose={() => setPlanning(false)}
          onPick={async (d, s) => {
            await onPlan(d, s);
            setPlanning(false);
          }}
        />
      )}
    </Page>
  );
}

/** Matériel dessiné d'une étape ; sans matériel reconnu, son numéro. */
export function StepTools({ step, size, fallback }: { step: VisualStep; size: number; fallback?: number }) {
  const tool = step.tools[0];
  if (!tool) {
    return fallback ? (
      <span
        className="grid flex-none place-items-center rounded-[14px] bg-fond text-[18px] font-extrabold"
        style={{ width: size, height: size }}
      >
        {fallback}
      </span>
    ) : null;
  }
  return (
    <span className={cn("flex flex-none items-center", size > 80 ? "gap-5" : "flex-col gap-1")}>
      <ToolPicto tool={tool} size={size} label={STEP_TOOL_LABEL[tool]} />
      {tool === "companion" && step.companionTool && (
        <span className={cn("flex flex-col items-center font-bold", size > 80 ? "text-[17px] leading-6" : "text-[12px] leading-4")}>
          <CompanionToolPicto tool={step.companionTool} size={Math.round(size * 0.6)} />
          {COMPANION_TOOL_LABEL[step.companionTool]}
        </span>
      )}
    </span>
  );
}

/** Réglages : vitesse, programme, température. Les durées sont déjà dans la phrase. */
export function StepChips({ step }: { step: VisualStep }) {
  const chips = step.chips.filter((c) => c.tone !== "neutral");
  if (chips.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1.5">
      {chips.map((c, i) => (
        <span
          key={i}
          className={cn(
            "rounded-[10px] px-2.5 py-1 text-[14px] font-bold leading-5",
            c.tone === "cold"
              ? "bg-[#E3F1FA] text-[#1B5C91]"
              : c.tone === "accent"
                ? "bg-encre text-white"
                : "bg-[#FDEBE4] text-piste-texte",
          )}
        >
          {c.label}
        </span>
      ))}
    </span>
  );
}

function PlanSheet({ onClose, onPick }: { onClose: () => void; onPick: (date: string, slot: Slot) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const days = Array.from({ length: 8 }, (_, i) => addDays(new Date(), i));
  const pick = async (d: string, s: Slot) => {
    setBusy(true);
    await onPick(d, s).finally(() => setBusy(false));
  };
  return (
    <Sheet title="Quel repas ?" onClose={onClose}>
      <ul className="flex flex-col gap-2">
        {days.map((d, i) => (
          <li key={ymd(d)} className="flex items-center gap-2 rounded-[18px] bg-white py-2 pl-4 pr-2">
            <span className="flex-1 font-bold first-letter:uppercase">
              {i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : dayName(d)}
            </span>
            {(["midi", "soir"] as const).map((s) => (
              <button
                key={s}
                type="button"
                disabled={busy}
                onClick={() => pick(ymd(d), s)}
                className="h-11 rounded-[14px] bg-fond px-4 text-[15px] font-bold disabled:opacity-50"
              >
                {s === "midi" ? "Midi" : "Soir"}
              </button>
            ))}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
