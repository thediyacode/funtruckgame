import * as THREE from 'three';
import { BuildingDef, PropDef, UpgradeLevels } from './types';

export interface TruckRefs {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bladePivot: THREE.Group;
  bladeMesh: THREE.Mesh;
  heatedTrimMesh: THREE.Mesh;
  hydraulicArm: THREE.Group;
  frontWheels: THREE.Group[];
  rearWheels: THREE.Group[];
  wheelChainRings: THREE.Mesh[];
  beaconPivot: THREE.Group;
  beaconLight: THREE.Mesh;
  blowerGroup: THREE.Group;
  blowerChute: THREE.Group;
  headlightGlows: THREE.Mesh[];
  exhaustTip: THREE.Object3D;
}

const _sharedSnowMat = new THREE.MeshStandardMaterial({
  color: 0xf4f8fd,
  roughness: 0.88,
  metalness: 0.02,
});

const _sharedDarkMetal = new THREE.MeshStandardMaterial({
  color: 0x2a313a,
  roughness: 0.52,
  metalness: 0.65,
});

const _sharedRubber = new THREE.MeshStandardMaterial({
  color: 0x22252b,
  roughness: 0.92,
  metalness: 0.04,
});

const _sharedGlass = new THREE.MeshPhysicalMaterial({
  color: 0x8fb8d8,
  roughness: 0.08,
  metalness: 0.15,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05,
});

/**
 * Builds the hero composite Alpine Snowplow Truck (12+ parts across silhouette scales)
 * pivoted cleanly at bottom-center (y = 0). Forward direction is +Z.
 */
