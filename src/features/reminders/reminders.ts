/**
 * Rappels de cuisine : quand, et quoi dire selon ce qui est déjà choisi.
 * Fonctions pures, testées dans tests/reminders.test.ts.
 */

export type Slot = "matin" | "midi" | "soir" | "encas";

export interface Reminder {
  id: string;
  name: string;
  hint: string;
  /** 0 = dimanche … 6 = samedi */
  day: number;
  time: string;
  /** Jour concerné, en jours après l'envoi. */
  target: number;
  slots: Slot[];
}

export const REMINDERS: Reminder[] = [
  { id: "mercredi-idees", name: "Idées pour mercredi", hint: "Lundi soir, pour avoir le temps de faire les courses", day: 1, time: "20:00", target: 2, slots: ["midi", "soir"] },
  { id: "petit-dej", name: "Petit-déj à préparer", hint: "Mardi soir, avec les repas de mercredi pas encore choisis", day: 2, time: "20:00", target: 1, slots: ["matin", "midi", "soir"] },
  { id: "vendredi-idees", name: "Repas de vendredi", hint: "Jeudi soir : le midi à préparer, le soir à choisir", day: 4, time: "20:00", target: 1, slots: ["midi", "soir"] },
  { id: "vendredi-soir", name: "À toi de cuisiner", hint: "Vendredi après-midi, avec le plat du soir", day: 5, time: "16:30", target: 0, slots: ["soir"] },
];

/** Notifications sans horaire, qu'on peut aussi couper. */
export const EVENTS = [
  { id: "minuteur", name: "Minuteur terminé", hint: "Même téléphone verrouillé" },
  { id: "import", name: "Recette partagée prête", hint: "Quand la lecture prend du temps" },
] as const;

/** Repas proposés quand on ouvre l'écran d'idées d'un jour. */
export const slotsFor = (weekday: number): Slot[] => (weekday === 5 ? ["midi", "soir"] : ["matin", "midi", "soir"]);
/** Les jours où il cuisine : mercredi et vendredi. */
export const COOKING_DAYS = [3, 5];

export type Prefs = Record<string, { on?: boolean; time?: string }>;

export const isOn = (prefs: Prefs, id: string) => prefs[id]?.on !== false;
export const timeOf = (prefs: Prefs, r: Reminder) => prefs[r.id]?.time ?? r.time;

export function cleanPrefs(input: unknown): Prefs {
  const known = new Set<string>([...REMINDERS.map((r) => r.id), ...EVENTS.map((e) => e.id)]);
  const out: Prefs = {};
  for (const [id, v] of Object.entries((input ?? {}) as Prefs)) {
    if (!known.has(id) || typeof v !== "object" || v === null) continue;
    out[id] = {
      ...(typeof v.on === "boolean" ? { on: v.on } : {}),
      ...(typeof v.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? { time: v.time } : {}),
    };
  }
  return out;
}

/* ── Heure de La Réunion (UTC+4, sans heure d'été), quel que soit le serveur ── */

const OFFSET = 4 * 3600_000;
export interface LocalTime {
  date: string;
  weekday: number;
  minutes: number;
}
export function localTime(ms: number): LocalTime {
  const d = new Date(ms + OFFSET);
  return { date: d.toISOString().slice(0, 10), weekday: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
export function plusDays(date: string, n: number): string {
  return new Date(Date.parse(date) + n * 86400_000).toISOString().slice(0, 10);
}
const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const instantOf = (date: string, time: string) => Date.parse(`${date}T${time}:00Z`) - OFFSET;

/** Un rappel manqué (serveur redémarré) part encore dans l'heure et demie. */
const WINDOW = 90;

export function dueReminders(now: number, prefs: Prefs, since: number): Reminder[] {
  const t = localTime(now);
  return REMINDERS.filter((r) => {
    if (r.day !== t.weekday || !isOn(prefs, r.id)) return false;
    const late = t.minutes - minutesOf(timeOf(prefs, r));
    // Pas de rappel rétroactif juste après l'activation.
    return late >= 0 && late < WINDOW && instantOf(t.date, timeOf(prefs, r)) >= since;
  });
}

/* ── Texte ─────────────────────────────────────────────────────────────────── */

export interface PlannedMeal {
  slot: string | null;
  title: string;
  recipeId: string | null;
}
export interface Message {
  title: string;
  body: string;
  url: string;
}

export function messageFor(r: Reminder, date: string, meals: PlannedMeal[], skips: string[]): Message | null {
  const of = (s: Slot) => meals.find((m) => m.slot === s);
  const open = (["midi", "soir"] as const).filter((s) => r.slots.includes(s) && !of(s) && !skips.includes(s));
  const ideas = `/recettes?ecran=idees&jour=${date}`;
  const toChoose = open.length === 2 ? "midi et soir à choisir" : open[0] === "midi" ? "le midi à choisir" : "le soir à choisir";
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  if (r.id === "mercredi-idees") {
    if (open.length === 0) return null;
    return { title: "Mercredi, tu cuisines", body: `${capital(toChoose)}. J'ai des idées pour toi.`, url: ideas };
  }

  if (r.id === "petit-dej") {
    const rest = open.length ? ` Pour mercredi, il reste ${toChoose}.` : "";
    if (skips.includes("matin")) {
      return open.length ? { title: "Demain, tu cuisines", body: `Il reste ${toChoose}.`, url: ideas } : null;
    }
    const m = of("matin");
    return {
      title: "Prépare ton petit-déj de demain",
      body: (m ? `${m.title}.` : "Choisis lequel, et il sera prêt en arrivant.") + rest,
      url: ideas,
    };
  }

  if (r.id === "vendredi-idees") {
    const midi = of("midi");
    const soir = of("soir");
    if (open.length === 0 && !midi && !soir) return null;
    const chosen = [midi && `${midi.title} à midi`, soir && `${soir.title} le soir`].filter(Boolean).join(", ");
    return open.length
      ? { title: "Demain, tu cuisines", body: `${chosen ? `${chosen}. Il reste ${toChoose}` : capital(toChoose)}.`, url: ideas }
      : { title: "Demain, tu cuisines", body: `${chosen}.${midi ? " Tu peux avancer le midi ce soir." : ""}`, url: ideas };
  }

  if (r.id === "vendredi-soir") {
    const m = of("soir");
    if (!m) {
      return skips.includes("soir")
        ? null
        : { title: "Ce soir, tu cuisines", body: "Rien n'est choisi. J'ai des idées rapides.", url: ideas };
    }
    return {
      title: `Ce soir : ${m.title}`,
      body: "Le plat est choisi, il n'y a plus qu'à cuisiner.",
      url: m.recipeId ? `/recettes?recipe=${m.recipeId}` : ideas,
    };
  }
  return null;
}
