---
title: Service revers coupé court
order: 1
level: bases
side: revers
effects: [coupe]
length: court
summary: Le service de base par excellence. Une balle courte et coupée qui empêche l'adversaire d'attaquer directement.
goal: Obliger l'adversaire à pousser (remise coupée) pour pouvoir attaquer la 3ᵉ balle.
animation:
  player: { x: -63, y: 3, z: 4, facing: 0, twist: [20, -10] }
  spin: { top: -0.9, side: 0 }
  ball:
    - { t: 0, x: -15, y: 10, z: 4 }
    - { t: 0.55, x: -12, y: 8, z: 13, apex: 36, contact: true }
    - { t: 0.85, x: 80, y: 6, z: 0, apex: 18, bounce: true }
    - { t: 1.25, x: 180, y: -2, z: 0, apex: 22, bounce: true }
    - { t: 1.6, x: 225, y: -6, z: 0, apex: 9, bounce: true }
  racket:
    - { t: 0, x: -25, y: 8, z: 10, yaw: 0, pitch: 40 }
    - { t: 0.3, x: -38, y: 22, z: 18, yaw: 30, pitch: 60 }
    - { t: 0.55, x: -14, y: 10, z: 10, yaw: -10, pitch: 70 }
    - { t: 0.75, x: 6, y: -4, z: 8, yaw: -20, pitch: 70 }
    - { t: 1.3, x: -25, y: 8, z: 10, yaw: 0, pitch: 40 }
  events:
    - { t: 0, label: Lancer, detail: "Balle à plat dans la paume, lancer vertical d'au moins 16 cm." }
    - { t: 0.3, label: Armé, detail: "Raquette ouverte, ramenée près du ventre, poignet cassé vers l'arrière." }
    - { t: 0.55, label: Contact, detail: "Balle basse, presque à hauteur du filet. Tu brosses le dessous de la balle d'un coup de poignet sec." }
    - { t: 0.85, label: 1er rebond, detail: "Vers le milieu de ta demi-table, plutôt côté filet : c'est ce qui garde le service court." }
    - { t: 1.25, label: Rebond adverse, detail: "La balle passe bas au-dessus du filet et tombe au milieu de la table." }
    - { t: 1.6, label: 2e rebond adverse, detail: "Sans intervention de l'adversaire, la balle rebondit une deuxième fois sur sa table : le service est vraiment court." }
---

## Le geste, étape par étape

1. **Position** : face à la table, au centre ou légèrement côté revers, pieds écartés largeur d'épaules, genoux fléchis. Tu restes près de la table.
2. **Prise** : prise classique mais **détendue**. Plus la main est relâchée, plus le poignet peut accélérer au contact.
3. **Lancer** : la balle à plat dans la paume ouverte, lancer vertical d'au moins 16 cm. Pas besoin de lancer haut : un lancer bas est plus facile à contrôler.
4. **Armé** : raquette **ouverte** (face tournée vers le plafond), ramenée devant le ventre côté gauche, poignet cassé vers l'arrière.
5. **Contact** : attends que la balle redescende **presque au niveau du filet**. La raquette passe sous la balle vers l'avant, et c'est le poignet qui donne l'accélération finale. On **brosse** la balle (contact fin, sur le bord inférieur), on ne la frappe pas.
6. **Fin du geste** : courte, vers l'avant. Reviens tout de suite en position d'attente : la 3ᵉ balle arrive vite.

## Points clés

- **Plus tu brosses fin, plus ça coupe.** Si tu sens la balle « s'écraser » sur la raquette, tu frappes trop épais.
- **Le 1er rebond décide de la longueur.** Pour un service court, il tombe plutôt vers le milieu de ta demi-table, pas près de ta ligne de fond.
- **Contact bas = trajectoire basse.** Plus tu frappes haut, plus la balle passe haut au-dessus du filet, et plus elle est facile à attaquer.

## Erreurs fréquentes

| Erreur | Ce qui se passe | Correction |
| --- | --- | --- |
| Frapper trop fort | La balle sort de la table adverse (service long) | Ralentir le bras, garder la vitesse dans le poignet |
| Taper au lieu de brosser | Peu ou pas d'effet | Raquette plus ouverte, contact sous la balle |
| Raquette trop ouverte | La balle monte haut | Ouvrir un peu moins, avancer davantage |
| Contact trop haut | La balle passe haut et se fait attaquer | Attendre que la balle redescende |
| 1er rebond près de ta ligne de fond | Le service devient long | Viser un rebond plus proche du filet |

## La variante qui piège : le même geste sans effet

Fais **exactement le même geste**, mais touche la balle derrière au lieu de dessous (raquette moins ouverte, pas de brossage). L'adversaire croit voir du coupé et pousse avec une raquette ouverte : la balle remonte haute, ou part longue. C'est la base du jeu de service : **un même geste, deux effets différents**.

## Ce que l'adversaire va probablement faire

- **Une poussette** (remise coupée), courte ou longue : prépare-toi à attaquer en topspin sur une poussette longue.
- **Une remise courte** : reste près de la table pour remettre court à ton tour.
- Les joueurs plus forts peuvent **flipper** (attaque courte du poignet) si ton service remonte un peu trop haut.

## Exercice

**Cible + deux rebonds** (10 minutes, seul avec un panier de balles ou à deux) :

1. Pose une feuille A4 ou une serviette sur la table adverse, à environ 40 cm du filet.
2. Fais des séries de 10 services : 1 point si la balle touche la cible, 1 point de plus si elle rebondit **deux fois** sur la table adverse.
3. Note ton score à chaque séance pour suivre tes progrès.

**Pour vérifier l'effet :** trace une ligne au feutre autour de la balle. Plus la ligne devient floue en vol, plus tu donnes de rotation.
