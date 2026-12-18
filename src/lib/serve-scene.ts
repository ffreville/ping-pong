/**
 * Scène 3D (Three.js) d'un service : table, joueur articulé, raquette, balle.
 *
 * Conversion repère table → Three.js :
 *   table (x avant, y gauche du serveur, z haut au-dessus de la table)
 *   three (X = x, Y = z + hauteur de table, Z = -y)
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import {
  ballAt,
  poseAt,
  racketVelocity,
  wristAt,
  racketAt,
  racketShape,
  sampleBall,
  solveJoint,
  TABLE,
  type Pose,
  type RacketKey,
  type ServeAnimationData,
  type Vec3,
} from './serve-engine';

const TABLE_H = 76;
const BALL_R = 2.2; // légèrement grossie pour rester visible
const ONION = [0.05, 0.1, 0.15]; // décalages (s) des raquettes « fantômes » qui montrent le mouvement

export const toThree = (p: Vec3) => new THREE.Vector3(p.x, p.z + TABLE_H, -p.y);

import { CAMERAS, type CameraPreset } from './cameras';
import { Figure } from './figure';
export { CAMERAS };

function mat(color: THREE.ColorRepresentation, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...opts });
}

function ballTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f97316';
  g.fillRect(0, 0, 128, 64);
  // bande et repères pour voir la rotation
  g.fillStyle = '#7c2d12';
  g.fillRect(0, 29, 128, 6);
  g.fillStyle = '#ffffff';
  g.fillRect(28, 0, 10, 64);
  g.fillRect(92, 0, 10, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** La face +Y (normale) touche la balle : rouge en coup droit, noire en revers. */
function makeRacket(opacity = 1, strikeIsBlack = false) {
  const transparent = opacity < 1;
  const group = new THREE.Group();
  const wood = mat('#d6a66a', { transparent, opacity });
  const red = mat('#dc2626', { transparent, opacity, roughness: 0.5 });
  const black = mat('#111827', { transparent, opacity, roughness: 0.5 });
  // CylinderGeometry : groupes de matériaux [côté, dessus (+Y), dessous (-Y)]
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 1, 32), strikeIsBlack ? [wood, black, red] : [wood, red, black]);
  blade.scale.set(1, 1, 1.05);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(10, 2.4, 3), wood);
  handle.position.set(12.5, 0, 0);
  blade.castShadow = handle.castShadow = !transparent;
  group.add(blade, handle);
  return group;
}

function fatLine(points: THREE.Vector3[], color: THREE.ColorRepresentation, width: number, dashed = false, opacity = 1) {
  const geom = new LineGeometry();
  geom.setPositions(points.flatMap((p) => [p.x, p.y, p.z]));
  const material = new LineMaterial({
    color: new THREE.Color(color).getHex(),
    linewidth: width,
    dashed,
    dashSize: 4,
    gapSize: 3,
    transparent: opacity < 1,
    opacity,
    worldUnits: false,
  });
  const line = new Line2(geom, material);
  line.computeLineDistances();
  return line;
}

