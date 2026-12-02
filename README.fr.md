# isoline

**Des illustrations isométriques en trait fin, générées par du code.** Trait clair sur fond quasi noir, un seul accent teal, SVG animé. Pour des tableaux de bord, des pages produit et de la documentation : objets IoT, scènes énergie, graphes 3D et vues éclatées interactives.

C'est un **skill Claude Code** (demande *« dessine une carte isométrique de notre passerelle »* et Claude construit puis vérifie la scène), et c'est aussi une **bibliothèque JS sans dépendance**.

**[Démos en ligne](https://baptisteftr.github.io/isoline/)** · [English](README.md)

<p align="center"><img src="docs/cards.svg" alt="Trois cartes : maison avec panneaux solaires, batterie et voiture électrique ; passerelle IoT avec capteurs ; histogramme 3D" width="100%"></p>

<p align="center"><img src="docs/sensor-loop.svg" alt="Vue éclatée d'une sonde de sol qui se sépare puis se réassemble" width="420"></p>

## Ce que ça fait

- **De la vraie 3D, au rendu plat.** On décrit la scène en unités 3D (boîtes, cylindres, profils extrudés, dalles inclinées). Le moteur projette, masque les faces cachées, ne trace que les vraies arêtes et les contours, et calcule ce qui passe devant quoi.
- **Des détails posés sur les faces.** Écrans, LED, portes, étiquettes et grilles suivent la perspective, texte mono compris.
- **Des animations qui ont du sens.** Énergie qui circule, ondes radio, LED, batterie qui se charge, barres qui poussent. Tout est en CSS/SMIL dans le SVG : ça marche dans un `<img>` et sur GitHub, et ça respecte `prefers-reduced-motion`.
- **Vues éclatées.** On liste les pièces de bas en haut et on obtient une page interactive (Assemblé / Ouvert / Éclaté, curseur d'écart, étiquettes, pointillés d'assemblage, cadrage automatique) ainsi qu'un SVG qui tourne en boucle.
- **Cartes de tableau de bord** : titre, KPI, illustration et lignes de détail.

## Avec Claude Code

```text
/plugin marketplace add baptisteftr/isoline
/plugin install isoline@isoline
```

Ensuite, il suffit de demander, par exemple :

> Dessine une carte isométrique avec une pompe à chaleur reliée à une maison, avec le flux d'énergie animé.
>
> Fais une vue éclatée de notre prise connectée : coque, carte relais, bouton, anneau de LED.

Claude écrit la scène, fait un aperçu, **le regarde** et corrige les chevauchements avant de livrer le SVG/PNG/HTML. L'export PNG passe par une dépendance optionnelle que Claude propose d'installer la première fois.

## Sans Claude

```bash
git clone https://github.com/baptisteftr/isoline.git
cd isoline/skills/isoline && npm install   # optionnel, seulement pour le PNG
npm run demo                               # rend les exemples dans ./out
```

Les commandes, l'API et le fonctionnement sont décrits dans le [README anglais](README.md) et dans [`references/api.md`](skills/isoline/references/api.md).

## Crédits et licence

Le style visuel s'inspire des cartes isométriques partagées par [illos.dev](https://illos.dev). Ce projet en est une implémentation indépendante : tout le code et toutes les scènes sont originaux. Licence [MIT](LICENSE).
