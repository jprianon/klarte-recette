import type { CompanionTool, ContentTone, MeasureKind, StepTool } from "@/features/recipes/kitchen";

/**
 * Pictogrammes de la carte visuelle. Trait en `currentColor` (suit le thème),
 * remplissages fixes pour que l'eau reste bleue et la farine crème.
 */

const TONE_FILL: Record<ContentTone, string> = {
  water: "#bfe6ee",
  milk: "#f4f1ea",
  flour: "#f2e6cf",
  oil: "#d9b23c",
  seeds: "#efe6d4",
  yeast: "#e8d3a8",
  salt: "#ffffff",
  sugar: "#fbf3df",
  other: "#e9dcc6",
};

type P = { size?: number; className?: string; label?: string };

function Svg({ size = 56, className, label, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </svg>
  );
}

/* ---------------------------- Ingrédients ---------------------------- */

export function MeasurePicto({ kind, tone, ...p }: P & { kind: MeasureKind; tone: ContentTone }) {
  const fill = TONE_FILL[tone];
  switch (kind) {
    case "jug": {
      // Poudres : bol plus rempli (repère farine/sucre) ; liquides : niveau ml.
      const powder = tone === "flour" || tone === "sugar";
      return (
        <Svg {...p}>
          <path
            d={
              powder
                ? "M15.4 22h29.2l-2.6 32.3a4 4 0 0 1-4 3.7H21.6a4 4 0 0 1-4-3.7z"
                : "M16 30h28l-1.6 24.3a4 4 0 0 1-4 3.7H21.6a4 4 0 0 1-4-3.7z"
            }
            fill={fill}
            stroke="none"
          />
          <path d="M14 10h32l-3.6 44.3a4 4 0 0 1-4 3.7H21.6a4 4 0 0 1-4-3.7z" />
          <path d="M46 16h5a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-7" />
          <path d="M19 20h6M19 30h8M19 40h6" strokeWidth={2} />
        </Svg>
      );
    }
    case "teaspoon":
      return (
        <Svg {...p}>
          <ellipse cx="22" cy="40" rx="11" ry="8" fill={fill} />
          <path d="M31 35l22-16" strokeWidth={3} />
          {tone === "seeds" && <Seeds />}
          {tone === "yeast" && <Grains color="#a8692a" />}
          {tone === "salt" && (
            <path d="M17 38h2M22 42h2M25 37h2" strokeWidth={2} className="opacity-60" />
          )}
        </Svg>
      );
    case "tablespoon":
      return (
        <Svg {...p}>
          <ellipse cx="22" cy="40" rx="14" ry="10" fill={fill} />
          <path d="M34 34l20-15" strokeWidth={3.5} />
          {tone === "oil" && <path d="M14 38q4-4 9-2" stroke="#f3dd8a" fill="none" />}
          {tone === "seeds" && <Seeds />}
        </Svg>
      );
    case "egg":
      return (
        <Svg {...p}>
          <path d="M32 8c-10 0-18 16-18 28a18 18 0 0 0 36 0C50 24 42 8 32 8z" fill="#f6e7cf" />
        </Svg>
      );
    case "pinch":
      return (
        <Svg {...p}>
          <path d="M22 14c4 6 4 14 0 20M42 14c-4 6-4 14 0 20" />
          <circle cx="28" cy="46" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="34" cy="50" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="31" cy="55" r="1.8" fill="currentColor" stroke="none" />
        </Svg>
      );
    default:
      return (
        <Svg {...p}>
          <path d="M8 30h48a24 24 0 0 1-48 0z" fill={fill} />
          <path d="M14 30c4-6 10-9 18-9s14 3 18 9" className="opacity-40" />
        </Svg>
      );
  }
}

function Seeds() {
  return (
    <g stroke="none">
      <circle cx="16" cy="39" r="2" fill="#1d2b2f" />
      <circle cx="22" cy="43" r="2" fill="#8a5600" />
      <circle cx="27" cy="38" r="2" fill="#1d2b2f" />
      <circle cx="20" cy="36" r="2" fill="#b07812" />
    </g>
  );
}

function Grains({ color }: { color: string }) {
  return (
    <g stroke="none" fill={color}>
      <circle cx="18" cy="39" r="1.4" />
      <circle cx="23" cy="42" r="1.4" />
      <circle cx="25" cy="37" r="1.4" />
    </g>
  );
}

/* ------------------------------ Matériel ----------------------------- */

