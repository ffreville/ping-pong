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
  /**
   * Direction de la tête de raquette dans le plan du bois, en degrés (optionnel).
   * 0 = vers le haut, 90 = vers la gauche du serveur, -90 = vers sa droite, 180 = vers le bas.
   * Sans valeur, le manche pointe vers l'épaule.
   */
  tip?: number;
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
  /**
   * Bassin du joueur (x, y ; z = hauteur du bassin par rapport à la table, 4 par défaut).
   * facing : orientation des pieds (0 = face à la table, -60 = de profil, épaule gauche vers la table).
   * twist : rotation du buste [à l'armé, après la frappe], en degrés (positif = vers la gauche).
   * readyFacing : orientation après le replacement (0 par défaut : face à la table).
   */
  player: { x: number; y: number; z?: number; facing?: number; readyFacing?: number; readyAt?: { x: number; y: number }; twist?: [number, number] };
  ball: BallPoint[];
  racket: RacketKey[];
  spin: Spin;
  /** Côté de raquette qui frappe : coup droit = face rouge, revers = face noire. */
  side?: 'coup-droit' | 'revers';
  events: ServeEvent[];
  /** Durée totale (s) avant de reboucler. Par défaut : dernier point + 0,6 s. */
  duration?: number;
  /** Amplitude du jeu de poignet (1 par défaut, 0 = poignet fixe). */
  wrist?: number;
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

const catmull = (p0: number, p1: number, p2: number, p3: number, s: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s);

/**
 * Position et orientation de la raquette à l'instant t.
 * La position suit une courbe de Catmull-Rom : la raquette garde sa vitesse en passant
 * par les points clés (elle ne s'arrête pas au contact).
 */
export function racketAt(keys: RacketKey[], t: number): RacketKey | null {
  if (keys.length === 0) return null;
  const first = keys[0]!;
  if (t <= first.t) return first;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!;
    const b = keys[i]!;
    if (t <= b.t) {
      const s = (t - a.t) / (b.t - a.t || 1);
      const p0 = keys[i - 2] ?? a;
      const p3 = keys[i + 1] ?? b;
      const c = (k: 'x' | 'y' | 'z') => catmull(p0[k], a[k], b[k], p3[k], s);
      return {
        t,
        x: c('x'),
        y: c('y'),
        z: c('z'),
        yaw: lerp(a.yaw, b.yaw, s),
        pitch: lerp(a.pitch, b.pitch, s),
        ...(a.tip !== undefined && b.tip !== undefined ? { tip: lerp(a.tip, b.tip, s) } : {}),
      };
    }
  }
  return keys[keys.length - 1]!;
}

/** Rayon de la balle (cm). */
export const BALL_R = 2;
/** Rayon du bois de la raquette (cm), arrondi. */
export const BLADE_R = 7.5;
/** Longueur du manche (cm). */
export const HANDLE = 10;

/**
 * Recale la raquette pile sur la balle au moment du contact :
 * la face touche la balle du côté opposé à sa normale.
 */
export function prepareRacket(data: Pick<ServeAnimationData, 'ball' | 'racket'>): RacketKey[] {
  const contact = data.ball.find((p) => p.contact);
  if (!contact) return data.racket;
  return data.racket.map((k) => {
    if (Math.abs(k.t - contact.t) > 1e-6) return k;
    const n = racketNormal(k);
    return { ...k, x: contact.x - n.x * BALL_R, y: contact.y - n.y * BALL_R, z: contact.z - n.z * BALL_R };
  });
}

const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const mul = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return mul(a, 1 / l);
};

export interface RacketShape {
  /** Contour du bois (points 3D). */
  blade: Vec3[];
  /** Base du manche (bord du bois) et main. */
  handleStart: Vec3;
  hand: Vec3;
  normal: Vec3;
}

