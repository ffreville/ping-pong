/**
 * Personnage 3D du serveur : un squelette simple (bassin, buste, cou, tête, bras et jambes à deux segments)
 * dont chaque segment est un volume arrondi. La pose est recalculée à chaque image.
 */
import * as THREE from 'three';
import { BODY, solveJoint, type Pose, type Vec3 } from './serve-engine';

const TABLE_H = 76;
const toThree = (p: Vec3) => new THREE.Vector3(p.x, p.z + TABLE_H, -p.y);
const v3 = (p: Vec3) => new THREE.Vector3(p.x, p.z, -p.y); // direction (sans décalage de hauteur)

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const mul = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });

function mat(color: THREE.ColorRepresentation) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
}

/** Segment arrondi (cylindre + deux sphères), éventuellement conique. */
class Segment {
  readonly group = new THREE.Group();
  private shaft: THREE.Mesh;
  private capA: THREE.Mesh;
  private capB: THREE.Mesh;

  constructor(rA: number, rB: number, material: THREE.Material) {
    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, 1, 16), material);
    this.capA = new THREE.Mesh(new THREE.SphereGeometry(rA, 16, 12), material);
    this.capB = new THREE.Mesh(new THREE.SphereGeometry(rB, 16, 12), material);
    for (const m of [this.shaft, this.capA, this.capB]) m.castShadow = true;
    this.group.add(this.shaft, this.capA, this.capB);
  }

  set(a: THREE.Vector3, b: THREE.Vector3) {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(d.length(), 0.001);
    this.shaft.position.copy(a).addScaledVector(d, 0.5);
    this.shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.shaft.scale.set(1, len, 1);
    this.capA.position.copy(a);
    this.capB.position.copy(b);
  }
}

export class Figure {
  readonly group = new THREE.Group();
  private torso: THREE.Mesh;
  private pelvis: THREE.Mesh;
  private head = new THREE.Group();
  private neck: Segment;
  private upperR: Segment;
  private foreR: Segment;
  private upperL: Segment;
  private foreL: Segment;
  private handR: THREE.Mesh;
  private handL: THREE.Mesh;
  private shortsR: Segment;
  private shortsL: Segment;
  private thighR: Segment;
  private thighL: Segment;
  private shinR: Segment;
  private shinL: Segment;
  private shoeR: THREE.Mesh;
  private shoeL: THREE.Mesh;