export function ToolPicto({ tool, ...p }: P & { tool: StepTool }) {
  switch (tool) {
    case "companion":
      return (
        <Svg {...p}>
          <path d="M14 14h36" />
          <rect x="28" y="8" width="8" height="6" rx="2" fill="hsl(var(--honey))" strokeWidth={2} />
          <path d="M15 16h34l-3 26H18z" className="fill-secondary" />
          <path d="M49 22h5v12h-6" />
          <rect x="12" y="42" width="40" height="14" rx="4" fill="currentColor" />
          <circle cx="32" cy="49" r="3.5" className="fill-card" stroke="none" />
        </Svg>
      );
    case "fridge":
      return (
        <Svg {...p}>
          <rect x="18" y="6" width="28" height="52" rx="4" className="fill-card" />
          <path d="M18 24h28M24 12v6M24 30v10" />
          <path
            d="M38 40v12M32 46h12M34 42l8 8M42 42l-8 8"
            strokeWidth={2}
            className="text-primary"
            stroke="currentColor"
          />
        </Svg>
      );
    case "oven":
      return (
        <Svg {...p}>
          <rect x="6" y="12" width="52" height="40" rx="5" className="fill-card" />
          <rect x="11" y="17" width="32" height="30" rx="3" fill="#fde5c8" strokeWidth={2} />
          <circle cx="27" cy="32" r="7" stroke="#b07812" strokeWidth={2} />
          <path
            d="M27 25c3 3 3 4 0 7M34 32c-3 3-4 3-7 0M27 39c-3-3-3-4 0-7M20 32c3-3 4-3 7 0"
            stroke="#b07812"
            strokeWidth={2}
          />
          <circle cx="51" cy="22" r="3" fill="currentColor" stroke="none" />
          <circle cx="51" cy="33" r="3" fill="currentColor" stroke="none" />
          <path d="M12 56v-4M52 56v-4" />
        </Svg>
      );
    case "mould":
      return (
        <Svg {...p}>
          <path d="M14 34c0-8 8-12 18-12s18 4 18 12" fill="#f2e6cf" />
          <path d="M8 32h48l-5 20a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z" className="fill-muted" />
        </Svg>
      );
    case "hands":
      return (
        <Svg {...p}>
          <ellipse cx="32" cy="44" rx="20" ry="9" fill="#f2e6cf" />
          <path d="M14 30c2-8 8-12 12-12M50 30c-2-8-8-12-12-12" />
          <path d="M20 30l6 8M44 30l-6 8" />
        </Svg>
      );
    case "pan":
      return (
        <Svg {...p}>
          <path d="M6 32h38a19 8 0 0 1-38 0z" className="fill-muted" />
          <path d="M44 32h14" strokeWidth={4} />
        </Svg>
      );
    case "pot":
      return (
        <Svg {...p}>
          <path d="M12 24h40v24a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" className="fill-muted" />
          <path d="M6 26h6M52 26h6M26 14c0 3 3 3 3 6M36 14c0 3 3 3 3 6" />
        </Svg>
      );
    case "rest":
      return (
        <Svg {...p}>
          <circle cx="32" cy="34" r="20" className="fill-card" />
          <path d="M32 22v12l8 6M26 8h12" />
        </Svg>
      );
  }
}

export function CompanionToolPicto({ tool, size = 34 }: { tool: CompanionTool; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {tool === "petrin" && (
        <>
          <rect x="17.5" y="3" width="5" height="16" rx="2" className="fill-card" />
          <path d="M15 21C8 21 3 25 3 31h7c0-3 3-5.5 7-6.5z" className="fill-card" />
          <path d="M25 21c7 0 12 4 12 10h-7c0-3-3-5.5-7-6.5z" className="fill-card" />
          <ellipse cx="20" cy="22" rx="7" ry="4" fill="currentColor" />
        </>
      )}
      {tool === "ultrablade" && (
        <>
          <path d="M20 4v30" />
          <path d="M20 18l-14-5M20 18l14-5M20 26l-13 4M20 26l13 4" strokeWidth={2.5} />
        </>
      )}
      {tool === "batteur" && (
        <>
          <path d="M20 4v10" />
          <path d="M20 14c-9 0-12 18 0 22c12-4 9-22 0-22zM20 14v22M13 22h14M14 30h12" />
        </>
      )}
      {tool === "melangeur" && (
        <>
          <path d="M20 4v16" />
          <path d="M8 24h24l-2 8H10z" className="fill-card" />
          <path d="M14 24v8M20 24v8M26 24v8" />
        </>
      )}
      {tool === "vapeur" && (
        <>
          <path d="M6 22h28v8a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" className="fill-card" />
          <path d="M12 26h2M19 26h2M26 26h2M13 8c0 3 3 4 0 8M20 6c0 3 3 4 0 8M27 8c0 3 3 4 0 8" />
        </>
      )}
    </svg>
  );
}
