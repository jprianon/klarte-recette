import assert from "node:assert/strict";
import test from "node:test";
import * as q from "../src/features/recipes/quantities.ts";

test("lecture d'une ligne", () => {
  const p = (s: string) => Object.values(q.parseIngredientLine(s));
  assert.deepEqual(p("2 blancs de poulet"), ["2", null, "blancs de poulet"]);
  assert.deepEqual(p("400 ml de lait de coco"), ["400", "ml", "lait de coco"]);
  assert.deepEqual(p("400g farine"), ["400", "g", "farine"]);
  assert.deepEqual(p("1/2 oignon"), ["1/2", null, "oignon"]);
  assert.deepEqual(p("1 1/2 c. à s. d'huile"), ["1 1/2", "c. à s.", "huile"]);
  assert.deepEqual(p("2 c.à.s pâte de curry"), ["2", "c.à.s", "pâte de curry"]);
  assert.deepEqual(p("2 cuillères à soupe de miel"), ["2", "cuillères à soupe", "miel"]);
  assert.deepEqual(p("2 gousses d'ail"), ["2", "gousses", "ail"]);
  assert.deepEqual(p("sel"), [null, null, "sel"]);
  assert.deepEqual(p("1 oignon rouge"), ["1", null, "oignon rouge"]);
  assert.deepEqual(p("½ citron"), ["½", null, "citron"]);
});
test("échelle", () => {
  assert.equal(q.scaleQty("1/2", 2), "1");
  assert.equal(q.scaleQty("3", 0.5), "1½");
  assert.equal(q.scaleQty("400", 1.5), "600");
  assert.equal(q.scaleQty("2 à 3", 2), "2 à 3");
  assert.equal(q.scaleQty(null, 2), null);
  assert.equal(q.scaleQty("1", 0.25), "¼");
});
test("mesure et anciennes fiches", () => {
  assert.equal(q.measure({ qty: "2", unit: "gousses", item: "ail" }, 0.5), "1 gousse");
  assert.equal(q.measure({ qty: "2", unit: "c.à.s", item: "x" }), "2 c. à s.");
  assert.equal(q.measure({ qty: "1", unit: "cuillère à café", item: "x" }), "1 c. à c.");
  assert.deepEqual(q.tidyIngredient({ qty: "2", unit: "blancs", item: "de poulet" }), { qty: "2", unit: null, item: "blancs de poulet" });
  assert.deepEqual(q.tidyIngredient({ qty: "2", unit: "c.à.s", item: "miel" }), { qty: "2", unit: "c.à.s", item: "miel" });
});
test("accord du nom", () => {
  const n = (qty: string, item: string, f: number) => q.itemName({ qty, unit: null, item }, f);
  assert.equal(n("2", "blancs de poulet", 0.5), "blanc de poulet");
  assert.equal(n("4", "tomates", 1), "tomates");
  assert.equal(n("2", "ananas", 0.5), "ananas");
});
test("fusion des courses", () => {
  assert.deepEqual(q.mergeShopping([{ id: "a", label: "200 g riz" }, { id: "b", label: "1 oignon" }], ["300 g riz", "2 oignons", "100 g oignon", "sel", "sel", "0,6 kg riz"]), {
    update: [{ id: "a", label: "1,1 kg riz" }, { id: "b", label: "3 oignons" }],
    insert: ["100 g oignon", "sel"],
  });
});
test("rayons", () => {
  const e = { "400 ml lait de coco": "Placard", "1 l lait": "Frais", "2 blancs de poulet": "Viande et poisson", "3 oignons": "Fruits et légumes", "300 g riz basmati": "Placard", "4 œufs": "Frais", "papier toilette": "Autres", "1 boîte de haricots rouges": "Placard", "1 pomme": "Fruits et légumes" };
  for (const [k, v] of Object.entries(e)) assert.equal(q.aisleOf(k), v, k);
});
test("durées", () => {
  const d = (s: string) => q.stepDurations(s).map((x) => x.seconds);
  assert.deepEqual(d("Mijoter 20 min"), [1200]);
  assert.deepEqual(d("Cuire 1 h 30 à 180 °C"), [5400]);
  assert.deepEqual(d("Cuire 1h30"), [5400]);
  assert.deepEqual(d("Enfourner 30 à 40 min"), [1800]);
  assert.deepEqual(d("Mixer 45 s puis 2 minutes"), [45, 120]);
  assert.deepEqual(d("Ajouter 3 sachets et 2 morceaux"), []);
  assert.deepEqual(d("Reposer 1 h, puis 10 min"), [3600, 600]);
});
test("ingrédients par étape", () => {
  const ings = ["1 oignon", "2 gousses d'ail", "2 blancs de poulet", "400 ml lait de coco", "300 g riz basmati"].map(q.parseIngredientLine);
  assert.deepEqual(q.ingredientsByStep(["Faire revenir l'oignon et l'ail.", "Ajouter le poulet.", "Verser le lait de coco sur le poulet.", "Servir avec le riz."], ings), [[0, 1], [2], [3], [4]]);
});

test("plat au poulet, pas au bouillon de poulet", () => {
  assert.equal(q.isChicken("Poulet yassa Plats", []), true);
  assert.equal(q.isChicken("Curry express", ["blancs de poulet"]), true);
  assert.equal(q.isChicken("Risotto", ["cube de bouillon de poulet"]), false);
  assert.equal(q.isChicken("Risotto", ["épices à poulet", "riz"]), false);
  assert.equal(q.isChicken("Daube chouchou", ["chouchou"]), false);
});
