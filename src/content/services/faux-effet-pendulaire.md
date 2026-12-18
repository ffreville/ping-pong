---
title: Faux effet (pendulaire sans effet)
order: 6
level: intermediaire
side: coup-droit
effects: [sans-effet]
length: court
summary: Le même geste que le pendulaire, mais la balle ne tourne presque pas. L'adversaire compense un effet qui n'existe pas.
goal: "Faire remonter la remise : l'adversaire ouvre sa raquette pour un coupé imaginaire et renvoie une balle haute."
animation:
  player: { x: -57, y: 47, z: 6, facing: -60, twist: [-15, 20] }
  spin: { top: 0.05, side: -0.1 }
  ball:
    - { t: 0, x: -14, y: 48, z: 4 }
    - { t: 0.55, x: -12, y: 44, z: 12, apex: 36, contact: true }
    - { t: 0.85, x: 75, y: 48, z: 0, apex: 16, bounce: true }
    - { t: 1.22, x: 185, y: 42, z: 0, apex: 20, bounce: true }
    - { t: 1.55, x: 232, y: 40, z: 0, apex: 10, bounce: true }
  racket:
    - { t: 0, x: -25, y: 25, z: 8, yaw: 20, pitch: 30 }
    - { t: 0.3, x: -22, y: 15, z: 34, yaw: 10, pitch: 30 }
    - { t: 0.55, x: -14, y: 42, z: 11, yaw: 5, pitch: 10 }
    - { t: 0.72, x: -6, y: 56, z: 6, yaw: 15, pitch: 35 }
    - { t: 1.3, x: -2, y: 36, z: 18, yaw: 0, pitch: 10 }
  events:
    - { t: 0, label: Lancer, detail: "Exactement comme le pendulaire : coin revers, de profil." }
    - { t: 0.3, label: Armé, detail: "Même armé que le pendulaire, pour que l'adversaire attende un effet." }
    - { t: 0.55, label: Contact, detail: "Face presque verticale : tu pousses la balle vers l'avant au lieu de la brosser. Le contact se fait près du manche, où la raquette va moins vite." }
    - { t: 0.72, label: Fin du geste, detail: "Le poignet continue fort après le contact, comme pour un vrai pendulaire : c'est ce qui trompe l'adversaire." }
    - { t: 1.22, label: Rebond adverse, detail: "La balle va tout droit et ne ralentit pas : elle ne tourne presque pas." }
    - { t: 1.55, label: 2e rebond adverse, detail: "Service court ; s'il est mal lu, la remise remonte haute." }
---

## Le geste, étape par étape

1. **Position, lancer, armé** : **strictement identiques** au pendulaire latéral-coupé. Tout se joue au contact.
2. **Contact** : la face est **presque verticale**, et tu **pousses** la balle vers l'avant au lieu de l'effleurer. Touche-la **près du manche**, là où la raquette va le moins vite.
3. **Fin du geste** : **accélère franchement après le contact**, comme si tu voulais donner beaucoup d'effet. L'adversaire regarde ta raquette et croit à un gros effet.

## Points clés

- **Un faux effet ne marche que si tu sers aussi de vrais effets.** Seul, c'est un service facile à attaquer.
- **Le geste doit être le même que ton vrai pendulaire**, même vitesse, même ampleur. La différence ne doit se voir qu'au contact.
- **Reste court** : un faux effet long est la balle préférée de l'adversaire.

## Erreurs fréquentes

| Erreur | Ce qui se passe | Correction |
| --- | --- | --- |
| Ralentir le geste | L'adversaire voit qu'il n'y a pas d'effet | Garder la même vitesse que le vrai service |
| Servir long | L'adversaire attaque tout de suite | Premier rebond près du filet |
| Ne servir que des faux effets | L'adversaire n'a plus peur | Mélanger : environ 1 faux effet pour 3 vrais |

## Comprendre l'effet

La balle ne tourne presque pas. Si l'adversaire croit à du **coupé**, il ouvre sa raquette et la balle remonte **haute**. S'il croit à du **latéral**, il oriente sa raquette pour compenser et la balle part **sur le côté**. Dans les deux cas, il te donne une balle facile.

## Ce que l'adversaire va probablement faire

- **Une poussette haute** : attaque-la tout de suite en topspin ou en frappe.
- **Une remise qui sort sur le côté** s'il a compensé un latéral.
- **Un flip** s'il a bien lu le service : sois prêt à bloquer.

## Exercice

**Vrai ou faux ?** (15 minutes, à deux)

1. Le serveur alterne au hasard pendulaire latéral-coupé et faux effet, avec le même geste.
2. Avant de remettre, le relanceur annonce « effet » ou « pas d'effet ».
3. Comptez les bonnes réponses sur 20 services, puis échangez les rôles.
4. Le serveur a réussi si le relanceur se trompe au moins une fois sur trois.
