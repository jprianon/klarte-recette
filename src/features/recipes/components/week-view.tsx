"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { ingredientLine, neverBought, scaleQty } from "@/features/recipes/quantities";
import {
  addPlan,
  deletePlan,
  fetchPlan,
  type PlanMeal,
  type RecipeView,
  type Slot,
} from "@/features/recipes/service";
import { Page, recipeFacts, Segments, Sheet, Stepper, Visual } from "./common";
import { matches } from "./recipe-list";
import { addDays, dayName, startOfWeek, weekRange, ymd } from "./week-dates";

const SLOT_NAME: Record<Slot, string> = { matin: "Matin", midi: "Midi", soir: "Soir", encas: "Encas" };
const ORDER: (Slot | null)[] = ["matin", "midi", null, "encas", "soir"];

export function WeekView({
  recipes,
  week,
  onWeek,
  onOpen,
  onAddToShopping,
}: {
  recipes: RecipeView[];
  /** Décalage en semaines par rapport à la semaine en cours. */
  week: number;
  onWeek: (n: number) => void;
  onOpen: (id: string) => void;
  onAddToShopping: (labels: string[]) => Promise<boolean>;
}) {
  const today = ymd(new Date());
  const start = useMemo(() => addDays(startOfWeek(new Date()), week * 7), [week]);
  const [meals, setMeals] = useState<PlanMeal[] | null>(null);
  const [picking, setPicking] = useState<{ date: string; slot: Slot; free: boolean } | null>(null);
  const [listing, setListing] = useState(false);
  const [showPast, setShowPast] = useState(false);

  const load = useCallback(
    async (quiet = false) => {
      try {
        setMeals(await fetchPlan(ymd(start), ymd(addDays(start, 6))));
      } catch {
        if (!quiet) toast.error("La semaine n'a pas pu être chargée.");
        setMeals((m) => m ?? []);
      }
    },
    [start],
  );

  useEffect(() => {
    setMeals(null);
    setShowPast(false);
    void load();
    const onVisible = () => document.visibilityState === "visible" && void load(true);
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const past = days.filter((d) => ymd(d) < today);
  const hidePast = week === 0 && past.length > 0 && !showPast;
  const upcoming = (meals ?? []).filter((m) => week !== 0 || m.date >= today);

  async function add(recipeId: string) {
    if (!picking) return;
    try {
      await addPlan(picking.date, recipeId, picking.slot);
      setPicking(null);
      await load();
    } catch {
      toast.error("Le repas n'a pas pu être ajouté.");
    }
  }

  async function remove(meal: PlanMeal) {
    setMeals((l) => (l ?? []).filter((m) => m.id !== meal.id));
    try {
      await deletePlan(meal.id);
      toast("Repas retiré.", {
        action: {
          label: "Annuler",
          onClick: () => void addPlan(meal.date, meal.recipeId, meal.slot ?? "midi").then(() => load()),
        },
      });
    } catch {
      toast.error("Le repas n'a pas pu être retiré.");
      void load();
    }
  }

  return (
    <Page>
      <div className="flex items-center gap-2 px-1">
        <div className="flex-1">
          <h1 className="titre">Semaine</h1>
          <p className="text-[15px] leading-5 text-gris">{weekRange(start)}</p>
        </div>
        <button type="button" onClick={() => onWeek(week - 1)} aria-label="Semaine précédente" className="carre">
          <ChevronLeft className="size-6" strokeWidth={2.5} />
        </button>
        <button type="button" onClick={() => onWeek(week + 1)} aria-label="Semaine suivante" className="carre">
          <ChevronRight className="size-6" strokeWidth={2.5} />
        </button>
      </div>

      {hidePast && (
        <button
          type="button"
          onClick={() => setShowPast(true)}
          className="min-h-11 self-start px-1 text-[15px] font-bold text-gris"
        >
          Voir les jours passés
        </button>
      )}

      {days.map((d) => {
        const date = ymd(d);
        if (hidePast && date < today) return null;
        const list = (meals ?? [])
          .filter((m) => m.date === date)
          .sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));
        const empty = (["midi", "soir"] as const).filter((s) => !list.some((m) => m.slot === s));
        const rows: { slot: Slot | null; meal?: PlanMeal }[] = [
          ...list.map((meal) => ({ slot: meal.slot, meal })),
          ...empty.map((slot) => ({ slot })),
        ].sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));
        return (
          <section key={date} className="carte flex flex-col gap-2.5 px-4 pb-4 pt-2.5">
            <div className="flex items-center">
              <h2 className="flex-1 text-[17px] font-extrabold leading-[21px]">
                <span className="inline-block first-letter:uppercase">{dayName(d)}</span>
                {date === today && <span className="font-semibold text-piste-texte"> aujourd&apos;hui</span>}
              </h2>
              <button
                type="button"
                onClick={() => setPicking({ date, slot: "matin", free: true })}
                aria-label={`Ajouter un autre repas, ${dayName(d)}`}
                className="-mr-2 grid size-11 place-items-center text-gris"
              >
                <Plus className="size-5" strokeWidth={2.5} />
              </button>
            </div>
            {meals === null ? (
              <div className="h-[100px] animate-pulse rounded-2xl bg-fond" />
            ) : (
              rows.map(({ slot, meal }, n) =>
                meal ? (
                  <div key={meal.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => onOpen(meal.recipeId)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <Visual
                        recipe={
                          byId.get(meal.recipeId) ?? {
                            id: meal.recipeId,
                            title: meal.title,
                            hasImage: meal.hasImage,
                            categoryName: null,
                            tags: [],
                          }
                        }
                        width={160}
                        className="size-[60px] flex-none rounded-2xl"
                      />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[13px] leading-4 text-gris">{slot ? SLOT_NAME[slot] : "Repas"}</span>
                        <span className="line-clamp-2 font-bold leading-5">{meal.title}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(meal)}
                      aria-label={`Retirer ${meal.title}`}
                      className="-mr-2 grid size-11 flex-none place-items-center text-gris"
                    >
                      <X className="size-[18px]" strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <button
                    key={`${slot}-${n}`}
                    type="button"
                    onClick={() => setPicking({ date, slot: slot!, free: false })}
                    className="flex min-h-12 items-center gap-3 text-left"
                  >
                    <span className="grid h-11 w-[60px] flex-none place-items-center rounded-[14px] bg-fond">
                      <Plus className="size-5 text-gris" strokeWidth={2.5} />
                    </span>
                    <span className="text-[15px] text-gris">{SLOT_NAME[slot!]}</span>
                  </button>
                ),
              )
            )}
          </section>
        );
      })}

      {upcoming.length > 0 && (
        <button type="button" onClick={() => setListing(true)} className="bouton">
          Faire la liste de courses
        </button>
      )}

      {picking && (
        <PickSheet
          recipes={recipes}
          slot={picking.slot}
          free={picking.free}
          onSlot={(slot) => setPicking({ ...picking, slot })}
          onPick={add}
          onClose={() => setPicking(null)}
        />
      )}
      {listing && (
        <ListSheet
          meals={upcoming}
          byId={byId}
          onClose={() => setListing(false)}
          onAdd={async (labels) => {
            if (await onAddToShopping(labels)) setListing(false);
          }}
        />
      )}
    </Page>
  );
}

