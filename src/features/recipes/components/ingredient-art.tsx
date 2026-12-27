import type { ReactNode } from "react";

import { norm } from "@/features/recipes/quantities";

/** Ingrédients dessinés : trait noir, remplissage plat. Reconnus par leur nom ; sinon un bol. */

const GREEN = "#8DBE5A", RED = "#F0472E", YELLOW = "#FFD257", CREAM = "#FFF6DF", BROWN = "#A8692A", BLUE = "#5FC9C0", PINK = "#F7C4B0";

const jug = (fill: string) => (
  <>
    <path d="M16 30h28l-1.6 24.300a4 4 0 0 1-4 3.700H21.600a4 4 0 0 1-4-3.700z" fill={fill} stroke="none" />
    <path d="M14 10h32l-3.6 44.300a4 4 0 0 1-4 3.700H21.600a4 4 0 0 1-4-3.700zM46 16h5a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-7M19 20h6M19 30h8M19 40h6" />
  </>
);
const bowl = (fill: string, dish = BLUE) => (
  <>
    <path d="M14 30c3-10 10-14 18-14s15 4 18 14z" fill={fill} />
    <path d="M8 30h48a24 24 0 0 1-48 0z" fill={dish} />
  </>
);
const spoon = (fill: string) => (
  <>
    <ellipse cx="22" cy="40" rx="14" ry="10" fill={fill} />
    <path d="M34 34l20-15" strokeWidth="4" />
  </>
);
const bag = (fill: string, mark: ReactNode) => (
  <>
    <path d="M16 18h32l4 36a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill={fill} />
    <path d="M16 18l4-10h24l4 10" fill="#FFF" />
    {mark}
  </>
);

