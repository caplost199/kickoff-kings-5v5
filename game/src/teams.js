// Original teams for Kickoff Kings. No real clubs, no real players: four
// invented neighbourhood sides with their own colours, mottos and squads.
// A squad is 5: goalkeeper, two defenders, two forwards. `home` is the
// formation anchor (0..1 across the pitch, 0 = own goal) for the team that
// attacks to the right; it is mirrored for the team attacking left.
export const TEAMS = [
  {
    id: 'foxes',
    name: 'Ember Foxes',
    short: 'FOX',
    motto: 'Fast feet, fierce hearts.',
    color: '#ff5a3c',
    dark: '#c22e12',
    trim: '#ffd23f',
    players: [
      { num: 1, name: 'Riko', role: 'GK' },
      { num: 4, name: 'Bima', role: 'DEF' },
      { num: 3, name: 'Sari', role: 'DEF' },
      { num: 9, name: 'Dewi', role: 'FWD' },
      { num: 10, name: 'Agus', role: 'FWD' },
    ],
    home: [
      { x: 0.06, y: 0.5 },
      { x: 0.24, y: 0.26 },
      { x: 0.24, y: 0.74 },
      { x: 0.44, y: 0.32 },
      { x: 0.44, y: 0.68 },
    ],
  },
  {
    id: 'sharks',
    name: 'Azure Sharks',
    short: 'SHK',
    motto: 'Circle, press, strike.',
    color: '#2f7bff',
    dark: '#174a9e',
    trim: '#7fe7ff',
    players: [
      { num: 1, name: 'Nadia', role: 'GK' },
      { num: 2, name: 'Fajar', role: 'DEF' },
      { num: 5, name: 'Lina', role: 'DEF' },
      { num: 7, name: 'Tono', role: 'FWD' },
      { num: 11, name: 'Mira', role: 'FWD' },
    ],
    home: [
      { x: 0.06, y: 0.5 },
      { x: 0.24, y: 0.26 },
      { x: 0.24, y: 0.74 },
      { x: 0.44, y: 0.32 },
      { x: 0.44, y: 0.68 },
    ],
  },
  {
    id: 'comets',
    name: 'Comet Strikers',
    short: 'COM',
    motto: 'Shoot first, celebrate later.',
    color: '#8b5cf6',
    dark: '#5b21b6',
    trim: '#f0abfc',
    players: [
      { num: 1, name: 'Yuda', role: 'GK' },
      { num: 6, name: 'Putri', role: 'DEF' },
      { num: 2, name: 'Eko', role: 'DEF' },
      { num: 8, name: 'Rani', role: 'FWD' },
      { num: 10, name: 'Dimas', role: 'FWD' },
    ],
    home: [
      { x: 0.06, y: 0.5 },
      { x: 0.22, y: 0.3 },
      { x: 0.26, y: 0.7 },
      { x: 0.46, y: 0.28 },
      { x: 0.42, y: 0.66 },
    ],
  },
  {
    id: 'tigers',
    name: 'Golden Tigers',
    short: 'TIG',
    motto: 'Patient paws, sudden pounce.',
    color: '#f59e0b',
    dark: '#92400e',
    trim: '#fef3c7',
    players: [
      { num: 1, name: 'Wulan', role: 'GK' },
      { num: 3, name: 'Andi', role: 'DEF' },
      { num: 4, name: 'Sinta', role: 'DEF' },
      { num: 9, name: 'Bayu', role: 'FWD' },
      { num: 10, name: 'Kirana', role: 'FWD' },
    ],
    home: [
      { x: 0.06, y: 0.5 },
      { x: 0.25, y: 0.24 },
      { x: 0.25, y: 0.76 },
      { x: 0.43, y: 0.36 },
      { x: 0.45, y: 0.64 },
    ],
  },
];

export function teamById(id) {
  return TEAMS.find((t) => t.id === id) || TEAMS[0];
}
