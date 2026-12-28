# ilian.maciuba.fr

Portfolio en 3D : une moto sportive originale, générée par le code, dont chaque pièce présente un projet.

## Ajouter, retirer ou modifier un projet

Tout est dans `projets.json`. Pas besoin de recompiler.

- `piece` : carenage, phares, roues, cadre, moteur, reservoir, echap ou selle (une pièce peut servir deux fois)
- `fond` : black, blue, red ou light
- `image` : capture au format 16/10, en .webp
- `site`, `code` : liens facultatifs. `prive: true` affiche « Code privé »
- `texte` : une phrase par langue (`fr`, `en`, `zh`)
- `cv` (en haut du fichier) : chemin du PDF, par exemple `"cv/ilian-maciuba.pdf"`. Le bouton CV apparaît alors à la fin du site.

## Modifier le code

```bash
npm install
npm run dev      # http://localhost:8000
npm run build    # produit assets/
```

- `src/bike.js` : la moto · `src/scene.js` : caméra, lumières, circuit · `src/sound.js` : le moteur · `src/i18n.js` : les textes · `style.css` : le style

L'ancien site (BTS) est dans la branche `site-bts`.
