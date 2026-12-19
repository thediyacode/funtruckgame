export type GamePhase = 'title' | 'playing' | 'paused' | 'roundClear' | 'gameOver';

export type UpgradeId = 'bladeWidth' | 'engine' | 'driftTires' | 'heatedBlade' | 'snowBlower';

export type UpgradeLevels = Record<UpgradeId, number>;

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  effectLabel: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  accent: string;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'bladeWidth',
    name: 'Blade Width',
    effectLabel: '+Wider swath',
    description: 'Extends the steel plow blade to carve broader lanes each pass.',
    maxLevel: 4,
    baseCost: 80,
    costStep: 95,
    accent: '#e2572e',
  },
  {
    id: 'engine',
    name: 'Torque Engine',
    effectLabel: '+Speed & power',
    description: 'Pushes through deep heavy drifts without losing momentum.',
    maxLevel: 4,
    baseCost: 75,
    costStep: 90,
    accent: '#d98a1c',
  },
  {
    id: 'driftTires',
    name: 'Chained Tires',
    effectLabel: '+Drift control',
    description: 'Sharper slides around corners and slower combo decay.',
    maxLevel: 4,
    baseCost: 70,
    costStep: 85,
    accent: '#3b6ea5',
  },
  {
    id: 'heatedBlade',
    name: 'Heated Edge',
    effectLabel: '+Melt halo',
    description: 'Warms a copper rim along the blade that clears extra edge powder.',
    maxLevel: 4,
    baseCost: 110,
    costStep: 120,
    accent: '#c85a32',
  },
  {
    id: 'snowBlower',
    name: 'Rotary Blower',
    effectLabel: '+Combo boost',
    description: 'Adds a roof blower chute that accelerates drift multipliers.',
    maxLevel: 4,
    baseCost: 120,
    costStep: 135,
    accent: '#2c7d5c',
  },
];

export const DEFAULT_UPGRADES: UpgradeLevels = {
  bladeWidth: 1,
  engine: 1,
  driftTires: 1,
  heatedBlade: 1,
  snowBlower: 1,
};

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  if (currentLevel >= def.maxLevel) return 0;
  return Math.round(def.baseCost + (currentLevel - 1) * def.costStep + Math.pow(currentLevel - 1, 2) * 20);
}

export interface SaveData {
  coins: number;
  highScore: number;
  bestRound: number;
  upgrades: UpgradeLevels;
  muted: boolean;
}

export interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  x: number; // viewport % 0..100
  y: number; // viewport % 0..100
  createdAt: number;
}

export interface RoundSummary {
  round: number;
  blockName: string;
  clearedPct: number;
  targetPct: number;
  timeRemaining: number;
  scoreGained: number;
  maxCombo: number;
  driftCount: number;
  coinsEarned: number;
  timeBonus: number;
  comboBonus: number;
  cleanBonus: number;
  stars: number; // 1..3
  success: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  round: number;
  blockName: string;
  clearedPct: number;
  targetPct: number;
  timeLeft: number;
  timeLimit: number;
  score: number;
  highScore: number;
  coins: number;
  combo: number;
  comboTimer: number; // 0..1
  isDrifting: boolean;
  speedKmh: number;
  cleanStreak: number;
  remainingBeaconsActive: boolean;
  muted: boolean;
  upgrades: UpgradeLevels;
  roundSummary: RoundSummary | null;
}

export interface RectZone {
  x: number; // center x
  z: number; // center z
  w: number;
  d: number;
}

export interface BuildingDef {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  roofStyle: 'gable' | 'hip' | 'shop';
  wallColor: string;
  roofColor: string;
  trimColor: string;
  rotY?: number;
  hasAwning?: boolean;
  awningColor?: string;
}

export interface TreeDef {
  x: number;
  z: number;
  scale: number;
}

export interface LampDef {
  x: number;
  z: number;
}

export interface CarDef {
  x: number;
  z: number;
  rotY: number;
  color: string;
}

export interface ConeDef {
  x: number;
  z: number;
}

export interface DriftZoneDef {
  x: number;
  z: number;
  radius: number;
  extraDepth: number; // 0.3..0.8
}

export interface IceZoneDef {
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface PropDef {
  kind: 'gazebo' | 'fountain' | 'snowman' | 'bench' | 'mailbox';
  x: number;
  z: number;
  rotY?: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  worldHalfSize: number; // playable snow grid half-extent (e.g. 22 => 44x44)
  timeLimit: number;
  targetPct: number;
  spawn: { x: number; z: number; rotY: number };
  roads: RectZone[];
  sidewalks: RectZone[];
  buildings: BuildingDef[];
  trees: TreeDef[];
  lamps: LampDef[];
  cars: CarDef[];
  cones: ConeDef[];
  heavyDrifts: DriftZoneDef[];
  iceZones: IceZoneDef[];
  props: PropDef[];
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
}