/** Géométrie 3D de la raquette : bois, manche orienté vers le bras, main. */
export function racketShape(r: RacketKey, shoulder: Vec3, wrist?: { angle: number; motion: Vec3 }): RacketShape {
  const n = racketNormal(r);
  const c: Vec3 = { x: r.x, y: r.y, z: r.z };
  // le manche pointe vers l'épaule, dans le plan du bois
  let toShoulder = sub(shoulder, c);
  toShoulder = sub(toShoulder, mul(n, dot(toShoulder, n)));
  let u = Math.hypot(toShoulder.x, toShoulder.y, toShoulder.z) < 1e-3 ? norm(cross(n, { x: 0, y: 0, z: 1 })) : norm(toShoulder);
  if (r.tip !== undefined) {
    // tête de raquette imposée : repère du plan du bois (haut, gauche)
    const z = { x: 0, y: 0, z: 1 };
    let up = sub(z, mul(n, dot(z, n)));
    up = Math.hypot(up.x, up.y, up.z) < 1e-3 ? norm(cross({ x: 0, y: 1, z: 0 }, n)) : norm(up);
    const left = cross(up, n);
    const a = (r.tip * Math.PI) / 180;
    u = mul(add(mul(up, Math.cos(a)), mul(left, Math.sin(a))), -1);
  }
  // poignet : angle > 0 = poignet cassé, la main devance le bois dans le sens du geste
  if (wrist && Math.abs(wrist.angle) > 0.1 && Math.hypot(wrist.motion.x, wrist.motion.y, wrist.motion.z) > 1e-3) {
    const side = cross(n, u);
    const sign = Math.sign(dot(wrist.motion, side)) || 1;
    const a = (wrist.angle * Math.PI) / 180;
    u = norm(add(mul(u, Math.cos(a)), mul(side, Math.sin(a) * sign)));
  }
  const v = cross(n, u);
  const blade: Vec3[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    blade.push(add(c, add(mul(u, BLADE_R * Math.cos(a)), mul(v, BLADE_R * Math.sin(a)))));
  }
  // la main serre le manche à mi-longueur
  return { blade, handleStart: add(c, mul(u, BLADE_R)), hand: add(c, mul(u, BLADE_R + HANDLE * 0.55)), normal: n };
}

/** Vitesse de la raquette (cm/s) à l'instant t, par différence finie. */
export function racketVelocity(keys: RacketKey[], t: number): Vec3 {
  const h = 0.01;
  const a = racketAt(keys, t - h);
  const b = racketAt(keys, t + h);
  if (!a || !b) return { x: 0, y: 0, z: 0 };
  return mul(sub(b, a), 1 / (2 * h));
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

/* ------------------------------------------------------------------ */
/* Corps du joueur                                                     */
/* ------------------------------------------------------------------ */

/** Longueurs des segments du corps (cm). */
export const BODY = {
  upperArm: 29,
  forearm: 26,
  thigh: 46,
  shin: 45,
  /** Bassin → ligne des épaules, le long du buste. */
  spine: 40,
  /** Demi-largeur d'épaules. */
  shoulderHalf: 18,
  hipHalf: 10,
  /** Inclinaison du buste vers la table (degrés). */
  lean: 25,
} as const;

export interface Pose {
  pelvis: Vec3;
  /** Milieu des épaules. */
  chest: Vec3;
  neck: Vec3;
  head: Vec3;
  shoulderR: Vec3;
  shoulderL: Vec3;
  hipR: Vec3;
  hipL: Vec3;
  footR: Vec3;
  footL: Vec3;
  /** Axe du buste (vers le haut) et droite du buste. */
  up: Vec3;
  right: Vec3;
  /** Direction du regard des pieds (orientation de base). */
  forward: Vec3;
  /** Orientation de chaque pied (degrés, vue de dessus) et levée du talon (0 → 1). */
  footYawR: number;
  footYawL: number;
  heelR: number;
  heelL: number;
}

/** Pieds imposés (position au sol, orientation, talon) ; sinon posés selon `facing`. */
export interface Feet {
  r: Vec3;
  l: Vec3;
  yawR: number;
  yawL: number;
  heelR: number;
  heelL: number;
}

const flat = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { fwd: { x: Math.cos(a), y: Math.sin(a), z: 0 }, right: { x: Math.sin(a), y: -Math.cos(a), z: 0 } };
};

/**
 * Pose du joueur pour une rotation du buste donnée (twist, en degrés ;
 * positif = le buste tourne vers sa gauche).
 */
