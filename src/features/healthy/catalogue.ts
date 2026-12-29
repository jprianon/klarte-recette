import type { Slot } from "@/features/reminders/reminders";

/**
 * Recettes healthy proposées chaque jour (voir healthy.ts). Toutes pour 2 personnes,
 * 35 min au plus, avec son matériel. Le matin : toujours des œufs, jamais de charcuterie.
 * Macros estimées pour la recette ENTIÈRE. tests/healthy.test.ts vérifie ces règles.
 */
export interface HealthyRecipe {
  id: string;
  slot: Extract<Slot, "matin" | "midi" | "soir">;
  title: string;
  prep: number;
  cook: number;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  ingredients: string[];
  steps: string[];
}

export const HEALTHY: HealthyRecipe[] = [
  {
    id: "oeufs-epinards", slot: "matin", title: "Œufs brouillés aux épinards", prep: 5, cook: 6,
    kcal: 690, carbs: 45, protein: 47, fat: 33,
    ingredients: ["5 œufs", "150 g épinards", "2 tranches pain complet", "1 c. à c. huile d'olive"],
    steps: [
      "Fais tomber les épinards 2 min à la poêle avec l'huile.",
      "Bats les œufs, verse-les et remue 3 min à feu doux : ils doivent rester crémeux.",
      "Sers sur le pain grillé.",
    ],
  },
  {
    id: "muffins-brocoli", slot: "matin", title: "Muffins aux œufs, brocoli et feta", prep: 10, cook: 18,
    kcal: 660, carbs: 33, protein: 44, fat: 36,
    ingredients: ["4 œufs", "150 g brocoli", "60 g feta", "40 g flocons d'avoine"],
    steps: [
      "Coupe le brocoli en tout petits bouquets et cuis-le 3 min au micro-ondes avec un fond d'eau.",
      "Bats les œufs avec les flocons d'avoine, puis ajoute le brocoli et la feta émiettée.",
      "Répartis dans 6 moules à muffins et enfourne 15 min à 180 °C en chaleur tournante. Se garde 2 jours au frigo.",
    ],
  },
  {
    id: "pancakes-banane", slot: "matin", title: "Pancakes avoine et banane", prep: 5, cook: 10,
    kcal: 760, carbs: 79, protein: 48, fat: 26,
    ingredients: ["3 œufs", "80 g flocons d'avoine", "1 banane", "150 g skyr", "1 c. à c. huile d'olive"],
    steps: [
      "Passe les œufs, les flocons d'avoine et la banane 30 s au blender.",
      "Huile la poêle et cuis des petits pancakes 2 min par face.",
      "Sers avec le skyr.",
    ],
  },
  {
    id: "omelette-champignons", slot: "matin", title: "Omelette champignons et chèvre", prep: 5, cook: 9,
    kcal: 780, carbs: 50, protein: 54, fat: 40,
    ingredients: ["5 œufs", "200 g champignons", "40 g fromage de chèvre frais", "2 tranches pain complet", "1 c. à c. huile d'olive"],
    steps: [
      "Coupe les champignons en lamelles et fais-les dorer 5 min à la poêle avec l'huile.",
      "Verse les œufs battus et laisse prendre 3 min.",
      "Ajoute le chèvre, plie l'omelette et sers avec le pain.",
    ],
  },
  {
    id: "oeufs-cocotte", slot: "matin", title: "Œufs cocotte tomate et mozzarella", prep: 5, cook: 12,
    kcal: 740, carbs: 52, protein: 49, fat: 36,
    ingredients: ["4 œufs", "200 g tomates concassées", "60 g mozzarella", "2 tranches pain complet", "1 bouquet basilic"],
    steps: [
      "Répartis les tomates dans deux ramequins et casse deux œufs dans chacun.",
      "Ajoute la mozzarella et enfourne 12 min à 180 °C en chaleur tournante.",
      "Parsème de basilic et sers avec le pain.",
    ],
  },
  {
    id: "tartines-avocat", slot: "matin", title: "Tartines avocat, œuf et skyr", prep: 8, cook: 9,
    kcal: 870, carbs: 54, protein: 54, fat: 44,
    ingredients: ["4 œufs", "1 avocat", "150 g skyr", "2 tranches pain complet", "1/2 citron"],
    steps: [
      "Cuis les œufs 9 min dans une casserole d'eau bouillante, puis passe-les sous l'eau froide.",
      "Écrase l'avocat avec le citron et une pincée de sel.",
      "Étale l'avocat et le skyr sur le pain grillé, puis pose les œufs en tranches.",
    ],
  },
  {
    id: "porridge-pomme", slot: "matin", title: "Porridge à l'œuf, pomme et cannelle", prep: 5, cook: 8,
    kcal: 760, carbs: 86, protein: 50, fat: 21,
    ingredients: ["80 g flocons d'avoine", "300 ml lait demi-écrémé", "2 œufs", "1 pomme", "150 g skyr", "1 c. à c. cannelle"],
    steps: [
      "Fais chauffer le lait et les flocons d'avoine 5 min dans une casserole en remuant.",
      "Baisse le feu, ajoute les œufs battus et remue sans arrêt 2 min : le porridge devient crémeux.",
      "Sers avec le skyr, la pomme en dés et la cannelle.",
    ],
  },
  {
    id: "shakshuka", slot: "matin", title: "Shakshuka express au poivron", prep: 7, cook: 18,
    kcal: 840, carbs: 74, protein: 50, fat: 34,
    ingredients: ["5 œufs", "400 g tomates concassées", "1 poivron", "1 oignon", "1 c. à c. cumin", "2 tranches pain complet", "1 c. à c. huile d'olive"],
    steps: [
      "Fais revenir l'oignon et le poivron en lamelles 6 min à la poêle avec l'huile.",
      "Ajoute les tomates et le cumin, laisse mijoter 5 min.",
      "Casse les œufs dans la sauce, couvre 6 min et sers avec le pain.",
    ],
  },
  {
    id: "roules-oeufs", slot: "matin", title: "Roulés aux œufs et crudités", prep: 10, cook: 4,
    kcal: 810, carbs: 71, protein: 48, fat: 33,
    ingredients: ["4 œufs", "2 tortillas complètes", "1 carotte", "100 g skyr", "1/2 salade", "1 c. à c. huile d'olive"],
    steps: [
      "Bats les œufs et cuis-les en omelette fine, 4 min à la poêle avec l'huile.",
      "Râpe la carotte et étale le skyr sur les tortillas.",
      "Ajoute l'omelette, la carotte et la salade, puis roule bien serré. Se prépare la veille.",
    ],
  },
  {
    id: "bowl-poulet-quinoa", slot: "midi", title: "Bowl poulet, quinoa et avocat", prep: 10, cook: 15,
    kcal: 900, carbs: 77, protein: 77, fat: 27,
    ingredients: ["250 g blanc de poulet", "120 g quinoa", "1/2 avocat", "1/2 concombre", "1 citron", "1 c. à s. huile d'olive"],
    steps: [
      "Rince le quinoa et cuis-le 12 min dans une casserole d'eau salée.",
      "Coupe le poulet en dés et fais-le dorer 8 min à la poêle avec la moitié de l'huile, jusqu'à ce qu'il soit cuit à cœur.",
      "Dresse avec l'avocat et le concombre, puis arrose de citron et du reste d'huile.",
    ],
  },
  {
    id: "salade-lentilles-thon", slot: "midi", title: "Salade de lentilles au thon", prep: 10, cook: 0,
    kcal: 760, carbs: 89, protein: 67, fat: 11,
    ingredients: ["1 boîte lentilles", "1 boîte thon au naturel", "2 tomates", "1/2 oignon rouge", "1 c. à s. huile d'olive", "1 c. à s. vinaigre", "2 tranches pain complet"],
    steps: [
      "Rince et égoutte les lentilles, émiette le thon.",
      "Coupe les tomates en dés et l'oignon en fines lamelles.",
      "Mélange tout avec l'huile et le vinaigre. Sers avec le pain.",
    ],
  },
  {
    id: "roules-poulet", slot: "midi", title: "Roulés de poulet et crudités", prep: 10, cook: 8,
    kcal: 800, carbs: 73, protein: 74, fat: 22,
    ingredients: ["250 g blanc de poulet", "2 tortillas complètes", "1 carotte", "1 yaourt nature", "1/2 salade", "1/2 citron", "1 c. à c. huile d'olive"],
    steps: [
      "Coupe le poulet en lanières et cuis-le 8 min à la poêle avec l'huile, jusqu'à ce qu'il soit cuit à cœur.",
      "Mélange le yaourt et le citron, râpe la carotte.",
      "Garnis les tortillas de sauce, de salade, de carotte et de poulet, puis roule.",
    ],
  },
  {
    id: "riz-crevettes", slot: "midi", title: "Riz sauté aux crevettes", prep: 10, cook: 18,
    kcal: 870, carbs: 108, protein: 73, fat: 14,
    ingredients: ["250 g crevettes cuites décortiquées", "120 g riz", "1 courgette", "1 carotte", "1 œuf", "2 c. à s. sauce soja", "1 c. à s. huile d'olive"],
    steps: [
      "Cuis le riz 11 min dans une casserole d'eau, puis égoutte-le.",
      "Fais sauter la carotte et la courgette en petits dés 5 min au wok avec l'huile.",
      "Ajoute l'œuf battu, le riz, les crevettes et la sauce soja, puis fais sauter 2 min à feu vif.",
    ],
  },
  {
    id: "pois-chiches-feta", slot: "midi", title: "Salade pois chiches, feta et œufs", prep: 10, cook: 9,
    kcal: 760, carbs: 63, protein: 43, fat: 35,
    ingredients: ["1 boîte pois chiches", "60 g feta", "2 œufs", "2 tomates", "1/2 concombre", "1/2 citron", "1 c. à c. huile d'olive"],
    steps: [
      "Cuis les œufs 9 min dans une casserole d'eau bouillante, puis passe-les sous l'eau froide.",
      "Rince les pois chiches, coupe les tomates et le concombre en dés.",
      "Mélange avec l'huile et le citron, puis ajoute la feta et les œufs en quartiers.",
    ],
  },
  {
    id: "pates-poulet-brocoli", slot: "midi", title: "Pâtes complètes poulet et brocoli", prep: 8, cook: 15,
    kcal: 920, carbs: 107, protein: 83, fat: 13,
    ingredients: ["140 g pâtes complètes", "200 g blanc de poulet", "1 brocoli", "100 g skyr", "1 gousse ail", "1/2 citron", "1 c. à c. huile d'olive"],
    steps: [
      "Cuis les pâtes selon le paquet dans une casserole d'eau salée, avec le brocoli en bouquets pour les 5 dernières minutes.",
      "Fais dorer le poulet en dés et l'ail écrasé 8 min à la poêle avec l'huile, jusqu'à ce qu'il soit cuit à cœur.",
      "Hors du feu, mélange tout avec le skyr et le citron.",
    ],
  },
  {
    id: "veloute-corail", slot: "midi", title: "Velouté lentilles corail et carotte", prep: 8, cook: 25,
    kcal: 860, carbs: 134, protein: 58, fat: 4,
    ingredients: ["180 g lentilles corail", "3 carottes", "1 oignon", "800 ml eau", "1 c. à c. cumin", "100 g skyr"],
    steps: [
      "Coupe les carottes et l'oignon en morceaux, rince les lentilles.",
      "Mets tout au Companion avec l'ultrablade, l'eau, le cumin et du sel : programme Soupe, 25 min à 100 °C.",
      "Sers avec une cuillère de skyr.",
    ],
  },
  {
    id: "bowl-saumon", slot: "midi", title: "Bowl saumon, riz et concombre", prep: 10, cook: 12,
    kcal: 1010, carbs: 106, protein: 61, fat: 35,
    ingredients: ["2 pavés de saumon", "120 g riz", "1/2 concombre", "1 carotte", "1 c. à s. sauce soja", "1/2 citron"],
    steps: [
      "Lance le riz 11 min dans une casserole d'eau.",
      "Cuis le saumon 9 min à l'air fryer, à 180 °C.",
      "Râpe la carotte et coupe le concombre en rondelles.",
      "Dresse sur le riz, puis arrose de sauce soja et de citron.",
    ],
  },
  {
    id: "patates-douces-thon", slot: "midi", title: "Patates douces farcies au thon", prep: 5, cook: 10,
    kcal: 680, carbs: 97, protein: 59, fat: 2,
    ingredients: ["2 patates douces", "1 boîte thon au naturel", "150 g skyr", "1/2 citron", "1 botte ciboulette"],
    steps: [
      "Pique les patates douces à la fourchette et cuis-les 10 min au micro-ondes, en les retournant à mi-cuisson.",
      "Mélange le thon, le skyr, le citron et la ciboulette.",
      "Ouvre les patates en deux et garnis-les.",
    ],
  },
  {
    id: "boulgour-dinde", slot: "midi", title: "Salade de boulgour, dinde et menthe", prep: 12, cook: 12,
    kcal: 800, carbs: 97, protein: 78, fat: 9,
    ingredients: ["120 g boulgour", "250 g escalope de dinde", "2 tomates", "1/2 concombre", "1 bouquet menthe", "1 citron", "1 c. à s. huile d'olive"],
    steps: [
      "Cuis le boulgour 10 min dans une casserole d'eau, puis rince-le à l'eau froide.",
      "Fais dorer la dinde en lanières 7 min à la poêle avec un peu d'huile, jusqu'à ce qu'elle soit cuite à cœur.",
      "Coupe les tomates et le concombre en petits dés, cisèle la menthe.",
      "Mélange tout avec le citron et le reste d'huile.",
    ],
  },
  {
    id: "cabillaud-courgettes", slot: "soir", title: "Cabillaud au four, citron et courgettes", prep: 10, cook: 24,
    kcal: 640, carbs: 69, protein: 67, fat: 9,
    ingredients: ["2 pavés de cabillaud", "2 courgettes", "350 g pommes de terre", "1 citron", "1 c. à s. huile d'olive"],
    steps: [
      "Coupe les pommes de terre et les courgettes en fines rondelles.",
      "Étale-les sur une plaque avec l'huile et du sel, puis enfourne 12 min à 200 °C en chaleur tournante.",
      "Pose le cabillaud et le citron en tranches dessus, puis remets 12 min au four.",
    ],
  },
  {
    id: "poulet-paprika", slot: "soir", title: "Poulet paprika, patate douce et brocoli", prep: 10, cook: 20,
    kcal: 800, carbs: 72, protein: 87, fat: 15,
    ingredients: ["300 g blanc de poulet", "1 patate douce", "1 brocoli", "1 yaourt nature", "1 c. à c. paprika", "1 c. à s. huile d'olive"],
    steps: [
      "Coupe la patate douce en petits dés, mélange-la à la moitié de l'huile et cuis-la 8 min à l'air fryer, à 190 °C.",
      "Ajoute le poulet en dés avec le paprika et le reste d'huile, puis cuis encore 12 min : il doit être cuit à cœur.",
      "Pendant ce temps, cuis le brocoli 5 min au micro-ondes avec un fond d'eau.",
      "Sers avec le yaourt salé et poivré.",
    ],
  },
  {
    id: "boulettes-dinde", slot: "soir", title: "Boulettes de dinde, tomate et courgettes", prep: 12, cook: 20,
    kcal: 850, carbs: 51, protein: 86, fat: 31,
    ingredients: ["300 g dinde hachée", "40 g flocons d'avoine", "1 œuf", "400 g tomates concassées", "2 courgettes", "1 gousse ail", "1 c. à c. huile d'olive"],
    steps: [
      "Mélange la dinde, les flocons d'avoine et l'œuf, sale, puis forme 12 petites boulettes.",
      "Fais-les dorer 5 min à la poêle avec l'huile.",
      "Ajoute les tomates, l'ail et les courgettes en dés, couvre et laisse mijoter 15 min.",
    ],
  },
  {
    id: "dahl-epinards", slot: "soir", title: "Dahl de lentilles corail aux épinards", prep: 8, cook: 22,
    kcal: 1120, carbs: 166, protein: 53, fat: 22,
    ingredients: ["160 g lentilles corail", "100 ml lait de coco", "200 g épinards", "1 oignon", "1 c. à s. curry", "80 g riz", "450 ml eau"],
    steps: [
      "Fais revenir l'oignon et le curry 3 min dans une casserole, avec une cuillère de lait de coco.",
      "Ajoute les lentilles rincées et l'eau, puis laisse mijoter 15 min. Cuis le riz à part pendant ce temps.",
      "Ajoute les épinards et le reste du lait de coco, puis laisse 3 min.",
    ],
  },
  {
    id: "cari-poulet", slot: "soir", title: "Cari de poulet léger", prep: 10, cook: 25,
    kcal: 900, carbs: 112, protein: 82, fat: 12,
    ingredients: ["300 g blanc de poulet", "3 tomates", "1 oignon", "2 gousses ail", "1 c. à c. curcuma", "1 branche thym", "120 g riz", "1 c. à s. huile d'olive"],
    steps: [
      "Fais dorer le poulet en morceaux 5 min à la sauteuse avec l'huile.",
      "Ajoute l'oignon, l'ail écrasé, le curcuma et le thym, et remue 3 min.",
      "Ajoute les tomates en dés, couvre et laisse mijoter 15 min. Cuis le riz à part pendant ce temps.",
    ],
  },
  {
    id: "wok-boeuf", slot: "soir", title: "Wok de bœuf au brocoli", prep: 10, cook: 14,
    kcal: 930, carbs: 114, protein: 74, fat: 17,
    ingredients: ["250 g rumsteck", "1 brocoli", "1 oignon", "1 c. à c. gingembre", "2 c. à s. sauce soja", "120 g riz", "1 c. à s. huile d'olive"],
    steps: [
      "Lance le riz 11 min dans une casserole d'eau.",
      "Cuis le brocoli en petits bouquets 4 min au micro-ondes avec un fond d'eau.",
      "Saisis le rumsteck en lamelles 2 min au wok très chaud avec l'huile, puis réserve-le.",
      "Fais sauter l'oignon, le gingembre et le brocoli 4 min, puis remets la viande avec la sauce soja.",
    ],
  },
  {
    id: "papillotes-saumon", slot: "soir", title: "Papillotes de saumon aux poireaux", prep: 10, cook: 20,
    kcal: 1060, carbs: 81, protein: 80, fat: 41,
    ingredients: ["2 pavés de saumon", "2 poireaux", "100 g quinoa", "100 g skyr", "1 c. à c. moutarde", "1/2 citron"],
    steps: [
      "Lave et émince les poireaux, puis cuis-les 5 min au micro-ondes avec un fond d'eau.",
      "Répartis-les sur deux feuilles de papier cuisson, pose le saumon et le citron, ferme et enfourne 15 min à 180 °C en chaleur tournante.",
      "Rince le quinoa et cuis-le 12 min dans une casserole d'eau salée.",
      "Mélange le skyr et la moutarde, et sers en sauce.",
    ],
  },
  {
    id: "nouilles-crevettes", slot: "soir", title: "Nouilles sautées crevettes et chou", prep: 10, cook: 10,
    kcal: 830, carbs: 106, protein: 74, fat: 10,
    ingredients: ["250 g crevettes cuites décortiquées", "130 g nouilles de blé", "300 g chou chinois", "1 carotte", "2 c. à s. sauce soja", "1 gousse ail", "1 c. à s. huile d'olive"],
    steps: [
      "Cuis les nouilles selon le paquet, puis égoutte-les.",
      "Fais sauter la carotte en fins bâtonnets, le chou émincé et l'ail 5 min au wok avec l'huile.",
      "Ajoute les crevettes, les nouilles et la sauce soja, puis fais sauter 2 min à feu vif.",
    ],
  },
  {
    id: "steaks-haricots", slot: "soir", title: "Steaks de haricots rouges et crudités", prep: 12, cook: 14,
    kcal: 760, carbs: 88, protein: 54, fat: 16,
    ingredients: ["1 boîte haricots rouges", "60 g flocons d'avoine", "1 œuf", "1 c. à c. paprika", "150 g skyr", "1/2 salade", "2 tomates", "1 c. à s. huile d'olive"],
    steps: [
      "Rince les haricots et écrase-les à la fourchette avec les flocons d'avoine, l'œuf, le paprika et du sel.",
      "Forme 4 steaks, huile-les et cuis-les 14 min à l'air fryer, à 180 °C, en les retournant à mi-cuisson.",
      "Sers avec la salade, les tomates et le skyr en sauce.",
    ],
  },
  {
    id: "soupe-poulet", slot: "soir", title: "Soupe poulet, gingembre et vermicelles", prep: 10, cook: 20,
    kcal: 730, carbs: 88, protein: 75, fat: 7,
    ingredients: ["250 g blanc de poulet", "80 g vermicelles de riz", "2 carottes", "200 g champignons", "1 c. à s. gingembre", "1 l bouillon de volaille", "1 c. à s. sauce soja"],
    steps: [
      "Porte le bouillon à ébullition dans une casserole avec le gingembre et les carottes en fines rondelles.",
      "Ajoute le poulet en fines lamelles et les champignons, puis laisse frémir 12 min, jusqu'à ce que le poulet soit cuit à cœur.",
      "Ajoute les vermicelles, laisse 3 min et assaisonne de sauce soja.",
    ],
  },
  {
    id: "chili-dinde", slot: "soir", title: "Chili de dinde express", prep: 8, cook: 25,
    kcal: 1050, carbs: 117, protein: 85, fat: 22,
    ingredients: ["250 g dinde hachée", "1 boîte haricots rouges", "400 g tomates concassées", "1 poivron", "1 oignon", "1 c. à c. cumin", "1 c. à c. paprika", "60 g riz", "1 c. à c. huile d'olive"],
    steps: [
      "Fais revenir l'oignon, le poivron en dés et la dinde 7 min à la sauteuse avec l'huile, en émiettant bien la viande.",
      "Ajoute les tomates, les haricots rincés, le cumin et le paprika, puis laisse mijoter 18 min.",
      "Cuis le riz à part pendant ce temps et sers.",
    ],
  },
];