export function createSnowplowTruck(shadowTex: THREE.CanvasTexture): TruckRefs {
  const root = new THREE.Group();

  // Contact shadow disc
  const shadowGeo = new THREE.PlaneGeometry(3.3, 4.4);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.03, 0.25);
  root.add(shadowMesh);

  // Body group tilts with acceleration/braking/drifting suspension roll
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const cabPaint = new THREE.MeshStandardMaterial({
    color: 0xe2572e,
    roughness: 0.32,
    metalness: 0.18,
  });
  const creamPaint = new THREE.MeshStandardMaterial({
    color: 0xf6efe4,
    roughness: 0.4,
    metalness: 0.08,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb7c2ce,
    roughness: 0.28,
    metalness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe4a72e,
    roughness: 0.35,
    metalness: 0.65,
  });

  // 1. Heavy steel chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 3.0), _sharedDarkMetal);
  chassis.position.set(0, 0.56, -0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // 2. Vintage rounded lower cab + hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.62, 1.05), cabPaint);
  hood.position.set(0, 0.96, 0.86);
  hood.castShadow = true;
  hood.receiveShadow = true;
  bodyGroup.add(hood);

  // Cream front racing stripe on hood
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.63, 1.07), creamPaint);
  hoodStripe.position.set(0, 0.965, 0.86);
  bodyGroup.add(hoodStripe);

  // Radiator grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.08), _sharedDarkMetal);
  grille.position.set(0, 0.94, 1.38);
  bodyGroup.add(grille);

  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.04), steelMat);
    slat.position.set(i * 0.16, 0.94, 1.42);
    bodyGroup.add(slat);
  }

  // 3. Upper passenger cab
  const cabLower = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.66, 1.25), cabPaint);
  cabLower.position.set(0, 1.02, -0.1);
  cabLower.castShadow = true;
  cabLower.receiveShadow = true;
  bodyGroup.add(cabLower);

  const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.72, 1.15), cabPaint);
  cabUpper.position.set(0, 1.66, -0.12);
  cabUpper.castShadow = true;
  bodyGroup.add(cabUpper);

  // Cozy cream roof cap with rounded bevel feel
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.18, 1.24), creamPaint);
  roof.position.set(0, 2.06, -0.12);
  roof.castShadow = true;
  bodyGroup.add(roof);

  // Windshield & side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 0.08), _sharedGlass);
  windshield.position.set(0, 1.68, 0.45);
  windshield.rotation.x = -0.08;
  bodyGroup.add(windshield);

  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.4, 0.08), _sharedGlass);
  rearWindow.position.set(0, 1.68, -0.68);
  bodyGroup.add(rearWindow);

  for (const side of [-1, 1]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.74), _sharedGlass);
    sideWin.position.set(side * 0.79, 1.68, -0.1);
    bodyGroup.add(sideWin);

    // Side mirrors
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), _sharedDarkMetal);
    mirrorArm.position.set(side * 0.9, 1.56, 0.28);
    bodyGroup.add(mirrorArm);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), steelMat);
    mirrorHead.position.set(side * 0.99, 1.56, 0.28);
    bodyGroup.add(mirrorHead);
  }

  // 4. Rear flatbed & salt/sand hopper
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.26, 1.05), _sharedDarkMetal);
  bed.position.set(0, 0.82, -1.16);
  bed.castShadow = true;
  bodyGroup.add(bed);

  const hopperMat = new THREE.MeshStandardMaterial({ color: 0xe3a83b, roughness: 0.42, metalness: 0.3 });
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.36, 0.65, 4), hopperMat);
  hopper.rotation.y = Math.PI / 4;
  hopper.scale.set(1.25, 1, 1.05);
  hopper.position.set(0, 1.24, -1.16);
  hopper.castShadow = true;
  bodyGroup.add(hopper);

  // Small pile of salt inside hopper
  const saltMound = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6), _sharedSnowMat);
  saltMound.scale.set(1.2, 0.45, 1.0);
  saltMound.position.set(0, 1.56, -1.16);
  bodyGroup.add(saltMound);

  // Tail lights
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: 0xd9261c,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  for (const side of [-1, 1]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), tailMat);
    tl.position.set(side * 0.56, 0.82, -1.69);
    bodyGroup.add(tl);
  }

  // Exhaust stack behind cab
  const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.2, 8), steelMat);
  exhaustStack.position.set(0.84, 1.48, -0.68);
  exhaustStack.castShadow = true;
  bodyGroup.add(exhaustStack);
  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(0.84, 2.12, -0.68);
  bodyGroup.add(exhaustTip);

  // 5. Headlights
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffcf70,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const headlightGlows: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), steelMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(side * 0.54, 0.96, 1.38);
    bodyGroup.add(bezel);

    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), headlightMat);
    lamp.position.set(side * 0.54, 0.96, 1.45);
    bodyGroup.add(lamp);
    headlightGlows.push(lamp);
  }

  // 6. Roof rotating amber beacon light
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 12), _sharedDarkMetal);
  beaconBase.position.set(0, 2.18, -0.05);
  bodyGroup.add(beaconBase);

  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 2.31, -0.05);
  bodyGroup.add(beaconPivot);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffb32c,
    emissive: 0xff9b00,
    emissiveIntensity: 1.8,
    roughness: 0.18,
  });
  const beaconLight = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 12), beaconMat);
  beaconPivot.add(beaconLight);

  // Subtle bar wing for visual flair
  const beaconWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.06), creamPaint);
  beaconWing.position.set(0, 0.02, 0);
  beaconPivot.add(beaconWing);

  // 7. Rotary snow-blower upgrade attachment (hidden at Lv 1, revealed at Lv 2+)
  const blowerGroup = new THREE.Group();
  blowerGroup.position.set(0, 2.16, -0.58);
  blowerGroup.visible = false;
  bodyGroup.add(blowerGroup);

  const blowerHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 0.34, 10),
    new THREE.MeshStandardMaterial({ color: 0x2c7d5c, roughness: 0.38, metalness: 0.28 })
  );
  blowerGroup.add(blowerHousing);

  const blowerChute = new THREE.Group();
  blowerChute.position.set(0, 0.15, 0);
  blowerGroup.add(blowerChute);
  const chutePipe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), steelMat);
  chutePipe.position.set(0, 0.18, 0.06);
  chutePipe.rotation.x = 0.28;
  blowerChute.add(chutePipe);
  const chuteCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.26), goldMat);
  chuteCap.position.set(0, 0.36, 0.14);
  chuteCap.rotation.x = 0.6;
  blowerChute.add(chuteCap);

  // 8. Front Hydraulic Lift Arms & Curved Plow Blade
  const hydraulicArm = new THREE.Group();
  hydraulicArm.position.set(0, 0.56, 1.38);
  bodyGroup.add(hydraulicArm);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.72), _sharedDarkMetal);
    arm.position.set(side * 0.42, -0.05, 0.34);
    arm.rotation.x = 0.12;
    hydraulicArm.add(arm);
  }
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), steelMat);
  piston.position.set(0, 0.24, 0.26);
  piston.rotation.x = Math.PI / 3;
  hydraulicArm.add(piston);

  const bladePivot = new THREE.Group();
  bladePivot.position.set(0, -0.1, 0.68);
  hydraulicArm.add(bladePivot);

  // Curved plow blade via ExtrudeGeometry along width (unit X = 1.0, scaled by upgrade!)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.26);
  bladeShape.quadraticCurveTo(-0.36, 0.05, -0.14, 0.56);
  bladeShape.lineTo(0.02, 0.56);
  bladeShape.quadraticCurveTo(-0.18, 0.05, 0.14, -0.26);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 1.0,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  bladeGeo.center();
  // Rotate so extrusion length runs along X axis, curve faces +Z
  bladeGeo.rotateY(Math.PI / 2);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe8a832,
    roughness: 0.34,
    metalness: 0.48,
  });
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.position.set(0, 0.08, 0.06);
  bladeMesh.castShadow = true;
  bladeMesh.receiveShadow = true;
  bladePivot.add(bladeMesh);

  // Bottom scraper edge (turns warm glowing copper with Heated Edge upgrade!)
  const heatedTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd0dce8,
    roughness: 0.24,
    metalness: 0.88,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const heatedTrimMesh = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.18), heatedTrimMat);
  heatedTrimMesh.position.set(0, -0.28, 0.16);
  bladePivot.add(heatedTrimMesh);

  // 9. Four chunky rugged wheels with steel rims & optional golden chains
  const frontWheels: THREE.Group[] = [];
  const rearWheels: THREE.Group[] = [];
  const wheelChainRings: THREE.Mesh[] = [];

  const wheelPositions: Array<[number, number, boolean]> = [
    [-0.86, 0.84, true],
    [0.86, 0.84, true],
    [-0.88, -0.96, false],
    [0.88, -0.96, false],
  ];

  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.39, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const chainGeo = new THREE.TorusGeometry(0.41, 0.045, 6, 14);
  chainGeo.rotateY(Math.PI / 2);

  for (const [wx, wz, isFront] of wheelPositions) {
    const steerGroup = new THREE.Group();
    steerGroup.position.set(wx, 0.42, wz);
    root.add(steerGroup);

    const tire = new THREE.Mesh(tireGeo, _sharedRubber);
    tire.castShadow = true;
    tire.receiveShadow = true;
    steerGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, creamPaint);
    steerGroup.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 8).rotateZ(Math.PI / 2), goldMat);
    steerGroup.add(hub);

    const chain = new THREE.Mesh(chainGeo, goldMat);
    chain.visible = false;
    steerGroup.add(chain);
    wheelChainRings.push(chain);

    if (isFront) frontWheels.push(steerGroup);
    else rearWheels.push(steerGroup);
  }

  return {
    root,
    bodyGroup,
    bladePivot,
    bladeMesh,
    heatedTrimMesh,
    hydraulicArm,
    frontWheels,
    rearWheels,
    wheelChainRings,
    beaconPivot,
    beaconLight,
    blowerGroup,
    blowerChute,
    headlightGlows,
    exhaustTip,
  };
}

