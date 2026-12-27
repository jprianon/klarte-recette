"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { AISLES, aisleOf, measure, parseIngredientLine } from "@/features/recipes/quantities";
import {
  addShopping,
  clearShopping,
  fetchShopping,
  setShoppingChecked,
  type ShoppingItem,
} from "@/features/recipes/service";
import { Page, Sheet } from "./common";

/** Coches faites sans réseau (au magasin) : gardées puis renvoyées au retour du réseau. */
const QUEUE = "klarte:courses-a-envoyer";
type Queue = Record<string, boolean>;
const readQueue = (): Queue => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) ?? "{}") as Queue;
  } catch {
    return {};
  }
};
const writeQueue = (q: Queue) => {
  try {
    localStorage.setItem(QUEUE, JSON.stringify(q));
  } catch {
    /* stockage indisponible */
  }
};

async function flushQueue(): Promise<void> {
  for (const [id, checked] of Object.entries(readQueue())) {
    await setShoppingChecked(id, checked);
    const q = readQueue();
    if (q[id] === checked) {
      delete q[id];
      writeQueue(q);
    }
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ShoppingPage() {
  const [items, setItems] = useState<ShoppingItem[] | null>(null);
  const [text, setText] = useState("");
  const [asking, setAsking] = useState(false);
  const loads = useRef(0);

  const load = useCallback(async () => {
    const n = ++loads.current;
    try {
      await flushQueue().catch(() => undefined);
      const { items } = await fetchShopping();
      if (n !== loads.current) return;
      const q = readQueue();
      setItems(items.map((i) => (i.id in q ? { ...i, checked: q[i.id]! } : i)));
    } catch {
      setItems((l) => l ?? []);
      toast.error("La liste n'a pas pu être chargée.");
    }
  }, []);

  useEffect(() => {
    void load();
    const onVisible = () => document.visibilityState === "visible" && void load();
    const onOnline = () => void load();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [load]);

  const aisles = useMemo(() => {
    const m = new Map<string, ShoppingItem[]>();
    for (const i of items ?? []) {
      const a = aisleOf(i.label);
      m.set(a, [...(m.get(a) ?? []), i]);
    }
    return AISLES.filter((a) => m.has(a)).map((a) => ({
      name: a,
      items: m.get(a)!.sort((x, y) => Number(x.checked) - Number(y.checked)),
    }));
  }, [items]);

  function toggle(it: ShoppingItem) {
    const checked = !it.checked;
    setItems((l) => (l ?? []).map((x) => (x.id === it.id ? { ...x, checked } : x)));
    writeQueue({ ...readQueue(), [it.id]: checked });
    void flushQueue().catch(() => undefined);
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const labels = text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (labels.length === 0) return;
    setText("");
    try {
      await addShopping(labels);
      await load();
    } catch {
      setText(text);
      toast.error("L'article n'a pas pu être ajouté.");
    }
  }

  async function clear(onlyChecked: boolean) {
    setAsking(false);
    try {
      await flushQueue();
      await clearShopping(onlyChecked);
      if (!onlyChecked) writeQueue({});
      await load();
    } catch {
      toast.error("La liste n'a pas pu être vidée. Vérifie ta connexion.");
    }
  }

  const left = (items ?? []).filter((i) => !i.checked).length;
  const done = (items ?? []).length - left;

  return (
    <Page>
      <div className="px-1">
        <h1 className="titre">Courses</h1>
        {items && items.length > 0 && (
          <p className="text-[15px] leading-5 text-gris">
            {left === 0 ? "Tout est dans le panier" : `${left} ${left > 1 ? "articles" : "article"} à prendre`}
          </p>
        )}
      </div>

      <form onSubmit={add} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          enterKeyHint="done"
          aria-label="Ajouter un article"
          placeholder="Ajouter un article"
          className="h-12 min-w-0 flex-1 rounded-2xl bg-white px-4 outline-none placeholder:text-gris focus-visible:ring-2 focus-visible:ring-encre"
        />
        <button type="submit" aria-label="Ajouter" className="carre">
          <Plus className="size-6" strokeWidth={2.5} />
        </button>
      </form>

      {items === null ? (
        <div className="h-60 animate-pulse rounded-[22px] bg-white" aria-label="Chargement" />
      ) : items.length === 0 ? (
        <p className="px-1 py-4 text-gris">
          La liste est vide. Tu peux aussi la remplir depuis une recette ou depuis la semaine.
        </p>
      ) : (
        <>
          {aisles.map((a) => (
            <section key={a.name} className="flex flex-col gap-2">
              <h2 className="sous-titre px-1 pt-2">{a.name}</h2>
              <ul className="carte px-4 py-1">
                {a.items.map((it) => {
                  const ing = parseIngredientLine(it.label);
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        aria-pressed={it.checked}
                        onClick={() => toggle(it)}
                        className="flex min-h-[54px] w-full items-center gap-3.5 py-1.5 text-left"
                      >
                        <span
                          className={cn(
                            "grid size-[26px] flex-none place-items-center rounded-[9px] border-2",
                            it.checked ? "border-encre bg-encre text-white" : "border-[#8A9099]",
                          )}
                        >
                          {it.checked && <Check className="size-4" strokeWidth={4} />}
                        </span>
                        <span
                          className={cn(
                            "min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]",
                            it.checked && "text-gris line-through",
                          )}
                        >
                          {capital(ing.item)}
                        </span>
                        <span className="flex-none text-[15px] text-gris">{measure(ing)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <div className="flex flex-col gap-2.5 pt-2">
            {done > 0 && (
              <button type="button" onClick={() => clear(true)} className="bouton-clair">
                Retirer {done > 1 ? `les ${done} articles cochés` : "l'article coché"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="min-h-11 self-center px-4 text-[15px] font-bold text-gris"
            >
              Vider la liste
            </button>
          </div>
        </>
      )}

      {asking && (
        <Sheet title="Vider toute la liste ?" onClose={() => setAsking(false)}>
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={() => clear(false)} className="bouton">
              Vider la liste
            </button>
            <button type="button" onClick={() => setAsking(false)} className="bouton-clair">
              Garder
            </button>
          </div>
        </Sheet>
      )}
    </Page>
  );
}