const ART: [RegExp, ReactNode][] = [
  [/lait|creme (liquide|fraiche|de coco)|\bcreme\b/, jug(CREAM)],
  [/\beau\b|bouillon/, jug("#BFE3F2")],
  [/coulis|sauce|concentre/, <>
    <path d="M20 22h24v32a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" fill={RED} /><path d="M22 10h20v12H22z" fill="#FFF" /><path d="M20 34h24v12H20z" fill={CREAM} /></>],
  [/oignon|echalote/, <>
    <path d="M32 14c-3 10-20 12-20 26 0 10 9 16 20 16s20-6 20-16c0-14-17-16-20-26z" fill="#E8B9C8" /><path d="M32 14V7M32 20c-8 10-8 26 0 36M32 20c8 10 8 26 0 36" /></>],
  [/\bail\b/, <>
    <path d="M32 12c-2 9-18 14-18 28 0 9 8 14 18 14s18-5 18-14c0-14-16-19-18-28z" fill={CREAM} /><path d="M26 28c-4 8-4 18 0 25M38 28c4 8 4 18 0 25" /></>],
  [/boeuf|steak|porc|viande|agneau|veau|jambon|lardon|bacon|saucisse|chorizo|merguez/, <>
    <path d="M10 34c0-14 14-20 26-18 12 1 20 10 18 20-2 12-14 16-22 14-6-2-8 4-14 2-6-1-8-10-8-18z" fill="#E0604A" /><circle cx="38" cy="30" r="5" fill="#FFF" /><path d="M20 38c4 2 8 2 12-1" /></>],
  [/poulet|dinde|canard|escalope/, <>
    <path d="M12 40c-4-14 8-26 22-26 12 0 20 8 18 18-2 12-14 20-26 20-7 0-12-5-14-12z" fill={PINK} /><path d="M22 36c4-8 10-12 18-12" /></>],
  [/crevette/, <><path d="M48 18c-20-6-36 6-36 20 0 10 8 16 16 14l-2-8c-4 0-6-4-4-8 4-6 14-6 22-4z" fill={PINK} /><path d="M26 22l6 11M38 17l2 14M48 18l8-6M48 18l9 2" /></>],
  [/saumon|poisson|thon|cabillaud|truite|colin|sardine/, <>
    <path d="M8 32c10-16 30-16 38-2l10-8c2 8 2 14 0 20l-10-8c-8 14-28 14-38-2z" fill={PINK} /><circle cx="18" cy="30" r="1.5" fill="#101114" /><path d="M28 24c4 5 4 11 0 16" /></>],
  [/\boeufs?\b/, <><path d="M32 8c-10 0-18 16-18 28a18 18 0 0 0 36 0C50 24 42 8 32 8z" fill="#F6E0BF" /><path d="M24 24c1-4 3-6 5-7" /></>],
  [/farine|maizena|fecule|semoule/, bag(CREAM, <path d="M32 50V30M32 36c-6 0-8-4-8-7 5 0 8 3 8 7zM32 36c6 0 8-4 8-7-5 0-8 3-8 7zM32 46c-6 0-8-4-8-7 5 0 8 3 8 7zM32 46c6 0 8-4 8-7-5 0-8 3-8 7z" fill={YELLOW} />)],
  [/sucre/, bag("#FFF", <path d="M24 32h8v8h-8zM32 40h8v8h-8z" fill={PINK} />)],
  [/proteine|whey/, <><path d="M14 20h36v32a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" fill={BLUE} /><path d="M12 10h40v10H12z" fill="#101114" /><path d="M20 38h24M20 30h24" /></>],
  [/beurre de cacah|puree d.amande|pate a tartiner|confiture|moutarde|miel|sirop/, <>
    <path d="M14 20h36v32a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" fill="#E5A436" /><path d="M16 10h32v10H16z" fill="#FFF" /><path d="M14 32h36v14H14z" fill={CREAM} /></>],
  [/beurre|margarine/, <><path d="M8 28l12-10h36v20L44 48H8z" fill={YELLOW} /><path d="M8 28h36v20M44 28l12-10" /></>],
  [/huile|vinaigre/, <><path d="M26 6h12v10c0 4 8 8 8 16v22a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V32c0-8 8-12 8-16z" fill="#E5C04A" /><path d="M26 14h12M18 36h28v12H18z" fill="#FFF" /></>],
  [/yaourt|skyr|fromage blanc|petit.suisse/, <><path d="M12 22h40l-5 32a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4z" fill="#FFF" /><path d="M10 14h44v8H10z" fill={BLUE} /><path d="M15 38h34" /></>],
  [/fromage|mozza|parmesan|feta|ricotta|gruyere|emmental|comte|chevre|mascarpone/, <><path d="M8 34L40 14c10 2 16 10 16 20z" fill={YELLOW} /><path d="M8 34h48v18H8z" fill={YELLOW} /><circle cx="22" cy="44" r="4" fill="#FFF" /><circle cx="42" cy="42" r="3" fill="#FFF" /></>],
  [/tomate/, <><circle cx="32" cy="36" r="21" fill={RED} /><path d="M32 18l-9-5M32 18l9-5M32 18V8M32 18l-5 6M32 18l5 6" stroke="#2E6B3A" /></>],
  [/carotte|patate douce/, <><path d="M46 20c-14-4-26 14-36 34 18-6 40-20 36-34z" fill="#F08A2C" /><path d="M46 20l4-12M46 20l12-4M30 32l5 5M22 42l4 4" /></>],
  [/pomme(s)? de terre|patate/, <><path d="M10 38c-2-14 12-24 26-22 14 1 20 12 16 22-4 12-18 16-28 14-8-1-13-6-14-14z" fill="#E3BE82" /><path d="M24 30h1M38 26h1M42 40h1M28 44h1" strokeWidth="4" /></>],
  [/avocat/, <><path d="M32 6c-8 0-10 12-14 22-6 14 2 30 14 30s20-16 14-30C42 18 40 6 32 6z" fill={GREEN} /><circle cx="32" cy="40" r="9" fill={BROWN} /></>],
  [/courgette|concombre/, <><path d="M12 52c-6-6-2-12 4-18l18-18c6-6 14-8 18-4s2 12-4 18L30 48c-6 6-12 10-18 4z" fill={GREEN} /><path d="M24 40l16-16M50 14l6-6" /></>],
  [/poivron|piment/, <><path d="M14 30c0-10 10-12 18-8 8-4 18-2 18 8 0 14-6 28-18 28S14 44 14 30z" fill={RED} /><path d="M32 22c0-6 0-10 5-14M26 30c0 8 2 14 5 18" /></>],
  [/champignon/, <><path d="M26 34h12v18a6 6 0 0 1-12 0z" fill="#FFF" /><path d="M8 34c0-14 12-22 24-22s24 8 24 22z" fill="#D9B48A" /></>],
  [/salade|epinard|laitue|chou|roquette|poireau|bred|brocoli/, <><path d="M32 56C10 50 8 30 16 20c4 2 6 0 8-6 6 0 10 0 16 0 2 6 4 8 8 6 8 10 6 30-16 36z" fill={GREEN} /><path d="M32 54V24M32 40l-9-8M32 40l9-8" /></>],
  [/persil|coriandre|basilic|menthe|thym|laurier|ciboulette|aneth|herbe/, <><path d="M32 58V24" /><path d="M32 26c-8-2-10-12-4-18 8 2 10 12 4 18zM32 38c-10 2-16-4-16-12 8-2 16 4 16 12zM32 46c10 2 16-4 16-12-8-2-16 4-16 12z" fill={GREEN} /></>],
  [/gingembre|curcuma frais/, <><path d="M10 38c0-8 8-8 12-10 2-8 12-8 13 0 6-2 18-2 19 7 1 8-8 8-14 8-2 8-12 8-14 1-8 3-16 2-16-6z" fill="#E3BE82" /><path d="M22 36v5M42 32v5" /></>],
  [/citron|combava/, <><path d="M10 34c4-14 18-20 30-16 4 0 8-2 12 0 0 6-2 8 0 14-4 14-18 20-30 16-6-2-10-6-12-14z" fill={YELLOW} /><path d="M20 32c2-6 6-8 10-9" /></>],
  [/banane/, <><path d="M12 16c2 20 16 32 40 28 2 6-2 10-8 12C22 60 6 42 6 20z" fill={YELLOW} /><path d="M12 16l-6 4M52 44l4 4" /></>],
  [/orange|clementine|mandarine|peche|abricot|mangue/, <><circle cx="32" cy="36" r="20" fill="#F7A13B" /><path d="M32 16c2-6 8-8 14-6-2 6-8 8-14 6z" fill={GREEN} /></>],
  [/fraise|framboise|myrtille|fruits? rouge|cerise|mure/, <><path d="M12 26c0-10 40-10 40 0 0 14-12 30-20 30S12 40 12 26z" fill={RED} /><path d="M20 20c4 4 8 4 12-2 4 6 8 6 12 2M32 18V8M24 34h1M38 34h1M31 44h1" /></>],
  [/pomme|poire|compote/, <><path d="M32 22c-6-6-20-4-20 12 0 12 8 22 14 22 3 0 4-1 6-1s3 1 6 1c6 0 14-10 14-22 0-16-14-18-20-12z" fill="#E0604A" /><path d="M32 22c0-6 2-10 6-12" /></>],
  [/lentille|pois chiche|haricot|\bmais\b|petits? pois/, <><path d="M14 16h36v36H14z" fill="#E6E8EC" /><path d="M14 24h36v20H14z" fill={RED} /><ellipse cx="32" cy="16" rx="18" ry="5" fill="#FFF" /><path d="M14 52c0 3 8 6 18 6s18-3 18-6" /></>],
  [/\bpates\b|spaghetti|penne|tagliatelle|lasagne|nouille/, <><path d="M20 58l4-48M28 58V8M36 58V8M44 58l-4-48" stroke="#E5A436" strokeWidth="4" /><path d="M18 30h28v8H18z" fill={RED} /></>],
  [/\briz\b|quinoa|boulgour|couscous/, bowl(CREAM)],
  [/flocon|avoine|granola|muesli|cereale/, bowl("#E3BE82", BLUE)],
  [/chocolat|cacao/, <><path d="M14 10h36v44H14z" fill="#7A4A25" /><path d="M32 10v44M14 25h36M14 40h36" stroke="#D9B48A" /></>],
  [/noix|noisette|amande|cacahuete|pistache|cajou/, <><path d="M32 10c14 6 18 20 14 32-3 9-8 14-14 14s-11-5-14-14c-4-12 0-26 14-32z" fill="#C98F52" /><path d="M32 18v30M25 26c-2 8-1 14 2 20M39 26c2 8 1 14-2 20" /></>],
  [/graine|chia|sesame|\blin\b/, <>{spoon("#EFE6D4")}<path d="M16 39h1M22 43h1M27 38h1M20 35h1" strokeWidth="4" /></>],
  [/\bpain\b|brioche|baguette|tortilla|wrap|chapelure/, <><path d="M8 36c0-14 10-20 24-20s24 6 24 20c0 10-6 12-24 12S8 46 8 36z" fill="#D9964A" /><path d="M22 24l5 9M32 22l5 9M42 24l4 8" /></>],
  [/pate de curry|harissa|tahin|pesto/, spoon("#D63A12")],
  [/levure|bicarbonate/, <><path d="M16 12h32v40H16z" fill={YELLOW} /><path d="M16 20h32M24 30h16M24 38h10" /></>],
  [/\bsel\b|poivre|fleur de sel/, <><path d="M20 24h24l4 28a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#FFF" /><path d="M22 24c0-14 20-14 20 0z" fill="#DADDE2" /><path d="M29 18h1M35 18h1" strokeWidth="3.5" /></>],
  [/curry|cumin|curcuma|paprika|cannelle|epice|massale|colombo|vanille|muscade|safran/, spoon("#E58A1F")],
];

const FALLBACK = bowl("#E9DCC6", "#FFF");

export function IngredientArt({ item, size = 54 }: { item: string; size?: number }) {
  const n = norm(item);
  const art = ART.find(([re]) => re.test(n))?.[1] ?? FALLBACK;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="#101114"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {art}
    </svg>
  );
}
