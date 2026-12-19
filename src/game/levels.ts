import { LevelDef, RectZone } from './types';

function makeLevel1(): LevelDef {
  // Maple Square: wide cozy single-loop square block around a central park gazebo
  return {
    id: 1,
    name: 'Maple Square',
    subtitle: 'Sunlit park loop · Light powder',
    worldHalfSize: 20,
    timeLimit: 72,
    targetPct: 86,
    spawn: { x: 0, z: 12, rotY: Math.PI / 2 },
    roads: [
      { x: 0, z: 12, w: 30, d: 6.4 },
      { x: 0, z: -12, w: 30, d: 6.4 },
      { x: -12, z: 0, w: 6.4, d: 30 },
      { x: 12, z: 0, w: 6.4, d: 30 },
    ],
    sidewalks: [
      { x: 0, z: 0, w: 17.6, d: 17.6 },
      { x: 0, z: 16.4, w: 35.6, d: 2.4 },
      { x: 0, z: -16.4, w: 35.6, d: 2.4 },
      { x: -16.4, z: 0, w: 2.4, d: 35.6 },
      { x: 16.4, z: 0, w: 2.4, d: 35.6 },
    ],
    buildings: [
      // North edge cozy townhouses
      { x: -11, z: -20.2, w: 6.2, d: 4.8, h: 4.6, roofStyle: 'gable', wallColor: '#c97b63', roofColor: '#566473', trimColor: '#f2eadf', rotY: 0 },
      { x: -3.5, z: -20.4, w: 5.8, d: 4.6, h: 5.4, roofStyle: 'shop', wallColor: '#6f8f82', roofColor: '#4a5664', trimColor: '#f2eadf', rotY: 0, hasAwning: true, awningColor: '#b84737' },
      { x: 4.2, z: -20.2, w: 6.0, d: 4.8, h: 4.4, roofStyle: 'gable', wallColor: '#d9b26f', roofColor: '#5e504b', trimColor: '#f6efe4', rotY: 0 },
      { x: 11.8, z: -20.5, w: 5.8, d: 4.8, h: 5.0, roofStyle: 'hip', wallColor: '#6882a1', roofColor: '#485261', trimColor: '#eef2f5', rotY: 0 },
      // West edge
      { x: -20.4, z: -9.5, w: 4.8, d: 6.2, h: 4.8, roofStyle: 'gable', wallColor: '#dfd4c0', roofColor: '#625654', trimColor: '#5e4c41', rotY: Math.PI / 2 },
      { x: -20.2, z: 2.5, w: 4.8, d: 6.0, h: 4.3, roofStyle: 'shop', wallColor: '#c97b63', roofColor: '#4f5d6b', trimColor: '#f5efe6', rotY: Math.PI / 2, hasAwning: true, awningColor: '#3e6f63' },
      // East edge
      { x: 20.4, z: -7.5, w: 4.8, d: 6.4, h: 5.2, roofStyle: 'hip', wallColor: '#8aa09a', roofColor: '#4e5966', trimColor: '#f2ece1', rotY: -Math.PI / 2 },
      { x: 20.3, z: 6.0, w: 4.8, d: 5.8, h: 4.5, roofStyle: 'gable', wallColor: '#d89b6e', roofColor: '#545b68', trimColor: '#f5efe6', rotY: -Math.PI / 2 },
    ],
    trees: [
      { x: -5.8, z: -5.8, scale: 1.05 },
      { x: 5.9, z: -5.6, scale: 0.95 },
      { x: -5.6, z: 5.8, scale: 0.9 },
      { x: 5.8, z: 5.9, scale: 1.1 },
      { x: -19.5, z: 12, scale: 1.15 },
      { x: -19.8, z: -2, scale: 0.88 },
      { x: 19.6, z: -15, scale: 1.1 },
      { x: 19.8, z: 13.5, scale: 0.96 },
      { x: -12, z: 20, scale: 1.02 },
      { x: 8, z: 20.2, scale: 1.18 },
      { x: 0, z: -20.8, scale: 0.85 },
    ],
    lamps: [
      { x: -8.2, z: 8.2 },
      { x: 8.2, z: 8.2 },
      { x: -8.2, z: -8.2 },
      { x: 8.2, z: -8.2 },
      { x: -15.6, z: 0 },
      { x: 15.6, z: 0 },
      { x: 0, z: 15.6 },
      { x: 0, z: -15.6 },
    ],
    cars: [
      { x: -13.9, z: -4.2, rotY: 0, color: '#3b6ea5' },
      { x: 13.9, z: 4.5, rotY: Math.PI, color: '#a8473b' },
    ],
    cones: [
      { x: -12, z: 6.5 },
      { x: -10.8, z: 6.5 },
      { x: 4.5, z: -10.2 },
      { x: 6.0, z: -10.2 },
    ],
    heavyDrifts: [
      { x: -12, z: -12, radius: 4.2, extraDepth: 0.55 },
      { x: 12, z: -12, radius: 4.2, extraDepth: 0.6 },
      { x: 12, z: 12, radius: 3.8, extraDepth: 0.45 },
    ],
    iceZones: [],
    props: [
      { kind: 'gazebo', x: 0, z: 0, rotY: 0 },
      { kind: 'snowman', x: -3.2, z: 3.8, rotY: 0.4 },
      { kind: 'bench', x: 3.2, z: -3.5, rotY: -Math.PI / 4 },
      { kind: 'bench', x: -3.2, z: -3.5, rotY: Math.PI / 4 },
      { kind: 'mailbox', x: 8.1, z: 0.6, rotY: Math.PI / 2 },
    ],
  };
}

