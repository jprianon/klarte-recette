"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Minuteurs de cuisine. On garde l'heure de FIN : ils restent justes si on
 * change d'écran, si le téléphone se met en veille ou si l'appli est rechargée.
 * Le son ne sort que si l'appli est ouverte (limite des applis web sur iPhone).
 */
export interface Timer {
  key: string;
  recipeId: string;
  step: number;
  end: number;
  rung: boolean;
}

const STORE = "klarte:minuteurs";
let audio: AudioContext | null = null;

function beep() {
  if (!audio) return;
  for (let i = 0; i < 4; i++) {
    const t = audio.currentTime + i * 0.45;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  }
  navigator.vibrate?.([250, 120, 250, 120, 250]);
}

/** `onRing` : le minuteur vient de sonner ici, inutile que le serveur s'en charge. */
export function useTimers(onRing?: (key: string) => void) {
  const ring = useRef(onRing);
  ring.current = onRing;
  const [timers, setTimers] = useState<Timer[]>([]);
  const [now, setNow] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    setNow(Date.now());
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]") as Timer[];
      setTimers(saved.filter((t) => t.end > Date.now() - 10 * 60_000));
    } catch {
      /* stockage indisponible */
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORE, JSON.stringify(timers));
    } catch {
      /* stockage indisponible */
    }
  }, [timers]);

  const active = timers.some((t) => !t.rung);
  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      setTimers((list) => {
        const over = list.filter((t) => !t.rung && t.end <= n);
        if (over.length === 0) return list;
        beep();
        // Écran allumé : on l'entend déjà. Sinon, la notification part du serveur.
        if (document.visibilityState === "visible") over.forEach((t) => ring.current?.(t.key));
        return list.map((t) => (t.end <= n ? { ...t, rung: true } : t));
      });
    };
    tick();
    const h = setInterval(tick, 500);
    return () => clearInterval(h);
  }, [active]);

  const start = useCallback((t: Omit<Timer, "end" | "rung">, seconds: number) => {
    // Le son doit être débloqué pendant l'appui, sinon iOS le refuse.
    try {
      audio ??= new AudioContext();
      void audio.resume();
    } catch {
      /* pas de son */
    }
    setNow(Date.now());
    setTimers((list) => [
      ...list.filter((x) => x.key !== t.key),
      { ...t, end: Date.now() + seconds * 1000, rung: false },
    ]);
  }, []);

  const stop = useCallback((key: string) => setTimers((l) => l.filter((t) => t.key !== key)), []);

  return { timers, now, start, stop };
}

export type Timers = ReturnType<typeof useTimers>;

export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
