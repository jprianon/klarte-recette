import assert from "node:assert/strict";
import test from "node:test";
import { HEALTHY } from "../src/features/healthy/catalogue.ts";
import { healthyById, healthyDraft, healthyId, healthyOf } from "../src/features/healthy/healthy.ts";
import { norm, toNumber } from "../src/features/recipes/quantities.ts";
import { plusDays } from "../src/features/reminders/reminders.ts";

test("trois recettes par jour, un repas de chaque, les mêmes toute la journée", () => {
  const today = healthyOf("2026-12-29");
  assert.deepEqual(today.map((r) => r.slot), ["matin", "midi", "soir"]);
  assert.deepEqual(healthyOf("2026-12-29"), today);
});

test("aucun plat ne revient avant neuf jours", () => {
  for (let d = 0; d < 60; d++) {
    const seen = Array.from({ length: 9 }, (_, i) => healthyOf(plusDays("2026-12-29", d + i))).flat();
    assert.equal(new Set(seen.map((r) => r.id)).size, 27);
  }
});

test("chaque recette tient ses promesses : légère, protéinée, rapide", () => {
  assert.equal(new Set(HEALTHY.map((r) => r.id)).size, HEALTHY.length);
  assert.equal(new Set(HEALTHY.map((r) => norm(r.title))).size, HEALTHY.length);
  for (const r of HEALTHY) {
    assert.ok(r.kcal / 2 <= 600, `${r.title} : ${r.kcal / 2} kcal`);
    assert.ok(r.protein / 2 >= 20, `${r.title} : ${r.protein / 2} g de protéines`);
    assert.ok(r.prep + r.cook <= 35, `${r.title} : ${r.prep + r.cook} min`);
    const d = healthyDraft(r);
    for (const i of d.ingredients) assert.ok(toNumber(i.qty), `${r.title} : ${i.item} sans quantité`);
    if (r.slot === "matin") {
      assert.ok(d.ingredients.some((i) => /oeuf/.test(norm(i.item))), `${r.title} : sans œuf`);
      assert.doesNotMatch(norm(r.ingredients.join(" ")), /jambon|lardon|bacon|saucisse|chorizo/);
    }
  }
});

test("retrouver une recette proposée par son lien", () => {
  const r = HEALTHY[0]!;
  assert.equal(healthyById(healthyId(r)), r);
  assert.equal(healthyById("healthy-inconnue"), null);
  assert.equal(healthyById(null), null);
});