export class ServeScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private ball: THREE.Mesh;
  private ballSpinAxis: THREE.Vector3;
  private racket: THREE.Group;
  private onion: THREE.Group[];
  private figure = new Figure();
  private traveled: Line2;
  private traveledCount: number;
  private ballSamples: { t: number }[];
  private bounces: { t: number; mesh: THREE.Mesh }[] = [];
  private lineMaterials: LineMaterial[] = [];
  private camAnim: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; start: number } | null = null;
  private dirty = true;
  private raf = 0;

  constructor(
    private canvasHost: HTMLElement,
    private data: ServeAnimationData,
    private keys: RacketKey[],
    private contact: number,
  ) {
    const black = data.side === 'revers';
    this.racket = makeRacket(1, black);
    this.onion = ONION.map((_, i) => makeRacket(0.28 - i * 0.07, black));
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasHost.append(this.renderer.domElement);

    this.scene.background = new THREE.Color('#e9edf2');
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 5, 3000);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 40;
    this.controls.maxDistance = 900;
    this.controls.addEventListener('change', () => (this.dirty = true));
    this.controls.addEventListener('start', () => (this.camAnim = null));

    this.buildEnvironment();

    // joueur
    this.scene.add(this.figure.group);

    // raquette et fantômes
    this.scene.add(this.racket, ...this.onion);

    // balle
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 16), mat('#ffffff', { map: ballTexture(), roughness: 0.4 }));
    this.ball.castShadow = true;
    this.scene.add(this.ball);
    const s = data.spin;
    // ω (table) = (0, top, side) → three
    this.ballSpinAxis = toThree({ x: 0, y: s.top, z: s.side }).sub(new THREE.Vector3(0, TABLE_H, 0));

    // trajectoires
    const lastT = data.ball.at(-1)!.t;
    const flight = sampleBall(data.ball, this.contact, lastT, 0.005);
    this.ballSamples = flight.map((_, i) => ({ t: this.contact + i * 0.005 }));
    const flightPts = flight.map(toThree);
    const ghost = fatLine(flightPts, '#f97316', 2, true, 0.6);
    this.traveled = fatLine(flightPts, '#ea580c', 4);
    this.traveledCount = flightPts.length - 1;
    const swing = [];
    for (let t = this.keys[0]!.t; t <= this.keys.at(-1)!.t; t += 0.01) swing.push(toThree(racketAt(this.keys, t)!));
    const swingLine = fatLine(swing, '#dc2626', 1.5, true, 0.5);
    this.lineMaterials.push(ghost.material, this.traveled.material, swingLine.material);
    this.scene.add(ghost, this.traveled, swingLine);

    // marques de rebond
    for (const p of data.ball) {
      if (!p.bounce) continue;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.5, 5.5, 32),
        new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(toThree(p)).add(new THREE.Vector3(0, 0.2, 0));
      ring.visible = false;
      this.scene.add(ring);
      this.bounces.push({ t: p.t, mesh: ring });
    }

    this.setCamera(CAMERAS[0]!, false);
    new ResizeObserver(() => this.resize()).observe(canvasHost);
    this.resize();
    this.loop();
  }

  private buildEnvironment() {
    const scene = this.scene;
    scene.add(new THREE.HemisphereLight('#ffffff', '#b6bcc6', 1.6));
    const sun = new THREE.DirectionalLight('#ffffff', 2.2);
    sun.position.set(60, 420, 160);
    sun.target.position.set(60, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 200, bottom: -200, near: 50, far: 700 });
    sun.shadow.bias = -0.0005;
    scene.add(sun, sun.target);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1000), mat('#c9ced6', { roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.x = 137;
    floor.receiveShadow = true;
    scene.add(floor);

    const L = TABLE.length;
    const W = TABLE.halfWidth * 2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(L, 3, W), mat('#1d4e89', { roughness: 0.45 }));
    top.position.set(L / 2, TABLE_H - 1.5, 0);
    top.receiveShadow = top.castShadow = true;
    scene.add(top);

    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const stripe = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), white);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, TABLE_H + 0.05, z);
      m.receiveShadow = true;
      scene.add(m);
    };
    stripe(L, 2, L / 2, -W / 2 + 1);
    stripe(L, 2, L / 2, W / 2 - 1);
    stripe(2, W, 1, 0);
    stripe(2, W, L - 1, 0);
    stripe(L, 0.3, L / 2, 0);

    const legMat = mat('#4b5563');
    for (const lx of [20, L - 20]) {
      for (const lz of [-W / 2 + 15, W / 2 - 15]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4, TABLE_H - 3, 4), legMat);
        leg.position.set(lx, (TABLE_H - 3) / 2, lz);
        leg.castShadow = true;
        scene.add(leg);
      }
    }

    const netW = W + 30;
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(netW, TABLE.netHeight),
      new THREE.MeshStandardMaterial({ color: '#111827', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    net.rotation.y = Math.PI / 2;
    net.position.set(TABLE.net, TABLE_H + TABLE.netHeight / 2, 0);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, netW), white);
    tape.position.set(TABLE.net, TABLE_H + TABLE.netHeight - 0.6, 0);
    scene.add(net, tape);
  }

  private resize() {
    const w = this.canvasHost.clientWidth;
    const h = Math.round(w * (w < 600 ? 0.8 : 0.56));
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = `${h}px`;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    for (const m of this.lineMaterials) m.resolution.set(w, h);
    this.dirty = true;
  }

  setCamera(preset: CameraPreset, animate = true) {
    const to = toThree(preset.pos);
    const tTo = toThree(preset.target);
    if (!animate) {
      this.camera.position.copy(to);
      this.controls.target.copy(tTo);
      this.controls.update();
      this.dirty = true;
      return;
    }
    this.camAnim = { from: this.camera.position.clone(), to, tFrom: this.controls.target.clone(), tTo, start: performance.now() };
  }

  /** Met la scène dans l'état de l'instant t. */
  update(t: number) {
    const { data } = this;
    const lastBallT = data.ball.at(-1)!.t;

    // balle + rotation
    const b = ballAt(data.ball, t);
    this.ball.visible = !!b && t <= lastBallT;
    if (b) this.ball.position.copy(toThree(b)).add(new THREE.Vector3(0, BALL_R - 2, 0));
    const spun = Math.max(t - this.contact, 0);
    const len = this.ballSpinAxis.length();
    if (len > 1e-3) {
      this.ball.quaternion.setFromAxisAngle(this.ballSpinAxis.clone().normalize(), spun * len * 22);
    }

    // trace parcourue
    const idx = this.ballSamples.findIndex((s) => s.t > t);
    const count = t <= this.contact ? 0 : idx === -1 ? this.traveledCount : Math.max(idx - 1, 0);
    this.traveled.geometry.instanceCount = count;
    this.traveled.visible = count > 0;

    for (const bo of this.bounces) bo.mesh.visible = t >= bo.t;

    // corps : rotation du buste, puis raquette tenue par la main droite
    const pose = poseAt(data.player, this.contact, t);
    const r = racketAt(this.keys, t);
    let handR = pose.shoulderR;
    if (r) handR = this.placeRacket(this.racket, r, pose, t);
    this.onion.forEach((o, i) => {
      const rt = racketAt(this.keys, t - ONION[i]!);
      const moving = r && rt && Math.hypot(rt.x - r.x, rt.y - r.y, rt.z - r.z) > 3;
      o.visible = !!moving;
      if (rt && moving) this.placeRacket(o, rt, poseAt(data.player, this.contact, t - ONION[i]!), t - ONION[i]!);
    });

    // main libre : tient la balle, l'accompagne au lancer, puis se replie vers le buste
    const start = data.ball[0]!;
    const release = 0.08;
    const lift = Math.min(t / release, 1);
    const relax = Math.min(Math.max((t - release - 0.1) / 0.5, 0), 1);
    const ease = relax * relax * (3 - 2 * relax);
    const held = { x: start.x, y: start.y, z: start.z - 3 + 8 * lift };
    // devant le buste, côté gauche, sous les épaules
    const fwd = { x: pose.up.y * pose.right.z - pose.up.z * pose.right.y, y: pose.up.z * pose.right.x - pose.up.x * pose.right.z, z: pose.up.x * pose.right.y - pose.up.y * pose.right.x };
    const rest = {
      x: pose.chest.x - pose.right.x * 14 + fwd.x * 18 - pose.up.x * 22,
      y: pose.chest.y - pose.right.y * 14 + fwd.y * 18 - pose.up.y * 22,
      z: pose.chest.z - pose.right.z * 14 + fwd.z * 18 - pose.up.z * 22,
    };
    const handL = {
      x: held.x + (rest.x - held.x) * ease,
      y: held.y + (rest.y - held.y) * ease,
      z: held.z + (rest.z - held.z) * ease,
    };
    const look = b ?? data.ball.at(-1)!;
    this.figure.update(pose, handR, handL, look);

    this.renderNow();
  }

  /** Rendu immédiat (l'animation est pilotée par le lecteur, pas par la boucle de la caméra). */
  private renderNow() {
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  }

  /** Oriente une raquette ; le manche pointe vers l'épaule droite. Renvoie la position de la main. */
  private placeRacket(group: THREE.Group, r: RacketKey, pose: Pose, t: number): Vec3 {
    const wrist = { angle: wristAt(this.contact, t) * (this.data.wrist ?? 1), motion: racketVelocity(this.keys, t) };
    const real = racketShape(r, pose.shoulderR, wrist);
    const center = toThree(r);
    const n = toThree(real.normal).sub(new THREE.Vector3(0, TABLE_H, 0)).normalize();
    const u = toThree(real.hand).sub(center).normalize();
    const w = new THREE.Vector3().crossVectors(u, n);
    group.position.copy(center);
    group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, n, w));
    return real.hand;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.camAnim) {
      const k = Math.min((performance.now() - this.camAnim.start) / 700, 1);
      const e = k * k * (3 - 2 * k);
      this.camera.position.lerpVectors(this.camAnim.from, this.camAnim.to, e);
      this.controls.target.lerpVectors(this.camAnim.tFrom, this.camAnim.tTo, e);
      if (k >= 1) this.camAnim = null;
      this.dirty = true;
    }
    this.controls.update();
    if (this.dirty) this.renderNow();
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }
}
