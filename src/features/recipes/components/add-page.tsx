"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import type { RecipeDraft } from "@/types";
import { BackButton, Page } from "./common";
import { DictateButton } from "./dictate-button";
import { DishArt, dishOf } from "./dish-art";
import { RecipeForm } from "./recipe-form";
import type { ImportSource, ImportState } from "./use-import";

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

export function AddPage({
  state,
  onStart,
  onReset,
  onSave,
  onBack,
}: {
  state: ImportState;
  onStart: (s: ImportSource) => void;
  onReset: () => void;
  onSave: (d: RecipeDraft, meta: { rawNote: string | null; imageUrl: string | null; ai: boolean }) => Promise<void>;
  onBack: () => void;
}) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"menu" | "note" | "form">("menu");
  const [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const ready = state.status === "ready" ? state : null;

  if (mode === "form") {
    return (
      <RecipeForm
        title={ready ? "Vérifier" : "Nouvelle recette"}
        initial={ready?.draft}
        submitLabel="Enregistrer"
        onBack={() => setMode("menu")}
        onSubmit={(d) =>
          onSave(d, { rawNote: ready?.rawNote ?? null, imageUrl: ready?.imageUrl ?? null, ai: Boolean(ready) })
        }
      />
    );
  }

  async function save() {
    if (!ready) return;
    setSaving(true);
    try {
      await onSave(ready.draft, { rawNote: ready.rawNote, imageUrl: ready.imageUrl, ai: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "La recette n'a pas pu être enregistrée.");
      setSaving(false);
    }
  }

  return (
    <Page>
      <BackButton onClick={mode === "note" ? () => setMode("menu") : onBack} />
      <h1 className="titre px-1">Ajouter une recette</h1>

      {state.status === "busy" ? (
        <div className="carte flex items-center gap-4 p-5" role="status">
          <Loader2 className="size-7 flex-none animate-spin text-piste" />
          <div>
            <p className="text-[17px] font-bold">Je lis la recette</p>
            <p className="text-[14px] leading-5 text-gris">
              Tu peux continuer à utiliser l&apos;appli, mais garde-la ouverte.
            </p>
          </div>
        </div>
      ) : ready ? (
        <div className="carte overflow-hidden">
          <DishArt dish={dishOf(ready.draft)} className="block aspect-[173/80] w-full" />
          <div className="flex flex-col gap-4 p-4">
            <div>
              <h2 className="text-[22px] font-extrabold leading-7">{ready.draft.title}</h2>
              <p className="text-gris">
                {plural(ready.draft.ingredients.length, "ingrédient")}, {plural(ready.draft.steps.length, "étape")}
              </p>
            </div>
            <button type="button" onClick={save} disabled={saving} className="bouton">
              {saving && <Loader2 className="size-5 animate-spin" />}
              Enregistrer
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setMode("form")} className="bouton-clair !bg-fond">
                Vérifier
              </button>
              <button type="button" onClick={onReset} className="bouton-clair !bg-fond">
                Jeter
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {state.status === "error" && (
            <div role="alert" className="flex flex-col gap-1 rounded-[22px] bg-encre p-4 text-white">
              <p className="font-bold">{state.message}</p>
              <p className="text-[15px] leading-5">
                Essaie avec une capture d&apos;écran, ou remplis la fiche à la main.
              </p>
            </div>
          )}
          {mode === "note" ? (
            <form
              className="carte flex flex-col gap-3 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim().length < 3) toast.error("Écris quelques mots d'abord.");
                else onStart({ kind: "note", note: note.trim() });
              }}
            >
              <div className="flex min-h-11 items-center justify-between">
                <label htmlFor="note" className="text-[17px] font-bold">
                  Ta recette, en vrac
                </label>
                <DictateButton value={note} onChange={setNote} />
              </div>
              <textarea
                id="note"
                rows={9}
                autoFocus
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={"Poulet curry coco pour 4\n2 blancs de poulet, lait de coco, oignon, ail…"}
                className="champ"
              />
              <button type="submit" className="bouton">
                Mettre en forme
              </button>
            </form>
          ) : (
            <>
              <form
                className="carte flex flex-col gap-3 p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  // Un partage colle souvent « Regarde ça ! https://… » : on garde le lien.
                  const link = url.match(/https?:\/\/\S+/i)?.[0];
                  if (link) onStart({ kind: "url", url: link });
                  else toast.error("Colle un lien qui commence par https.");
                }}
              >
                <label htmlFor="lien" className="text-[17px] font-bold">
                  Colle un lien
                </label>
                <input
                  id="lien"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="TikTok, Pinterest, un site"
                  className="champ h-[52px]"
                />
                <button type="submit" className="bouton">
                  Lire la recette
                </button>
              </form>
              <Choice
                onClick={() => file.current?.click()}
                title="Prendre une photo"
                text="Un livre, un carnet, une capture"
                art={
                  <>
                    <path d="M8 20h12l4-7h16l4 7h12v32H8z" fill="#FFD257" />
                    <circle cx="32" cy="35" r="10" fill="#FFF" />
                  </>
                }
              />
              <Choice
                onClick={() => setMode("note")}
                title="Écrire ou dicter"
                text="En vrac, la fiche se fait toute seule"
                art={
                  <>
                    <path d="M14 8h28l8 8v40H14z" fill="#5FC9C0" />
                    <path d="M22 26h20M22 35h20M22 44h12" />
                  </>
                }
              />
              <button
                type="button"
                onClick={() => setMode("form")}
                className="min-h-12 self-center px-4 text-[15px] font-bold text-gris"
              >
                Remplir la fiche à la main
              </button>
              <input
                ref={file}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) onStart({ kind: "photo", file: f });
                }}
              />
            </>
          )}
        </>
      )}
    </Page>
  );
}

function Choice({ title, text, art, onClick }: { title: string; text: string; art: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="carte flex min-h-[76px] items-center gap-3.5 px-4 py-3.5 text-left">
      <svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="#101114" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {art}
      </svg>
      <span className="flex flex-col gap-0.5">
        <span className="text-[17px] font-bold leading-[21px]">{title}</span>
        <span className="text-[14px] leading-[18px] text-gris">{text}</span>
      </span>
    </button>
  );
}