function makeLevel2(): LevelDef {
  // Bakery Lane: twin avenues with a sweeping center drift lane past cozy shops
  return {
    id: 2,
    name: 'Bakery Lane',
    subtitle: 'Cross-alley drift · Fresh snowdrifts',
    worldHalfSize: 21,
    timeLimit: 78,
    targetPct: 87,
    spawn: { x: -13, z: 11, rotY: 0 },
    roads: [
      { x: 0, z: 12.5, w: 32, d: 6.0 },
      { x: 0, z: -12.5, w: 32, d: 6.0 },
      { x: -13, z: 0, w: 6.0, d: 31 },
      { x: 13, z: 0, w: 6.0, d: 31 },
      { x: 0, z: 0, w: 5.8, d: 28 },
    ],
    sidewalks: [
      { x: -6.5, z: 0, w: 7.2, d: 19 },
      { x: 6.5, z: 0, w: 7.2, d: 19 },
      { x: 0, z: 16.8, w: 37, d: 2.6 },
      { x: 0, z: -16.8, w: 37, d: 2.6 },
      { x: -17.3, z: 0, w: 2.6, d: 36 },
      { x: 17.3, z: 0, w: 2.6, d: 36 },
    ],
    buildings: [
      // Left island shops
      { x: -6.5, z: -4.2, w: 4.8, d: 6.8, h: 4.8, roofStyle: 'shop', wallColor: '#d98a5b', roofColor: '#4c5764', trimColor: '#f5efe6', rotY: Math.PI / 2, hasAwning: true, awningColor: '#a63a31' },
      { x: -6.5, z: 4.2, w: 4.8, d: 6.2, h: 4.3, roofStyle: 'gable', wallColor: '#e0d6c2', roofColor: '#5c5250', trimColor: '#694e3f', rotY: -Math.PI / 2 },
      // Right island shops
      { x: 6.5, z: -4.0, w: 4.8, d: 6.5, h: 5.2, roofStyle: 'shop', wallColor: '#6f8f82', roofColor: '#475361', trimColor: '#f4eee4', rotY: -Math.PI / 2, hasAwning: true, awningColor: '#d99e30' },
      { x: 6.5, z: 4.4, w: 4.8, d: 6.0, h: 4.6, roofStyle: 'hip', wallColor: '#768ea8', roofColor: '#4b5563', trimColor: '#f0f3f6', rotY: Math.PI / 2 },
      // North backdrop
      { x: -11.5, z: -21, w: 6.2, d: 4.8, h: 5.0, roofStyle: 'gable', wallColor: '#c97b63', roofColor: '#525d6b', trimColor: '#f5efe6' },
      { x: 0, z: -21.2, w: 6.8, d: 4.8, h: 5.6, roofStyle: 'shop', wallColor: '#d9b26f', roofColor: '#4d5461', trimColor: '#f7f1e7', hasAwning: true, awningColor: '#2f6d5c' },
      { x: 11.5, z: -21, w: 6.0, d: 4.8, h: 4.8, roofStyle: 'hip', wallColor: '#8aa09a', roofColor: '#4f5966', trimColor: '#f5efe6' },
      // West edge
      { x: -21.2, z: -6, w: 4.6, d: 6.0, h: 4.6, roofStyle: 'gable', wallColor: '#6882a1', roofColor: '#4a5562', trimColor: '#eef2f5', rotY: Math.PI / 2 },
      { x: -21.2, z: 6, w: 4.6, d: 5.8, h: 4.2, roofStyle: 'gable', wallColor: '#d89b6e', roofColor: '#5c5250', trimColor: '#f5efe6', rotY: Math.PI / 2 },
    ],
    trees: [
      { x: -6.5, z: -8.6, scale: 0.9 },
      { x: 6.5, z: 8.4, scale: 0.95 },
      { x: -20.6, z: 14, scale: 1.1 },
      { x: 20.8, z: -12, scale: 1.05 },
      { x: 21, z: 1, scale: 1.18 },
      { x: 20.7, z: 11.5, scale: 0.92 },
      { x: -10, z: 20.8, scale: 1.05 },
      { x: 10.5, z: 20.6, scale: 1.15 },
    ],
    lamps: [
      { x: -9.6, z: 9.0 },
      { x: -3.4, z: 9.0 },
      { x: 3.4, z: 9.0 },
      { x: 9.6, z: 9.0 },
      { x: -9.6, z: -9.0 },
      { x: -3.4, z: -9.0 },
      { x: 3.4, z: -9.0 },
      { x: 9.6, z: -9.0 },
    ],
    cars: [
      { x: -14.7, z: -5.5, rotY: 0, color: '#3b6d5c' },
      { x: 14.7, z: 5.2, rotY: Math.PI, color: '#b5563b' },
      { x: 5.2, z: -14.2, rotY: Math.PI / 2, color: '#4d6f94' },
    ],
    cones: [
      { x: 0, z: -3.5 },
      { x: -1.1, z: -2.7 },
      { x: 1.1, z: -2.7 },
      { x: -7.5, z: 11.2 },
      { x: 8.2, z: 11.2 },
    ],
    heavyDrifts: [
      { x: 0, z: 0, radius: 4.5, extraDepth: 0.65 },
      { x: -13, z: -12.5, radius: 4.2, extraDepth: 0.6 },
      { x: 13, z: 12.5, radius: 4.2, extraDepth: 0.65 },
    ],
    iceZones: [{ x: 0, z: 12.5, rx: 3.6, rz: 2.2 }],
    props: [
      { kind: 'snowman', x: -6.5, z: 8.3, rotY: 0.2 },
      { kind: 'snowman', x: 6.5, z: -8.3, rotY: -0.6 },
      { kind: 'mailbox', x: -3.3, z: 1.2, rotY: -Math.PI / 2 },
    ],
  };
}

