# Déploiement de Klarte Recette (VPS)

Un conteneur `klarte-vie-web` (port local 3031) et sa base `klarte-db`, derrière le Nginx de l'hôte sur `vie.klarte.re` (`deploy/nginx-vie.conf`, HTTPS par certbot).

**Ne pas changer** le nom du projet dans `docker-compose.yml` : il nomme le volume de la base.

## Première installation

```bash
cp .env.example .env      # ACCESS_CODE, mot de passe Postgres, clé Claude
docker compose up -d --build
```

## Clé Claude

Le plus simple : GitHub → Settings → Secrets and variables → Actions → `ANTHROPIC_API_KEY`, puis Actions → Deploy VPS → Run workflow. Le déploiement la recopie dans le `.env`. Sinon, la mettre à la main dans le `.env` puis `docker compose up -d app`.

## Mises à jour

### Automatique (GitHub Actions)

Chaque push sur `main` déclenche `.github/workflows/deploy.yml` : connexion SSH en tant que
`deploy`, sauvegarde de la base, `git merge --ff-only origin/main`, rebuild du seul service `app` (la base n'est pas
touchée), puis vérification que `127.0.0.1:3031` répond.

Mise en place, une seule fois, sur le VPS :

```bash
cd /chemin/vers/klarte-recette && git pull
sudo bash deploy/setup-gha-deploy.sh "$(pwd)"
```

Le script crée l'utilisateur `deploy`, sa clé SSH et les secrets `VPS_HOST`, `VPS_PORT`,
`VPS_USER`, `VPS_APP_DIR`, `VPS_SSH_KEY` (via `gh` s'il est connecté, sinon il les affiche
pour les coller dans Settings → Secrets → Actions). Relance possible depuis l'onglet
Actions → Deploy VPS → Run workflow.

### Manuelle

```bash
git pull
docker compose up -d --build     # dans chaque dossier concerné
```
