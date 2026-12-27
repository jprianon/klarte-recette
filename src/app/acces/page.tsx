"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { DishArt } from "@/features/recipes/components/dish-art";

/** Écran de code d'accès partagé (aucun compte : un seul code commun). */
export default function AccesPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/acces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        setError("Code incorrect.");
        setBusy(false);
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && /^\/(?![/\\])/.test(next) ? next : "/recettes");
    } catch {
      setError("Erreur réseau, réessaie.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4">
      <DishArt dish="curry" className="block aspect-[173/124] w-full rounded-[28px]" />
      <form onSubmit={submit} className="flex flex-col gap-3">
        <h1 className="titre">Klarte Recette</h1>
        <label htmlFor="code" className="font-bold">
          Code d&apos;accès
        </label>
        <input
          id="code"
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="current-password"
          className="champ h-[52px] !bg-white"
        />
        {error && (
          <p role="alert" className="font-bold text-piste-texte">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || code.trim().length === 0} className="bouton">
          {busy && <Loader2 className="size-5 animate-spin" />}
          Entrer
        </button>
      </form>
    </main>
  );
}
