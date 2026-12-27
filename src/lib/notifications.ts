import { getPool } from "@/lib/db";
import { createVapidKeys, sendPush, type PushTarget, type VapidKeys } from "@/lib/web-push";
import {
  cleanPrefs,
  dueReminders,
  isOn,
  localTime,
  messageFor,
  plusDays,
  type Message,
  type Prefs,
} from "@/features/reminders/reminders";

/** Abonnements, envois et horloge des rappels (serveur). */

const SUBJECT = "https://vie.klarte.re";

let keys: VapidKeys | undefined;
/** Créées une fois, puis gardées en base : les changer couperait tous les abonnements. */
export async function vapidKeys(): Promise<VapidKeys> {
  if (keys) return keys;
  const p = await getPool();
  await p.query("insert into app_meta (key, value) values ('vapid', $1) on conflict (key) do nothing", [
    JSON.stringify(createVapidKeys()),
  ]);
  const { rows } = await p.query<{ value: string }>("select value from app_meta where key = 'vapid'");
  keys = JSON.parse(rows[0]!.value) as VapidKeys;
  return keys;
}

interface Sub extends PushTarget {
  prefs: Prefs;
  created_at: Date;
}

export async function saveSubscription(t: PushTarget): Promise<Prefs> {
  const p = await getPool();
  const { rows } = await p.query<{ prefs: Prefs }>(
    `insert into push_subs (endpoint, p256dh, auth) values ($1, $2, $3)
     on conflict (endpoint) do update set p256dh = $2, auth = $3 returning prefs`,
    [t.endpoint, t.p256dh, t.auth],
  );
  return rows[0]!.prefs;
}

export async function savePrefs(endpoint: string, prefs: unknown): Promise<boolean> {
  const p = await getPool();
  const r = await p.query("update push_subs set prefs = $2 where endpoint = $1", [
    endpoint,
    JSON.stringify(cleanPrefs(prefs)),
  ]);
  return (r.rowCount ?? 0) > 0;
}

export async function removeSubscription(endpoint: string): Promise<void> {
  const p = await getPool();
  await p.query("delete from push_subs where endpoint = $1", [endpoint]);
}

async function deliver(sub: PushTarget, message: Message & { tag: string }, ttl: number): Promise<boolean> {
  const result = await sendPush(sub, message, await vapidKeys(), { ttl, subject: SUBJECT });
  if (result === "gone") await removeSubscription(sub.endpoint);
  return result !== "failed";
}

export async function sendTest(endpoint: string): Promise<boolean> {
  const p = await getPool();
  const { rows } = await p.query<Sub>("select * from push_subs where endpoint = $1", [endpoint]);
  if (!rows[0]) return false;
  return deliver(
    rows[0],
    { title: "Les rappels marchent", body: "Tu recevras les prochains ici.", url: "/recettes?ecran=rappels", tag: "essai" },
    600,
  );
}

/** Prévient tous les téléphones qui ont gardé ce type de notification. */
export async function notifyAll(event: "import", message: Message): Promise<void> {
  const p = await getPool();
  const { rows } = await p.query<Sub>("select * from push_subs");
  await Promise.all(
    rows.filter((s) => isOn(s.prefs, event)).map((s) => deliver(s, { ...message, tag: event }, 3600)),
  );
}

/* ── Minuteurs ─────────────────────────────────────────────────────────────── */

export async function saveTimer(endpoint: string, key: string, end: number, body: string, url: string) {
  const p = await getPool();
  const r = await p.query(
    `insert into push_timers (endpoint, key, ends_at, body, url)
       select $1, $2, $3, $4, $5 where exists (select 1 from push_subs where endpoint = $1)
     on conflict (endpoint, key) do update set ends_at = $3, body = $4, url = $5`,
    [endpoint, key, new Date(end), body, url],
  );
  // L'horloge passe toutes les 20 s : ceci fait tomber le minuteur à la seconde.
  if (r.rowCount) setTimeout(() => void flushTimers(), Math.max(0, end - Date.now()) + 300).unref();
}

export async function removeTimer(endpoint: string, key: string) {
  const p = await getPool();
  await p.query("delete from push_timers where endpoint = $1 and key = $2", [endpoint, key]);
}

async function flushTimers(): Promise<void> {
  try {
    const p = await getPool();
    // « returning » : un minuteur n'est pris qu'une fois, même par deux passages simultanés.
    const { rows } = await p.query<Sub & { key: string; body: string; url: string; ends_at: Date }>(
      `delete from push_timers t using push_subs s
        where s.endpoint = t.endpoint and t.ends_at <= now()
        returning s.*, t.key, t.body, t.url, t.ends_at`,
    );
    await Promise.all(
      rows
        .filter((t) => isOn(t.prefs, "minuteur") && Date.now() - t.ends_at.getTime() < 15 * 60_000)
        .map((t) => deliver(t, { title: "C'est prêt !", body: t.body, url: t.url, tag: `minuteur-${t.key}` }, 300)),
    );
  } catch (e) {
    console.error("[minuteurs]", e instanceof Error ? e.message : e);
  }
}

/* ── Horloge ───────────────────────────────────────────────────────────────── */

export async function sendDueReminders(now = Date.now()): Promise<number> {
  const p = await getPool();
  const { rows: subs } = await p.query<Sub>("select * from push_subs");
  const today = localTime(now).date;
  let sent = 0;
  for (const sub of subs) {
    for (const r of dueReminders(now, sub.prefs, sub.created_at.getTime())) {
      const key = `${sub.endpoint}|${r.id}|${today}`;
      const claim = await p.query("insert into push_sent (key) values ($1) on conflict do nothing", [key]);
      if (!claim.rowCount) continue;
      const date = plusDays(today, r.target);
      const { rows: meals } = await p.query<{ slot: string | null; title: string; recipeId: string | null }>(
        `select mp.slot, coalesce(r.title, mp.label) as title, mp.recipe_id as "recipeId"
           from meal_plan mp left join recipes r on r.id = mp.recipe_id
          where mp.plan_date = $1 order by mp.created_at`,
        [date],
      );
      const { rows: skips } = await p.query<{ slot: string }>("select slot from meal_skips where plan_date = $1", [date]);
      const message = messageFor(r, date, meals, skips.map((s) => s.slot));
      if (!message) continue;
      if (await deliver(sub, { ...message, tag: r.id }, 3 * 3600)) sent++;
      // Échec passager : on rend la main au prochain passage.
      else await p.query("delete from push_sent where key = $1", [key]);
    }
  }
  return sent;
}

export function startClock(): void {
  const g = globalThis as { klarteClock?: ReturnType<typeof setInterval> };
  if (g.klarteClock || !process.env.DATABASE_URL) return;
  let busy = false;
  let lastClean = "";
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      await flushTimers();
      await sendDueReminders();
      const day = localTime(Date.now()).date;
      if (day !== lastClean) {
        const p = await getPool();
        await p.query("delete from push_sent where at < now() - interval '30 days'");
        await p.query("delete from meal_skips where plan_date < now() - interval '30 days'");
        lastClean = day;
      }
    } catch (e) {
      console.error("[rappels]", e instanceof Error ? e.message : e);
    } finally {
      busy = false;
    }
  };
  g.klarteClock = setInterval(tick, 20_000);
  void tick();
}
