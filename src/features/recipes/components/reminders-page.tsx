"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { EVENTS, isOn, REMINDERS, timeOf, type Prefs } from "@/features/reminders/reminders";
import { BackButton, Page } from "./common";
import type { Push } from "./use-push";

const DAY = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="-m-1.5 flex-none p-1.5"
    >
      <span className={cn("block h-8 w-[52px] rounded-full p-[3px] transition-colors", on ? "bg-piste" : "bg-[#8A9099]")}>
        <span className={cn("block size-[26px] rounded-full bg-white transition-transform", on && "translate-x-5")} />
      </span>
    </button>
  );
}

export function RemindersPage({ push, onBack }: { push: Push; onBack: () => void }) {
  const [busy, setBusy] = useState(false);
  const run = (f: () => Promise<void>, ok?: string) => {
    setBusy(true);
    f()
      .then(() => ok && toast(ok))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Ça n'a pas marché."))
      .finally(() => setBusy(false));
  };
  const change = (id: string, v: Prefs[string]) =>
    void push
      .save({ ...push.prefs, [id]: { ...push.prefs[id], ...v } })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Ça n'a pas marché."));
  const on = push.state === "on";

  return (
    <Page>
      <BackButton onClick={onBack} />
      <h1 className="titre px-1">Rappels</h1>

      {push.state === "loading" ? (
        <div className="h-32 animate-pulse rounded-[22px] bg-white" />
      ) : push.state === "install" ? (
        <div className="carte flex flex-col gap-3 p-4">
          <p className="text-[17px] font-bold">Mets d&apos;abord l&apos;appli sur ton écran d&apos;accueil</p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-gris">
            <li>Dans Safari, appuie sur le bouton Partager.</li>
            <li>Choisis « Sur l&apos;écran d&apos;accueil ».</li>
            <li>Ouvre l&apos;appli depuis sa nouvelle icône et reviens ici.</li>
          </ol>
        </div>
      ) : push.state === "unsupported" ? (
        <p className="carte p-4">
          Ce navigateur ne reçoit pas de notifications. Sur iPhone, il faut iOS 16.4 ou plus récent.
        </p>
      ) : push.state === "denied" ? (
        <div className="carte flex flex-col gap-2 p-4">
          <p className="text-[17px] font-bold">Les notifications sont bloquées</p>
          <p className="text-gris">
            Ouvre Réglages, Notifications, puis l&apos;appli Recettes, et autorise-les. Rouvre ensuite cette page.
          </p>
        </div>
      ) : push.state === "off" ? (
        <div className="carte flex flex-col gap-4 p-4">
          <p className="text-[17px] font-bold">Reçois les rappels sur ce téléphone, même appli fermée.</p>
          <button type="button" disabled={busy} onClick={() => run(push.enable)} className="bouton">
            {busy && <Loader2 className="size-5 animate-spin" />}
            Activer les rappels
          </button>
        </div>
      ) : null}

      <ul className={cn("flex flex-col gap-2.5", !on && "pointer-events-none opacity-60")} inert={!on}>
        {REMINDERS.map((r) => {
          const active = isOn(push.prefs, r.id);
          return (
            <li key={r.id} className="carte flex flex-col gap-3 p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] font-bold leading-[22px]">{r.name}</h2>
                  <p className="text-[14px] leading-[19px] text-gris">{r.hint}</p>
                </div>
                <Switch on={active} label={r.name} onChange={(v) => change(r.id, { on: v })} />
              </div>
              {active && (
                <label className="flex items-center justify-between rounded-[14px] bg-fond pl-3.5 pr-1.5">
                  <span className="font-semibold">{DAY[r.day]} à</span>
                  <input
                    type="time"
                    value={timeOf(push.prefs, r)}
                    onChange={(e) => e.target.value && change(r.id, { time: e.target.value })}
                    className="h-12 bg-transparent px-2 text-right font-extrabold"
                  />
                </label>
              )}
            </li>
          );
        })}
      </ul>

      {on && (
        <>
          <h2 className="sous-titre px-1 pt-2">Aussi</h2>
          <ul className="carte px-4 py-1">
            {EVENTS.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <div className="flex-1">
                  <h3 className="font-bold">{e.name}</h3>
                  <p className="text-[14px] leading-[19px] text-gris">{e.hint}</p>
                </div>
                <Switch on={isOn(push.prefs, e.id)} label={e.name} onChange={(v) => change(e.id, { on: v })} />
              </li>
            ))}
          </ul>
          <button type="button" disabled={busy} onClick={() => run(push.test, "Essai envoyé.")} className="bouton-clair">
            Envoyer un essai
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(push.disable)}
            className="min-h-11 self-center px-4 text-[15px] font-bold text-gris"
          >
            Ne plus rien recevoir ici
          </button>
        </>
      )}
    </Page>
  );
}
