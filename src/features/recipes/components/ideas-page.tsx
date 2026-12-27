"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PencilLine, RefreshCw, ShoppingBasket, X } from "lucide-react";
import { toast } from "sonner";

import { ingredientLine, neverBought, norm } from "@/features/recipes/quantities";
import { addPlan, deletePlan, fetchPlan, setSkip, type Plan, type PlanMeal, type RecipeView } from "@/features/recipes/service";
import { ideasFor, ideaTitle, starter, type Idea } from "@/features/reminders/ideas";
import { slotsFor, type Slot } from "@/features/reminders/reminders";
import { BackButton, Page, recipeFacts, Sheet, Visual } from "./common";
import { addDays, dayName, ymd } from "./week-dates";

const SLOT: Record<Slot, string> = { matin: "Petit-déj", midi: "Midi", soir: "Soir", encas: "Encas" };
const SHOWN = 3;

/** « Qu'est-ce que tu prépares ? » : trois idées par repas, un appui pour choisir. */
export function IdeasPage({
  day,
  recipes,
  loading,
  onBack,
  onOpen,
  onAddToShopping,
}: {
  day: string;
  recipes: RecipeView[];
  loading: boolean;
  onBack: () => void;
  onOpen: (id: string) => void;
  onAddToShopping: (labels: string[]) => Promise<boolean>;
}) {
  const date = useMemo(() => new Date(`${day}T12:00:00`), [day]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [turn, setTurn] = useState<Record<string, number>>({});
  const [writing, setWriting] = useState<Slot | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      // Les jours autour servent à ne pas reproposer ce qui est déjà prévu.
      setPlan(await fetchPlan(ymd(addDays(date, -4)), ymd(addDays(date, 4))));
    } catch {
      setPlan((p) => p ?? { meals: [], skips: [] });
      toast.error("La semaine n'a pas pu être chargée.");
    }
  }, [date]);
  useEffect(() => void load(), [load]);

  const act = async (f: () => Promise<void>) => {
    setBusy(true);
    try {
      await f();
    } catch {
      toast.error("Ça n'a pas pu être enregistré. Vérifie ta connexion.");
    }
    await load();
    setBusy(false);
  };

  const meals = plan?.meals.filter((m) => m.date === day) ?? [];
  const avoid = useMemo(() => new Set((plan?.meals ?? []).map((m) => norm(m.title))), [plan]);
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const labels = meals.flatMap((m) => {
    const r = m.recipeId ? byId.get(m.recipeId) : undefined;
    if (r) return r.ingredients.filter((i) => !neverBought(i.item)).map(ingredientLine);
    return starter(m.title)?.ingredients ?? [];
  });

  const choose = (slot: Slot, idea: Idea) =>
    act(() => addPlan(day, idea.kind === "recipe" ? { recipeId: idea.recipe.id! } : { label: idea.starter.title }, slot));

  // Un plat proposé le midi ne l'est pas aussi le soir.
  const shown = new Set(avoid);
  const propose = (slot: Slot) => {
    const all = ideasFor(slot, day, recipes, avoid).filter((i) => !shown.has(norm(ideaTitle(i))));
    const start = ((turn[slot] ?? 0) * SHOWN) % Math.max(1, all.length);
    const ideas = [...all.slice(start), ...all.slice(0, start)].slice(0, SHOWN);
    return { ideas, more: all.length > SHOWN };
  };

  return (
    <Page
      footer={
        labels.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void onAddToShopping(labels).finally(() => setBusy(false));
            }}
            className="bouton"
          >
            <ShoppingBasket className="size-5" /> Mettre dans les courses
          </button>
        )
      }
    >
      <BackButton onClick={onBack} />
      <div className="px-1">
        <h1 className="titre first-letter:uppercase">{dayName(date)}</h1>
        <p className="text-[17px] leading-6 text-gris">Qu&apos;est-ce que tu prépares ?</p>
      </div>

      {plan === null || (loading && recipes.length === 0) ? (
        <div className="h-72 animate-pulse rounded-[22px] bg-white" aria-label="Chargement" />
      ) : (
        slotsFor(date.getDay()).map((slot) => {
          const chosen = meals.filter((m) => m.slot === slot);
          const skipped = plan.skips.some((s) => s.date === day && s.slot === slot);
          const waiting = chosen.length === 0 && !skipped;
          const { ideas, more } = waiting ? propose(slot) : { ideas: [], more: false };
          ideas.forEach((i) => shown.add(norm(ideaTitle(i))));
          return (
            <section key={slot} aria-label={SLOT[slot]} className="flex flex-col gap-2 pt-1.5">
              <div className="flex min-h-11 items-center justify-between px-1">
                <h2 className="sous-titre">{SLOT[slot]}</h2>
                {more && (
                  <button
                    type="button"
                    onClick={() => setTurn((t) => ({ ...t, [slot]: (t[slot] ?? 0) + 1 }))}
                    className="flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-piste-texte"
                  >
                    <RefreshCw className="size-4" strokeWidth={2.5} /> D&apos;autres idées
                  </button>
                )}
              </div>
              {chosen.length > 0 ? (
                chosen.map((m) => (
                  <Chosen key={m.id} meal={m} recipe={byId.get(m.recipeId)} onOpen={onOpen} onRemove={() => act(() => deletePlan(m.id))} />
                ))
              ) : skipped ? (
                <div className="flex items-center justify-between rounded-[20px] bg-white py-2 pl-4 pr-2">
                  <span className="text-gris">Tu ne cuisines pas</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act(() => setSkip(day, slot, false))}
                    className="h-11 rounded-[14px] bg-fond px-4 text-[15px] font-bold"
                  >
                    Finalement si
                  </button>
                </div>
              ) : (
                <>
                  <ul className="flex flex-col gap-2">
                    {ideas.map((i) => (
                      <li key={ideaTitle(i)}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => choose(slot, i)}
                          className="flex w-full items-center gap-3 rounded-[20px] bg-white p-2 text-left transition-transform active:scale-[.98] disabled:opacity-60"
                        >
                          <Visual recipe={lookOf(i)} width={160} className="size-16 flex-none rounded-[14px]" />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 font-bold leading-5">{ideaTitle(i)}</span>
                            <span className="text-[13px] leading-[17px] text-gris">
                              {i.kind === "recipe" ? recipeFacts(i.recipe) : i.starter.note}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setText("");
                        setWriting(slot);
                      }}
                      className="flex min-h-12 items-center justify-center gap-2 rounded-[16px] bg-white text-[15px] font-bold"
                    >
                      <PencilLine className="size-4" /> Autre plat
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(() => setSkip(day, slot, true))}
                      className="min-h-12 rounded-[16px] bg-white text-[15px] font-bold"
                    >
                      Je ne cuisine pas
                    </button>
                  </div>
                </>
              )}
            </section>
          );
        })
      )}

      {writing && (
        <Sheet title={`${SLOT[writing]} : quel plat ?`} onClose={() => setWriting(null)}>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const label = text.trim();
              if (!label) return;
              // S'il écrit le nom d'une de ses recettes, on prend la fiche.
              const own = recipes.find((r) => norm(r.title) === norm(label));
              const slot = writing;
              setWriting(null);
              void act(() => addPlan(day, own ? { recipeId: own.id! } : { label }, slot));
            }}
          >
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={120}
              list="mes-recettes"
              aria-label="Nom du plat"
              placeholder="Pâtes bolo, restes…"
              className="champ h-[52px] !bg-white"
            />
            <datalist id="mes-recettes">
              {recipes.map((r) => (
                <option key={r.id} value={r.title} />
              ))}
            </datalist>
            <button type="submit" className="bouton">
              Choisir
            </button>
          </form>
        </Sheet>
      )}
    </Page>
  );
}

const lookOf = (i: Idea) =>
  i.kind === "recipe" ? i.recipe : { id: null, title: i.starter.title, categoryName: null, tags: [], hasImage: false };

function Chosen({
  meal,
  recipe,
  onOpen,
  onRemove,
}: {
  meal: PlanMeal;
  recipe?: RecipeView;
  onOpen: (id: string) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center rounded-[20px] bg-white p-2">
      <button
        type="button"
        disabled={!recipe}
        onClick={() => recipe?.id && onOpen(recipe.id)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Visual
          recipe={recipe ?? { id: null, title: meal.title, categoryName: null, tags: [], hasImage: false }}
          width={160}
          className="size-16 flex-none rounded-[14px]"
        />
        <span className="min-w-0">
          <span className="block text-[13px] font-bold leading-[17px] text-piste-texte">Choisi</span>
          <span className="line-clamp-2 font-bold leading-5">{meal.title}</span>
        </span>
      </button>
      <button type="button" onClick={onRemove} aria-label={`Changer ${meal.title}`} className="grid size-11 flex-none place-items-center text-gris">
        <X className="size-[18px]" strokeWidth={2.5} />
      </button>
    </div>
  );
}
