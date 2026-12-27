"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import type { RecipeDifficulty, RecipeDraft } from "@/types";
import { SUGGESTED_CATEGORIES } from "@/features/recipes/format";
import { ingredientLine, parseIngredientLine } from "@/features/recipes/quantities";
import {
  deleteRecipeImage,
  uploadRecipeImage,
  viewToDraft,
  type RecipeView,
} from "@/features/recipes/service";
import { BackButton, Page, Segments, Sheet, Visual } from "./common";
import { DictateButton } from "./dictate-button";

const str = (n: number | null | undefined) => (n == null ? "" : String(n));
const int = (s: string) => {
  const n = Math.round(Number(s.replace(",", ".")));
  return s.trim() && Number.isFinite(n) && n >= 0 ? n : null;
};

/** Saisie ou correction d'une recette. Produit une fiche complète. */
export function RecipeForm({
  title: heading,
  initial,
  submitLabel,
  onSubmit,
  onBack,
  top,
  bottom,
}: {
  title: string;
  initial?: RecipeDraft | null;
  submitLabel: string;
  onSubmit: (draft: RecipeDraft) => Promise<void>;
  onBack: () => void;
  top?: React.ReactNode;
  bottom?: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    title: initial?.title ?? "",
    category: initial?.categoryName ?? "",
    servings: str(initial?.servings),
    prep: str(initial?.prepMinutes),
    rest: str(initial?.restMinutes),
    cook: str(initial?.cookMinutes),
    kcal: str(initial?.kcal),
    protein: str(initial?.proteinG),
    carbs: str(initial?.carbsG),
    fat: str(initial?.fatG),
    ingredients: (initial?.ingredients ?? []).map(ingredientLine).join("\n"),
    steps: (initial?.steps ?? []).join("\n"),
    tags: (initial?.tags ?? []).join(", "),
  });
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>(initial?.difficulty ?? "facile");
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.title.trim()) {
      toast.error("Donne un nom à la recette.");
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        title: f.title.trim(),
        categoryName: f.category.trim() || "Plats",
        servings: int(f.servings) || null,
        prepMinutes: int(f.prep),
        restMinutes: int(f.rest),
        cookMinutes: int(f.cook),
        difficulty,
        ingredients: lines(f.ingredients).map(parseIngredientLine),
        steps: lines(f.steps),
        tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
        kcal: int(f.kcal),
        carbsG: int(f.carbs),
        proteinG: int(f.protein),
        fatG: int(f.fat),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "La recette n'a pas pu être enregistrée.");
    } finally {
      setBusy(false);
    }
  }

  const number = (k: keyof typeof f, label: string) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-[14px] font-bold">{label}</span>
      <input
        inputMode="numeric"
        value={f[k]}
        onChange={(e) => set(k)(e.target.value)}
        className="champ"
      />
    </label>
  );

  return (
    <Page
      footer={
        <button type="submit" form="recette" disabled={busy} className="bouton">
          {busy && <Loader2 className="size-5 animate-spin" />}
          {submitLabel}
        </button>
      }
    >
      <BackButton onClick={onBack} />
      <h1 className="titre px-1">{heading}</h1>
      {top}
      <form id="recette" onSubmit={submit} className="flex flex-col gap-3.5">
        <div className="carte flex flex-col gap-4 p-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[14px] font-bold">Nom</span>
            <input value={f.title} onChange={(e) => set("title")(e.target.value)} className="champ" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[14px] font-bold">Catégorie</span>
            <input
              value={f.category}
              onChange={(e) => set("category")(e.target.value)}
              list="categories"
              placeholder="Plats"
              className="champ"
            />
            <datalist id="categories">
              {SUGGESTED_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
        </div>

        <div className="carte flex flex-col gap-4 p-4">
          <Lines
            id="ingredients"
            label="Ingrédients, un par ligne"
            value={f.ingredients}
            onChange={set("ingredients")}
            placeholder={"2 blancs de poulet\n400 ml lait de coco"}
          />
          <Lines id="etapes" label="Étapes, une par ligne" value={f.steps} onChange={set("steps")} />
        </div>

        <div className="carte grid grid-cols-2 gap-4 p-4">
          {number("servings", "Personnes")}
          {number("prep", "Préparation (min)")}
          {number("rest", "Repos (min)")}
          {number("cook", "Cuisson (min)")}
        </div>

        <div className="carte flex flex-col gap-3 p-4">
          <p className="text-[14px] leading-5 text-gris">Pour toute la recette, pas par personne.</p>
          <div className="grid grid-cols-2 gap-4">
            {number("protein", "Protéines (g)")}
            {number("carbs", "Glucides (g)")}
            {number("fat", "Lipides (g)")}
            {number("kcal", "Calories")}
          </div>
        </div>

        <div className="carte flex flex-col gap-4 p-4">
          <Segments
            label="Difficulté"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { id: "facile", name: "Facile" },
              { id: "moyen", name: "Moyen" },
              { id: "difficile", name: "Difficile" },
            ]}
          />
          <label className="flex flex-col gap-1.5">
            <span className="text-[14px] font-bold">Tags, séparés par des virgules</span>
            <input value={f.tags} onChange={(e) => set("tags")(e.target.value)} className="champ" />
          </label>
        </div>
      </form>
      {bottom}
    </Page>
  );
}

