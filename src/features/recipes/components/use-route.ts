"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";

export type Tab = "recettes" | "semaine" | "courses";
export type Screen = "cuisine" | "modifier" | "ajouter";

export interface Route {
  tab: Tab;
  recipe: string | null;
  screen: Screen | null;
}

const toUrl = (r: Route) => {
  const p = new URLSearchParams();
  if (r.tab !== "recettes") p.set("onglet", r.tab);
  if (r.recipe) p.set("recipe", r.recipe);
  if (r.screen) p.set("ecran", r.screen);
  const qs = p.toString();
  return `/recettes${qs ? `?${qs}` : ""}`;
};

/**
 * Navigation dans l'URL : le geste « retour » du téléphone marche, chaque écran
 * a son lien (/recettes?recipe=ID), et la position dans la liste est retrouvée.
 */
export function useRoute() {
  const params = useSearchParams();
  const route = useMemo<Route>(() => {
    const tab = params.get("onglet");
    const screen = params.get("ecran");
    return {
      tab: tab === "semaine" || tab === "courses" ? tab : "recettes",
      recipe: params.get("recipe"),
      screen: screen === "cuisine" || screen === "modifier" || screen === "ajouter" ? screen : null,
    };
  }, [params]);

  const key = toUrl(route);
  const current = useRef(key);
  const depth = useRef(0);
  const positions = useRef(new Map<string, number>());

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const onScroll = () => positions.current.set(current.current, window.scrollY);
    const onPop = () => {
      depth.current = Math.max(0, depth.current - 1);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useLayoutEffect(() => {
    current.current = key;
    window.scrollTo(0, positions.current.get(key) ?? 0);
  }, [key]);

  const go = useCallback((next: Partial<Route>, replace = false) => {
    const url = toUrl({ tab: "recettes", recipe: null, screen: null, ...next });
    if (next.recipe || next.screen) positions.current.delete(url);
    if (replace) window.history.replaceState(null, "", url);
    else {
      depth.current += 1;
      window.history.pushState(null, "", url);
    }
  }, []);

  /** Revient à l'écran d'avant ; ouvert par un lien direct, va à l'écran parent. */
  const back = useCallback(() => {
    if (depth.current > 0) window.history.back();
    else go({ tab: route.tab, recipe: route.screen ? route.recipe : null }, true);
  }, [go, route]);

  return { route, go, back };
}