/**
 * Visually updates the 3D snowplow truck to reflect unlocked upgrades!
 */
export function applyTruckUpgrades(truck: TruckRefs, upgrades: UpgradeLevels): void {
  // Blade width: Lv1 = 2.05m, Lv2 = 2.55m, Lv3 = 3.05m, Lv4 = 3.55m
  const bladeWidth = 2.05 + (upgrades.bladeWidth - 1) * 0.5;
  truck.bladeMesh.scale.set(bladeWidth, 1, 1);
  truck.heatedTrimMesh.scale.set(bladeWidth, 1, 1);

  // Heated Edge copper glow
  const heatMat = truck.heatedTrimMesh.material as THREE.MeshStandardMaterial;
  if (upgrades.heatedBlade >= 2) {
    const levelT = (upgrades.heatedBlade - 1) / 3;
    heatMat.color.setHex(0xe87b45);
    heatMat.emissive.setHex(0xff5a1f);
    heatMat.emissiveIntensity = 0.45 + levelT * 1.15;
  } else {
    heatMat.color.setHex(0xd0dce8);
    heatMat.emissive.setHex(0x000000);
    heatMat.emissiveIntensity = 0;
  }

  // Chained tires appear at Lv 2+
  const showChains = upgrades.driftTires >= 2;
  for (const ring of truck.wheelChainRings) {
    ring.visible = showChains;
  }

  // Rotary snow blower appears at Lv 2+
  truck.blowerGroup.visible = upgrades.snowBlower >= 2;
  const blowerScale = 0.85 + (upgrades.snowBlower - 1) * 0.14;
  truck.blowerGroup.scale.setScalar(blowerScale);
}