function makeLevel3(): LevelDef {
  // Lantern Crossroads: 4-corner town grid with a central fountain roundabout!
  return {
    id: 3,
    name: 'Lantern Crossroads',
    subtitle: 'Roundabout combos · Icy intersection',
    worldHalfSize: 22,
    timeLimit: 84,
    targetPct: 88,
    spawn: { x: 0, z: 15, rotY: Math.PI / 2 },
    roads: [
      { x: 0, z: 15, w: 36, d: 5.6 },
      { x: 0, z: -15, w: 36, d: 5.6 },
      { x: -15, z: 0, w: 5.6, d: 35.6 },
      { x: 15, z: 0, w: 5.6, d: 35.6 },
      { x: 0, z: 0, w: 35.6, d: 5.8 },
      { x: 0, z: 0, w: 5.8, d: 35.6 },
      // Central roundabout apron
      { x: 0, z: 0, w: 12.2, d: 12.2 },
    ],
    sidewalks: [
      { x: -9.1, z: -9.1, w: 6.2, d: 6.2 },
      { x: 9.1, z: -9.1, w: 6.2, d: 6.2 },
      { x: -9.1, z: 9.1, w: 6.2, d: 6.2 },
      { x: 9.1, z: 9.1, w: 6.2, d: 6.2 },
      { x: 0, z: 19, w: 40, d: 2.4 },
      { x: 0, z: -19, w: 40, d: 2.4 },
      { x: -19, z: 0, w: 2.4, d: 40 },
      { x: 19, z: 0, w: 2.4, d: 40 },
    ],
    buildings: [
      { x: -9.1, z: -9.1, w: 4.5, d: 4.5, h: 5.2, roofStyle: 'hip', wallColor: '#c97b63', roofColor: '#4c5764', trimColor: '#f5efe6' },
      { x: 9.1, z: -9.1, w: 4.5, d: 4.5, h: 5.6, roofStyle: 'shop', wallColor: '#6f8f82', roofColor: '#475361', trimColor: '#f4eee4', hasAwning: true, awningColor: '#c85a32' },
      { x: -9.1, z: 9.1, w: 4.5, d: 4.5, h: 4.6, roofStyle: 'gable', wallColor: '#d9b26f', roofColor: '#5a504b', trimColor: '#f6efe4' },
      { x: 9.1, z: 9.1, w: 4.5, d: 4.5, h: 4.8, roofStyle: 'gable', wallColor: '#6882a1', roofColor: '#485261', trimColor: '#eef2f5' },
      // Outer backdrop
      { x: -11, z: -23, w: 6.2, d: 4.6, h: 5.4, roofStyle: 'gable', wallColor: '#dfd4c0', roofColor: '#545b68', trimColor: '#5d4a3e' },
      { x: 0, z: -23.2, w: 6.8, d: 4.6, h: 6.2, roofStyle: 'hip', wallColor: '#a86452', roofColor: '#46505e', trimColor: '#f4ede1' },
      { x: 11, z: -23, w: 6.2, d: 4.6, h: 5.2, roofStyle: 'gable', wallColor: '#8aa09a', roofColor: '#4d5866', trimColor: '#f4eee4' },
    ],
    trees: [
      { x: -22.5, z: -12, scale: 1.1 },
      { x: -22.8, z: 4, scale: 0.98 },
      { x: -22.2, z: 16, scale: 1.14 },
      { x: 22.5, z: -11, scale: 1.02 },
      { x: 22.8, z: 5, scale: 1.16 },
      { x: 22.4, z: 17, scale: 0.95 },
      { x: -14, z: 22.8, scale: 1.08 },
      { x: 12, z: 22.6, scale: 1.12 },
    ],
    lamps: [
      { x: -6.4, z: -6.4 },
      { x: 6.4, z: -6.4 },
      { x: -6.4, z: 6.4 },
      { x: 6.4, z: 6.4 },
      { x: -12.4, z: -12.4 },
      { x: 12.4, z: -12.4 },
      { x: -12.4, z: 12.4 },
      { x: 12.4, z: 12.4 },
    ],
    cars: [
      { x: -16.6, z: -7.5, rotY: 0, color: '#3b6ea5' },
      { x: 16.6, z: 7.5, rotY: Math.PI, color: '#c48332' },
      { x: -8.0, z: -16.6, rotY: Math.PI / 2, color: '#9c4338' },
    ],
    cones: [
      { x: -4.2, z: 4.2 },
      { x: 4.2, z: -4.2 },
      { x: 15, z: -6.5 },
      { x: 13.8, z: -6.5 },
      { x: -7.5, z: 14.5 },
    ],
    heavyDrifts: [
      { x: -15, z: -15, radius: 4.5, extraDepth: 0.7 },
      { x: 15, z: -15, radius: 4.5, extraDepth: 0.7 },
      { x: 0, z: 0, radius: 6.2, extraDepth: 0.55 },
      { x: 15, z: 15, radius: 4.2, extraDepth: 0.6 },
    ],
    iceZones: [
      { x: 0, z: -15, rx: 3.4, rz: 2.0 },
      { x: -15, z: 0, rx: 2.0, rz: 3.4 },
    ],
    props: [
      { kind: 'fountain', x: 0, z: 0, rotY: 0 },
      { kind: 'snowman', x: -6.3, z: 11.4, rotY: 0.3 },
      { kind: 'bench', x: 6.5, z: 11.2, rotY: 0 },
    ],
  };
}

