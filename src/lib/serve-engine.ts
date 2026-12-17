/**
 * Moteur de trajectoire des animations de service.
 *
 * Repère de la table (en cm), vu depuis le serveur :
 *   x : longueur, de 0 (ligne de fond du serveur) à 274 (ligne de fond adverse).
 *       Le filet est en x = 137. Les valeurs négatives sont derrière la table, côté serveur.
 *   y : largeur, de -76,25 à +76,25. y > 0 = gauche du serveur
 *       (donc côté revers du serveur droitier et côté coup droit du relanceur droitier).
 *   z : hauteur au-dessus de la table. z = 0 = surface de jeu.
 *
 * Ce n'est pas une simulation physique : la balle passe par des points clés
 * (main, contact, rebonds) reliés par des arcs paraboliques. Le but est d'être
 * lisible, pas exact au millimètre.
 */

export const TABLE = { length: 274, halfWidth: 76.25, net: 137, netHeight: 15.25 } as const;

export interface BallPoint {
  /** Instant de passage, en secondes « temps réel ». */
  t: number;
  x: number;
  y: number;
  z: number;
  /** Hauteur max (cm) de l'arc qui arrive à ce point. */
  apex?: number;
  /** Déviation latérale (cm) au milieu de l'arc qui arrive à ce point (courbe due à l'effet). */
  curve?: number;
  /** Ce point est un rebond sur la table. */
  bounce?: boolean;
  /** Ce point est le contact raquette-balle. */
  contact?: boolean;
}

export interface RacketKey {
  t: number;
  x: number;
  y: number;
  z: number;
  /** Direction de la face (normale) vue de dessus, en degrés. 0 = vers l'adversaire, 90 = vers la gauche du serveur. */
  yaw: number;
  /** Ouverture de la face, en degrés. 0 = face verticale, 90 = face tournée vers le plafond. */
  pitch: number;
}

export interface Spin {
  /** > 0 : lifté, < 0 : coupé. Entre -1 et 1. */
  top: number;
  /** Rotation autour de l'axe vertical. < 0 : sens horaire vu de dessus. Entre -1 et 1. */
  side: number;
}

export interface ServeEvent {
  t: number;
  label: string;
  detail?: string;
}

export interface ServeAnimationData {
  player: { x: number; y: number };
  ball: BallPoint[];
  racket: RacketKey[];
  spin: Spin;
  events: ServeEvent[];
  /** Durée totale (s) avant de reboucler. Par défaut : dernier point + 0,6 s. */
  duration?: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const lerp = (a: number, b: number, s: number) => a + (b - a) * s;

/**
 * Coefficient b de z(s) = zA + (zB - zA) s + b s (1 - s) pour que le maximum vaille `apex`.
 */
function bulge(zA: number, zB: number, apex: number | undefined): number {
  if (apex === undefined) return 0;
  const top = Math.max(apex, zA, zB);
  const d = zB - zA;
  const H = top - zA;
  const k = 4 * H - 2 * d;
  const disc = Math.max(k * k - 4 * d * d, 0);
  return (k + Math.sqrt(disc)) / 2;
}

/** Position de la balle à l'instant t, ou null avant le premier point / après le dernier. */
export function ballAt(points: BallPoint[], t: number): Vec3 | null {
  if (points.length === 0) return null;
  const first = points[0]!;
  if (t <= first.t) return { x: first.x, y: first.y, z: first.z };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (t <= b.t) {
      const s = (t - a.t) / (b.t - a.t || 1);
      const curve = (b.curve ?? 0) * 4 * s * (1 - s);
      const k = bulge(a.z, b.z, b.apex);
      return {
        x: lerp(a.x, b.x, s),
        y: lerp(a.y, b.y, s) + curve,
        z: lerp(a.z, b.z, s) + k * s * (1 - s),
      };
    }
  }
  return null;
}

/** Échantillonne la trajectoire entre deux instants (pour dessiner la trace). */
export function sampleBall(points: BallPoint[], from: number, to: number, step = 0.01): Vec3[] {
  const out: Vec3[] = [];
  for (let t = from; t <= to + 1e-9; t += step) {
    const p = ballAt(points, t);
    if (p) out.push(p);
  }
  return out;
}

export function contactTime(points: BallPoint[]): number {
  return points.find((p) => p.contact)?.t ?? 0;
}

/** Position et orientation de la raquette à l'instant t (interpolation linéaire). */
export function racketAt(keys: RacketKey[], t: number): RacketKey | null {
  if (keys.length === 0) return null;
  const first = keys[0]!;
  if (t <= first.t) return first;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!;
    const b = keys[i]!;
    if (t <= b.t) {
      const s = (t - a.t) / (b.t - a.t || 1);
      // lissage pour un geste moins mécanique
      const e = s * s * (3 - 2 * s);
      return {
        t,
        x: lerp(a.x, b.x, e),
        y: lerp(a.y, b.y, e),
        z: lerp(a.z, b.z, e),
        yaw: lerp(a.yaw, b.yaw, e),
        pitch: lerp(a.pitch, b.pitch, e),
      };
    }
  }
  return keys[keys.length - 1]!;
}

/** Normale de la face de raquette en 3D. */
export function racketNormal(r: Pick<RacketKey, 'yaw' | 'pitch'>): Vec3 {
  const yaw = (r.yaw * Math.PI) / 180;
  const pitch = (r.pitch * Math.PI) / 180;
  return {
    x: Math.cos(pitch) * Math.cos(yaw),
    y: Math.cos(pitch) * Math.sin(yaw),
    z: Math.sin(pitch),
  };
}

export function totalDuration(data: ServeAnimationData): number {
  if (data.duration) return data.duration;
  const last = data.ball[data.ball.length - 1]?.t ?? 0;
  return last + 0.6;
}
