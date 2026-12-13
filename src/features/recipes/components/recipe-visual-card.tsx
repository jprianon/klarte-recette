"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, Clock, Users } from "lucide-react";

import { cn, formatDuration } from "@/lib/utils";
import type { RecipeView } from "@/features/recipes/service";
import {
  COMPANION_TOOL_LABEL,
  perServing,
  STEP_TOOL_LABEL,
  stepIsVisual,
  toVisualIngredient,
  toVisualStep,
  type ChipTone,
  type VisualStep,
} from "@/features/recipes/kitchen";
import { CompanionToolPicto, MeasurePicto, ToolPicto } from "./pictos";

/**
 * Carte visuelle d'une recette : le moins de texte possible.
 * Ingrédients = contenant dessiné (bol doseur, cuillère…) + mesure ;
 * étapes = matériel dessiné + réglages (vitesse, durée, température
 * convertie pour mon four). Le texte d'une étape reste accessible d'un tap.
 */
export function RecipeVisualCard({ view }: { view: RecipeView }) {
  const ingredients = useMemo(() => view.ingredients.map(toVisualIngredient), [view.ingredients]);
  const steps = useMemo(() => view.steps.map(toVisualStep), [view.steps]);
  const hasDays = steps.some((s) => s.day != null);

  const carbs = perServing(view.carbsG, view.servings);
  const nutrition = [
    { label: "Gluc.", value: carbs, unit: "g", strong: true },
    { label: "Prot.", value: perServing(view.proteinG, view.servings), unit: "g" },
    { label: "Lip.", value: perServing(view.fatG, view.servings), unit: "g" },
    { label: "kcal", value: perServing(view.kcal, view.servings), unit: "" },
  ].filter((n) => n.value != null);

  return (
    <div className="flex flex-col gap-6">
      {/* Repères rapides */}
      <div className="flex flex-wrap gap-2 text-[14px] font-semibold tabular-nums">
        {view.totalMinutes != null && (
          <Chip icon={<Clock className="size-4 text-muted-foreground" />}>
            {formatDuration(view.totalMinutes)}
          </Chip>
        )}
        {view.servings != null && (
          <Chip icon={<Users className="size-4 text-muted-foreground" />}>{view.servings}</Chip>
        )}
        {carbs != null && (
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3.5 py-2 text-primary">
            {carbs} g gluc. / portion
          </span>
        )}
      </div>

      {/* Ingrédients, dans l'ordre de la cuve */}
      {ingredients.length > 0 && (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" aria-label="Ingrédients">
          {ingredients.map((ing) => (
            <li
              key={ing.order}
              className="relative flex flex-col items-center gap-1 rounded-2xl border border-border bg-card px-1.5 pb-3 pt-3.5"
            >
              <span className="absolute left-2 top-2 grid size-[22px] place-items-center rounded-full bg-foreground text-[11px] font-bold tabular-nums text-background">
                {ing.order}
              </span>
              <MeasurePicto kind={ing.kind} tone={ing.tone} size={52} className="text-foreground" />
              <span className="text-center text-[17px] font-semibold tabular-nums leading-tight">
                {ing.measure}
              </span>
              <span className="line-clamp-1 text-center text-[12px] text-muted-foreground">
                {ing.name}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Étapes */}
      {steps.length > 0 && (
        <ol className="flex flex-col gap-2.5" aria-label="Étapes">
          {steps.map((step, i) => {
            const newDay = step.day != null && step.day !== steps[i - 1]?.day;
            return (
              <Fragment key={step.index}>
                {newDay && (
                  <li aria-hidden className="mt-1 flex items-center gap-2 first:mt-0">
                    <span className="rounded-xl bg-primary px-3 py-1.5 text-[14px] font-bold tabular-nums text-primary-foreground">
                      J{step.day}
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </li>
                )}
                <StepRow step={step} showNumber={!hasDays} />
              </Fragment>
            );
          })}
        </ol>
      )}

      {/* Nutrition par portion */}
      {nutrition.length > 0 && (
        <div className="flex items-center justify-around rounded-2xl bg-primary/[0.08] px-3 py-3 tabular-nums">
          {nutrition.map((n) => (
            <div key={n.label} className="flex flex-col items-center">
              <span className={cn("text-[17px] font-bold", n.strong && "text-[22px] text-primary")}>
                {n.value}
                {n.unit && (
                  <span className="ml-0.5 text-[11px] font-medium text-muted-foreground">
                    {n.unit}
                  </span>
                )}
              </span>
              <span className="text-[11px] text-muted-foreground">{n.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StepRow({ step, showNumber }: { step: VisualStep; showNumber: boolean }) {
  const visual = stepIsVisual(step);
  const [open, setOpen] = useState(!visual);

  return (
    <li className="rounded-2xl border border-border bg-card p-3">
      <div className="flex items-center gap-3">
        {showNumber && (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-[13px] font-bold tabular-nums text-primary">
            {step.index}
          </span>
        )}

        {visual ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
            {step.tools.length > 0 && (
              <div className="flex items-end gap-1.5 text-foreground">
                {step.tools.map((tool) => (
                  <Fragment key={tool}>
                    <ToolPicto tool={tool} size={48} label={STEP_TOOL_LABEL[tool]} />
                    {tool === "companion" && step.companionTool && (
                      <span className="flex flex-col items-center gap-0.5 rounded-xl bg-primary/10 px-1.5 pb-1 pt-1.5 text-primary">
                        <CompanionToolPicto tool={step.companionTool} size={30} />
                        <span className="text-[10.5px] font-semibold leading-none">
                          {COMPANION_TOOL_LABEL[step.companionTool]}
                        </span>
                      </span>
                    )}
                  </Fragment>
                ))}
              </div>
            )}
            {step.chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {step.chips.map((c, i) => (
                  <span
                    key={`${c.label}-${i}`}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-[14px] font-semibold tabular-nums",
                      CHIP_TONE[c.tone],
                    )}
                  >
                    {c.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="flex-1 text-[14.5px] leading-relaxed text-foreground/80">{step.text}</p>
        )}

        {visual && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Masquer le texte de l'étape" : "Voir le texte de l'étape"}
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            <ChevronDown className={cn("size-5 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>

      {visual && open && (
        <p className="mt-2.5 border-t border-border pt-2.5 text-[14px] leading-relaxed text-foreground/75">
          {step.text}
        </p>
      )}
    </li>
  );
}

const CHIP_TONE: Record<ChipTone, string> = {
  neutral: "bg-secondary text-foreground",
  accent: "bg-primary/10 text-primary",
  hot: "bg-klarte-red/15 text-[#b23a1d] dark:text-[#ff8a70]",
  warm: "bg-honey/15 text-[#8a5600] dark:text-honey",
  cold: "bg-klarte-blue/10 text-[#0a5fb4] dark:text-[#64b5ff]",
};

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2">
      {icon}
      {children}
    </span>
  );
}
