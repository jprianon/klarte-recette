/**
 * Mon matériel de cuisine + lecture « visuelle » d'une recette.
 *
 * Déduit du texte d'une étape les pictogrammes à montrer (Companion et sa
 * lame, frigo, four…) et les réglages utiles (vitesse, durée, température).
 *
 * Tout est déduit côté client, sans changer la base : une recette
 * existante s'affiche directement.
 */
import { norm, stepDurations } from "./quantities";

/* ------------------------------------------------------------------------ */
/* Profil matériel                                                           */
/* ------------------------------------------------------------------------ */

export const KITCHEN = {
  /** Le petit four : chaleur tournante uniquement, 220 °C max. */
  oven: {
    fan: true,
    maxC: 220,
    /** Écart appliqué quand la recette donne une température en chaleur classique. */
    fanOffsetC: 20,
  },
} as const;

/** Accessoires du Moulinex Companion reconnus dans les étapes. */
export type CompanionTool = "petrin" | "ultrablade" | "melangeur" | "batteur" | "vapeur";

export const COMPANION_TOOL_LABEL: Record<CompanionTool, string> = {
  petrin: "pétrin",
  ultrablade: "ultrablade",
  melangeur: "mélangeur",
  batteur: "batteur",
  vapeur: "vapeur",
};

/* ------------------------------------------------------------------------ */
/* Étapes                                                                    */
/* ------------------------------------------------------------------------ */

export type StepTool = "companion" | "fridge" | "oven" | "mould" | "pan" | "pot" | "hands" | "rest";

export const STEP_TOOL_LABEL: Record<StepTool, string> = {
  companion: "Moulinex Companion",
  fridge: "Frigo",
  oven: "Four chaleur tournante",
  mould: "Moule",
  pan: "Poêle",
  pot: "Casserole",
  hands: "À la main",
  rest: "Repos",
};

export type ChipTone = "neutral" | "hot" | "warm" | "cold" | "accent";

export interface StepChip {
  label: string;
  tone: ChipTone;
}

export interface VisualStep {
  index: number;
  /** « Jour 1 : … » → 1. */
  day: number | null;
  tools: StepTool[];
  companionTool: CompanionTool | null;
  chips: StepChip[];
  /** Texte d'origine, sans le préfixe « Jour N ». */
  text: string;
}

const DAY_RE = /^\s*(?:jour|j)\s*(\d+)\s*[:\-–—.·)]?\s*/i;

function durationChips(t: string): StepChip[] {
  return stepDurations(t).map((d) => ({ label: d.label, tone: "neutral" as const }));
}

/** Convertit une température de recette pour mon four (chaleur tournante, 220 °C max). */
export function ovenTemp(
  recipeC: number,
  alreadyFan: boolean,
): { c: number; converted: boolean; capped: boolean } {
  let c = alreadyFan || !KITCHEN.oven.fan ? recipeC : recipeC - KITCHEN.oven.fanOffsetC;
  const converted = c !== recipeC;
  const capped = c > KITCHEN.oven.maxC;
  if (capped) c = KITCHEN.oven.maxC;
  return { c, converted, capped };
}

export function toVisualStep(raw: string, index: number): VisualStep {
  const dayMatch = raw.match(DAY_RE);
  const day = dayMatch ? Number(dayMatch[1]) : null;
  const text = dayMatch ? raw.slice(dayMatch[0].length) : raw;
  const n = norm(text);

  const tools: StepTool[] = [];
  let companionTool: CompanionTool | null = null;

  const isCompanion =
    /companion|robot|cuve|programme\s+(pate|soupe|mijot|vapeur|dessert)|vitesse\s*\d/.test(n);
  if (/petrin|petri/.test(n)) companionTool = "petrin";
  else if (/ultrablade|hach|mix(er|ez)/.test(n)) companionTool = "ultrablade";
  else if (/batteur|fouet|blancs en neige|monter (les|la) (blancs|creme)/.test(n))
    companionTool = "batteur";
  else if (/melangeur/.test(n)) companionTool = "melangeur";
  else if (/panier vapeur|cuisson vapeur/.test(n)) companionTool = "vapeur";
  if (isCompanion || companionTool) tools.push("companion");

  const isOven = /\bfour\b|enfourn|prechauff|gratin/.test(n);
  if (/faconn|degaz|boudin|petrir a la main|petrissez a la main/.test(n)) tools.push("hands");
  if (/moule|plaque/.test(n)) tools.push("mould");
  if (/frigo|refrigerateur|au frais/.test(n)) tools.push("fridge");
  if (isOven) tools.push("oven");
  if (/poele|sauteuse|wok/.test(n)) tools.push("pan");
  if (/casserole|faire bouillir|eau bouillante/.test(n)) tools.push("pot");
  if (/refroidir|reposer|repos\b/.test(n) && !tools.includes("fridge")) tools.push("rest");

  const chips: StepChip[] = [];

  // Réglages Companion.
  const prog = text.match(/programme\s+([\p{L}]+)/iu);
  if (prog)
    chips.push({
      label: `programme ${prog[1]![0]!.toUpperCase()}${prog[1]!.slice(1).toLowerCase()}`,
      tone: "accent",
    });
  const speed = n.match(/vitesse\s*(\d+)/);
  if (speed) chips.push({ label: `vitesse ${speed[1]}`, tone: "accent" });

  // Température + durée, couplées quand elles vont ensemble (« 10 min à 240 °C »).
  // La température du four est convertie pour mon four (chaleur tournante, 220 °C max).
  const alreadyFan = /chaleur tournante|ventile/.test(n);
  const segments = text.split(/\bpuis\b|;|,(?!\d)|\.(?!\d)|\bensuite\b/i);
  for (const seg of segments) {
    const temps: StepChip[] = [];
    const tempRe = /(\d{2,3})\s*°\s*c?/gi;
    let tm: RegExpExecArray | null;
    while ((tm = tempRe.exec(seg))) {
      const v = Number(tm[1]);
      if (isOven && v >= 100) {
        const { c, converted } = ovenTemp(v, alreadyFan);
        temps.push({ label: converted || c !== v ? `ton four : ${c} °C` : `${c} °C`, tone: c >= 210 ? "hot" : "warm" });
      } else {
        temps.push({ label: `${v} °C`, tone: v < 10 ? "cold" : "warm" });
      }
    }
    const durs = durationChips(seg);
    if (temps.length === 1 && durs.length === 1) {
      chips.push({ label: `${temps[0]!.label} · ${durs[0]!.label}`, tone: temps[0]!.tone });
    } else {
      chips.push(...temps, ...durs);
    }
  }
  if (/sans chauffe/.test(n)) chips.push({ label: "0 °C", tone: "cold" });

  return {
    index: index + 1,
    day,
    tools: [...new Set(tools)],
    companionTool,
    chips,
    text: text.trim(),
  };
}

/** Une étape sans pictogramme ni réglage n'a rien à montrer : on garde son texte visible. */
export function stepIsVisual(s: VisualStep): boolean {
  return s.tools.length > 0 || s.chips.length > 0;
}

/** Macros par portion (la base stocke la recette entière). */
export function perServing(value: number | null, servings: number | null): number | null {
  if (value == null) return null;
  if (!servings || servings <= 0) return value;
  return Math.round(value / servings);
}
