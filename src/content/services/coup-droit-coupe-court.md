---
title: Coup droit coupé court
order: 4
level: bases
side: coup-droit
effects: [coupe]
length: court
summary: Un service très coupé et très court, servi en coup droit. Simple à apprendre, il empêche l'adversaire d'attaquer.
goal: "Obliger l'adversaire à pousser : la balle doit rebondir deux fois sur sa table si personne ne la touche."
animation:
  player: { x: -57, y: 47, z: 6, facing: -55, twist: [-10, 15] }
  spin: { top: -0.95, side: 0 }
  ball:
    - { t: 0, x: -14, y: 48, z: 4 }
    - { t: 0.55, x: -12, y: 44, z: 11, apex: 34, contact: true }
    - { t: 0.85, x: 70, y: 40, z: 0, apex: 15, bounce: true }
    - { t: 1.3, x: 175, y: 25, z: 0, apex: 18, bounce: true }
    - { t: 1.65, x: 218, y: 20, z: 0, apex: 7, bounce: true }
  racket:
    - { t: 0, x: -25, y: 25, z: 8, yaw: 0, pitch: 30 }
    - { t: 0.3, x: -28, y: 32, z: 30, yaw: 10, pitch: 60 }
    - { t: 0.55, x: -14, y: 44, z: 9, yaw: 5, pitch: 75 }
    - { t: 0.72, x: 0, y: 46, z: 4, yaw: 0, pitch: 75 }
    - { t: 1.3, x: -2, y: 36, z: 18, yaw: 0, pitch: 10 }
  events:
    - { t: 0, label: Lancer, detail: "Dans le coin revers, de profil, épaule gauche vers la table." }
    - { t: 0.3, label: Armé, detail: "Raquette haute, derrière la balle, face très ouverte (presque horizontale)." }
    - { t: 0.55, label: Contact, detail: "La raquette passe sous la balle vers l'avant et vers le bas. Tu brosses le dessous, sans pousser." }
    - { t: 0.85, label: 1er rebond, detail: "Près du filet de ton côté : un premier rebond court donne un service court." }
    - { t: 1.3, label: Rebond adverse, detail: "Juste derrière le filet. La balle ralentit à cause du coupé." }
    - { t: 1.65, label: 2e rebond adverse, detail: "La balle rebondirait une deuxième fois sur la table : l'adversaire ne peut pas l'attaquer fort." }
---

## Le geste, étape par étape

1. **Position** : dans ton coin revers, de profil, comme pour le pendulaire.
2. **Prise** : souple, le pouce et l'index tiennent la raquette.
3. **Lancer** : vertical, devant toi.
4. **Armé** : raquette **haute, derrière la balle**, face **très ouverte** (presque à plat).
5. **Contact** : la raquette glisse **sous la balle**, vers l'avant et un peu vers le bas. Le poignet accélère au dernier moment.
6. **Fin du geste** : la raquette s'arrête vite devant toi. Un geste court donne un service court.

## Points clés

- **Plus la face est ouverte et le contact fin, plus il y a de coupé.** Tu dois sentir que la balle « accroche » le revêtement.
- **Le premier rebond doit être près du filet** de ton côté. Si le premier rebond est près de ta ligne de fond, la balle sort longue.
- **Frappe la balle bas**, à hauteur du filet ou en dessous.

## Erreurs fréquentes

| Erreur | Ce qui se passe | Correction |
| --- | --- | --- |
| Pousser la balle vers l'avant | Peu d'effet, balle longue | Brosser le dessous, geste vers le bas |
| Face pas assez ouverte | La balle part dans le filet | Ouvrir la face presque à plat |
| Premier rebond loin du filet | Service long, facile à attaquer | Viser un premier rebond à mi-chemin du filet |
| Geste ample | Service rapide et lisible | Geste court, poignet souple |

## Comprendre l'effet

La balle tourne **vers l'arrière**. Quand l'adversaire la touche avec une raquette neutre, elle part **vers le bas**, souvent dans le filet. Pour la remettre, il doit ouvrir sa raquette : sa balle remonte alors un peu, ce qui te donne une balle à attaquer.

## Ce que l'adversaire va probablement faire

- **Une poussette longue** : c'est le plus fréquent. Prépare un topspin.
- **Une poussette courte** : reste près de la table et remets court à ton tour.
- **Une remise dans le filet** s'il sous-estime le coupé.

## Exercice

**Le service qui recule** (10 minutes, seul)

1. Sers coupé court sans adversaire, sur une table vide.
2. Objectif : la balle doit rebondir **au moins deux fois** de l'autre côté.
3. Avec beaucoup de coupé, la balle s'arrête voire revient vers le filet après le rebond.
4. Compte tes réussites sur 20 services, puis essaie de battre ton score.
