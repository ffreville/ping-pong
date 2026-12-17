# Ping Pong Club

Fiches d'entraînement de tennis de table (services animés, puis retours, exercices, matériel).
Site statique [Astro](https://astro.build), publié sur GitHub Pages : https://ffreville.github.io/ping-pong/

## Développer

```bash
npm install
npm run dev      # http://localhost:4321/ping-pong/
npm run build    # génère dist/
```

## Ajouter un service

Créer un fichier dans `src/content/services/` (copier une fiche existante).
Le haut du fichier décrit l'animation, le reste est du Markdown.

Repère de l'animation (cm) : `x` de 0 (ta ligne de fond) à 274 (ligne adverse), filet à 137 ;
`y` > 0 = ta gauche (côté coup droit d'un adversaire droitier) ; `z` = hauteur au-dessus de la table.
Voir `src/lib/serve-engine.ts` pour le détail des champs.

## Déploiement

Chaque push sur `main` déploie le site via `.github/workflows/deploy.yml`.
À activer une fois : *Settings → Pages → Source : GitHub Actions*.
