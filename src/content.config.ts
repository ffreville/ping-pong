import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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

export const collections = { services };
