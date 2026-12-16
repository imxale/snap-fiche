# Snap Fiche

Application de révision : on photographie ses fiches de cours, manuscrites ou imprimées, et l'application en tire des quiz et des cas pratiques d'entraînement.

## Ce que fait l'application

- **Matières et chapitres** : chaque matière a un contexte (par exemple « droit des contrats »), transmis au modèle pour qu'il respecte le vocabulaire du domaine.
- **Lecture des fiches (OCR)** : une photo de fiche est envoyée à Gemini, qui en extrait le texte sans le résumer. Les mots qu'il n'arrive pas à lire sont remplacés par `[illisible]` ; l'application le signale sur la fiche et l'utilisateur corrige le texte avant de s'en servir.
- **Quiz** : à partir des fiches d'un chapitre, génération d'un QCM (nombre de questions au choix, questions Vrai/Faux en option), avec une explication pour chaque bonne réponse. La réponse du modèle est demandée en JSON.
- **Cas pratiques** : lecture des cas pratiques photographiés, puis génération d'un nouveau cas à partir du cours et des exemples du chapitre.
- **Bascule de modèle** : si le quota d'un modèle Gemini est atteint (erreur 429), la requête est rejouée sur le modèle suivant de la liste.

## Stack

| | |
|---|---|
| Front et serveur | Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4 |
| Données | Supabase : PostgreSQL, authentification, stockage des images, politiques RLS par utilisateur |
| IA | Gemini (`@google/generative-ai`) pour l'OCR et la génération |
| Déploiement | Vercel |

```
src/
  actions/     Server Actions (fiches, quiz, cas pratiques, matières, profil, auth)
  queries/     lectures en base
  services/    appels à Gemini (OCR, quiz, cas pratiques, bascule de modèle)
  app/         pages : matières, chapitres, quiz, profil, connexion
supabase/
  migrations/  schéma, politiques RLS, stockage, profils
```

## Lancer en local

Prérequis : Node 20+, pnpm, un projet Supabase et une clé Gemini.

```bash
pnpm install
pnpm dev
```

Variables d'environnement (`.env.local`) :

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
GEMINI_API_KEY=
```

Les migrations du dossier `supabase/migrations` s'appliquent avec la CLI Supabase (`supabase db push`).

## Limites

- Le JSON renvoyé par le modèle n'est pas validé par un schéma : s'il est mal formé, le quiz s'affiche en erreur.
- Pas de tests automatisés.