function makeLevel4(): LevelDef {
  // Harbor Bend: asymmetric wide avenues with blizzard mounds and delivery vans
  return {
    id: 4,
    name: 'Harbor Bend',
    subtitle: 'Heavy blizzard drifts · Slick corners',
    worldHalfSize: 22,
    timeLimit: 88,
    targetPct: 89,
    spawn: { x: -14, z: 14, rotY: Math.PI / 2 },
    roads: [
      { x: 0, z: 14, w: 34, d: 6.2 },
      { x: -14, z: 2, w: 6.2, d: 30 },
      { x: 14, z: -2, w: 6.2, d: 30 },
      { x: 0, z: -14, w: 34, d: 6.2 },
      { x: -2, z: 0, w: 28, d: 5.8 },
      { x: 4, z: 7, w: 5.8, d: 18 },
    ],
    sidewalks: [
      { x: -4.8, z: 7.0, w: 12.2, d: 7.8 },
      { x: 9.0, z: 7.0, w: 4.0, d: 7.8 },
      { x: 0, z: -7.0, w: 21.8, d: 7.8 },
      { x: 0, z: 18.4, w: 38, d: 2.4 },
      { x: 0, z: -18.4, w: 38, d: 2.4 },
    ],
    buildings: [
      { x: -5.2, z: 7.0, w: 5.8, d: 5.2, h: 4.6, roofStyle: 'shop', wallColor: '#4e6c88', roofColor: '#3f4957', trimColor: '#eef3f6', hasAwning: true, awningColor: '#c85a32' },
      { x: -6.2, z: -7.0, w: 6.2, d: 5.0, h: 5.2, roofStyle: 'gable', wallColor: '#c97b63', roofColor: '#505966', trimColor: '#f5efe6' },
      { x: 4.5, z: -7.0, w: 6.4, d: 5.0, h: 4.8, roofStyle: 'hip', wallColor: '#d9b26f', roofColor: '#5a504b', trimColor: '#f5efe6' },
      { x: -12, z: -22, w: 6.0, d: 4.6, h: 5.5, roofStyle: 'gable', wallColor: '#6f8f82', roofColor: '#46515e', trimColor: '#f2ece1' },
      { x: -2, z: -22.2, w: 6.5, d: 4.6, h: 4.9, roofStyle: 'shop', wallColor: '#e0d6c2', roofColor: '#57504e', trimColor: '#5c4a3d', hasAwning: true, awningColor: '#3b6ea5' },
      { x: 10, z: -22, w: 6.2, d: 4.6, h: 5.8, roofStyle: 'hip', wallColor: '#b36b58', roofColor: '#47515e', trimColor: '#f5efe6' },
    ],
    trees: [
      { x: 9.0, z: 7.0, scale: 1.05 },
      { x: -1.5, z: -7.0, scale: 0.92 },
      { x: -21, z: -8, scale: 1.15 },
      { x: -21, z: 6, scale: 1.0 },
      { x: 21, z: -9, scale: 1.18 },
      { x: 21, z: 7, scale: 1.05 },
      { x: -10, z: 22, scale: 1.02 },
      { x: 8, z: 22, scale: 1.1 },
    ],
    lamps: [
      { x: -10.8, z: 10.6 },
      { x: 0.8, z: 10.6 },
      { x: 10.8, z: 10.6 },
      { x: -10.8, z: -3.2 },
      { x: 10.8, z: -3.2 },
      { x: -10.8, z: -10.8 },
      { x: 10.8, z: -10.8 },
    ],
    cars: [
      { x: -15.6, z: 5.0, rotY: 0, color: '#c48332' },
      { x: 15.6, z: -5.5, rotY: Math.PI, color: '#3b6d5c' },
      { x: 6.2, z: -15.6, rotY: Math.PI / 2, color: '#a8473b' },
      { x: -7.0, z: 1.6, rotY: Math.PI / 2, color: '#4d6f94' },
    ],
    cones: [
      { x: 4, z: 4 },
      { x: 5.2, z: 4 },
      { x: -14, z: -7 },
      { x: 12.6, z: 2 },
      { x: 0, z: 12.4 },
    ],
    heavyDrifts: [
      { x: -14, z: -14, radius: 5.0, extraDepth: 0.78 },
      { x: 14, z: -14, radius: 4.8, extraDepth: 0.72 },
      { x: 14, z: 14, radius: 4.8, extraDepth: 0.7 },
      { x: -2, z: 0, radius: 4.4, extraDepth: 0.65 },
    ],
    iceZones: [
      { x: 0, z: -14, rx: 4.0, rz: 2.2 },
      { x: 14, z: 4, rx: 2.2, rz: 3.8 },
    ],
    props: [
      { kind: 'snowman', x: -0.8, z: 7.2, rotY: -0.4 },
      { kind: 'bench', x: 9.0, z: 4.4, rotY: 0 },
      { kind: 'mailbox', x: -10.5, z: 3.8, rotY: Math.PI / 2 },
    ],
  };
}