function PickSheet({
  recipes,
  slot,
  free,
  onSlot,
  onPick,
  onClose,
}: {
  recipes: RecipeView[];
  slot: Slot;
  free: boolean;
  onSlot: (s: Slot) => void;
  onPick: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = recipes
    .filter((r) => !query.trim() || matches(r, query))
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
  return (
    <Sheet title={free ? "Quel repas ?" : `${SLOT_NAME[slot]}, quel plat ?`} onClose={onClose}>
      <div className="flex flex-col gap-2.5">
        {free && (
          <Segments
            label="Moment de la journée"
            value={slot}
            onChange={onSlot}
            options={(Object.keys(SLOT_NAME) as Slot[]).map((id) => ({ id, name: SLOT_NAME[id] }))}
          />
        )}
        <label className="flex h-12 items-center gap-2.5 rounded-2xl bg-white px-3.5">
          <Search className="size-5 flex-none text-gris" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Chercher une recette"
            placeholder="Un plat, un ingrédient"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gris"
          />
        </label>
        <ul className="flex min-h-[45dvh] flex-col gap-2">
          {shown.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  void onPick(r.id!).finally(() => setBusy(false));
                }}
                className="flex w-full items-center gap-3 rounded-[20px] bg-white p-2 text-left disabled:opacity-60"
              >
                <Visual recipe={r} width={160} className="size-14 flex-none rounded-[14px]" />
                <span className="min-w-0">
                  <span className="line-clamp-2 font-bold leading-5">{r.title}</span>
                  <span className="text-[13px] leading-[17px] text-gris">{recipeFacts(r)}</span>
                </span>
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="px-1 py-4 text-gris">Aucune recette trouvée.</li>}
        </ul>
      </div>
    </Sheet>
  );
}

/** Combien de fois on cuisine chaque plat : un plat prévu deux fois peut être un reste. */
function ListSheet({
  meals,
  byId,
  onClose,
  onAdd,
}: {
  meals: PlanMeal[];
  byId: Map<string | null, RecipeView>;
  onClose: () => void;
  onAdd: (labels: string[]) => Promise<void>;
}) {
  const plan = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of meals) if (byId.has(x.recipeId)) m.set(x.recipeId, (m.get(x.recipeId) ?? 0) + 1);
    return [...m.entries()];
  }, [meals, byId]);
  const [times, setTimes] = useState<Record<string, number>>(() => Object.fromEntries(plan.map(([id]) => [id, 1])));
  const [busy, setBusy] = useState(false);

  const labels = plan.flatMap(([id]) =>
    times[id]
      ? byId
          .get(id)!
          .ingredients.filter((i) => !neverBought(i.item))
          .map((i) => ingredientLine({ ...i, qty: scaleQty(i.qty, times[id]!) }))
      : [],
  );

  return (
    <Sheet
      title="Liste de courses"
      onClose={onClose}
      footer={
        <button
          type="button"
          disabled={busy || labels.length === 0}
          onClick={() => {
            setBusy(true);
            void onAdd(labels).finally(() => setBusy(false));
          }}
          className="bouton"
        >
          Ajouter {labels.length} ingrédients
        </button>
      }
    >
      <p className="px-1 pb-3 text-gris">Combien de fois tu cuisines chaque plat ?</p>
      <ul className="flex flex-col gap-2">
        {plan.map(([id, planned]) => {
          const r = byId.get(id)!;
          const n = times[id] ?? 0;
          return (
            <li key={id} className="flex items-center gap-3 rounded-[20px] bg-white p-2">
              <Visual recipe={r} width={160} className="size-14 flex-none rounded-[14px]" />
              <span className={cn("min-w-0 flex-1", n === 0 && "opacity-50")}>
                <span className="line-clamp-2 font-bold leading-5">{r.title}</span>
                <span className="text-[13px] leading-[17px] text-gris">
                  {n === 0 ? "pas de courses" : `${n} fois`}
                  {planned > 1 && `, prévu ${planned} fois`}
                </span>
              </span>
              <Stepper
                value={n}
                onChange={(v) => setTimes((t) => ({ ...t, [id]: v }))}
                less={`Cuisiner ${r.title} une fois de moins`}
                more={`Cuisiner ${r.title} une fois de plus`}
              />
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
