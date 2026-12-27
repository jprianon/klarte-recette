"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { DishArt } from "@/features/recipes/components/dish-art";

/**
 * Cible de partage de la PWA (Android : « Partager » → Recettes). Le système
 * ouvre /partage?title=…&text=…&url=… ; on transmet le lien à /api/share
 * (authentifié par le cookie de l'app) et on affiche le résultat.
 * Sur iPhone, le même import passe par le Raccourci « Ajouter à Clarté ».
 */
type State = { kind: "loading" } | { kind: "done"; ok: boolean; message: string };

function ShareImport() {
  const params = useSearchParams();
  const [state, setState] = useState<State>({ kind: "loading" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // une seule fois (StrictMode monte deux fois en dev)
    started.current = true;
    const url = params.get("url") ?? "";
    const text = [params.get("text"), params.get("title")].filter(Boolean).join(" ");
    fetch("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url, text }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        setState({
          kind: "done",
          ok: res.ok,
          message: data?.message ?? `Erreur ${res.status}`,
        });
      })
      .catch(() =>
        setState({ kind: "done", ok: false, message: "Serveur injoignable." }),
      );
  }, [params]);

  const failed = state.kind === "done" && !state.ok;
  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      <DishArt dish={failed ? "plate" : "curry"} className="block aspect-[173/124] w-full rounded-[28px]" />
      <div className="flex flex-col gap-2 px-1">
        <h1 className="titre">
          {state.kind === "loading" ? "Je lis la recette" : failed ? "Recette non lue" : "C'est noté"}
        </h1>
        <p className="text-gris">
          {state.kind === "loading" ? "Ça prend quelques secondes." : state.message}
        </p>
      </div>
      {state.kind === "loading" ? (
        <Loader2 className="mx-auto size-8 animate-spin text-piste" />
      ) : (
        <Link href="/recettes" className="bouton">
          Voir les recettes
        </Link>
      )}
    </div>
  );
}

export default function PartagePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <Suspense>
        <ShareImport />
      </Suspense>
    </main>
  );
}
