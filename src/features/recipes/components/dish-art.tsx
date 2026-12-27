import type { ReactNode } from "react";

import { norm } from "@/features/recipes/quantities";

/**
 * Plats dessinés : quand une recette n'a pas de photo, on dessine son type de
 * plat, reconnu dans le titre, puis dans la catégorie et les tags.
 * Formes plates, une ombre, aucun texte. Cadre 173 × 124, recadré au besoin.
 */

const JAUNE = "#FFD257", TURQUOISE = "#5FC9C0", PECHE = "#F58A6B", BLEU = "#2F7FC1", CORAIL = "#F0472E", NUIT = "#3D1220", CREME = "#FFF6DF", VERT = "#8DBE5A";

export type Dish =
  | "curry" | "bowl" | "cake" | "yogurt" | "stew" | "bread" | "pasta" | "soup" | "tart" | "drink"
  | "cookie" | "eggs" | "burger" | "fish" | "meat" | "gratin" | "pancake" | "dessert" | "plate";

const RULES: [RegExp, Dish][] = [
  [/pizza|tarte|quiche|tourte|pissaladiere|flammekueche/, "tart"],
  [/burger|sandwich|wrap|taco|fajita|croque|kebab|panini|burrito|hot ?dog/, "burger"],
  [/pancake|crepe|gaufre|galette|pain perdu|blini/, "pancake"],
  [/cookie|biscuit|sable|madeleine|financier|energy ball|barre/, "cookie"],
  [/muffin|cake|gateau|banana ?bread|brownie|cupcake|fondant|moelleux|quatre.quart/, "cake"],
  [/gratin|lasagne|parmentier|moussaka|tartiflette/, "gratin"],
  [/spaghetti|tagliatelle|penne|macaroni|nouille|gnocchi|carbonara|bolognaise|ramen|\bpates\b|coquillette|linguine/, "pasta"],
  [/soupe|veloute|potage|bouillon|gaspacho/, "soup"],
  [/smoothie|shake|\bjus\b|cocktail|boisson|limonade|punch|infusion|\blatte\b/, "drink"],
  [/bowl|salade|poke|taboule|crudite/, "bowl"],
  [/\boeufs?\b|omelette|tortilla|frittata|shakshuka/, "eggs"],
  [/saumon|poisson|\bthon\b|cabillaud|crevette|truite|colin|sardine|espadon/, "fish"],
  [/skyr|yaourt|porridge|granola|overnight|muesli|fromage blanc|flocons|chia|petit.?dej/, "yogurt"],
  [/chili|ragout|mijote|rougail|\bcari\b|daube|tajine|blanquette|bourguignon|lentille|dahl|dhal|cassoulet|haricot/, "stew"],
  [/curry|\briz\b|risotto|paella|colombo|couscous|thai/, "curry"],
  [/poulet|steak|boeuf|porc|dinde|viande|roti|escalope|canard|agneau|boulette|saucisse|brochette/, "meat"],
  [/\bpains?\b|brioche|baguette|focaccia|\bbuns?\b|fougasse|pate a/, "bread"],
  [/mousse|creme|flan|tiramisu|panna|glace|compote|dessert|verrine|cheesecake|pudding/, "dessert"],
];

export function dishOf(r: { title: string; categoryName?: string | null; tags?: string[] }): Dish {
  for (const text of [r.title, r.categoryName ?? "", (r.tags ?? []).join(" ")]) {
    const n = norm(text);
    const hit = n && RULES.find(([re]) => re.test(n));
    if (hit) return hit[1];
  }
  return "plate";
}