/**
 * Builds a charming Alpine townhouse or bakery shop with snow-capped pitched roof,
 * glowing amber windows, recessed timber door, optional striped awning, and brick chimney.
 */
export function createTownBuilding(def: BuildingDef): {
  group: THREE.Group;
  chimneyTip: THREE.Vector3;
} {
  const group = new THREE.Group();
  group.position.set(def.x, 0.12, def.z);
  if (def.rotY) group.rotation.y = def.rotY;

  const wallMat = new THREE.MeshStandardMaterial({
    color: def.wallColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: def.roofColor,
    roughness: 0.65,
    metalness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: def.trimColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffa838,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const woodDoorMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c28,
    roughness: 0.8,
  });

  // Stone foundation plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.18, 0.45, def.d + 0.18), new THREE.MeshStandardMaterial({
    color: 0x6f737a,
    roughness: 0.92,
  }));
  base.position.y = 0.225;
  base.receiveShadow = true;
  group.add(base);

  // Main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), wallMat);
  body.position.y = 0.45 + def.h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Roof by style
  const roofBaseY = 0.45 + def.h;
  if (def.roofStyle === 'gable') {
    const roofH = Math.min(2.2, def.d * 0.44);
    const shape = new THREE.Shape();
    shape.moveTo(-def.d * 0.56, 0);
    shape.lineTo(def.d * 0.56, 0);
    shape.lineTo(0, roofH);
    shape.closePath();

    const rGeo = new THREE.ExtrudeGeometry(shape, { depth: def.w + 0.5, bevelEnabled: false });
    rGeo.center();
    rGeo.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(rGeo, roofMat);
    roof.position.y = roofBaseY + roofH * 0.5 - 0.05;
    roof.castShadow = true;
    group.add(roof);

    // Thick cozy snow cap on roof slopes
    const snowGeo = new THREE.ExtrudeGeometry(shape, { depth: def.w + 0.56, bevelEnabled: false });
    snowGeo.center();
    snowGeo.rotateY(Math.PI / 2);
    const snowCap = new THREE.Mesh(snowGeo, _sharedSnowMat);
    snowCap.scale.set(1.01, 0.42, 0.96);
    snowCap.position.y = roofBaseY + roofH * 0.8 + 0.08;
    snowCap.receiveShadow = true;
    group.add(snowCap);
  } else if (def.roofStyle === 'hip') {
    const roofH = 1.9;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.max(def.w, def.d) * 0.78, roofH, 4), roofMat);
    cone.rotation.y = Math.PI / 4;
    cone.scale.set(def.w / Math.max(def.w, def.d), 1, def.d / Math.max(def.w, def.d));
    cone.position.y = roofBaseY + roofH * 0.5;
    cone.castShadow = true;
    group.add(cone);

    const snowCone = new THREE.Mesh(new THREE.ConeGeometry(Math.max(def.w, def.d) * 0.74, roofH * 0.58, 4), _sharedSnowMat);
    snowCone.rotation.y = Math.PI / 4;
    snowCone.scale.set(def.w / Math.max(def.w, def.d), 1, def.d / Math.max(def.w, def.d));
    snowCone.position.y = roofBaseY + roofH * 0.72;
    group.add(snowCone);
  } else {
    // Cozy flat-parapet shopfront with snow slab
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.42, 0.36, def.d + 0.42), trimMat);
    cornice.position.y = roofBaseY + 0.16;
    cornice.castShadow = true;
    group.add(cornice);

    const snowTop = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.25, 0.34, def.d + 0.25), _sharedSnowMat);
    snowTop.position.y = roofBaseY + 0.48;
    group.add(snowTop);
  }

  // Chimney
  const chimX = def.w * 0.26;
  const chimZ = -def.d * 0.18;
  const chimH = def.roofStyle === 'shop' ? 1.45 : 2.3;
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, chimH, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x8f4e3e, roughness: 0.9 })
  );
  chimney.position.set(chimX, roofBaseY + chimH * 0.5 - 0.1, chimZ);
  chimney.castShadow = true;
  group.add(chimney);

  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), _sharedSnowMat);
  chimCap.position.set(chimX, roofBaseY + chimH - 0.05, chimZ);
  group.add(chimCap);

  // Warm glowing windows on front & back faces
  const cols = Math.max(2, Math.floor(def.w / 2.2));
  const rows = def.h > 4.6 ? 2 : 1;
  for (const faceZ of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Leave center bottom slot on front for door
        if (faceZ === 1 && r === 0 && c === Math.floor(cols / 2) && cols >= 2) continue;
        const wx = ((c + 0.5) / cols - 0.5) * (def.w * 0.78);
        const wy = 1.65 + r * 1.9;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.08, 0.12), trimMat);
        frame.position.set(wx, wy, faceZ * (def.d * 0.5 + 0.03));
        group.add(frame);

        const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.86), winGlowMat);
        glass.position.set(wx, wy, faceZ * (def.d * 0.5 + 0.1));
        if (faceZ === -1) glass.rotation.y = Math.PI;
        group.add(glass);

        // Snow sill
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.12, 0.24), _sharedSnowMat);
        sill.position.set(wx, wy - 0.55, faceZ * (def.d * 0.5 + 0.08));
        group.add(sill);
      }
    }
  }

  // Front wooden door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.5, 0.12), woodDoorMat);
  door.position.set(0, 1.2, def.d * 0.5 + 0.04);
  group.add(door);

  // Optional cozy striped shop awning
  if (def.hasAwning) {
    const aw = new THREE.Mesh(
      new THREE.BoxGeometry(def.w * 0.72, 0.14, 0.95),
      new THREE.MeshStandardMaterial({ color: def.awningColor ?? '#b84737', roughness: 0.72 })
    );
    aw.position.set(0, 2.38, def.d * 0.5 + 0.42);
    aw.rotation.x = 0.28;
    aw.castShadow = true;
    group.add(aw);

    const awSnow = new THREE.Mesh(new THREE.BoxGeometry(def.w * 0.7, 0.12, 0.85), _sharedSnowMat);
    awSnow.position.set(0, 2.48, def.d * 0.5 + 0.42);
    awSnow.rotation.x = 0.28;
    group.add(awSnow);
  }

  const tipLocal = new THREE.Vector3(chimX, roofBaseY + chimH + 0.2, chimZ);
  if (def.rotY) tipLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), def.rotY);
  const chimneyTip = tipLocal.add(new THREE.Vector3(def.x, 0.12, def.z));

  return { group, chimneyTip };
}

