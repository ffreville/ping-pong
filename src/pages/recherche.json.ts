import { getCollection } from 'astro:content';
import { url } from '../lib/url';

/** Index de recherche statique, généré à la compilation. */
export async function GET() {
  const services = await getCollection('services');
  const exercices = await getCollection('exercices');
  const pages = [
    { t: 'Retours de service', d: 'Lire l’effet du service adverse et choisir sa remise, avec un assistant.', h: 'remises/', k: 'remise poussette flip effet' },
    { t: 'Générateur de séance', d: 'Une séance complète selon joueurs, durée, niveau et matériel.', h: 'seance/', k: 'séance entraînement programme' },
    { t: 'Programmes', d: 'Programmes de 3 à 4 semaines avec suivi.', h: 'programmes/', k: 'plan semaines' },
    { t: 'Tactique', d: 'Jouer contre un attaquant, un bloqueur, un défenseur, des picots, un gaucher.', h: 'tactique/', k: 'stratégie adversaire picots gaucher défenseur match' },
    { t: 'Échauffement et prévention', d: 'Routine guidée de 8 minutes et conseils contre les blessures.', h: 'echauffement/', k: 'blessure étirement épaule coude dos' },
    { t: 'Règles du jeu', d: 'Score, service, changement de côté, temps mort, double.', h: 'regles/', k: 'règlement arbitrage let filet' },
    { t: 'Matériel', d: 'Choisir son bois et ses revêtements, entretenir sa raquette.', h: 'materiel/', k: 'raquette bois revêtement mousse picots colle chaussures' },
    { t: 'Lexique', d: 'Les mots du ping expliqués simplement.', h: 'lexique/', k: 'définition vocabulaire' },
    { t: 'Compteur de score', d: 'Arbitrer un match : manches, service automatique.', h: 'outils/score/', k: 'arbitre points' },
    { t: 'Minuteur d’entraînement', d: 'Effort, repos et séries avec des bips.', h: 'outils/minuteur/', k: 'chrono timer intervalle' },
    { t: 'Quiz', d: 'Teste tes connaissances : règles, effets, technique, tactique.', h: 'outils/quiz/', k: 'questions test' },
    { t: 'Tournoi entre amis', d: 'Poule, rencontres et classement automatique.', h: 'outils/tournoi/', k: 'poule classement compétition' },
    { t: 'Carnet d’entraînement', d: 'Note tes séances et tes matchs.', h: 'carnet/', k: 'journal suivi progression' },
    { t: 'Mes favoris', d: 'Tes exercices et services gardés.', h: 'favoris/', k: 'étoile' },
  ].map((p) => ({ type: 'Page', title: p.t, text: p.d, href: url(p.h), keys: p.k }));

  const index = [
    ...pages,
    ...services.map((s) => ({
      type: 'Service',
      title: s.data.title,
      text: s.data.summary,
      href: url(`services/${s.id}/`),
      keys: `${s.data.goal} service`,
    })),
    ...exercices.map((e) => ({
      type: 'Exercice',
      title: e.data.title,
      text: e.data.summary,
      href: url(`exercices/${e.id}/`),
      keys: `${e.data.themes.join(' ')} ${e.data.setup}`,
    })),
  ];
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json' } });
}