function Lines({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-11 items-center justify-between">
        <label htmlFor={id} className="text-[14px] font-bold">
          {label}
        </label>
        <DictateButton value={value} onChange={onChange} joiner={"\n"} />
      </div>
      <textarea
        id={id}
        rows={Math.min(16, Math.max(5, value.split("\n").length + 1))}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="champ"
      />
    </div>
  );
}

/** Écran « Modifier » : la fiche, sa photo et la suppression. */
export function EditPage({
  view,
  imageVersion,
  onBack,
  onSave,
  onImage,
  onDelete,
}: {
  view: RecipeView;
  imageVersion: number;
  onBack: () => void;
  onSave: (d: RecipeDraft) => Promise<void>;
  onImage: (hasImage: boolean) => void;
  onDelete: () => Promise<void>;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState(false);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen || !view.id) return;
    setSending(true);
    try {
      await uploadRecipeImage(view.id, await shrink(chosen, 1600).catch(() => chosen));
      onImage(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "La photo n'a pas pu être envoyée.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <RecipeForm
        title="Modifier"
        initial={viewToDraft(view)}
        submitLabel="Enregistrer"
        onSubmit={onSave}
        onBack={onBack}
        top={
          <div className="carte flex items-center gap-3 p-3">
            <Visual recipe={view} width={240} version={imageVersion} className="size-20 flex-none rounded-2xl" />
            <button
              type="button"
              disabled={sending}
              onClick={() => file.current?.click()}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-fond px-3 font-bold"
            >
              {sending ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
              {view.hasImage ? "Changer la photo" : "Mettre une photo"}
            </button>
            {view.hasImage && (
              <button
                type="button"
                aria-label="Enlever la photo"
                onClick={() =>
                  deleteRecipeImage(view.id!)
                    .then(() => onImage(false))
                    .catch(() => toast.error("La photo n'a pas pu être enlevée."))
                }
                className="carre !bg-fond"
              >
                <Trash2 className="size-5" />
              </button>
            )}
            <input ref={file} type="file" accept="image/*" className="hidden" onChange={pick} />
          </div>
        }
        bottom={
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="min-h-12 self-center px-4 font-bold text-piste-texte"
          >
            Supprimer la recette
          </button>
        }
      />
      {asking && (
        <Sheet title={`Supprimer « ${view.title} » ?`} onClose={() => setAsking(false)}>
          <p className="px-1 pb-4 text-gris">Elle disparaîtra aussi de la semaine, pour vous deux.</p>
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={() => void onDelete()} className="bouton">
              Supprimer
            </button>
            <button type="button" onClick={() => setAsking(false)} className="bouton-clair">
              Garder
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

/** Réduit une photo de téléphone avant l'envoi (JPEG). */
export async function shrink(file: File, max: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, ko) =>
    canvas.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.85),
  );
}
