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