function makeLevel5(): LevelDef {
  // Alpine Summit Plaza: grand town plaza with double loop + central snow monument
  return {
    id: 5,
    name: 'Alpine Summit Plaza',
    subtitle: 'Grand snowstorm · Peak challenge',
    worldHalfSize: 23,
    timeLimit: 92,
    targetPct: 90,
    spawn: { x: 0, z: 16.5, rotY: Math.PI / 2 },
    roads: [
      { x: 0, z: 16.5, w: 38, d: 5.6 },
      { x: 0, z: -16.5, w: 38, d: 5.6 },
      { x: -16.5, z: 0, w: 5.6, d: 38.6 },
      { x: 16.5, z: 0, w: 5.6, d: 38.6 },
      { x: 0, z: 7.5, w: 24, d: 5.0 },
      { x: 0, z: -7.5, w: 24, d: 5.0 },
      { x: -9.5, z: 0, w: 5.0, d: 20 },
      { x: 9.5, z: 0, w: 5.0, d: 20 },
    ],
    sidewalks: [
      { x: 0, z: 0, w: 14.0, d: 10.0 },
      { x: 0, z: 20.5, w: 41.6, d: 2.4 },
      { x: 0, z: -20.5, w: 41.6, d: 2.4 },
    ],
    buildings: [
      { x: -12, z: -24.5, w: 6.4, d: 4.8, h: 6.0, roofStyle: 'hip', wallColor: '#6f8f82', roofColor: '#434d5a', trimColor: '#f5efe6' },
      { x: -4, z: -24.6, w: 6.0, d: 4.8, h: 5.4, roofStyle: 'gable', wallColor: '#d98a5b', roofColor: '#4d5764', trimColor: '#f5efe6' },
      { x: 4, z: -24.6, w: 6.2, d: 4.8, h: 6.4, roofStyle: 'shop', wallColor: '#6882a1', roofColor: '#3f4957', trimColor: '#eef2f5', hasAwning: true, awningColor: '#b84737' },
      { x: 12, z: -24.5, w: 6.2, d: 4.8, h: 5.6, roofStyle: 'gable', wallColor: '#d9b26f', roofColor: '#564d4a', trimColor: '#f6efe4' },
      { x: -24, z: -7, w: 4.8, d: 6.4, h: 5.4, roofStyle: 'gable', wallColor: '#c97b63', roofColor: '#4e5966', trimColor: '#f5efe6', rotY: Math.PI / 2 },
      { x: -24, z: 7, w: 4.8, d: 6.0, h: 4.9, roofStyle: 'hip', wallColor: '#e0d6c2', roofColor: '#57504e', trimColor: '#5c4a3d', rotY: Math.PI / 2 },
    ],
    trees: [
      { x: -4.6, z: -2.6, scale: 1.0 },
      { x: 4.6, z: -2.6, scale: 1.05 },
      { x: -4.6, z: 2.6, scale: 0.92 },
      { x: 4.6, z: 2.6, scale: 0.96 },
      { x: 23.5, z: -12, scale: 1.2 },
      { x: 23.5, z: 0, scale: 1.1 },
      { x: 23.5, z: 12, scale: 1.15 },
      { x: -23.5, z: 16, scale: 1.05 },
    ],
    lamps: [
      { x: -6.8, z: 4.8 },
      { x: 6.8, z: 4.8 },
      { x: -6.8, z: -4.8 },
      { x: 6.8, z: -4.8 },
      { x: -13.6, z: 13.6 },
      { x: 13.6, z: 13.6 },
      { x: -13.6, z: -13.6 },
      { x: 13.6, z: -13.6 },
    ],
    cars: [
      { x: -18.0, z: -6.5, rotY: 0, color: '#3b6ea5' },
      { x: 18.0, z: 6.5, rotY: Math.PI, color: '#a8473b' },
      { x: -7.5, z: -18.0, rotY: Math.PI / 2, color: '#3b6d5c' },
      { x: 7.5, z: 18.0, rotY: -Math.PI / 2, color: '#c48332' },
    ],
    cones: [
      { x: -9.5, z: -3.2 },
      { x: 9.5, z: 3.2 },
      { x: 0, z: 7.5 },
      { x: 0, z: -7.5 },
      { x: -16.5, z: 8.5 },
      { x: 16.5, z: -8.5 },
    ],
    heavyDrifts: [
      { x: -16.5, z: -16.5, radius: 5.2, extraDepth: 0.85 },
      { x: 16.5, z: -16.5, radius: 5.2, extraDepth: 0.85 },
      { x: -16.5, z: 16.5, radius: 4.8, extraDepth: 0.72 },
      { x: 16.5, z: 16.5, radius: 4.8, extraDepth: 0.72 },
      { x: 0, z: 7.5, radius: 4.2, extraDepth: 0.75 },
      { x: 0, z: -7.5, radius: 4.2, extraDepth: 0.75 },
    ],
    iceZones: [
      { x: -9.5, z: 0, rx: 2.0, rz: 4.0 },
      { x: 9.5, z: 0, rx: 2.0, rz: 4.0 },
      { x: 0, z: -16.5, rx: 4.2, rz: 2.0 },
    ],
    props: [
      { kind: 'fountain', x: 0, z: 0, rotY: 0 },
      { kind: 'gazebo', x: -12.8, z: 0, rotY: 0 },
      { kind: 'snowman', x: 2.8, z: 3.2, rotY: -0.3 },
      { kind: 'bench', x: -2.8, z: 3.4, rotY: Math.PI / 6 },
    ],
  };
}

