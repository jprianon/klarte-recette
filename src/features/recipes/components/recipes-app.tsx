"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Loader2, Soup, Timer as TimerIcon } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { norm } from "@/features/recipes/quantities";
import type { RecipeDraft } from "@/types";
import { healthyById, healthyDraft, healthyId } from "@/features/healthy/healthy";
import {
  addPlan,
  attachImageFromUrl,
  createRecipe,
  deleteRecipe,
  draftToView,
  fetchRecipes,
  recipeToView,
  setOccasional,
  toggleFavorite,
  updateRecipe,
  type RecipeView,
} from "@/features/recipes/service";
import { AddPage } from "./add-page";
import { Page } from "./common";
import { CookPage } from "./cook-page";
import { EditPage } from "./recipe-form";
import { IdeasPage } from "./ideas-page";
import { OccasionsPage } from "./occasions-page";
import { RecipeList } from "./recipe-list";
import { RecipePage } from "./recipe-page";
import { RemindersPage } from "./reminders-page";
import { cancelPushTimer, pushTimer, usePush } from "./use-push";
import { useImport } from "./use-import";
import { useRoute, type Tab } from "./use-route";
import { clock, useTimers, type Timers } from "./use-timers";
import { addDays, ymd } from "./week-dates";
import { WeekView } from "./week-view";

const TABS: { id: Tab; name: string; icon: typeof Soup }[] = [
  { id: "recettes", name: "Recettes", icon: Soup },
  { id: "semaine", name: "Semaine", icon: CalendarDays },
];

/** Une recette du carnet, ou une recette healthy proposée. */
function findRecipe(recipes: RecipeView[], id: string | null): RecipeView | null {
  const healthy = healthyById(id);
  if (healthy) return { ...draftToView(healthyDraft(healthy)), id: healthyId(healthy) };
  return recipes.find((r) => r.id === id) ?? null;
}