export function bodyPose(
  player: ServeAnimationData['player'],
  twist = 0,
  opts: { pelvisOffset?: Vec3; facing?: number; hipTurn?: number; feet?: Feet } = {},
): Pose {
  const facing = opts.facing ?? player.facing ?? 0;
  const off = opts.pelvisOffset ?? { x: 0, y: 0, z: 0 };
  const feetAt: Vec3 = { x: player.x, y: player.y, z: 0 };
  const pelvis: Vec3 = { x: player.x + off.x, y: player.y + off.y, z: (player.z ?? 4) + off.z };
  const lean = (BODY.lean * Math.PI) / 180;
  // le buste penche vers la table (+x) quelle que soit l'orientation des pieds
  const up = norm({ x: Math.sin(lean), y: 0, z: Math.cos(lean) });
  const chestYaw = flat(facing + twist);
  const right = norm(sub(chestYaw.right, mul(up, dot(chestYaw.right, up))));
  const chest = add(pelvis, mul(up, BODY.spine));
  const neck = add(pelvis, mul(up, BODY.spine + 6));
  const head = add(pelvis, mul(up, BODY.spine + 19));
  const hipYaw = flat(facing + twist * (opts.hipTurn ?? 0.4));
  const base = flat(facing);
  const floor = -76 + 4;
  return {
    pelvis,
    chest,
    neck,
    head,
    shoulderR: add(chest, mul(right, BODY.shoulderHalf)),
    shoulderL: add(chest, mul(right, -BODY.shoulderHalf)),
    hipR: add(add(pelvis, mul(hipYaw.right, BODY.hipHalf)), { x: 0, y: 0, z: -4 }),
    hipL: add(add(pelvis, mul(hipYaw.right, -BODY.hipHalf)), { x: 0, y: 0, z: -4 }),
    footR: opts.feet ? { ...opts.feet.r, z: floor + opts.feet.r.z } : { ...add(add(feetAt, mul(base.right, 22)), mul(base.fwd, -6)), z: floor },
    footL: opts.feet ? { ...opts.feet.l, z: floor + opts.feet.l.z } : { ...add(add(feetAt, mul(base.right, -22)), mul(base.fwd, 10)), z: floor },
    up,
    right,
    forward: base.fwd,
    footYawR: opts.feet?.yawR ?? facing,
    footYawL: opts.feet?.yawL ?? facing,
    heelR: opts.feet?.heelR ?? 0,
    heelL: opts.feet?.heelL ?? 0,
  };
}

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

/** Phases du geste, en fonction de l'instant de contact. */
function phases(contact: number, t: number) {
  return {
    /** 0 → 1 pendant la montée vers l'armé. */
    windup: smooth(t / Math.max(contact - 0.3, 0.01)),
    /** 0 → 1 de l'armé à la fin de la frappe. */
    swing: smooth((t - (contact - 0.3)) / 0.5),
    /** 0 → 1 pendant le replacement après le service. */
    recover: smooth((t - (contact + 0.3)) / 0.5),
  };
}

/** Appuis de départ (service) et d'arrivée (prêt pour la 3ᵉ balle), au sol (z = 0). */
function stances(player: ServeAnimationData['player']) {
  const a = flat(player.facing ?? 0);
  const b = flat(player.readyFacing ?? 0);
  const at = { x: player.x, y: player.y, z: 0 };
  const ready = { x: player.readyAt?.x ?? player.x, y: player.readyAt?.y ?? player.y, z: 0 };
  return {
    serve: {
      r: add(add(at, mul(a.right, 22)), mul(a.fwd, -6)),
      l: add(add(at, mul(a.right, -22)), mul(a.fwd, 10)),
    },
    ready: {
      r: add(ready, mul(b.right, 24)),
      l: add(ready, mul(b.right, -24)),
    },
  };
}

const lerp3 = (a: Vec3, b: Vec3, s: number): Vec3 => add(a, mul(sub(b, a), s));
/** Avancement d'un pas entre t0 et t1 (0 → 1), avec la hauteur de levée du pied. */
function step(t: number, t0: number, t1: number, lift: number) {
  const s = smooth((t - t0) / (t1 - t0));
  return { s, z: lift * Math.sin(Math.PI * Math.min(Math.max((t - t0) / (t1 - t0), 0), 1)) };
}

/**
 * Pose complète du joueur à l'instant t : rotation du buste et des hanches,
 * pivot du pied arrière sur la pointe, transfert du poids, flexion au contact,
 * puis deux pas (pied droit, puis pied gauche) pour se replacer face à la table.
 */
