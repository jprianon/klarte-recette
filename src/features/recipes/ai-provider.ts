import type { RecipeDraft } from "@/types";
import { FORMAT_SYSTEM_PROMPT, RECIPE_JSON_SCHEMA, recipeDraftSchema } from "./format";

/**
 * Reformatage « note ou photo → recette structurée ».
 *
 * Moteur, choisi à l'exécution (variables d'env, serveur uniquement) :
 *   ANTHROPIC_API_KEY présente → Claude, avec Ollama en secours si OLLAMA_URL existe
 *   sinon OLLAMA_URL présente  → Ollama (LLM local sur le VPS)
 *   sinon                      → 503, l'app propose la saisie à la main
 *
 * Tous les chemins renvoient le MÊME template (RECIPE_JSON_SCHEMA).
 */

export type FormatResult =
  | { ok: true; draft: RecipeDraft }
  | { ok: false; status: number; error: string; message: string };

const ANTHROPIC_URL = `${process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com"}/v1/messages`;
/** Clé Claude, ou vide. L'exemple « sk-ant-... » du .env ne compte pas. */
const claudeKey = () => {
  const key = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  return key.includes("...") ? "" : key;
};

/** Modèle principal, puis modèle de secours s'il est refusé ou surchargé. */
const claudeModels = () => [
  ...new Set([process.env.RECIPE_CLAUDE_MODEL || "claude-sonnet-5-6", "claude-haiku-5-5"]),
];

type ClaudeContent =
  | string
  | [
      { type: "image"; source: { type: "base64"; media_type: string; data: string } },
      { type: "text"; text: string },
    ];

/** Transforme un texte JSON en brouillon validé, ou une erreur normalisée. */
function parseDraft(text: string | undefined): FormatResult {
  if (typeof text !== "string" || text.trim() === "") {
    return { ok: false, status: 502, error: "empty_response", message: "Réponse vide du modèle." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      status: 502,
      error: "invalid_json",
      message: "Le modèle n'a pas renvoyé de JSON valide.",
    };
  }
  const draft = recipeDraftSchema.safeParse(parsed);
  if (!draft.success) {
    return {
      ok: false,
      status: 502,
      error: "schema_mismatch",
      message: "La recette structurée est incomplète.",
    };
  }
  return { ok: true, draft: draft.data };
}

/** Appel avec délai maximal (les modèles CPU peuvent être lents). */
async function fetchWithTimeout(url: string, init: RequestInit, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** ─── Claude (API) ─────────────────────────────────────────────────────── */
async function askClaude(model: string, content: ClaudeContent): Promise<FormatResult> {
  let res: Response;
  try {
    res = await fetchWithTimeout(
      ANTHROPIC_URL,
      {
        method: "POST",
        headers: {
          "x-api-key": claudeKey(),
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model,
          // Le modèle réfléchit avant de répondre : la marge couvre les deux.
          max_tokens: 8000,
          system: FORMAT_SYSTEM_PROMPT,
          messages: [{ role: "user", content }],
          output_config: { format: { type: "json_schema", schema: RECIPE_JSON_SCHEMA } },
        }),
      },
      50_000,
    );
  } catch {
    return { ok: false, status: 502, error: "upstream_unreachable", message: "Claude est injoignable." };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[ai-provider] Claude ${model} ${res.status}`, detail.slice(0, 300));
    if (res.status === 401 || res.status === 403) {
      return { ok: false, status: 502, error: "bad_key", message: "La clé Claude est refusée." };
    }
    if (/credit balance|billing/i.test(detail)) {
      return { ok: false, status: 502, error: "no_credit", message: "Le crédit Claude est épuisé." };
    }
    return { ok: false, status: 502, error: "upstream_error", message: `Claude a répondu ${res.status}.` };
  }

  const payload = await res.json().catch(() => null);
  if (payload?.stop_reason === "refusal") {
    return { ok: false, status: 422, error: "refused", message: "Claude a refusé cette demande." };
  }
  const text = Array.isArray(payload?.content)
    ? payload.content.find((b: { type?: string }) => b?.type === "text")?.text
    : undefined;
  return parseDraft(text);
}

async function formatWithClaude(content: ClaudeContent): Promise<FormatResult> {
  let last: FormatResult | undefined;
  for (const model of claudeModels()) {
    last = await askClaude(model, content);
    if (last.ok || ["bad_key", "no_credit", "refused"].includes(last.error)) return last;
  }
  return last!;
}

/** ─── Ollama (LLM local sur le VPS) ────────────────────────────────────── */
async function formatWithOllama(note: string): Promise<FormatResult> {
  const base = process.env.OLLAMA_URL;
  if (!base) {
    return {
      ok: false,
      status: 503,
      error: "ai_unavailable",
      message: "Reformatage Ollama non configuré (OLLAMA_URL absente).",
    };
  }
  const model = process.env.RECIPE_AI_MODEL ?? "qwen2.5:3b";

  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${base.replace(/\/$/, "")}/api/chat`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          // Sorties structurées Ollama : on impose le même schéma que Claude.
          format: RECIPE_JSON_SCHEMA,
          // num_ctx élargi : sinon Ollama tronque à 2048 tokens (texte OCR coupé
          // → quantités farfelues). num_thread : exploite les 4 cœurs du VPS.
          // (Le maintien en mémoire est piloté par OLLAMA_KEEP_ALIVE côté conteneur.)
          // num_thread 3 : on laisse 1 cœur libre pour le site + la base pendant
          // la génération (cf. limite `cpus` du conteneur ollama).
          options: { temperature: 0, num_ctx: 4096, num_thread: 3 },
          messages: [
            { role: "system", content: FORMAT_SYSTEM_PROMPT },
            { role: "user", content: note },
          ],
        }),
      },
      // Les 3B en CPU peuvent mettre plusieurs dizaines de secondes.
      110_000,
    );
  } catch {
    return {
      ok: false,
      status: 502,
      error: "upstream_unreachable",
      message: "Ollama injoignable (conteneur démarré ? modèle téléchargé ?).",
    };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return {
      ok: false,
      status: 502,
      error: "upstream_error",
      message: `Ollama ${res.status} — ${detail.slice(0, 300)}`,
    };
  }

  const payload = await res.json();
  return parseDraft(payload?.message?.content);
}

/** Note ou texte de page → fiche. */
export async function formatNote(note: string): Promise<FormatResult> {
  if (claudeKey()) {
    const result = await formatWithClaude(note);
    if (result.ok || !process.env.OLLAMA_URL) return result;
    console.error("[ai-provider] Claude indisponible, repli sur Ollama :", result.message);
    const local = await formatWithOllama(note);
    return local.ok ? local : result;
  }
  if (process.env.OLLAMA_URL) return formatWithOllama(note);
  return {
    ok: false,
    status: 503,
    error: "ai_unavailable",
    message: "La mise en forme automatique n'est pas configurée.",
  };
}

/**
 * Photo d'une recette → fiche, lue directement par Claude.
 * null sans clé Claude : l'appelant passe alors par l'OCR.
 */
export async function formatImage(data: Buffer, mediaType: string): Promise<FormatResult | null> {
  if (!claudeKey()) return null;
  return formatWithClaude([
    { type: "image", source: { type: "base64", media_type: mediaType, data: data.toString("base64") } },
    { type: "text", text: "Voici la photo ou la capture d'une recette. Mets-la en fiche." },
  ]);
}
