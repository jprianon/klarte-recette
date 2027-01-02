import type { RecipeIngredient } from "@/types";

/**
 * Quantités : lecture d'une ligne d'ingrédient, mise à l'échelle selon le nombre
 * de personnes, fusion et rangement par rayon pour les courses.
 * Fonctions pures, partagées par le navigateur et le serveur (tests/quantities.test.ts).
 */

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’]/g, "'")
    .trim();

const FRACTIONS: Record<string, number> = { "½": 0.5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 0.25, "¾": 0.75 };

/** « 1/2 », « 1 1/2 », « 0,5 », « 1½ » → nombre. null si ce n'est pas un nombre seul. */
export function toNumber(qty: string | null | undefined): number | null {
  if (!qty) return null;
  let s = qty.trim().replace(",", ".");
  let extra = 0;
  const f = s.match(/[½⅓⅔¼¾]/);
  if (f) {
    extra = FRACTIONS[f[0]]!;
    s = s.replace(f[0], "").trim();
    if (!s) return extra;
  }
  let m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (m && Number(m[3])) return Number(m[1]) + Number(m[2]) / Number(m[3]) + extra;
  m = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (m && Number(m[2])) return Number(m[1]) / Number(m[2]) + extra;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) + extra : null;
}

/** Nombre → texte court à la française : 0.5 → « ½ », 1.5 → « 1½ », 266.7 → « 267 ». */
export function formatNumber(n: number): string {
  if (n >= 20) return String(Math.round(n));
  const whole = Math.floor(n + 1e-6);
  const rest = n - whole;
  for (const [sign, v] of Object.entries(FRACTIONS)) {
    if (Math.abs(rest - v) < 0.02) return `${whole || ""}${sign}`;
  }
  return String(Math.round(n * 10) / 10 || Math.round(n * 100) / 100).replace(".", ",");
}

/** Multiplie une quantité. Un texte illisible (« 2 à 3 », « un peu ») reste tel quel. */
export function scaleQty(qty: string | null, factor: number): string | null {
  const n = toNumber(qty);
  if (n == null) return qty;
  return formatNumber(n * factor);
}

const UNITS =
  /^(g|gr|kg|mg|grammes?|kilos?|ml|cl|dl|l|litres?|cc|cs|tsp|tbsp|c\.?\s?(a|à)?\.?\s?(c|s)\.?|c\.?\s?(a|à)\.?\s?(cafe|soupe)|cuill(e|è)res?|pinc(e|é)es?|sachets?|gousses?|tranches?|boites?|boîtes?|pots?|verres?|tasses?|bols?|cm|bottes?|brins?|feuilles?|poign(e|é)es?|briques?|paquets?|filets?|noix|t(e|ê)tes?|branches?|cubes?|carr(e|é)s?|dosettes?|scoops?|doses?|bouquets?|louches?|gouttes?|zestes?|mottes?|barquettes?|bouteilles?|canettes?)$/i;
