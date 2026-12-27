"use client";

import { useCallback, useEffect, useState } from "react";

import type { Prefs } from "@/features/reminders/reminders";

/**
 * Notifications de CE téléphone.
 * `install` : iPhone dans Safari, l'appli doit d'abord être sur l'écran d'accueil.
 */
export type PushState = "loading" | "unsupported" | "install" | "off" | "denied" | "on";

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});
const toBytes = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function detect(): PushState | null {
  if (typeof window === "undefined") return "loading";
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return ios && !window.matchMedia("(display-mode: standalone)").matches ? "install" : "unsupported";
}

export function usePush() {
  const [state, setState] = useState<PushState>("loading");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs>({});

  const register = useCallback(async (sub: PushSubscription) => {
    const res = await fetch("/api/push", json("POST", sub.toJSON()));
    if (!res.ok) throw new Error("Le serveur n'a pas pu enregistrer ce téléphone.");
    setPrefs(((await res.json()).prefs ?? {}) as Prefs);
    setEndpoint(sub.endpoint);
    setState("on");
  }, []);

  useEffect(() => {
    const known = detect();
    if (known) {
      setState(known);
      return;
    }
    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }
    // À chaque ouverture : l'adresse d'envoi peut avoir changé, on la renvoie.
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => (sub && Notification.permission === "granted" ? register(sub) : setState("off")))
      .catch(() => setState("off"));
  }, [register]);

  /** À appeler directement depuis un appui : iOS l'exige. */
  const enable = useCallback(async () => {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setState(permission === "denied" ? "denied" : "off");
      return;
    }
    const reg = await navigator.serviceWorker.ready;
    const res = await fetch("/api/push", { cache: "no-store" });
    if (!res.ok) throw new Error("Le serveur ne répond pas.");
    const applicationServerKey = toBytes((await res.json()).publicKey);
    await register(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey }));
  }, [register]);

  const disable = useCallback(async () => {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push", json("DELETE", { endpoint: sub.endpoint })).catch(() => undefined);
      await sub.unsubscribe();
    }
    setEndpoint(null);
    setState("off");
  }, []);

  const save = useCallback(
    async (next: Prefs) => {
      const before = prefs;
      setPrefs(next);
      const res = await fetch("/api/push", json("PATCH", { endpoint, prefs: next })).catch(() => null);
      if (!res?.ok) {
        setPrefs(before);
        throw new Error("Le réglage n'a pas pu être enregistré.");
      }
    },
    [endpoint, prefs],
  );

  const test = useCallback(async () => {
    const res = await fetch("/api/push/test", json("POST", { endpoint })).catch(() => null);
    if (!res?.ok) throw new Error("L'essai n'est pas parti.");
  }, [endpoint]);

  return { state, endpoint, prefs, enable, disable, save, test };
}
export type Push = ReturnType<typeof usePush>;

/** Double d'un minuteur côté serveur, pour sonner même téléphone verrouillé. */
export function pushTimer(endpoint: string, t: { key: string; end: number; body: string; url: string }) {
  void fetch("/api/push/timer", json("POST", { endpoint, ...t })).catch(() => undefined);
}
export function cancelPushTimer(endpoint: string, key: string) {
  void fetch("/api/push/timer", { ...json("DELETE", { endpoint, key }), keepalive: true }).catch(() => undefined);
}