const Bg = ({ c }: { c: string }) => <rect width="173" height="124" fill={c} />;
const Shade = ({ o = 0.15 }: { o?: number }) => <ellipse cx="86" cy="70" rx="56" ry="48" fill={NUIT} opacity={o} />;
const Round = ({ bg, rim, food, children }: { bg: string; rim: string; food: string; children?: ReactNode }) => (
  <>
    <Bg c={bg} />
    <Shade />
    <circle cx="86" cy="62" r="50" fill={rim} />
    <circle cx="86" cy="62" r="41" fill={food} />
    {children}
  </>
);
const Dots = ({ at, r = 4, fill }: { at: number[][]; r?: number; fill: string }) => (
  <g fill={fill}>{at.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>
);

const ART: Record<Dish, ReactNode> = {
  curry: (
    <Round bg={JAUNE} rim="#FFF" food="#F0A32E">
      <path d="M86 21a41 41 0 0 0 0 82c-14-22-14-60 0-82z" fill={CREME} />
      <path d="M52 50h6M50 64h6M58 76h6M62 38h6M66 60h5M64 90h6" stroke="#E2D3AE" strokeWidth="3" strokeLinecap="round" />
      <rect x="92" y="38" width="20" height="14" rx="6" fill="#FBE3B4" />
      <rect x="102" y="58" width="19" height="15" rx="6" fill="#FBE3B4" />
      <rect x="88" y="74" width="21" height="14" rx="6" fill="#FBE3B4" />
      <path d="M112 84c5-6 9-5 10-1-4 4-8 4-10 1zM94 60c1-6 6-8 9-5-1 5-5 7-9 5z" fill="#2E8B57" />
    </Round>
  ),
  bowl: (
    <Round bg={TURQUOISE} rim="#FFF" food={CREME}>
      <path d="M86 62L57 33a41 41 0 0 1 58 0z" fill={PECHE} />
      <path d="M70 38c8 6 24 6 32 0M76 48c6 4 14 4 20 0" stroke="#FFD9CB" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M86 62l29 29a41 41 0 0 0 0-58z" fill={VERT} />
      <circle cx="110" cy="62" r="9" fill="#7A4A25" />
      <path d="M86 62l29 29a41 41 0 0 1-58 0z" fill={CORAIL} />
      <Dots at={[[76, 84], [92, 90]]} r={6} fill="#FF8A72" />
    </Round>
  ),
  cake: (
    <>
      <Bg c={PECHE} />
      <ellipse cx="86" cy="108" rx="62" ry="8" fill={NUIT} opacity=".18" />
      {[30, 92].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M0 66h50l-7 40H7z" fill={CREME} />
          <path d="M12 68l3 36M25 68v36M38 68l-3 36" stroke="#E2D3AE" strokeWidth="3" />
          <path d="M-6 66c-4-16 10-20 14-22 6-12 28-12 34 0 6 2 18 8 14 22z" fill="#B9713A" />
          <Dots at={[[14, 54], [28, 46], [38, 58]]} fill={NUIT} />
        </g>
      ))}
    </>
  ),
  yogurt: (
    <Round bg={BLEU} rim={JAUNE} food="#FFF">
      <g fill="#FFE9A8" stroke="#E5B93C" strokeWidth="3">
        <circle cx="66" cy="50" r="10" />
        <circle cx="86" cy="42" r="10" />
        <circle cx="106" cy="50" r="10" />
      </g>
      <Dots at={[[62, 73], [76, 66], [93, 68], [108, 75], [84, 88], [100, 88]]} r={5} fill="#A8692A" />
    </Round>
  ),
  stew: (
    <Round bg={CORAIL} rim={NUIT} food="#B5371F">
      <g fill="#6E1C22">
        <ellipse cx="68" cy="50" rx="9" ry="6" />
        <ellipse cx="98" cy="44" rx="9" ry="6" />
        <ellipse cx="108" cy="68" rx="9" ry="6" />
        <ellipse cx="78" cy="82" rx="9" ry="6" />
      </g>
      <Dots at={[[84, 56], [62, 68], [96, 84], [90, 70]]} fill={JAUNE} />
    </Round>
  ),
  bread: (
    <>
      <Bg c={JAUNE} />
      <ellipse cx="86" cy="100" rx="64" ry="9" fill={NUIT} opacity=".18" />
      <path d="M24 80c0-34 28-48 62-48s62 14 62 48c0 14-10 18-62 18s-62-4-62-18z" fill="#C98242" />
      <path d="M54 46l16 22M80 40l14 24M106 44l10 20" stroke={CREME} strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  pasta: (
    <Round bg={CORAIL} rim="#FFF" food={CREME}>
      <g fill="none" stroke="#F2BE54" strokeWidth="6" strokeLinecap="round">
        <path d="M56 58c10-22 50-22 60 0M54 70c12 26 52 26 64 0M62 48c14 20 34 20 48 0M62 80c14-20 34-20 48 0M58 64h56" />
      </g>
      <circle cx="86" cy="60" r="16" fill="#D9381E" />
      <path d="M86 58c4-10 14-10 16-5-4 8-12 9-16 5zM85 58c-8-6-6-14-1-15 5 5 5 12 1 15z" fill="#2E8B57" />
    </Round>
  ),
  soup: (
    <Round bg={TURQUOISE} rim={CREME} food="#F08A2C">
      <path d="M62 62c0-16 30-22 36-8 5 12-16 20-20 10-2-6 6-10 10-6" fill="none" stroke={CREME} strokeWidth="6" strokeLinecap="round" />
      <Dots at={[[104, 74], [94, 86], [72, 84]]} r={3.5} fill="#2E8B57" />
    </Round>
  ),
  tart: (
    <>
      <Bg c={TURQUOISE} />
      <Shade />
      <circle cx="86" cy="62" r="50" fill="#C98242" />
      <circle cx="86" cy="62" r="41" fill="#F7C64C" />
      <Dots at={[[68, 46], [104, 50], [76, 78], [106, 80]]} r={10} fill="#D9381E" />
      <path d="M82 60c2-8 10-10 13-6-2 7-8 9-13 6zM60 66c1-6 7-8 10-5-1 6-6 8-10 5zM88 92c1-6 7-8 10-5-1 6-6 8-10 5z" fill="#2E8B57" />
      <path d="M86 62V12M86 62l44 24M86 62L42 86" stroke="#A8662E" strokeWidth="2.5" />
    </>
  ),
  drink: (
    <>
      <Bg c={PECHE} />
      <ellipse cx="86" cy="110" rx="38" ry="6" fill={NUIT} opacity=".2" />
      <path d="M96 10l-8 40" stroke={BLEU} strokeWidth="6" strokeLinecap="round" />
      <path d="M58 26h56l-7 82H65z" fill="#FFF" opacity=".75" />
      <path d="M60 44h52l-5 60H65z" fill={VERT} />
      <path d="M68 52l3 44" stroke="#FFF" strokeWidth="4" strokeLinecap="round" opacity=".6" />
      <circle cx="114" cy="30" r="13" fill={JAUNE} />
      <circle cx="114" cy="30" r="8" fill={CREME} />
    </>
  ),
  cookie: (
    <>
      <Bg c={BLEU} />
      {[[60, 70, 32], [112, 54, 34]].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x! + 4} cy={y! + 6} r={r} fill={NUIT} opacity=".2" />
          <circle cx={x} cy={y} r={r} fill="#D9964A" />
          <Dots at={[[x! - 12, y! - 8], [x! + 6, y! - 14], [x! + 13, y! + 6], [x! - 4, y! + 10], [x! - 16, y! + 10]]} r={4.5} fill={NUIT} />
        </g>
      ))}
    </>
  ),
  eggs: (
    <>
      <Bg c={JAUNE} />
      <path d="M126 62h42" stroke={NUIT} strokeWidth="12" strokeLinecap="round" />
      <circle cx="82" cy="62" r="50" fill={NUIT} />
      <circle cx="82" cy="62" r="42" fill="#5A2436" />
      <path d="M48 52c2-18 24-22 34-14 12-6 28 2 28 16 6 12-4 26-18 24-10 10-30 6-32-6-12-2-16-12-12-20z" fill="#FFF" />
      <circle cx="70" cy="56" r="10" fill="#F7A823" />
      <circle cx="94" cy="58" r="10" fill="#F7A823" />
    </>
  ),
  burger: (
    <>
      <Bg c={TURQUOISE} />
      <ellipse cx="86" cy="108" rx="54" ry="7" fill={NUIT} opacity=".18" />
      <path d="M36 88h100v6a10 10 0 0 1-10 10H46a10 10 0 0 1-10-10z" fill="#D9964A" />
      <rect x="34" y="72" width="104" height="17" rx="8" fill="#6E2F22" />
      <path d="M36 64h100l-14 12-14-6-14 8-16-8-14 6z" fill={JAUNE} />
      <path d="M32 60c8-6 12 4 20 0s12 4 20 0 12 4 20 0 12 4 20 0 14 4 28 0v6H32z" fill={VERT} />
      <path d="M36 56c0-26 24-36 50-36s50 10 50 36z" fill="#D9964A" />
      <path d="M64 36h5M86 30h5M106 38h5M78 44h5M98 48h4" stroke={CREME} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  fish: (
    <>
      <Bg c={BLEU} />
      <ellipse cx="88" cy="70" rx="70" ry="42" fill="#0C2C47" opacity=".2" />
      <ellipse cx="86" cy="62" rx="70" ry="42" fill="#FFF" />
      <path d="M42 64c18-28 58-28 74-4l16-14c4 12 4 20 0 32l-16-12c-18 22-56 22-74-2z" fill={PECHE} />
      <path d="M72 50c6 8 6 18 0 26M86 47c6 10 6 22 0 32M100 52c4 8 4 14 0 22" stroke="#FFD9CB" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="60" r="3.5" fill={NUIT} />
      <circle cx="122" cy="88" r="11" fill={JAUNE} />
      <circle cx="122" cy="88" r="7" fill={CREME} />
    </>
  ),
  meat: (
    <Round bg={JAUNE} rim="#FFF" food="#EEF0F3">
      <path d="M54 62c-2-20 16-32 34-28 16 2 30 14 26 32-4 16-22 24-36 20-14-2-23-10-24-24z" fill="#B4552F" />
      <path d="M66 50l16 26M80 44l16 28M96 44l10 18" stroke="#7D341C" strokeWidth="4" strokeLinecap="round" />
      <path d="M100 88c2-8 12-12 16-6-2 8-10 12-16 6zM92 94c-2-7 4-13 10-10 1 7-4 12-10 10z" fill="#2E8B57" />
    </Round>
  ),
  gratin: (
    <>
      <Bg c={PECHE} />
      <rect x="24" y="24" width="128" height="88" rx="20" fill={NUIT} opacity=".18" />
      <path d="M12 52h150v20H12z" fill="#2B6CA3" />
      <rect x="22" y="16" width="130" height="90" rx="20" fill={BLEU} />
      <rect x="32" y="26" width="110" height="70" rx="12" fill="#F4B740" />
      <path d="M42 44c12-10 24 8 38-2s26 6 50-4M42 66c14-8 26 8 40 0s26 6 48-2M44 84c14-6 24 4 38-2s26 4 46-2" stroke={CREME} strokeWidth="6" fill="none" strokeLinecap="round" />
      <Dots at={[[60, 54], [98, 52], [78, 76], [118, 74], [52, 78]]} r={5} fill="#C9702B" />
    </>
  ),
  pancake: (
    <>
      <Bg c={TURQUOISE} />
      <ellipse cx="86" cy="104" rx="68" ry="10" fill="#FFF" />
      {[92, 78, 64].map((y) => (
        <g key={y}>
          <rect x="38" y={y - 6} width="96" height="16" rx="8" fill="#C98242" />
          <rect x="38" y={y - 9} width="96" height="12" rx="6" fill="#F2C36B" />
        </g>
      ))}
      <path d="M48 56c10-8 66-8 76 0 2 8-6 8-8 4-2 14-12 14-14 2-6 4-46 4-54-6z" fill="#A8541E" />
      <rect x="74" y="38" width="24" height="16" rx="4" fill="#FFE9A8" />
      <path d="M74 50h24v4a4 4 0 0 1-4 4H78a4 4 0 0 1-4-4z" fill="#F2CF6B" />
    </>
  ),
  dessert: (
    <>
      <Bg c={PECHE} />
      <ellipse cx="86" cy="112" rx="40" ry="6" fill={NUIT} opacity=".2" />
      <path d="M50 34h72l-10 74H60z" fill="#FFF" />
      <path d="M55 42h62l-3 20H58z" fill={CREME} />
      <path d="M58 62h56l-3 20H61z" fill="#D9381E" />
      <path d="M61 82h50l-3 22H64z" fill="#7A4A25" />
      <path d="M54 42c0-16 14-14 18-20 8-10 24-6 26 4 14-2 20 6 20 16z" fill="#FFF6EE" />
      <circle cx="86" cy="18" r="9" fill={CORAIL} />
    </>
  ),
  plate: (
    <>
      <Bg c={TURQUOISE} />
      <Shade />
      <g fill={NUIT}>
        <path d="M16 24h4v22h4V24h4v22h4V24h4v26c0 6-4 9-7 10v44h-6V60c-3-1-7-4-7-10z" />
        <path d="M150 22c10 4 12 24 10 42h-5v40h-6V22z" />
      </g>
      <circle cx="89" cy="62" r="46" fill="#FFF" />
      <circle cx="89" cy="62" r="33" fill="#EEF0F3" />
      <path d="M89 82c-20-6-20-30 0-42 20 12 20 36 0 42z" fill={VERT} />
      <path d="M89 80V50" stroke="#5E8C34" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};

export function DishArt({ dish, className }: { dish: Dish; className?: string }) {
  return (
    <svg viewBox="0 0 173 124" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      {ART[dish]}
    </svg>
  );
}