/**
 * Multi-tier snow-dusted alpine pine tree (bottom-center pivot).
 */
export function createPineTree(scale = 1, tintOffset = 0): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.15, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c3f2e, roughness: 0.92 })
  );
  trunk.position.y = 0.575;
  trunk.castShadow = true;
  g.add(trunk);

  const green = new THREE.Color('#2c5848').offsetHSL(tintOffset * 0.03, tintOffset * 0.06, tintOffset * 0.04);
  const boughMat = new THREE.MeshStandardMaterial({ color: green, roughness: 0.85 });

  const tiers = [
    { y: 1.55, r: 1.38, h: 1.75 },
    { y: 2.55, r: 1.05, h: 1.55 },
    { y: 3.45, r: 0.72, h: 1.25 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), boughMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.82, t.h * 0.44, 7), _sharedSnowMat);
    snowCap.position.y = t.y + t.h * 0.3;
    g.add(snowCap);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Cozy cast-iron streetlamp with warm glowing lantern glass.
 */
export function createStreetlamp(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.45, metalness: 0.7 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 8), postMat);
  base.position.y = 0.225;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 3.1, 8), postMat);
  pole.position.y = 1.85;
  pole.castShadow = true;
  g.add(pole);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: 0xffb84d,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), lanternMat);
  lantern.position.y = 3.55;
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 4), postMat);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 3.88;
  g.add(cap);

  const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 4), _sharedSnowMat);
  capSnow.rotation.y = Math.PI / 4;
  capSnow.position.y = 3.98;
  g.add(capSnow);

  return g;
}

