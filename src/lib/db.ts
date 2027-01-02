import { Pool } from "pg";

import type { Recipe, RecipeDraft } from "@/types";
import { mergeShopping } from "@/features/recipes/quantities";

/**
 * Accès base de données — Postgres auto-hébergé sur le VPS (conteneur `db`).
 * Uniquement côté serveur (routes /api/recipes). La table est créée et migrée à
 * la volée au premier accès : aucune migration manuelle à lancer.
 */

let pool: Pool | undefined;
let schemaReady: Promise<void> | undefined;

/** La base est-elle configurée ? (variable serveur, jamais exposée au client) */
export function hasDb(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function openPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

/** Garantit l'existence de la table + des colonnes (idempotent). */
async function ready(): Promise<Pool> {
  const p = openPool();
  if (!schemaReady) {
    schemaReady = p
      .query(
        `create table if not exists recipes (
           id            uuid primary key default gen_random_uuid(),
           title         text not null,
           category_name text,
           servings      int,
           time_minutes  int,
           difficulty    text check (difficulty in ('facile','moyen','difficile')),
           ingredients   jsonb not null default '[]'::jsonb,
           steps         jsonb not null default '[]'::jsonb,
           tags          jsonb not null default '[]'::jsonb,
           rating        int not null default 0,
           is_favorite   boolean not null default false,
           raw_note      text,
           source        text not null default 'ai' check (source in ('ai','manual')),
           image_url     text,
           created_at    timestamptz not null default now(),
           updated_at    timestamptz not null default now()
         );
         create index if not exists recipes_created_at_idx on recipes (created_at desc);
         alter table recipes add column if not exists prep_minutes int;
         alter table recipes add column if not exists rest_minutes int;
         alter table recipes add column if not exists cook_minutes int;
         alter table recipes add column if not exists kcal int;
         alter table recipes add column if not exists carbs_g int;
         alter table recipes add column if not exists protein_g int;
         alter table recipes add column if not exists fat_g int;
         alter table recipes add column if not exists is_occasional boolean not null default false;
         create table if not exists recipe_images (
           recipe_id    uuid primary key references recipes(id) on delete cascade,
           content_type text not null,
           data         bytea not null,
           updated_at   timestamptz not null default now()
         );
         create table if not exists folders (
           id         uuid primary key default gen_random_uuid(),
           name       text not null,
           created_at timestamptz not null default now()
         );
         create table if not exists folder_recipes (
           folder_id uuid references folders(id) on delete cascade,
           recipe_id uuid references recipes(id) on delete cascade,
           primary key (folder_id, recipe_id)
         );
         create table if not exists shopping_items (
           id         uuid primary key default gen_random_uuid(),
           label      text not null,
           checked    boolean not null default false,
           created_at timestamptz not null default now()
         );
         create table if not exists meal_plan (
           id         uuid primary key default gen_random_uuid(),
           plan_date  date not null,
           recipe_id  uuid references recipes(id) on delete cascade,
           created_at timestamptz not null default now()
         );
         create index if not exists meal_plan_date_idx on meal_plan (plan_date);
         alter table meal_plan add column if not exists slot text;
         alter table meal_plan add column if not exists label text;
         create table if not exists meal_skips (
           plan_date date not null,
           slot      text not null,
           primary key (plan_date, slot)
         );
         create table if not exists app_meta (key text primary key, value text not null);
         create table if not exists push_subs (
           endpoint   text primary key,
           p256dh     text not null,
           auth       text not null,
           prefs      jsonb not null default '{}'::jsonb,
           created_at timestamptz not null default now()
         );
         create table if not exists push_sent (key text primary key, at timestamptz not null default now());
         create table if not exists push_timers (
           endpoint text not null references push_subs(endpoint) on delete cascade,
           key      text not null,
           ends_at  timestamptz not null,
           body     text not null,
           url      text not null,
           primary key (endpoint, key)
         );`,
      )
      .then(() => undefined)
      .catch((e) => {
        schemaReady = undefined; // retente au prochain appel si l'init a échoué
        throw e;
      });
  }
  await schemaReady;
  return p;
}

/** Base prête à l'emploi, pour les modules serveur qui ont leurs propres requêtes. */
export { ready as getPool };

/** Ligne recette + indicateur de présence d'une photo (sans charger l'image). */
export type RecipeRow = Recipe & { has_image: boolean };

export async function dbListRecipes(): Promise<RecipeRow[]> {
  const p = await ready();
  const { rows } = await p.query<RecipeRow>(
    `select r.*, (ri.recipe_id is not null) as has_image
       from recipes r
       left join recipe_images ri on ri.recipe_id = r.id
      order by r.created_at desc`,
  );
  return rows;
}

export async function dbGetImage(id: string): Promise<{ contentType: string; data: Buffer } | null> {
  const p = await ready();
  const { rows } = await p.query<{ content_type: string; data: Buffer }>(
    "select content_type, data from recipe_images where recipe_id = $1",
    [id],
  );
  const row = rows[0];
  return row ? { contentType: row.content_type, data: row.data } : null;
}

export async function dbSetImage(id: string, contentType: string, data: Buffer): Promise<void> {
  const p = await ready();
  await p.query(
    `insert into recipe_images (recipe_id, content_type, data, updated_at)
       values ($1, $2, $3, now())
     on conflict (recipe_id) do update set content_type = $2, data = $3, updated_at = now()`,
    [id, contentType, data],
  );
}

export async function dbDeleteImage(id: string): Promise<void> {
  const p = await ready();
  await p.query("delete from recipe_images where recipe_id = $1", [id]);
}

/* ── Liste de courses ────────────────────────────────────────────────────── */

export interface ShoppingItem {
  id: string;
  label: string;
  checked: boolean;
}

export async function dbListShopping(): Promise<ShoppingItem[]> {
  const p = await ready();
  const { rows } = await p.query<ShoppingItem>(
    "select id, label, checked from shopping_items order by checked asc, created_at asc",
  );
  return rows;
}

export async function dbAddShopping(labels: string[]): Promise<void> {
  const clean = labels.map((l) => l.trim().slice(0, 200)).filter(Boolean).slice(0, 300);
  if (clean.length === 0) return;
  const p = await ready();
  const client = await p.connect();
  try {
    await client.query("begin");
    // Deux ajouts simultanés (deux téléphones) passent l'un après l'autre.
    await client.query("lock table shopping_items in share row exclusive mode");
    const { rows } = await client.query<{ id: string; label: string }>(
      "select id, label from shopping_items where checked = false order by created_at",
    );
    const { update, insert } = mergeShopping(rows, clean);
    for (const u of update) {
      await client.query("update shopping_items set label = $2 where id = $1", [u.id, u.label]);
    }
    if (insert.length > 0) {
      const values = insert.map((_, i) => `($${i + 1})`).join(", ");
      await client.query(`insert into shopping_items (label) values ${values}`, insert);
    }
    await client.query("commit");
  } catch (e) {
    await client.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }
}

export async function dbSetShoppingChecked(id: string, checked: boolean): Promise<void> {
  const p = await ready();
  await p.query("update shopping_items set checked = $2 where id = $1", [id, checked]);
}

export async function dbDeleteShopping(id: string): Promise<void> {
  const p = await ready();
  await p.query("delete from shopping_items where id = $1", [id]);
}

export async function dbClearShopping(onlyChecked: boolean): Promise<void> {
  const p = await ready();
  await p.query(
    onlyChecked ? "delete from shopping_items where checked = true" : "delete from shopping_items",
  );
}

/* ── Planning des repas ──────────────────────────────────────────────────── */

export interface PlanMealRow {
  id: string;
  plan_date: string;
  recipe_id: string | null;
  title: string;
  has_image: boolean;
  slot: string | null;
}

export async function dbListPlan(from: string, to: string): Promise<PlanMealRow[]> {
  const p = await ready();
  const { rows } = await p.query<PlanMealRow>(
    `select mp.id, mp.plan_date::text as plan_date, mp.recipe_id, mp.slot, coalesce(r.title, mp.label) as title,
            (ri.recipe_id is not null) as has_image
       from meal_plan mp
       left join recipes r on r.id = mp.recipe_id
       left join recipe_images ri on ri.recipe_id = mp.recipe_id
      where mp.plan_date >= $1 and mp.plan_date <= $2
      order by mp.plan_date asc, mp.created_at asc`,
    [from, to],
  );
  return rows;
}

/** Un repas = une recette, ou un plat simplement écrit (`label`). */
export async function dbAddPlan(
  date: string,
  meal: { recipeId: string } | { label: string },
  slot: string | null,
): Promise<void> {
  const p = await ready();
  await p.query("insert into meal_plan (plan_date, recipe_id, label, slot) values ($1, $2, $3, $4)", [
    date,
    "recipeId" in meal ? meal.recipeId : null,
    "label" in meal ? meal.label : null,
    slot,
  ]);
  if (slot) await dbSetSkip(date, slot, false);
}

export async function dbSetSkip(date: string, slot: string, skip: boolean): Promise<void> {
  const p = await ready();
  await p.query(
    skip
      ? "insert into meal_skips (plan_date, slot) values ($1, $2) on conflict do nothing"
      : "delete from meal_skips where plan_date = $1 and slot = $2",
    [date, slot],
  );
}

export async function dbListSkips(from: string, to: string): Promise<{ date: string; slot: string }[]> {
  const p = await ready();
  const { rows } = await p.query<{ date: string; slot: string }>(
    "select plan_date::text as date, slot from meal_skips where plan_date between $1 and $2",
    [from, to],
  );
  return rows;
}

export async function dbDeletePlan(id: string): Promise<void> {
  const p = await ready();
  await p.query("delete from meal_plan where id = $1", [id]);
}

export async function dbCreateRecipe(
  draft: RecipeDraft,
  rawNote: string | null,
  source: "ai" | "manual",
): Promise<Recipe> {
  const p = await ready();
  const { rows } = await p.query<Recipe>(
    `insert into recipes
       (title, category_name, servings, prep_minutes, rest_minutes, cook_minutes,
        difficulty, ingredients, steps, tags, kcal, carbs_g, protein_g, fat_g, raw_note, source)
     values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12, $13, $14, $15, $16)
     returning *`,
    [
      draft.title,
      draft.categoryName,
      draft.servings,
      draft.prepMinutes,
      draft.restMinutes,
      draft.cookMinutes,
      draft.difficulty,
      JSON.stringify(draft.ingredients),
      JSON.stringify(draft.steps),
      JSON.stringify(draft.tags),
      draft.kcal,
      draft.carbsG,
      draft.proteinG,
      draft.fatG,
      rawNote,
      source,
    ],
  );
  const created = rows[0];
  if (!created) throw new Error("Insertion sans ligne retournée.");
  return created;
}

export async function dbUpdateRecipe(id: string, draft: RecipeDraft): Promise<Recipe> {
  const p = await ready();
  const { rows } = await p.query<Recipe>(
    `update recipes set
       title = $2, category_name = $3, servings = $4, prep_minutes = $5, rest_minutes = $6,
       cook_minutes = $7, difficulty = $8, ingredients = $9::jsonb, steps = $10::jsonb,
       tags = $11::jsonb, kcal = $12, carbs_g = $13, protein_g = $14, fat_g = $15, updated_at = now()
     where id = $1
     returning *`,
    [
      id,
      draft.title,
      draft.categoryName,
      draft.servings,
      draft.prepMinutes,
      draft.restMinutes,
      draft.cookMinutes,
      draft.difficulty,
      JSON.stringify(draft.ingredients),
      JSON.stringify(draft.steps),
      JSON.stringify(draft.tags),
      draft.kcal,
      draft.carbsG,
      draft.proteinG,
      draft.fatG,
    ],
  );
  const updated = rows[0];
  if (!updated) throw new Error("Recette introuvable.");
  return updated;
}

export async function dbToggleFavorite(id: string, next: boolean): Promise<void> {
  const p = await ready();
  await p.query("update recipes set is_favorite = $1, updated_at = now() where id = $2", [next, id]);
}

export async function dbSetOccasional(id: string, next: boolean): Promise<void> {
  const p = await ready();
  await p.query("update recipes set is_occasional = $1, updated_at = now() where id = $2", [next, id]);
}

export async function dbDeleteRecipe(id: string): Promise<void> {
  const p = await ready();
  await p.query("delete from recipes where id = $1", [id]);
}
