/**
 * Mon matériel de cuisine + lecture « visuelle » d'une recette.
 *
 * La carte visuelle n'affiche presque pas de texte : elle déduit des
 * ingrédients et des étapes (texte libre) les pictogrammes à montrer
 * (bol doseur, cuillères, Companion et sa lame, frigo, four…) et les
 * réglages utiles (vitesse, durée, température).
 *
 * Tout est déduit côté client, sans changer le schéma Supabase : une recette
 * existante s'affiche directement en carte.
 */
import type { RecipeIngredient } from "@/types";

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
/* Ingrédients                                                               */
/* ------------------------------------------------------------------------ */

/** Contenant dessiné pour un ingrédient. */
export type MeasureKind = "jug" | "teaspoon" | "tablespoon" | "egg" | "pinch" | "bowl";

/** Teinte du contenu (eau, farine, huile…). */
export type ContentTone =
  "water" | "flour" | "oil" | "seeds" | "yeast" | "salt" | "sugar" | "milk" | "other";

export interface VisualIngredient {
  order: number;
  kind: MeasureKind;
  tone: ContentTone;
  /** Mesure courte affichée en gros (« 330 ml », « ⅓ c.c. »). */
  measure: string;
  /** Nom court (un ou deux mots). */
  name: string;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function toneOf(item: string): ContentTone {
  const n = norm(item);
  if (/\beau\b/.test(n)) return "water";
  if (/lait|creme/.test(n)) return "milk";
  if (/farine|semoule|maizena|fecule|flocons|avoine/.test(n)) return "flour";
  if (/huile|beurre/.test(n)) return "oil";
  if (/graine|chia|lin\b|sesame|tournesol|courge/.test(n)) return "seeds";
  if (/levure|bicarbonate/.test(n)) return "yeast";
  if (/\bsel\b|poivre|epice|cumin|curcuma|paprika/.test(n)) return "salt";
  if (/sucre|miel|sirop/.test(n)) return "sugar";
  return "other";
}

// Testés sur l'unité normalisée (minuscules, sans accents).
const TEASPOON_RE = /^(c\.?\s*c\.?|cc|c\.?\s*a\.?\s*c(afe)?\.?|cuilleres?\s*a\s*cafe|tsp)$/;
const TABLESPOON_RE = /^(c\.?\s*s\.?|cs|c\.?\s*a\.?\s*s(oupe)?\.?|cuilleres?\s*a\s*soupe|tbsp)$/;
const VOLUME_RE = /^(ml|cl|dl|l|litres?|bol|verre|tasse)$/i;
const WEIGHT_RE = /^(g|kg|grammes?)$/i;

/** Réduit « graines (chia, lin, tournesol) » à « graines ». */
function shortName(item: string): string {
  const base = item
    .replace(/\(.*?\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  const words = base.split(/\s+/);
  // Garde « farine T80 », « huile d'olive », coupe le reste.
  return words
    .slice(0, words[1] && /^(t\d+|d'|de|du)/i.test(words[1]) ? 3 : 2)
    .join(" ")
    .replace(/\s+(de|du|d')$/i, "");
}

function prettyQty(qty: string | null): string {
  if (!qty) return "";
  const q = qty.trim().replace(/\s*\/\s*/g, "/");
  const fractions: Record<string, string> = {
    "1/2": "½",
    "1/3": "⅓",
    "2/3": "⅔",
    "1/4": "¼",
    "3/4": "¾",
  };
  return q
    .replace(
      /(\d+)?\s*(\d\/\d)/,
      (_m, whole: string | undefined, frac: string) => `${whole ?? ""}${fractions[frac] ?? frac}`,
    )
    .replace(/(\d)[.,]5\b/, "$1½");
}

export function toVisualIngredient(ing: RecipeIngredient, index: number): VisualIngredient {
  const unit = (ing.unit ?? "").trim();
  const nUnit = norm(unit);
  const qty = prettyQty(ing.qty);
  const tone = toneOf(ing.item);
  const n = norm(ing.item);

  let kind: MeasureKind;
  let unitLabel = unit;
  if (TEASPOON_RE.test(nUnit)) {
    kind = "teaspoon";
    unitLabel = "c.c.";
  } else if (TABLESPOON_RE.test(nUnit)) {
    kind = "tablespoon";
    unitLabel = "c.s.";
  } else if (/^pincees?$/.test(nUnit)) {
    kind = "pinch";
    unitLabel = "pincée";
  } else if (/oeuf|œuf/.test(n) || /^oeufs?$/.test(nUnit)) {
    kind = "egg";
    unitLabel = "";
  } else if (VOLUME_RE.test(unit)) {
    kind = "jug";
  } else if (WEIGHT_RE.test(unit) && (tone === "flour" || tone === "sugar")) {
    // Le bol doseur a des repères farine / sucre.
    kind = "jug";
  } else if (tone === "seeds" || tone === "yeast" || tone === "salt") {
    kind = "teaspoon";
  } else {
    kind = "bowl";
  }

  const measure = [qty, unitLabel].filter(Boolean).join(" ") || "—";
  return { order: index + 1, kind, tone, measure, name: shortName(ing.item) };
}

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
  const out: StepChip[] = [];
  const re =
    /(\d+(?:[.,]\d+)?)\s*(?:à\s*\d+\s*)?(h(?:eures?)?|min(?:utes?)?|mn|s(?:ec(?:ondes?)?)?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const v = m[1]!.replace(".", ",");
    const u = m[2]!.toLowerCase();
    const label = u.startsWith("h") ? `${v} h` : u.startsWith("m") ? `${v}′` : `${v}″`;
    if (!out.some((c) => c.label === label)) out.push({ label, tone: "neutral" });
  }
  return out;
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
      label: `P. ${prog[1]![0]!.toUpperCase()}${prog[1]!.slice(1).toLowerCase()}`,
      tone: "accent",
    });
  const speed = n.match(/vitesse\s*(\d+)/);
  if (speed) chips.push({ label: `V${speed[1]}`, tone: "accent" });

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
        const { c } = ovenTemp(v, alreadyFan);
        temps.push({ label: `${c}°`, tone: c >= 210 ? "hot" : "warm" });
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
