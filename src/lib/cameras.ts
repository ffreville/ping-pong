import type { Vec3 } from './serve-engine';

/** Points de vue prédéfinis de la scène 3D. */
export interface CameraPreset {
  id: string;
  label: string;
  /** Position et cible, en coordonnées table. */
  pos: Vec3;
  target: Vec3;
}

export const CAMERAS: CameraPreset[] = [
  { id: 'trois-quarts', label: '3/4', pos: { x: 70, y: -135, z: 70 }, target: { x: -20, y: 25, z: 18 } },
  { id: 'face', label: 'En face', pos: { x: 120, y: 45, z: 55 }, target: { x: -35, y: 35, z: 15 } },
  { id: 'cote', label: 'De côté', pos: { x: -35, y: -215, z: 0 }, target: { x: -30, y: 30, z: -15 } },
  { id: 'derriere', label: 'Derrière toi', pos: { x: -210, y: -70, z: 60 }, target: { x: -10, y: 30, z: -20 } },
  { id: 'ensemble', label: 'Vue d’ensemble', pos: { x: 137, y: -300, z: 260 }, target: { x: 110, y: 0, z: 0 } },
];