const QTY =
  String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?\s*[½⅓⅔¼¾]?|[½⅓⅔¼¾])`;
const SPOON =
  /^(c(?:uill(?:e|è)res?|\.)?\s*(?:à|a)\.?\s*(?:soupe|caf(?:é|e)|s\b\.?|c\b\.?))\s+(.+)$/i;

const stripDe = (s: string) => s.replace(/^(?:de\s+|d['’]\s*|du\s+|des\s+)/i, "").trim();

/** Ligne libre → { qty, unit, item }. L'unité n'est retenue que si elle est connue. */
export function parseIngredientLine(line: string): RecipeIngredient {
  const text = line.trim().replace(/^[-•*]\s*/, "");
  const m = text.match(new RegExp(`^(${QTY})\\s*(.+)$`));
  if (!m) return { qty: null, unit: null, item: text };
  const qty = m[1]!.trim();
  const rest = m[2]!.trim();
  const spoon = rest.match(SPOON);
  if (spoon) return { qty, unit: spoon[1]!, item: stripDe(spoon[2]!) };
  const w = rest.match(/^(\S+)\s+(.+)$/);
  if (w && UNITS.test(w[1]!)) return { qty, unit: w[1]!, item: stripDe(w[2]!) };
  return { qty, unit: null, item: rest };
}

/** Répare les anciennes fiches où un mot du nom avait fini dans l'unité (« 2 / blancs / de poulet »). */
export function tidyIngredient(ing: RecipeIngredient): RecipeIngredient {
  const unit = ing.unit?.trim() || null;
  if (!unit) return { ...ing, unit: null };
  if (UNITS.test(unit) || SPOON.test(`${unit} x`)) return { ...ing, unit, item: stripDe(ing.item) };
  return { qty: ing.qty, unit: null, item: `${unit} ${ing.item}`.trim() };
}

export function ingredientLine(ing: RecipeIngredient): string {
  return [ing.qty, ing.unit, ing.item].filter(Boolean).join(" ");
}

/** Unité abrégée pour l'affichage : « cuillères à soupe » → « c. à s. ». */
export function shortUnit(unit: string | null): string {
  if (!unit) return "";
  const n = norm(unit).replace(/[.\s]/g, "");
  if (/^(cuilleres?)?(cas|cs|tbsp|casoupe|asoupe)$/.test(n)) return "c. à s.";
  if (/^(cuilleres?)?(cac|cc|tsp|cacafe|acafe)$/.test(n)) return "c. à c.";
  return unit;
}

export function measure(ing: RecipeIngredient, factor = 1): string {
  const qty = scaleQty(ing.qty, factor);
  let unit = shortUnit(ing.unit);
  const n = toNumber(ing.qty);
  if (n != null && /^(gousse|tranche|sachet|boite|boîte|pot|feuille|brin|pincée|branche)s?$/i.test(unit)) {
    unit = unit.replace(/s$/, "") + (n * factor >= 2 ? "s" : "");
  }
  return [qty, unit].filter(Boolean).join(" ");
}

/** Nom accordé quand on passe sous deux : « 2 blancs de poulet » → « 1 blanc de poulet ». */
export function itemName(ing: RecipeIngredient, factor = 1): string {
  const n = toNumber(ing.qty);
  if (ing.unit || n == null || n < 2 || n * factor >= 2) return ing.item;
  return ing.item.replace(/^([\p{L}]{3,}[^sx\s])s(?=\s|$)/iu, (w, stem: string) =>
    /^(ananas|mai|maï|radi|anchoi|pui|jus|pastis|cassi)$/i.test(stem) || /^(ananas|maïs|mais|radis|anchois|cassis)$/i.test(w) ? w : stem,
  );
}

/* ── Courses ─────────────────────────────────────────────────────────────── */

const singular = (s: string) =>
  norm(s)
    .split(/\s+/)
    .map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w))
    .join(" ");

const UNIT_KEY: Record<string, [string, number]> = {
  g: ["g", 1], gr: ["g", 1], gramme: ["g", 1], kg: ["g", 1000], kilo: ["g", 1000],
  ml: ["ml", 1], cl: ["ml", 10], dl: ["ml", 100], l: ["ml", 1000], litre: ["ml", 1000],
};

function unitKey(unit: string | null): [string, number] {
  const short = singular(shortUnit(unit));
  return UNIT_KEY[short] ?? [short, 1];
}

function joinQty(total: number, unit: string, original: string | null): [string, string | null] {
  if (unit === "g") return total >= 1000 ? [formatKilo(total), "kg"] : [formatNumber(total), "g"];
  if (unit === "ml") return total >= 1000 ? [formatKilo(total), "l"] : [formatNumber(total), "ml"];
  return [formatNumber(total), original];
}
const formatKilo = (n: number) => String(Math.round(n / 10) / 100).replace(".", ",");

export interface ListLine {
  id: string;
  label: string;
}

/**
 * Ajoute des articles à une liste en additionnant ce qui est identique :
 * « 200 g riz » + « 300 g riz » → « 500 g riz ». Rien n'est additionné entre
 * unités différentes (« 1 oignon » et « 100 g oignon » restent deux lignes).
 */
export function mergeShopping(
  existing: ListLine[],
  added: string[],
): { update: ListLine[]; insert: string[] } {
  type Entry = { id: string | null; label: string; touched: boolean };
  const byKey = new Map<string, Entry>();
  const keyOf = (label: string) => {
    const ing = parseIngredientLine(label);
    const n = toNumber(ing.qty);
    const [u, mult] = unitKey(ing.unit);
    const measured = n != null;
    return { ing, u, value: measured ? n * mult : null, key: `${singular(ing.item)}|${measured ? u || "#" : ""}` };
  };
  for (const e of existing) {
    const { key } = keyOf(e.label);
    if (!byKey.has(key)) byKey.set(key, { id: e.id, label: e.label, touched: false });
  }
  for (const raw of added) {
    const label = raw.trim();
    if (!label) continue;
    const a = keyOf(label);
    const cur = byKey.get(a.key);
    if (!cur) {
      byKey.set(a.key, { id: null, label, touched: true });
      continue;
    }
    if (a.value == null) continue; // même article sans quantité : déjà noté
    const b = keyOf(cur.label);
    const [qty, unit] = joinQty((b.value ?? 0) + a.value, a.u, b.ing.unit);
    const item = a.ing.item.length > b.ing.item.length ? a.ing.item : b.ing.item;
    cur.label = [qty, unit, item].filter(Boolean).join(" ");
    cur.touched = true;
  }
  const all = [...byKey.values()].filter((e) => e.touched);
  return {
    update: all.filter((e) => e.id).map((e) => ({ id: e.id!, label: e.label })),
    insert: all.filter((e) => !e.id).map((e) => e.label),
  };
}

export const AISLES = [
  "Fruits et légumes",
  "Viande et poisson",
  "Frais",
  "Boulangerie",
  "Placard",
  "Surgelés",
  "Boissons",
  "Autres",
] as const;
export type Aisle = (typeof AISLES)[number];

/** L'ordre compte : « lait de coco » est au placard, « lait » au frais. */
const AISLE_RULES: [RegExp, Aisle][] = [
  [/surgel|glacon|\bglace\b/, "Surgelés"],
  [/lait (de )?(coco|amande|avoine|soja)|creme de coco|beurre de cacah|pate de curry|concentre|coulis|conserve|\bboites?\b|bouillon|sauce|pate a tartiner|puree d'amande|en poudre|moulu|ail semoule|noix de coco rapee/, "Placard"],
  [/poulet|boeuf|porc|dinde|veau|agneau|canard|jambon|lardon|bacon|saucisse|merguez|chorizo|steak|viande|escalope|saumon|thon|cabillaud|poisson|crevette|colin|truite|sardine|moule/, "Viande et poisson"],
  [/lait|creme|beurre|yaourt|skyr|fromage|mozza|parmesan|feta|ricotta|mascarpone|gruyere|emmental|comte|chevre|oeuf|tofu|pate (brisee|feuilletee|sablee)|levure (fraiche|de boulanger)/, "Frais"],
  [/\bpains?\b|baguette|brioche|tortilla|wrap|pita|bagel|\bbuns?\b/, "Boulangerie"],
  [/\beaux? (minerale|gazeuse|petillante)|\bjus\b|soda|\bvin\b|biere|sirop/, "Boissons"],
  [/farine|sucre|\bsel\b|poivre|huile|vinaigre|\briz\b|\bpates\b|spaghetti|penne|tagliatelle|lasagne|semoule|quinoa|boulgour|lentille|pois chiche|haricots? (rouge|blanc|noir)|flocon|avoine|chocolat|cacao|miel|levure|bicarbonate|maizena|fecule|epice|curry|cumin|curcuma|paprika|cannelle|vanille|moutarde|noix|noisette|amande|cacahuete|pistache|cajou|graine|chia|sesame|\blin\b|whey|proteine|cafe|\bthe\b|biscuit|chapelure|confiture|olive|mais|cereale|muesli/, "Placard"],
  [/oignon|\bail\b|echalote|tomate|carotte|pomme|poire|banane|citron|orange|avocat|salade|laitue|epinard|courgette|aubergine|poivron|champignon|brocoli|chou|concombre|poireau|celeri|navet|radis|betterave|patate|potiron|courge|haricot|petits? pois|gingembre|persil|coriandre|basilic|menthe|thym|laurier|ciboulette|aneth|herbe|fraise|framboise|myrtille|mangue|ananas|papaye|letchi|goyavier|fruit|legume|raisin|peche|abricot|kiwi|melon|combava|piment|bred|chouchou|fenouil|roquette|asperge|endive/, "Fruits et légumes"],
];

export function aisleOf(label: string): Aisle {
  const n = norm(label);
  return AISLE_RULES.find(([re]) => re.test(n))?.[1] ?? "Autres";
}

/** Ingrédients qu'on ne met jamais sur une liste de courses. */
export const neverBought = (item: string) =>
  /^(eau|eau (tiede|chaude|froide|bouillante|du robinet).*|glacons?)$/.test(norm(item));

/* ── Mode cuisine ────────────────────────────────────────────────────────── */

export interface StepDuration {
  seconds: number;
  label: string;
}

/** Durées d'une étape : « 1 h 30 », « 4 min », « 30 à 40 min » (la plus courte), « 45 s ». */
export function stepDurations(text: string): StepDuration[] {
  const out: StepDuration[] = [];
  const add = (seconds: number) => {
    if (seconds < 5 || out.some((d) => d.seconds === seconds)) return;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    out.push({
      seconds,
      label: h ? `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}` : m ? `${m} min${s ? ` ${s}` : ""}` : `${s} s`,
    });
  };
  const re =
    /(\d+(?:[.,]\d+)?)\s*(?:(?:à|a|-|–|ou)\s*\d+(?:[.,]\d+)?\s*)?(h(?:eures?)?|min(?:utes?)?|mn|s(?:ec(?:ondes?)?)?)(?![\p{L}])(?:\s*(\d{1,2})(?!\s*(?:°|g|ml|cl|kg))(?:\s*(?:min(?:utes?)?|mn))?)?/giu;
  for (const m of text.matchAll(re)) {
    const v = Number(m[1]!.replace(",", "."));
    const u = m[2]!.toLowerCase();
    if (u.startsWith("h")) add(Math.round(v * 3600 + Number(m[3] ?? 0) * 60));
    else if (u.startsWith("m")) add(Math.round(v * 60));
    else add(Math.round(v));
  }
  return out;
}

const VAGUE = new Set(
  "blanc blancs rouge rouges vert verte verts noir noire jaune frais fraiche fraiches bio gros grosse petit petite petits moulu moulue poudre maison grand entier entiere sans avec pour bien cuit cuits cuite tiede chaud froid douce doux extra vierge type environ morceaux pate jus filet sauce sel fin".split(" "),
);

/** Ingrédients cités dans chaque étape, à leur première mention seulement (pas de double dose). */
export function ingredientsByStep(steps: string[], ingredients: RecipeIngredient[]): number[][] {
  const used = new Set<number>();
  const words = ingredients.map((ing) => {
    const all = singular(ing.item.replace(/\(.*?\)/g, " ")).split(/[^a-z0-9]+/);
    const strong = all.filter((w) => w.length > 2 && !VAGUE.has(w) && !/^(des|les|une|aux)$/.test(w));
    return strong.length ? strong : all.filter((w) => w.length > 2);
  });
  return steps.map((step) => {
    const text = new Set(singular(step).split(/[^a-z0-9]+/).map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w)));
    const found: number[] = [];
    words.forEach((ws, i) => {
      if (!used.has(i) && ws.some((w) => text.has(w))) {
        used.add(i);
        found.push(i);
      }
    });
    return found;
  });
}

/** Plat au poulet : dans le nom ou les ingrédients, un bouillon ou des épices ne comptent pas. */
export function isChicken(name: string, items: string[]): boolean {
  return [name, ...items].some((t) => {
    const s = norm(t);
    return /\bpoulets?\b/.test(s) && !/bouillon|\bfonds? de|epices? (a|pour)/.test(s);
  });
}
