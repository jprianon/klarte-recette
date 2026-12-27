"use client";

import { useCallback, useRef, useState } from "react";

import type { RecipeDraft } from "@/types";
import { formatRecipe, importUrl, ocrRecipe, RecipeAiError } from "@/features/recipes/service";
import { shrink } from "./recipe-form";

export type ImportSource = { kind: "url"; url: string } | { kind: "note"; note: string } | { kind: "photo"; file: File };

export type ImportState =
  | { status: "idle" }
  | { status: "busy"; kind: ImportSource["kind"] }
  | { status: "ready"; draft: RecipeDraft; imageUrl: string | null; rawNote: string | null }
  | { status: "error"; message: string };

/** Lecture d'une recette. Vit au-dessus des écrans : elle continue si on change d'onglet. */
export function useImport() {
  const [state, setState] = useState<ImportState>({ status: "idle" });
  const run = useRef(0);

  const start = useCallback(async (src: ImportSource) => {
    const id = ++run.current;
    setState({ status: "busy", kind: src.kind });
    try {
      let next: ImportState;
      if (src.kind === "url") {
        const { draft, imageUrl } = await importUrl(src.url);
        next = { status: "ready", draft, imageUrl, rawNote: src.url };
      } else if (src.kind === "note") {
        next = { status: "ready", draft: await formatRecipe(src.note), imageUrl: null, rawNote: src.note };
      } else {
        const photo = await shrink(src.file, 2000).catch(() => src.file);
        next = { status: "ready", draft: await ocrRecipe(photo), imageUrl: null, rawNote: null };
      }
      if (id === run.current) setState(next);
    } catch (e) {
      if (id !== run.current) return;
      setState({
        status: "error",
        message: e instanceof RecipeAiError ? e.message : "La recette n'a pas pu être lue. Vérifie ta connexion.",
      });
    }
  }, []);

  const reset = useCallback(() => {
    run.current++;
    setState({ status: "idle" });
  }, []);

  return { state, start, reset };
}