const BASE_LEVELS: LevelDef[] = [makeLevel1(), makeLevel2(), makeLevel3(), makeLevel4(), makeLevel5()];

export function getLevelForRound(round: number): LevelDef {
  const idx = (round - 1) % BASE_LEVELS.length;
  const loop = Math.floor((round - 1) / BASE_LEVELS.length);
  const base = BASE_LEVELS[idx];
  if (loop === 0) return base;

  return {
    ...base,
    name: `${base.name} II`.replace('II', loop === 1 ? 'II' : loop === 2 ? 'III' : `×${loop + 1}`),
    timeLimit: Math.max(58, base.timeLimit - loop * 5),
    targetPct: Math.min(93, base.targetPct + loop * 1.5),
    heavyDrifts: base.heavyDrifts.map((d) => ({
      ...d,
      extraDepth: Math.min(0.95, d.extraDepth + loop * 0.12),
    })),
  };
}

export function pointInRect(x: number, z: number, rect: RectZone, pad = 0): boolean {
  return Math.abs(x - rect.x) <= rect.w * 0.5 + pad && Math.abs(z - rect.z) <= rect.d * 0.5 + pad;
}

export function isPointOnRoad(x: number, z: number, level: LevelDef, pad = 0): boolean {
  for (let i = 0; i < level.roads.length; i++) {
    if (pointInRect(x, z, level.roads[i], pad)) return true;
  }
  return false;
}

export function isPointOnIce(x: number, z: number, level: LevelDef): boolean {
  for (let i = 0; i < level.iceZones.length; i++) {
    const ice = level.iceZones[i];
    const dx = (x - ice.x) / ice.rx;
    const dz = (z - ice.z) / ice.rz;
    if (dx * dx + dz * dz <= 1) return true;
  }
  return false;
}