  constructor() {
    const skin = mat('#e8b796');
    const shirt = mat('#2563eb');
    const shorts = mat('#1f2937');
    const shoe = mat('#f8fafc');

    // buste : tronc de cône aplati, plus large aux épaules qu'à la taille
    this.torso = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.78, 1, 24), shirt);
    this.pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), shorts);
    // tête : le visage regarde vers +Z du groupe (orienté avec lookAt)
    const skull = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 18), skin);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(10.7, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), mat('#3f2a1d'));
    hair.rotation.x = -0.75; // couvre le dessus et l'arrière du crâne
    const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), skin);
    nose.position.set(0, -1, 10);
    const eyeMat = mat('#111827');
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), eyeMat);
    const eyeR = eyeL.clone();
    eyeL.position.set(-3.6, 2, 9.1);
    eyeR.position.set(3.6, 2, 9.1);
    for (const m of [skull, hair, nose]) m.castShadow = true;
    this.head.add(skull, hair, nose, eyeL, eyeR);
    this.neck = new Segment(5, 4.5, skin);
    this.upperR = new Segment(5.2, 4.2, shirt);
    this.upperL = new Segment(5.2, 4.2, shirt);
    this.foreR = new Segment(3.8, 3, skin);
    this.foreL = new Segment(3.8, 3, skin);
    this.handR = new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 10), skin);
    this.handL = new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 10), skin);
    this.shortsR = new Segment(8.5, 7.5, shorts);
    this.shortsL = new Segment(8.5, 7.5, shorts);
    this.thighR = new Segment(7, 5.5, skin);
    this.thighL = new Segment(7, 5.5, skin);
    this.shinR = new Segment(5.2, 3.8, skin);
    this.shinL = new Segment(5.2, 3.8, skin);
    this.shoeR = new THREE.Mesh(new THREE.BoxGeometry(27, 8, 10), shoe);
    this.shoeL = new THREE.Mesh(new THREE.BoxGeometry(27, 8, 10), shoe);

    for (const m of [this.torso, this.pelvis, this.handR, this.handL, this.shoeR, this.shoeL]) {
      m.castShadow = true;
      this.group.add(m);
    }
    this.group.add(this.head);
    for (const s of [
      this.neck,
      this.upperR,
      this.upperL,
      this.foreR,
      this.foreL,
      this.thighR,
      this.thighL,
      this.shortsR,
      this.shortsL,
      this.shinR,
      this.shinL,
    ]) {
      this.group.add(s.group);
    }
  }

  /**
   * Place tout le corps.
   * @param handR position de la main droite (sur le manche)
   * @param handL position de la main libre
   */
  update(pose: Pose, handR: Vec3, handL: Vec3, lookAt: Vec3) {
    const up = v3(pose.up).normalize();
    const right = v3(pose.right).normalize();
    const fwd = new THREE.Vector3().crossVectors(up, right).normalize();

    // buste : du bassin au cou, orienté par (avant, haut, droite)
    const pelvis = toThree(pose.pelvis);
    const neck = toThree(pose.neck);
    const torsoLen = pelvis.distanceTo(neck);
    this.torso.position.copy(pelvis).lerp(neck, 0.55);
    this.torso.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fwd, up, right));
    this.torso.scale.set(10.5, torsoLen * 0.85, BODY.shoulderHalf + 1);

    // bassin : orienté comme les hanches
    const hipR = toThree(pose.hipR);
    const hipL = toThree(pose.hipL);
    const hipRight = new THREE.Vector3().subVectors(hipR, hipL).normalize();
    const hipFwd = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), hipRight).normalize();
    this.pelvis.position.copy(pelvis).add(new THREE.Vector3(0, -3, 0));
    this.pelvis.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(hipFwd, new THREE.Vector3().crossVectors(hipRight, hipFwd), hipRight),
    );
    this.pelvis.scale.set(10, 10, 15);

    // cou et tête
    const head = toThree(pose.head);
    this.neck.set(neck, toThree(add(pose.neck, mul(pose.up, 8))));
    this.head.position.copy(head);
    // le regard suit la balle, dans la limite de ce que permet le cou
    const toBall = toThree(lookAt).sub(head).normalize();
    const gaze = toBall.multiplyScalar(0.75).addScaledVector(fwd, 0.25).normalize();
    this.head.lookAt(head.clone().add(gaze));

    // bras droit : le coude part vers l'extérieur et un peu vers le haut
    const poleR = add(mul(pose.right, 1), mul(pose.up, 0.35));
    const armR = solveJoint(pose.shoulderR, handR, BODY.upperArm, BODY.forearm, poleR);
    this.upperR.set(toThree(pose.shoulderR), toThree(armR.joint));
    this.foreR.set(toThree(armR.joint), toThree(armR.end));
    this.handR.position.copy(toThree(armR.end));

    // bras libre : coude vers l'extérieur gauche et vers le bas
    const poleL = add(mul(pose.right, -1), { x: 0, y: 0, z: -0.6 });
    const armL = solveJoint(pose.shoulderL, handL, BODY.upperArm, BODY.forearm, poleL);
    this.upperL.set(toThree(pose.shoulderL), toThree(armL.joint));
    this.foreL.set(toThree(armL.joint), toThree(armL.end));
    this.handL.position.copy(toThree(armL.end));

    // jambes : genoux fléchis vers l'avant des pieds
    const legs: [Vec3, Vec3, number, number, Segment, Segment, Segment, THREE.Mesh, number][] = [
      [pose.hipR, pose.footR, pose.footYawR, pose.heelR, this.thighR, this.shinR, this.shortsR, this.shoeR, 1],
      [pose.hipL, pose.footL, pose.footYawL, pose.heelL, this.thighL, this.shinL, this.shortsL, this.shoeL, -1],
    ];
    for (const [hip, foot, yawDeg, heel, thigh, shin, short, shoeMesh, side] of legs) {
      const yaw = (yawDeg * Math.PI) / 180;
      const fwd = { x: Math.cos(yaw), y: Math.sin(yaw), z: 0 };
      const right = { x: Math.sin(yaw), y: -Math.cos(yaw), z: 0 };
      // talon levé : la cheville monte, la pointe reste au sol
      const tilt = heel * 0.6;
      const ankle = add(foot, { x: 0, y: 0, z: Math.sin(tilt) * 12 });
      const pole = add(mul(fwd, 1), mul(right, 0.25 * side));
      const leg = solveJoint(hip, ankle, BODY.thigh, BODY.shin, pole);
      const h = toThree(hip);
      const k = toThree(leg.joint);
      thigh.set(h, k);
      short.set(h, h.clone().lerp(k, 0.45));
      shin.set(k, toThree(leg.end));
      const f = toThree(leg.end);
      shoeMesh.position.copy(f).add(v3(mul(fwd, 6 * Math.cos(tilt)))).add(new THREE.Vector3(0, -3 - Math.sin(tilt) * 6, 0));
      shoeMesh.rotation.set(0, yaw, -tilt);
    }
  }
}