/**
 * Parked vintage compact car dusted with a cozy roof snow blanket.
 */
export function createParkedCar(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38, metalness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 3.0), paint);
  body.position.y = 0.56;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.54, 1.55), paint);
  cabin.position.set(0, 1.12, -0.1);
  cabin.castShadow = true;
  g.add(cabin);

  // Cozy snow pillow on roof
  const snowRoof = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 1.48), _sharedSnowMat);
  snowRoof.position.set(0, 1.45, -0.1);
  g.add(snowRoof);
  const snowHood = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.8), _sharedSnowMat);
  snowHood.position.set(0, 0.91, 1.0);
  g.add(snowHood);

  const win = new THREE.Mesh(new THREE.BoxGeometry(1.39, 0.34, 1.2), _sharedGlass);
  win.position.set(0, 1.14, -0.1);
  g.add(win);

  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.24, 12).rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.78, 0.92],
    [0.78, 0.92],
    [-0.78, -0.92],
    [0.78, -0.92],
  ]) {
    const w = new THREE.Mesh(wheelGeo, _sharedRubber);
    w.position.set(wx, 0.3, wz);
    g.add(w);
  }

  return g;
}

/**
 * Playable orange traffic cone (bounces & flies when bumped!).
 */
export function createTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.56), _sharedDarkMetal);
  base.position.y = 0.04;
  base.castShadow = true;
  g.add(base);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0xf06529, roughness: 0.48 })
  );
  cone.position.y = 0.42;
  cone.castShadow = true;
  g.add(cone);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.15, 10),
    new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.4 })
  );
  stripe.position.y = 0.48;
  g.add(stripe);

  return g;
}

