export const LEVELS = {
  bases: { label: 'Bases', hint: 'À maîtriser en premier' },
  intermediaire: { label: 'Intermédiaire', hint: 'Pour varier et piéger' },
  avance: { label: 'Avancé', hint: 'Services spectaculaires et 3ᵉ balle' },
} as const;

export const EFFECTS = {
  coupe: 'Coupé',
  lifte: 'Lifté',
  lateral: 'Latéral',
  'sans-effet': 'Sans effet',
} as const;

export const SIDES = { 'coup-droit': 'Coup droit', revers: 'Revers' } as const;

export const LENGTHS = { court: 'Court', 'mi-long': 'Mi-long', long: 'Long' } as const;

export const THEMES = {
  echauffement: 'Échauffement',
  regularite: 'Régularité',
  'jeu-de-jambes': 'Jeu de jambes',
  service: 'Service',
  remise: 'Remise de service',
  'troisieme-balle': '3ᵉ balle',
  poussette: 'Poussette',
  topspin: 'Topspin',
  bloc: 'Bloc',
  flip: 'Flip',
  placement: 'Placement',
  tactique: 'Tactique et match',
  physique: 'Physique',
} as const;

export const MATERIAL = { panier: 'Panier de balles', robot: 'Robot', cibles: 'Cibles' } as const;

export const TYPES = {
  regulier: { label: 'Régulier', hint: 'Tout est prévu à l’avance' },
  'semi-libre': { label: 'Semi-libre', hint: 'Une part d’imprévu' },
  libre: { label: 'Libre / match', hint: 'Comme en match' },
} as const;

export const PLAYERS = { 1: 'Seul', 2: 'À 2', 3: 'À 3' } as const;

export const DURATIONS = {
  court: { label: '≤ 10 min', test: (d: number) => d <= 10 },
  moyen: { label: '11–20 min', test: (d: number) => d > 10 && d <= 20 },
  long: { label: '> 20 min', test: (d: number) => d > 20 },
} as const;