export function poseAt(player: ServeAnimationData['player'], contact: number, t: number): Pose {
  const { windup, swing, recover } = phases(contact, t);
  const [from, to] = player.twist ?? [-15, 15];
  const twist = (t < contact - 0.3 ? from * windup : from + (to - from) * swing) * (1 - recover);
  // le poids passe de la jambe arrière à la jambe avant
  const weight = (t < contact - 0.3 ? -6 * windup : -6 + 12 * swing) * (1 - recover);
  const dip = -4 * Math.exp(-(((t - contact) / 0.15) ** 2));
  const f0 = player.facing ?? 0;
  const f1 = player.readyFacing ?? 0;
  const facing = f0 + (f1 - f0) * recover;

  // appuis : le pied droit pivote sur la pointe pendant la frappe, puis chaque pied fait un pas
  const st = stances(player);
  const hipTurn = 0.7;
  const pivot = Math.max(twist - from, 0) * hipTurn * (1 - recover);
  const heelUp = smooth((t - (contact - 0.15)) / 0.2) * (1 - smooth((t - (contact + 0.3)) / 0.2));
  const sr = step(t, contact + 0.25, contact + 0.6, 7);
  const sl = step(t, contact + 0.45, contact + 0.8, 5);
  const feet: Feet = {
    r: { ...lerp3(st.serve.r, st.ready.r, sr.s), z: sr.z + heelUp * 3 },
    l: { ...lerp3(st.serve.l, st.ready.l, sl.s), z: sl.z },
    yawR: f0 + pivot * (1 - sr.s) + (f1 - 10 - f0) * sr.s,
    yawL: f0 + (f1 + 10 - f0) * sl.s,
    heelR: Math.max(heelUp, sr.z / 7),
    heelL: sl.z / 10,
  };
  // le bassin suit le milieu des appuis
  const mid0 = mul(add(st.serve.r, st.serve.l), 0.5);
  const mid = mul(add(feet.r, feet.l), 0.5);
  const off = { x: mid.x - mid0.x + weight, y: mid.y - mid0.y, z: dip - Math.max(sr.z, sl.z) * 0.15 };
  return bodyPose(player, twist, { pelvisOffset: off, facing, hipTurn, feet: { ...feet, r: { ...feet.r }, l: { ...feet.l } } });
}

/** Angle du poignet (degrés) : cassé à l'armé, relâché juste après le contact, neutre ensuite. */
export function wristAt(contact: number, t: number): number {
  const pts: [number, number][] = [
    [0, 0],
    [contact - 0.3, 35],
    [contact - 0.08, 30],
    [contact, 5],
    [contact + 0.12, -25],
    [contact + 0.5, 0],
  ];
  if (t <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [ta, va] = pts[i - 1]!;
    const [tb, vb] = pts[i]!;
    if (t <= tb) return va + (vb - va) * smooth((t - ta) / (tb - ta || 1));
  }
  return 0;
}

/** Épaule droite au repos (sert à orienter le manche hors animation). */
export function shoulderOf(player: ServeAnimationData['player']): Vec3 {
  return bodyPose(player, 0).shoulderR;
}

/** Articulation intermédiaire (coude, genou) d'une chaîne à deux segments, pliée vers `pole`. */
export function solveJoint(root: Vec3, end: Vec3, l1: number, l2: number, pole: Vec3): { joint: Vec3; end: Vec3 } {
  const d0 = sub(end, root);
  const dist = Math.hypot(d0.x, d0.y, d0.z) || 0.001;
  const dir = mul(d0, 1 / dist);
  const d = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
  let perp = sub(pole, mul(dir, dot(pole, dir)));
  if (Math.hypot(perp.x, perp.y, perp.z) < 1e-6) perp = { x: 0, y: 0, z: -1 };
  perp = norm(perp);
  const joint = add(add(root, mul(dir, a)), mul(perp, h));
  // si la cible est hors de portée, l'extrémité s'arrête au bout du segment
  const reach = sub(end, joint);
  const rl = Math.hypot(reach.x, reach.y, reach.z);
  const realEnd = rl > l2 ? add(joint, mul(reach, l2 / rl)) : end;
  return { joint, end: realEnd };
}