/**
 * Cozy park props (gazebo, frozen fountain, snowman, bench, mailbox).
 */
export function createProp(def: PropDef): THREE.Group {
  const g = new THREE.Group();
  g.position.set(def.x, 0.12, def.z);
  if (def.rotY) g.rotation.y = def.rotY;

  if (def.kind === 'gazebo') {
    const wood = new THREE.MeshStandardMaterial({ color: 0xf2eae0, roughness: 0.7 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: 0x455869, roughness: 0.62 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0x8a8784, roughness: 0.88 }));
    base.position.y = 0.21;
    base.receiveShadow = true;
    g.add(base);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.3, 8), wood);
      col.position.set(Math.cos(ang) * 2.1, 1.55, Math.sin(ang) * 2.1);
      col.castShadow = true;
      g.add(col);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.65, 8), darkRoof);
    roof.position.y = 3.5;
    roof.castShadow = true;
    g.add(roof);
    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(2.85, 0.9, 8), _sharedSnowMat);
    roofSnow.position.y = 3.92;
    g.add(roofSnow);

    // Warm string-light core inside gazebo
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xffaa33, emissiveIntensity: 2.0 })
    );
    glow.position.y = 2.4;
    g.add(glow);
  } else if (def.kind === 'fountain') {
    const stone = new THREE.MeshStandardMaterial({ color: 0x889099, roughness: 0.82 });
    const ice = new THREE.MeshStandardMaterial({ color: 0xaedbf5, roughness: 0.16, metalness: 0.25 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.58, 12), stone);
    basin.position.y = 0.29;
    basin.castShadow = true;
    basin.receiveShadow = true;
    g.add(basin);

    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.18, 12), ice);
    water.position.y = 0.54;
    g.add(water);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.45, 10), stone);
    pillar.position.y = 1.1;
    pillar.castShadow = true;
    g.add(pillar);

    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 0.35, 10), stone);
    topBowl.position.y = 1.75;
    topBowl.castShadow = true;
    g.add(topBowl);

    const snowCap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 6), _sharedSnowMat);
    snowCap.scale.set(1.1, 0.38, 1.1);
    snowCap.position.y = 2.0;
    g.add(snowCap);
  } else if (def.kind === 'snowman') {
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), _sharedSnowMat);
    b1.position.y = 0.42;
    b1.castShadow = true;
    g.add(b1);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), _sharedSnowMat);
    b2.position.y = 1.05;
    b2.castShadow = true;
    g.add(b2);
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 10), _sharedSnowMat);
    b3.position.y = 1.54;
    b3.castShadow = true;
    g.add(b3);
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.06, 6, 12).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.8 })
    );
    scarf.position.y = 1.32;
    g.add(scarf);
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.24, 6).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf27d24, roughness: 0.6 })
    );
    nose.position.set(0, 1.54, 0.3);
    g.add(nose);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 8), _sharedDarkMetal);
    hat.position.y = 1.84;
    g.add(hat);
  } else if (def.kind === 'bench') {
    const wood = new THREE.MeshStandardMaterial({ color: 0x7c5032, roughness: 0.82 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.54), wood);
    seat.position.y = 0.46;
    seat.castShadow = true;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.46, 0.1), wood);
    back.position.set(0, 0.78, -0.22);
    g.add(back);
    for (const sx of [-0.6, 0.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.44), _sharedDarkMetal);
      leg.position.set(sx, 0.23, 0);
      g.add(leg);
    }
    const snowSeat = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.44), _sharedSnowMat);
    snowSeat.position.y = 0.54;
    g.add(snowSeat);
  } else if (def.kind === 'mailbox') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.15, 8), _sharedDarkMetal);
    post.position.y = 0.575;
    g.add(post);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, 0.58),
      new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.4, metalness: 0.35 })
    );
    box.position.y = 1.2;
    box.castShadow = true;
    g.add(box);
  }

  return g;
}