export function RecipesApp() {
  const { route, go, back } = useRoute();
  const [recipes, setRecipes] = useState<RecipeView[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [week, setWeek] = useState(0);
  const [servings, setServings] = useState<Record<string, number>>({});
  const [steps, setSteps] = useState<Record<string, number>>({});
  const [images, setImages] = useState<Record<string, number>>({});
  const push = usePush();
  const local = useTimers((key) => push.endpoint && cancelPushTimer(push.endpoint, key));
  // Chaque minuteur est doublé côté serveur, pour sonner même téléphone verrouillé.
  const timers: Timers = {
    ...local,
    start: (t, seconds) => {
      local.start(t, seconds);
      const r = findRecipe(recipes, t.recipeId);
      if (push.endpoint) {
        pushTimer(push.endpoint, {
          key: t.key,
          end: Date.now() + seconds * 1000,
          body: `${r?.title ?? "Minuteur"}, étape ${t.step + 1}`,
          url: `/recettes?recipe=${t.recipeId}&ecran=cuisine`,
        });
      }
    },
    stop: (key) => {
      local.stop(key);
      if (push.endpoint) cancelPushTimer(push.endpoint, key);
    },
  };
  const reading = useImport();

  const refresh = useCallback(async (quiet = false) => {
    try {
      const { configured: ok, recipes: rows } = await fetchRecipes();
      setConfigured(ok);
      setRecipes(rows.map(recipeToView));
    } catch {
      if (!quiet) {
        setConfigured(false);
        toast.error("Les recettes n'ont pas pu être chargées.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    // Une recette partagée depuis TikTok ou ajoutée sur l'autre téléphone apparaît au retour.
    const onVisible = () => document.visibilityState === "visible" && void refresh(true);
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  const view = useMemo(() => findRecipe(recipes, route.recipe), [recipes, route.recipe]);
  const patch = (id: string, p: Partial<RecipeView>) =>
    setRecipes((l) => l.map((r) => (r.id === id ? { ...r, ...p } : r)));

  async function removeRecipe(id: string): Promise<boolean> {
    try {
      await deleteRecipe(id);
      setRecipes((l) => l.filter((r) => r.id !== id));
      toast("Recette supprimée.");
      return true;
    } catch {
      toast.error("La recette n'a pas pu être supprimée.");
      return false;
    }
  }

  /** Range une recette dans « Occasions », ou la remet sur l'accueil. */
  async function moveRecipe(id: string, next: boolean, quiet = false) {
    patch(id, { isOccasional: next });
    try {
      await setOccasional(id, next);
      if (!quiet) toast(next ? "Rangée dans Occasions." : "Remise sur l'accueil.");
    } catch {
      patch(id, { isOccasional: !next });
      toast.error("La recette n'a pas pu être rangée.");
    }
  }

  /** Met une recette healthy dans le carnet, une seule fois, et renvoie son identifiant. */
  async function keep(healthy: RecipeDraft): Promise<string> {
    const own = recipes.find((r) => norm(r.title) === norm(healthy.title));
    if (own) return own.id!;
    const created = await createRecipe(healthy, null, "manual");
    setRecipes((l) => [recipeToView(created), ...l]);
    return created.id;
  }

  const running = timers.timers.filter(
    (t) => !(route.screen === "cuisine" && route.recipe === t.recipeId && (steps[t.recipeId] ?? 0) === t.step),
  );
  const openTimer = (id: string, step: number) => {
    setSteps((s) => ({ ...s, [id]: step }));
    if (!(route.screen === "cuisine" && route.recipe === id)) go({ tab: route.tab, recipe: id, screen: "cuisine" });
  };

  const showReading = route.screen !== "ajouter" && reading.state.status !== "idle";
  const floating = running.length > 0 || showReading;

  let screen: React.ReactNode;
  let nav = false;

  if (route.screen === "ajouter") {
    screen = (
      <AddPage
        state={reading.state}
        onStart={reading.start}
        onReset={reading.reset}
        onBack={back}
        onSave={async (draft: RecipeDraft, meta) => {
          const created = await createRecipe(draft, meta.rawNote, meta.ai ? "ai" : "manual");
          if (meta.imageUrl) await attachImageFromUrl(created.id, meta.imageUrl).catch(() => undefined);
          reading.reset();
          await refresh();
          toast("Recette enregistrée.");
          go({ recipe: created.id }, true);
        }}
      />
    );
  } else if (route.screen === "rappels") {
    screen = <RemindersPage push={push} onBack={back} />;
  } else if (route.screen === "occasions") {
    screen = (
      <OccasionsPage
        recipes={recipes}
        loading={loading}
        onBack={back}
        onOpen={(id) => go({ recipe: id })}
        onDelete={async (id) => void (await removeRecipe(id))}
        onOccasional={(id, next, quiet) => void moveRecipe(id, next, quiet)}
      />
    );
  } else if (route.screen === "idees") {
    const day = route.day ?? ymd(addDays(new Date(), 1));
    screen = (
      <IdeasPage
        key={day}
        day={day}
        recipes={recipes}
        loading={loading}
        onBack={back}
        onOpen={(id) => go({ tab: route.tab, recipe: id })}
      />
    );
  } else if (route.recipe) {
    if (!view) {
      screen = (
        <Page>
          {loading ? (
            <Loader2 className="mx-auto mt-24 size-8 animate-spin text-gris" aria-label="Chargement" />
          ) : (
            <div className="carte mt-10 flex flex-col gap-4 p-5">
              <p className="text-[17px] font-bold">Cette recette n&apos;existe plus.</p>
              <button type="button" onClick={() => go({}, true)} className="bouton">
                Voir les recettes
              </button>
            </div>
          )}
        </Page>
      );
    } else {
      const id = view.id!;
      const healthy = healthyById(id);
      const count = servings[id] ?? view.servings ?? 1;
      if (route.screen === "cuisine" && view.steps.length > 0) {
        screen = (
          <CookPage
            view={view}
            factor={view.servings ? count / view.servings : 1}
            step={steps[id] ?? 0}
            onStep={(n) => {
              setSteps((s) => ({ ...s, [id]: n }));
              window.scrollTo(0, 0);
            }}
            onClose={() => {
              if ((steps[id] ?? 0) >= view.steps.length - 1) setSteps((s) => ({ ...s, [id]: 0 }));
              back();
            }}
            timers={timers}
            raised={floating}
          />
        );
      } else if (route.screen === "modifier") {
        screen = (
          <EditPage
            key={id}
            view={view}
            imageVersion={images[id] ?? 0}
            onBack={back}
            onSave={async (draft) => {
              const updated = recipeToView(await updateRecipe(id, draft));
              patch(id, { ...updated, hasImage: view.hasImage });
              setServings((s) => ({ ...s, [id]: updated.servings ?? 1 }));
              toast("Recette enregistrée.");
              back();
            }}
            onImage={(hasImage) => {
              patch(id, { hasImage });
              setImages((v) => ({ ...v, [id]: Date.now() }));
            }}
            onDelete={async () => {
              if (await removeRecipe(id)) go({ tab: route.tab }, true);
            }}
          />
        );
      } else {
        screen = (
          <RecipePage
            key={id}
            view={view}
            servings={count}
            onServings={(n) => setServings((s) => ({ ...s, [id]: n }))}
            imageVersion={images[id] ?? 0}
            onKeep={
              healthy
                ? async () => {
                    try {
                      const kept = await keep(healthyDraft(healthy));
                      setServings((s) => ({ ...s, [kept]: count }));
                      toast("Recette gardée.");
                      go({ tab: route.tab, recipe: kept }, true);
                    } catch {
                      toast.error("La recette n'a pas pu être gardée.");
                    }
                  }
                : undefined
            }
            onBack={back}
            onCook={() => go({ tab: route.tab, recipe: id, screen: "cuisine" })}
            onEdit={() => go({ tab: route.tab, recipe: id, screen: "modifier" })}
            onToggleFavorite={() => {
              const next = !view.isFavorite;
              patch(id, { isFavorite: next });
              toggleFavorite(id, next).catch(() => {
                patch(id, { isFavorite: !next });
                toast.error("Le favori n'a pas pu être enregistré.");
              });
            }}
            onToggleOccasional={() => void moveRecipe(id, !view.isOccasional)}
            onPlan={async (date, slot) => {
              try {
                // La semaine a besoin d'une vraie fiche : une recette proposée est gardée au passage.
                const recipeId = healthy ? await keep(healthyDraft(healthy)) : id;
                await addPlan(date, { recipeId }, slot);
                toast(healthy ? "Gardée et ajoutée à la semaine." : "Ajouté à la semaine.");
                if (healthy) go({ tab: route.tab, recipe: recipeId }, true);
              } catch {
                toast.error("L'ajout à la semaine n'a pas marché.");
              }
            }}
          />
        );
      }
    }
  } else {
    nav = true;
    screen =
      route.tab === "semaine" ? (
        <WeekView
          recipes={recipes}
          week={week}
          onWeek={setWeek}
          onIdeas={(day) => go({ tab: "semaine", screen: "idees", day })}
          onReminders={() => go({ tab: "semaine", screen: "rappels" })}
          onOpen={(id) => go({ tab: "semaine", recipe: id })}
        />
      ) : (
        <RecipeList
          recipes={recipes}
          loading={loading}
          configured={configured}
          onOpen={(id) => go({ recipe: id })}
          onAdd={() => go({ screen: "ajouter" })}
          onDelete={async (id) => void (await removeRecipe(id))}
          onOccasional={(id, next) => void moveRecipe(id, next)}
          onOccasions={() => go({ screen: "occasions" })}
        />
      );
  }

  return (
    <>
      <div className={cn(nav && "pb-[58px]", floating && route.screen !== "cuisine" && "pb-32")}>{screen}</div>

      {floating && (
        <div
          className={cn(
            "fixed inset-x-0 z-20 mx-auto flex max-w-xl flex-col gap-2 px-4",
            nav
              ? "bottom-[calc(env(safe-area-inset-bottom)+68px)]"
              : "bottom-[calc(env(safe-area-inset-bottom)+92px)]",
          )}
        >
          {showReading && (
            <button
              type="button"
              onClick={() => go({ screen: "ajouter" })}
              className="flex min-h-[52px] items-center gap-3 rounded-[18px] bg-encre px-4 text-left font-bold text-white"
            >
              {reading.state.status === "busy" ? (
                <>
                  <Loader2 className="size-5 animate-spin" /> Je lis la recette
                </>
              ) : reading.state.status === "ready" ? (
                "La recette est lue, à enregistrer"
              ) : (
                "La recette n'a pas pu être lue"
              )}
            </button>
          )}
          {running.map((t) => {
            const done = t.rung || t.end <= timers.now;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  if (done) timers.stop(t.key);
                  openTimer(t.recipeId, t.step);
                }}
                className={cn(
                  "flex min-h-[52px] items-center gap-3 rounded-[18px] px-4 text-left font-bold text-white",
                  done ? "bg-piste" : "bg-encre",
                )}
              >
                <TimerIcon className="size-5 flex-none" />
                <span className="min-w-0 flex-1 truncate">
                  {findRecipe(recipes, t.recipeId)?.title ?? "Minuteur"}
                </span>
                <span className="text-[18px] font-extrabold tabular-nums">{done ? "Prêt !" : clock(t.end - timers.now)}</span>
              </button>
            );
          })}
        </div>
      )}

      {nav && (
        <nav
          aria-label="Navigation"
          className="fixed inset-x-0 bottom-0 z-10 border-t border-filet bg-white pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto grid max-w-xl grid-cols-2 px-2 pb-1.5 pt-1.5">
            {TABS.map(({ id, name, icon: Icon }) => {
              const on = route.tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => (on ? window.scrollTo({ top: 0, behavior: "smooth" }) : go({ tab: id }))}
                  className={cn(
                    "flex h-[50px] flex-col items-center justify-center gap-[3px] text-[12px]",
                    on ? "font-bold text-piste-texte" : "font-semibold text-gris",
                  )}
                >
                  <Icon className="size-6" />
                  {name}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
