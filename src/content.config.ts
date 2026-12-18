import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';

const point = z.object({
  t: z.number(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  apex: z.number().optional(),
  curve: z.number().optional(),
  bounce: z.boolean().optional(),
  contact: z.boolean().optional(),
});

const racketKey = z.object({
  t: z.number(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  yaw: z.number(),
  pitch: z.number(),
  tip: z.number().optional(),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    /** Ordre d'affichage dans la liste. */
    order: z.number(),
    level: z.enum(['bases', 'intermediaire', 'avance']),
    side: z.enum(['coup-droit', 'revers']),
    effects: z.array(z.enum(['coupe', 'lifte', 'lateral', 'sans-effet'])),
    length: z.enum(['court', 'mi-long', 'long']),
    summary: z.string(),
    /** Ce que l'on cherche à provoquer chez l'adversaire. */
    goal: z.string(),
    video: z.object({ label: z.string(), url: z.url() }).optional(),
    animation: z.object({
      player: z.object({
        x: z.number(),
        y: z.number(),
        z: z.number().optional(),
        facing: z.number().optional(),
        readyFacing: z.number().optional(),
        readyAt: z.object({ x: z.number(), y: z.number() }).optional(),
        twist: z.tuple([z.number(), z.number()]).optional(),
      }),
      spin: z.object({ top: z.number().min(-1).max(1), side: z.number().min(-1).max(1) }),
      ball: z.array(point).min(2),
      racket: z.array(racketKey).min(1),
      events: z.array(z.object({ t: z.number(), label: z.string(), detail: z.string().optional() })),
      duration: z.number().optional(),
      wrist: z.number().min(0).max(1.5).optional(),
    }),
  }),
});

/**
 * Exercices : chaque fichier YAML de src/content/exercices contient une liste d'exercices
 * (regroupés par thème pour faciliter l'édition).
 */
const exercices = defineCollection({
  loader: async () => {
    const dir = path.join(process.cwd(), 'src/content/exercices');
    const files = (await readdir(dir)).filter((f) => f.endsWith('.yaml')).sort();
    const all: { id: string }[] = [];
    for (const f of files) {
      const list = parse(await readFile(path.join(dir, f), 'utf8')) as { id: string }[];
      for (const e of list) {
        if (all.some((x) => x.id === e.id)) throw new Error(`Exercice en double : ${e.id} (${f})`);
        all.push(e);
      }
    }
    return all;
  },
  schema: z.object({
    title: z.string(),
    /** Nombre de joueurs possibles. */
    players: z.array(z.union([z.literal(1), z.literal(2), z.literal(3)])).min(1),
    level: z.enum(['bases', 'intermediaire', 'avance']),
    themes: z
      .array(
        z.enum([
          'echauffement',
          'regularite',
          'jeu-de-jambes',
          'service',
          'remise',
          'troisieme-balle',
          'poussette',
          'topspin',
          'bloc',
          'flip',
          'placement',
          'tactique',
          'physique',
        ]),
      )
      .min(1),
    /** Durée conseillée, en minutes. */
    duration: z.number(),
    material: z.array(z.enum(['panier', 'robot', 'cibles'])).default([]),
    type: z.enum(['regulier', 'semi-libre', 'libre']),
    summary: z.string(),
    setup: z.string(),
    steps: z.array(z.string()).min(1),
    /** Adaptation quand on est trois. */
    three: z.string().optional(),
    tips: z.array(z.string()).default([]),
    success: z.string(),
    variants: z.array(z.string()).default([]),
    /** Fiches de service liées (identifiants). */
    services: z.array(z.string()).default([]),
  }),
});

export const collections = { services, exercices };
