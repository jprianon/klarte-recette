import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import * as r from "../src/features/reminders/reminders.ts";
import * as w from "../src/lib/web-push.ts";

const at = (date: string, time: string) => r.instantOf(date, time);
const ids = (date: string, time: string, prefs = {}, since = 0) => r.dueReminders(at(date, time), prefs, since).map((x) => x.id);

test("les quatre rappels, à l'heure de La Réunion", () => {
  assert.equal(new Date(at("2026-12-29", "20:00")).toISOString(), "2026-12-29T16:00:00.000Z");
  assert.deepEqual(ids("2026-12-28", "20:00"), ["mercredi-idees"]); // lundi
  assert.deepEqual(ids("2026-12-29", "20:00"), ["petit-dej"]); // mardi
  assert.deepEqual(ids("2026-12-30", "20:00"), []);
  assert.deepEqual(ids("2026-12-31", "20:05"), ["vendredi-idees"]); // jeudi
  assert.deepEqual(ids("2027-01-01", "16:30"), ["vendredi-soir"]); // vendredi
  assert.deepEqual(ids("2026-12-29", "19:59"), []);
  assert.deepEqual(ids("2026-12-29", "21:29"), ["petit-dej"]);
  assert.deepEqual(ids("2026-12-29", "21:30"), []);
});
test("réglages : couper, changer l'heure, pas de rappel juste après l'activation", () => {
  assert.deepEqual(ids("2026-12-29", "20:00", { "petit-dej": { on: false } }), []);
  assert.deepEqual(ids("2026-12-29", "20:00", { "petit-dej": { time: "20:30" } }), []);
  assert.deepEqual(ids("2026-12-29", "20:30", { "petit-dej": { time: "20:30" } }), ["petit-dej"]);
  assert.deepEqual(ids("2026-12-29", "20:10", {}, at("2026-12-29", "20:05")), []);
  assert.deepEqual(r.cleanPrefs({ "petit-dej": { on: false, time: "25:00", x: 1 }, autre: { on: true }, minuteur: null }), { "petit-dej": { on: false } });
});
const msg = (id: string, meals: [string, string, string?][] = [], skips: string[] = []) =>
  r.messageFor(r.REMINDERS.find((x) => x.id === id)!, "2026-12-30", meals.map(([slot, title, recipeId]) => ({ slot, title, recipeId: recipeId ?? null })), skips);
test("le texte suit ce qui est déjà choisi", () => {
  assert.equal(msg("mercredi-idees")!.body, "Midi et soir à choisir. J'ai des idées pour toi.");
  assert.equal(msg("mercredi-idees", [["midi", "Riz"]])!.body, "Le soir à choisir. J'ai des idées pour toi.");
  assert.equal(msg("mercredi-idees", [["midi", "Riz"]], ["soir"]), null);
  assert.equal(msg("petit-dej", [["matin", "Œufs durs"], ["midi", "Riz"], ["soir", "Dahl"]])!.body, "Œufs durs.");
  assert.equal(msg("petit-dej")!.body, "Choisis lequel, et il sera prêt en arrivant. Pour mercredi, il reste midi et soir à choisir.");
  assert.equal(msg("petit-dej", [["midi", "Riz"]], ["matin", "soir"]), null);
  assert.equal(msg("vendredi-idees", [["midi", "Riz"]])!.body, "Riz à midi. Il reste le soir à choisir.");
  assert.equal(msg("vendredi-idees", [["midi", "Riz"], ["soir", "Dahl"]])!.body, "Riz à midi, Dahl le soir. Tu peux avancer le midi ce soir.");
  assert.equal(msg("vendredi-idees", [], ["midi", "soir"]), null);
  assert.deepEqual(msg("vendredi-soir", [["soir", "Dahl", "abc"]]), { title: "Ce soir : Dahl", body: "Le plat est choisi, il n'y a plus qu'à cuisiner.", url: "/recettes?recipe=abc" });
  assert.equal(msg("vendredi-soir", [], ["soir"]), null);
});
test("chiffrement : exemple officiel de la RFC 8291", () => {
  const raw = (s: string) => Buffer.from(s, "base64url");
  const out = w.encrypt(
    "When I grow up, I want to be a watermelon",
    { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
    { privateKey: raw("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"), salt: raw("DGv6ra1nlYgDCS1FRnbzlw") },
  );
  assert.equal(
    out.toString("base64url"),
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
  );
});
test("signature du serveur", () => {
  const keys = w.createVapidKeys();
  const h = w.vapidHeader("https://web.push.apple.com/abc", keys, "https://vie.klarte.re");
  const [, t, k] = h.match(/^vapid t=(.+), k=(.+)$/)!;
  const [a, b, sig] = t!.split(".");
  const pub = Buffer.from(k!, "base64url");
  const key = crypto.createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") } });
  assert.ok(crypto.verify("sha256", Buffer.from(`${a}.${b}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(sig!, "base64url")));
  assert.equal(JSON.parse(Buffer.from(b!, "base64url").toString()).aud, "https://web.push.apple.com");
});
test("adresses d'envoi acceptées", () => {
  assert.ok(w.isPushEndpoint("https://web.push.apple.com/QGx"));
  assert.ok(w.isPushEndpoint("https://fcm.googleapis.com/fcm/send/x"));
  for (const bad of ["http://web.push.apple.com/x", "https://localhost/x", "https://evilpush.apple.com.fr/x", "https://web.push.apple.com:8443/x", "https://notpush.apple.com/", null]) assert.ok(!w.isPushEndpoint(bad), String(bad));
});
