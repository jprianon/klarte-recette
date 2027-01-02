"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, X } from "lucide-react";

import { cn, formatDuration } from "@/lib/utils";
import { perServing } from "@/features/recipes/kitchen";
import { recipeImageUrl, type RecipeView } from "@/features/recipes/service";
import { DishArt, dishOf } from "./dish-art";

export type Look = Pick<RecipeView, "id" | "title" | "categoryName" | "tags" | "hasImage">;

/** Photo de la recette si elle existe, sinon le plat dessiné. */
export function Visual({
  recipe,
  width,
  version = 0,
  className,
}: {
  recipe: Look;
  width: number;
  version?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [recipe.id, version]);
  if (recipe.hasImage && recipe.id && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={recipeImageUrl(recipe.id, version, width)}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={cn("block object-cover", className)}
      />
    );
  }
  return <DishArt dish={dishOf(recipe)} className={cn("block", className)} />;
}

/** « 30 min, 24 g de prot. » */
export function recipeFacts(r: RecipeView): string {
  const protein = r.servings ? perServing(r.proteinG, r.servings) : null;
  return [
    r.totalMinutes ? formatDuration(r.totalMinutes) : null,
    protein ? `${protein} g de prot.` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export function BackButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label="Retour" className={cn("carre", className)}>
      <ChevronLeft className="size-6" strokeWidth={2.5} />
    </button>
  );
}

/** Page plein écran avec, au besoin, une barre d'action fixe en bas. */
export function Page({
  children,
  footer,
  wide = false,
  bleed = false,
}: {
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  bleed?: boolean;
}) {
  return (
    <>
      <main
        className={cn(
          "mx-auto flex min-h-dvh animate-monte flex-col gap-3.5",
          wide ? "max-w-5xl" : "max-w-xl",
          !bleed && "px-4 pt-[calc(env(safe-area-inset-top)+14px)]",
          footer
            ? "pb-[calc(env(safe-area-inset-bottom)+104px)]"
            : "pb-[calc(env(safe-area-inset-bottom)+32px)]",
        )}
      >
        {children}
      </main>
      {footer && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-filet bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
          <div className="mx-auto flex max-w-xl gap-2.5">{footer}</div>
        </div>
      )}
    </>
  );
}

/** Feuille qui monte du bas (dialog natif : Échap, focus et lecteur d'écran gérés). */
export function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Fermer au fond seulement si l'appui y a commencé : sinon, relâcher un appui long fermerait tout.
  const onBackdrop = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        onBackdrop.current = e.target === ref.current;
      }}
      onClick={(e) => {
        if (e.target === ref.current && onBackdrop.current) onClose();
      }}
      className="m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-xl animate-feuille overflow-hidden rounded-t-[28px] bg-fond p-0 text-encre backdrop:bg-black/45"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-center gap-3 px-4 pb-2 pt-4">
          <h2 className="flex-1 pl-1 text-[22px] font-extrabold leading-7">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="carre">
            <X className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-1">
          {children}
        </div>
        {footer && (
          <div className="border-t border-filet bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Choix parmi quelques options, façon interrupteur. */
export function Segments<T extends string>({
  options,
  value,
  onChange,
  label,
  wrap = false,
}: {
  options: { id: T; name: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  /** Trop d'options pour une ligne de téléphone : elles passent sur deux. */
  wrap?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex-none gap-1 rounded-[14px] bg-vide p-1", wrap ? "flex flex-wrap" : "grid")}
      style={wrap ? undefined : { gridTemplateColumns: `repeat(${options.length}, minmax(min-content, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-11 whitespace-nowrap rounded-[11px] text-[13px] font-bold transition-colors",
            wrap ? "min-w-[22%] flex-1 px-2" : "px-0.5",
            o.id === value ? "bg-encre text-white" : "text-[#40444B]",
          )}
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  min = 0,
  onChange,
  less,
  more,
}: {
  value: number;
  min?: number;
  onChange: (n: number) => void;
  less: string;
  more: string;
}) {
  const cls = "h-11 w-11 rounded-[14px] bg-fond text-[22px] font-bold leading-none disabled:opacity-40";
  return (
    <span className="flex flex-none items-center gap-2">
      <button type="button" aria-label={less} disabled={value <= min} onClick={() => onChange(value - 1)} className={cls}>
        −
      </button>
      <button type="button" aria-label={more} onClick={() => onChange(value + 1)} className={cls}>
        +
      </button>
    </span>
  );
}

/** Confirmation de suppression, commune à la liste (appui long) et à « Modifier ». */
export function DeleteSheet({
  title,
  onDelete,
  onClose,
}: {
  title: string;
  onDelete: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet title={`Supprimer « ${title} » ?`} onClose={onClose}>
      <p className="px-1 pb-4 text-gris">Elle disparaîtra aussi de la semaine, pour vous deux.</p>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void onDelete().finally(() => setBusy(false));
          }}
          className="bouton"
        >
          Supprimer
        </button>
        <button type="button" onClick={onClose} className="bouton-clair">
          Garder
        </button>
      </div>
    </Sheet>
  );
}
