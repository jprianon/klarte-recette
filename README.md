# Klarte Recette

Nos recettes et la semaine. PWA partagée à deux, sur `vie.klarte.re`.

- **Recettes** : grandes cartes (photo, sinon plat dessiné), filtres Protéines / Glucides (50 g par personne ou plus) / Poulet / 15 min / À l'avance / Occasions, recherche par plat, ingrédient, catégorie ou tag.
- **Healthy aujourd'hui** : trois recettes par jour (petit-déj, midi, soir) en haut de la liste, à cuisiner directement, à garder ou à mettre dans la semaine.
- **Occasions** : recettes rangées à part (apéro, fêtes), visibles sous leur filtre et par la recherche, absentes de l'accueil, des autres filtres et des idées de repas. Rangement par appui long, depuis la fiche ou depuis le filtre.
- **Fiche** : ingrédients dessinés, quantités selon le nombre de personnes, étapes avec le matériel et la température convertie pour le petit four (chaleur tournante, 220 °C max).
- **Cuisiner** : une étape à la fois, avec ses quantités et ses minuteurs.
- **Semaine** : repas du midi et du soir.
- **Rappels** : notifications selon ce qui est déjà choisi (lundi, mardi, jeudi à 20 h, vendredi à 16 h 30), fin de minuteur, recette partagée prête. Chaque téléphone a ses réglages.
- **Idées** : trois plats par repas, tirés du carnet puis de plats simples.
- **Ajouter** : lien, photo, texte ou dictée, mis en fiche par Claude (Ollama en secours). Partage direct depuis l'iPhone : [docs/raccourci-ios.md](docs/raccourci-ios.md).

## Technique

Next.js 15 (App Router), React 19, Tailwind, Postgres 16. Aucune migration à lancer : `src/lib/db.ts` crée et complète les tables au démarrage.

| Où | Quoi |
|---|---|
| `src/features/recipes/quantities.ts` | quantités, fusion et rayons des courses, durées, ingrédients par étape |
| `src/features/recipes/kitchen.ts` | matériel reconnu dans une étape, profil du four |
| `src/features/recipes/ai-provider.ts` | Claude, puis Ollama |
| `src/features/healthy/` | recettes healthy du jour : ajouter une recette = une entrée dans `catalogue.ts` |
| `src/features/reminders/` | rappels (jours, heures, textes) et idées de repas |
| `src/lib/notifications.ts`, `web-push.ts` | horloge et envoi des notifications, sans service tiers ni clé à configurer |
| `src/features/recipes/components/dish-art.tsx` | plats dessinés : ajouter un type = une règle et un dessin |
| `src/features/recipes/components/ingredient-art.tsx` | ingrédients dessinés |
| `src/features/recipes/components/recipes-app.tsx` | assemblage des écrans |

Style « Piste », commun avec Klarte Coach : fond `#F2F3F5`, cartes blanches, encre `#101114`, un seul accent `#D63A12`, police Archivo.

Les macros sont stockées pour la recette **entière** ; l'affichage divise par le nombre de personnes.

```bash
pnpm install
DATABASE_URL=postgres://… pnpm dev   # http://localhost:3031
pnpm test && pnpm typecheck && pnpm lint
```

Chaque push sur `main` déploie sur le VPS, après une sauvegarde de la base ([DEPLOY.md](DEPLOY.md)).
