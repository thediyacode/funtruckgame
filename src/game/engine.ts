import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { getLevelForRound, isPointOnIce, isPointOnRoad } from './levels';
import {
  applyTruckUpgrades,
  createParkedCar,
  createPineTree,
  createProp,
  createSnowplowTruck,
  createStreetlamp,
  createTownBuilding,
  createTrafficCone,
  TruckRefs,
} from './models';
import {
  createContactShadowTexture,
  createGroundTexture,
  createSnowRoughnessTexture,
  createSoftPuffTexture,
} from './textures';
import {
  FloatingCallout,
  GamePhase,
  HudSnapshot,
  InputState,
  LevelDef,
  RoundSummary,
  UpgradeLevels,
} from './types';

// Reusable scratch objects (zero GC inside animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _cWhite = new THREE.Color(0xf6f9fd);
const _cIce = new THREE.Color(0xcde2f5);
const _cDeep = new THREE.Color(0xe6f0fb);
const _cBerm = new THREE.Color(0xdbe8f5);
const _cTemp = new THREE.Color();

interface ColliderAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface DynamicCone {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  vrx: number;
  vrz: number;
  hit: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'snow' | 'smoke' | 'spark';
}

const GRID_RES = 68;
const MAX_PARTICLES = 280;
const FALLING_SNOW_COUNT = 320;
const TRUCK_RADIUS = 1.05;

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onCallout: (callout: FloatingCallout) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound: SoundEngine;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envTex: THREE.Texture;

  private puffTex: THREE.CanvasTexture;
  private shadowTex: THREE.CanvasTexture;
  private snowRoughTex: THREE.CanvasTexture;

  private levelGroup: THREE.Group;
  private ambientGroup: THREE.Group;
  private truck: TruckRefs;
  private colliders: ColliderAABB[] = [];
  private cones: DynamicCone[] = [];
  private chimneyTips: THREE.Vector3[] = [];
  private beaconMeshes: THREE.Mesh[] = [];

  // Displaceable snow mesh state
  private snowMesh: THREE.Mesh | null = null;
  private snowGeo: THREE.BufferGeometry | null = null;
  private snowMat: THREE.MeshStandardMaterial | null = null;
  private groundMesh: THREE.Mesh | null = null;
  private groundTex: THREE.CanvasTexture | null = null;
  private snowDepth: Float32Array = new Float32Array((GRID_RES + 1) * (GRID_RES + 1));
  private snowInit: Float32Array = new Float32Array((GRID_RES + 1) * (GRID_RES + 1));
  private snowBerm: Float32Array = new Float32Array((GRID_RES + 1) * (GRID_RES + 1));
  private snowIsRoad: Uint8Array = new Uint8Array((GRID_RES + 1) * (GRID_RES + 1));
  private totalInitialSnow = 1;
  private remainingSnow = 1;
  private snowDirty = false;
  private normalUpdateTimer = 0;

  // Particle pools
  private particles: Particle[] = [];
  private sprayGeo: THREE.BufferGeometry;
  private sprayPosAttr: THREE.BufferAttribute;
  private sprayColAttr: THREE.BufferAttribute;
  private sprayPoints: THREE.Points;
  private fallingGeo: THREE.BufferGeometry;
  private fallingPosAttr: THREE.BufferAttribute;
  private fallingPoints: THREE.Points;

  // Game & truck state
  private phase: GamePhase = 'title';
  private round = 1;
  private level: LevelDef = getLevelForRound(1);
  private upgrades: UpgradeLevels;
  private score = 0;
  private highScore = 0;
  private coins = 0;
  private roundScoreStart = 0;
  private timeLeft = 72;
  private combo = 1;
  private comboCharge = 0;
  private comboTimer = 0; // 0..1
  private maxComboThisRound = 1;
  private driftCountThisRound = 0;
  private wasDrifting = false;
  private cleanStreak = 0;
  private bumpsThisRound = 0;
  private roundSummary: RoundSummary | null = null;
  private calloutId = 1;
  private lastCalloutTime = 0;

  // Truck kinematics
  private tx = 0;
  private tz = 12;
  private tvx = 0;
  private tvz = 0;
  private trot = Math.PI / 2;
  private tsteer = 0;
  private wheelSpin = 0;
  private bladeAngle = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;
  private isDrifting = false;
  private plowSnowRate = 0;
  private hitstopTimer = 0;
  private shakeStrength = 0;
  private bumpCooldown = 0;

  // Camera
  private camPos = new THREE.Vector3(24, 24, 24);
  private camLook = new THREE.Vector3(0, 0, 0);
  private titleAngle = 0.65;
  private elapsed = 0;
  private smokeTimer = 0;
  private hudEmitTimer = 0;
  private beaconTimer = 0;

  // Input
  private input: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    drift: false,
  };

  // Loop management
  private frameId = 0;
  private lastTime = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSave: { coins: number; highScore: number; upgrades: UpgradeLevels; muted: boolean },
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.coins = initialSave.coins;
    this.highScore = initialSave.highScore;
    this.upgrades = { ...initialSave.upgrades };
    this.sound = new SoundEngine(initialSave.muted);

    // Software WebGL probe (matches Three.js skill directive)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    // Scene & twilight-alpenglow horizon fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd5e4f2);
    this.scene.fog = new THREE.FogExp2(0xd5e4f2, 0.0115);

    // Studio environment map for metallic plow blade & glass reflections
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTex = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;

    // Low-FOV isometric perspective camera for diorama depth + crisp parallel reads
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(27, aspect, 0.5, 240);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Shared procedural textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.puffTex = createSoftPuffTexture();
    this.shadowTex = createContactShadowTexture();
    this.snowRoughTex = createSnowRoughnessTexture(maxAniso);

    // 3-point warm/cool outdoor alpine lighting rig
    this.setupLighting();

    // Extended surrounding snowy landscape & alpine peak horizon
    this.ambientGroup = new THREE.Group();
    this.scene.add(this.ambientGroup);
    this.buildHorizonScenery();

    // Level geometry group
    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    // Hero Snowplow Truck
    this.truck = createSnowplowTruck(this.shadowTex);
    applyTruckUpgrades(this.truck, this.upgrades);
    this.scene.add(this.truck.root);

    // Remaining-snow amber diamond beacons (hidden until <24% snow remains)
    const beaconGeo = new THREE.OctahedronGeometry(0.45, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffc64b,
      emissive: 0xff9e1c,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(beaconGeo, beaconMat);
      m.visible = false;
      this.scene.add(m);
      this.beaconMeshes.push(m);
    }

    // Particle pool (snow spray, exhaust smoke, drift sparks)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0.5,
        kind: 'snow',
      });
    }
    this.sprayGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(MAX_PARTICLES * 3);
    const sCol = new Float32Array(MAX_PARTICLES * 3);
    this.sprayPosAttr = new THREE.BufferAttribute(sPos, 3);
    this.sprayColAttr = new THREE.BufferAttribute(sCol, 3);
    this.sprayGeo.setAttribute('position', this.sprayPosAttr);
    this.sprayGeo.setAttribute('color', this.sprayColAttr);
    const sprayMat = new THREE.PointsMaterial({
      size: 0.72,
      map: this.puffTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
      sizeAttenuation: true,
    });
    this.sprayPoints = new THREE.Points(this.sprayGeo, sprayMat);
    this.sprayPoints.frustumCulled = false;
    this.scene.add(this.sprayPoints);

    // Ambient falling snow
    this.fallingGeo = new THREE.BufferGeometry();
    const fPos = new Float32Array(FALLING_SNOW_COUNT * 3);
    for (let i = 0; i < FALLING_SNOW_COUNT; i++) {
      fPos[i * 3] = (Math.random() - 0.5) * 62;
      fPos[i * 3 + 1] = Math.random() * 24;
      fPos[i * 3 + 2] = (Math.random() - 0.5) * 62;
    }
    this.fallingPosAttr = new THREE.BufferAttribute(fPos, 3);
    this.fallingGeo.setAttribute('position', this.fallingPosAttr);
    const fallingMat = new THREE.PointsMaterial({
      size: 0.36,
      map: this.puffTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.fallingPoints = new THREE.Points(this.fallingGeo, fallingMat);
    this.fallingPoints.frustumCulled = false;
    this.scene.add(this.fallingPoints);

    // Build initial town block for the live Title Screen
    this.loadRound(1, false);

    // Pre-compile shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event bindings
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.clearInputs);

    // Start loop
    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private setupLighting(): void {
    // Cool alpine sky fill vs warm earthy ground bounce
    const hemi = new THREE.HemisphereLight(0xbcd8f8, 0x6b6070, 0.92);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    // Warm golden late-afternoon sun key light
    const sun = new THREE.DirectionalLight(0xffe1b5, 1.95);
    sun.position.set(28, 36, 22);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    const d = 30;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 96;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    // Cool rim backlight for crisp silhouette separation on snowbanks & cab
    const rim = new THREE.DirectionalLight(0x9bc4f0, 0.65);
    rim.position.set(-24, 18, -28);
    this.scene.add(rim);
  }

  private buildHorizonScenery(): void {
    // Expansive rolling snowfield surrounding the town block so no floating edges exist
    const outerGeo = new THREE.PlaneGeometry(220, 220, 40, 40);
    outerGeo.rotateX(-Math.PI / 2);
    const pos = outerGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const mound = dist > 26 ? Math.min(1, (dist - 26) / 18) * (Math.sin(x * 0.09) * 1.4 + Math.cos(z * 0.08) * 1.2 + 0.5) : 0;
      pos.setY(i, -0.14 + mound);
    }
    outerGeo.computeVertexNormals();
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0xe3edf6,
      roughness: 0.9,
      metalness: 0.02,
    });
    const outerField = new THREE.Mesh(outerGeo, outerMat);
    outerField.receiveShadow = true;
    this.ambientGroup.add(outerField);

    // Distant low-poly alpine mountain ring fading into fog
    const peakMat = new THREE.MeshStandardMaterial({ color: 0xc2d4e6, roughness: 0.92, flatShading: true });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.88, flatShading: true });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.14;
      const dist = 62 + (i % 3) * 10;
      const r = 12 + (i % 4) * 4;
      const h = 15 + ((i * 7) % 14);
      const peak = new THREE.Group();
      peak.position.set(Math.cos(ang) * dist, -0.6, Math.sin(ang) * dist);
      const base = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), peakMat);
      base.position.y = h * 0.5;
      peak.add(base);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.46, 6), snowCapMat);
      cap.position.y = h * 0.78;
      peak.add(cap);
      this.ambientGroup.add(peak);
    }

    // Perimeter pine tree grove beyond the town block
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2;
      const dist = 30 + (i % 3) * 4.5;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      const sc = 1.0 + ((i * 13) % 10) * 0.06;
      const pine = createPineTree(sc, ((i % 5) - 2) * 0.5);
      pine.position.set(tx, -0.05, tz);
      this.ambientGroup.add(pine);
    }
  }

  private clearLevelGroup(): void {
    this.levelGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (
          mesh.material &&
          mesh.material !== this.snowMat &&
          mesh.material.name !== 'shared'
        ) {
          // Only dispose textures we created per-level
        }
      }
    });
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
    this.groundTex?.dispose();
    this.groundTex = null;
    this.snowGeo?.dispose();
    this.snowGeo = null;
    this.snowMat?.dispose();
    this.snowMat = null;
    this.snowMesh = null;
    this.groundMesh = null;
    this.colliders = [];
    this.cones = [];
    this.chimneyTips = [];
  }

  public loadRound(round: number, startPlaying: boolean): void {
    this.round = round;
    this.level = getLevelForRound(round);
    this.timeLeft = this.level.timeLimit;
    this.roundScoreStart = this.score;
    this.combo = 1;
    this.comboCharge = 0;
    this.comboTimer = 0;
    this.maxComboThisRound = 1;
    this.driftCountThisRound = 0;
    this.wasDrifting = false;
    this.cleanStreak = 0;
    this.bumpsThisRound = 0;
    this.roundSummary = null;
    this.sound.resetCountdownTick();

    this.clearLevelGroup();

    const half = this.level.worldHalfSize;
    const size = half * 2;

    // 1. Crisp textured road & sidewalk ground base plane at y = 0
    this.groundTex = createGroundTexture(this.level, this.renderer.capabilities.getMaxAnisotropy());
    const groundGeo = new THREE.PlaneGeometry(size, size);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.receiveShadow = true;
    this.levelGroup.add(this.groundMesh);

    // 2. Raised 3D sidewalk curb slabs framing the roads
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xaeb4bc, roughness: 0.88, metalness: 0.02 });
    const curbSnowMat = new THREE.MeshStandardMaterial({ color: 0xf0f5fc, roughness: 0.86, metalness: 0.02 });
    for (const sw of this.level.sidewalks) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(sw.w, 0.14, sw.d), curbMat);
      curb.position.set(sw.x, 0.06, sw.z);
      curb.receiveShadow = true;
      this.levelGroup.add(curb);

      const snowPad = new THREE.Mesh(new THREE.BoxGeometry(sw.w - 0.36, 0.09, sw.d - 0.36), curbSnowMat);
      snowPad.position.set(sw.x, 0.145, sw.z);
      snowPad.receiveShadow = true;
      this.levelGroup.add(snowPad);
    }

    // 3. Real-time displaceable 3D snow blanket over the road grid!
    this.initSnowGrid();

    // 4. Composite Buildings + collision AABBs
    for (const b of this.level.buildings) {
      const built = createTownBuilding(b);
      this.levelGroup.add(built.group);
      this.chimneyTips.push(built.chimneyTip);
      const isRot = b.rotY && Math.abs(Math.sin(b.rotY)) > 0.7;
      const bw = isRot ? b.d : b.w;
      const bd = isRot ? b.w : b.d;
      this.colliders.push({
        minX: b.x - bw * 0.5,
        maxX: b.x + bw * 0.5,
        minZ: b.z - bd * 0.5,
        maxZ: b.z + bd * 0.5,
      });
    }

    // 5. Pine Trees
    this.level.trees.forEach((t, idx) => {
      const pine = createPineTree(t.scale, ((idx % 5) - 2) * 0.45);
      pine.position.set(t.x, 0.12, t.z);
      this.levelGroup.add(pine);
      this.colliders.push({
        minX: t.x - 0.55 * t.scale,
        maxX: t.x + 0.55 * t.scale,
        minZ: t.z - 0.55 * t.scale,
        maxZ: t.z + 0.55 * t.scale,
      });
    });

    // 6. Cast-Iron Streetlamps
    for (const lamp of this.level.lamps) {
      const l = createStreetlamp();
      l.position.set(lamp.x, 0.12, lamp.z);
      this.levelGroup.add(l);
      this.colliders.push({ minX: lamp.x - 0.28, maxX: lamp.x + 0.28, minZ: lamp.z - 0.28, maxZ: lamp.z + 0.28 });
    }

    // 7. Parked Vintage Cars (solid colliders with snow roofs!)
    for (const car of this.level.cars) {
      const cm = createParkedCar(car.color);
      cm.position.set(car.x, 0.0, car.z);
      cm.rotation.y = car.rotY;
      this.levelGroup.add(cm);
      const isHoriz = Math.abs(Math.sin(car.rotY)) > 0.7;
      const cw = isHoriz ? 1.55 : 0.82;
      const cd = isHoriz ? 0.82 : 1.55;
      this.colliders.push({ minX: car.x - cw, maxX: car.x + cw, minZ: car.z - cd, maxZ: car.z + cd });
    }

    // 8. Playable Traffic Cones
    for (const c of this.level.cones) {
      const mesh = createTrafficCone();
      mesh.position.set(c.x, 0.02, c.z);
      this.levelGroup.add(mesh);
      this.cones.push({
        mesh,
        x: c.x,
        y: 0.02,
        z: c.z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        rz: 0,
        vrx: 0,
        vrz: 0,
        hit: false,
      });
    }

    // 9. Park Props (Gazebo, Fountain, Snowmen, Benches, Mailboxes)
    for (const prop of this.level.props) {
      const pMesh = createProp(prop);
      this.levelGroup.add(pMesh);
      if (prop.kind === 'gazebo') {
        this.colliders.push({ minX: prop.x - 2.35, maxX: prop.x + 2.35, minZ: prop.z - 2.35, maxZ: prop.z + 2.35 });
      } else if (prop.kind === 'fountain') {
        this.colliders.push({ minX: prop.x - 2.05, maxX: prop.x + 2.05, minZ: prop.z - 2.05, maxZ: prop.z + 2.05 });
      }
    }

    // Reset truck position & velocity
    this.tx = this.level.spawn.x;
    this.tz = this.level.spawn.z;
    this.trot = this.level.spawn.rotY;
    this.tvx = 0;
    this.tvz = 0;
    this.tsteer = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.bladeAngle = 0;
    this.truck.root.position.set(this.tx, 0, this.tz);
    this.truck.root.rotation.y = this.trot;
    applyTruckUpgrades(this.truck, this.upgrades);

    // Hide beacons at start
    for (const bm of this.beaconMeshes) bm.visible = false;

    // Clear active particles
    for (const p of this.particles) p.active = false;

    if (startPlaying) {
      this.phase = 'playing';
      // Gently carve spawn spot so truck sits on crisp asphalt immediately
      this.carveCircle(this.tx, this.tz, 1.55, 0, 0);
      this.updateSnowGeometry();
      this.camLook.set(this.tx, 0, this.tz);
      this.camPos.set(this.tx + 21, 22, this.tz + 21);
    }

    this.emitHud();
  }

  private initSnowGrid(): void {
    const half = this.level.worldHalfSize;
    const size = half * 2;
    const vertsPerSide = GRID_RES + 1;

    this.snowGeo = new THREE.PlaneGeometry(size, size, GRID_RES, GRID_RES);
    this.snowGeo.rotateX(-Math.PI / 2);

    const count = vertsPerSide * vertsPerSide;
    const colors = new Float32Array(count * 3);
    const pos = this.snowGeo.attributes.position as THREE.BufferAttribute;

    this.totalInitialSnow = 0;
    this.remainingSnow = 0;

    for (let i = 0; i < count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const onRoad = isPointOnRoad(wx, wz, this.level, 0.05);
      this.snowIsRoad[i] = onRoad ? 1 : 0;
      this.snowBerm[i] = 0;

      if (onRoad) {
        // Gentle organic ripple across the fresh snowfall
        const ripple = Math.sin(wx * 0.45) * 0.06 + Math.cos(wz * 0.52) * 0.06;
        let depth = 0.85 + ripple;

        // Extra thick drifts in designated drift zones!
        for (const drift of this.level.heavyDrifts) {
          const dist = Math.hypot(wx - drift.x, wz - drift.z);
          if (dist < drift.radius) {
            const t = 1 - dist / drift.radius;
            depth += drift.extraDepth * (t * t);
          }
        }

        // Slightly lighter snow over pure ice patches so shimmer peeks through
        if (isPointOnIce(wx, wz, this.level)) {
          depth *= 0.62;
        }

        this.snowDepth[i] = depth;
        this.snowInit[i] = depth;
        this.totalInitialSnow += depth;
        this.remainingSnow += depth;
      } else {
        // Non-road cells tucked cleanly below sidewalks/outer snow
        this.snowDepth[i] = 0;
        this.snowInit[i] = 0;
      }

      colors[i * 3] = 0.96;
      colors[i * 3 + 1] = 0.98;
      colors[i * 3 + 2] = 1.0;
    }

    this.snowGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.snowMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      roughnessMap: this.snowRoughTex,
      metalness: 0.03,
    });

    this.snowMesh = new THREE.Mesh(this.snowGeo, this.snowMat);
    this.snowMesh.receiveShadow = true;
    this.levelGroup.add(this.snowMesh);

    this.updateSnowGeometry();
  }

  private updateSnowGeometry(): void {
    if (!this.snowGeo) return;
    const pos = this.snowGeo.attributes.position as THREE.BufferAttribute;
    const col = this.snowGeo.attributes.color as THREE.BufferAttribute;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      if (this.snowIsRoad[i] === 0) {
        pos.setY(i, -0.09);
        col.setXYZ(i, 0.88, 0.92, 0.96);
        continue;
      }

      const d = this.snowDepth[i];
      const b = this.snowBerm[i];
      if (d <= 0.03 && b <= 0.02) {
        // Cleared cleanly beneath the asphalt surface so road markings shine crisp!
        pos.setY(i, -0.06);
        col.setXYZ(i, 0.8, 0.88, 0.95);
      } else {
        const height = Math.min(0.46, (d * 0.24 + b * 0.19));
        pos.setY(i, height);

        if (b > 0.18 && d < 0.35) {
          _cTemp.copy(_cBerm);
        } else if (d > 1.15) {
          _cTemp.copy(_cDeep);
        } else if (d < 0.4) {
          _cTemp.copy(_cIce);
        } else {
          _cTemp.copy(_cWhite);
        }
        col.setXYZ(i, _cTemp.r, _cTemp.g, _cTemp.b);
      }
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.snowGeo.computeVertexNormals();
    this.snowDirty = false;
  }

  private carveCircle(wx: number, wz: number, radius: number, pushX: number, pushZ: number): number {
    const half = this.level.worldHalfSize;
    const cellSize = (half * 2) / GRID_RES;
    const vertsPerSide = GRID_RES + 1;

    const minIx = Math.max(0, Math.floor((wx - radius - 0.5 + half) / cellSize));
    const maxIx = Math.min(GRID_RES, Math.ceil((wx + radius + 0.5 + half) / cellSize));
    const minIz = Math.max(0, Math.floor((wz - radius - 0.5 + half) / cellSize));
    const maxIz = Math.min(GRID_RES, Math.ceil((wz + radius + 0.5 + half) / cellSize));

    let removed = 0;
    const rSq = radius * radius;
    const outerRSq = (radius + 0.65) * (radius + 0.65);

    for (let iz = minIz; iz <= maxIz; iz++) {
      const cz = -half + iz * cellSize;
      for (let ix = minIx; ix <= maxIx; ix++) {
        const idx = iz * vertsPerSide + ix;
        if (this.snowIsRoad[idx] === 0) continue;

        const cx = -half + ix * cellSize;
        const dx = cx - wx;
        const dz = cz - wz;
        const dSq = dx * dx + dz * dz;

        if (dSq <= rSq) {
          const prev = this.snowDepth[idx];
          if (prev > 0) {
            this.snowDepth[idx] = 0;
            this.snowBerm[idx] = Math.max(0, this.snowBerm[idx] * 0.15);
            removed += prev;
            this.remainingSnow -= prev;
            this.snowDirty = true;
          }
        } else if (dSq <= outerRSq && (pushX !== 0 || pushZ !== 0)) {
          // Softly pile a tiny snow berm outside the blade edge!
          const add = 0.032;
          if (this.snowBerm[idx] < 0.72 && this.snowDepth[idx] > 0.1) {
            this.snowBerm[idx] = Math.min(0.72, this.snowBerm[idx] + add);
            this.snowDirty = true;
          }
        }
      }
    }

    return removed;
  }

  public getClearedPct(): number {
    if (this.totalInitialSnow <= 0) return 100;
    const raw = (1 - Math.max(0, this.remainingSnow) / this.totalInitialSnow) * 100;
    return Math.max(0, Math.min(100, raw));
  }

  public startGame(): void {
    this.sound.unlock();
    this.score = 0;
    this.loadRound(1, true);
  }

  public startNextRound(): void {
    this.sound.unlock();
    this.loadRound(this.round + 1, true);
  }

  public retryRound(): void {
    this.sound.unlock();
    this.loadRound(this.round, true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.clearInputs();
      this.sound.updateContinuous(false, 0, 0, false);
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.phase = 'title';
    this.sound.updateContinuous(false, 0, 0, false);
    this.loadRound(1, false);
  }

  public applyUpgrades(upgrades: UpgradeLevels, coins: number, playSfx = false): void {
    this.upgrades = { ...upgrades };
    this.coins = coins;
    applyTruckUpgrades(this.truck, this.upgrades);
    if (playSfx) {
      this.sound.unlock();
      this.sound.playUpgrade();
    }
    this.emitHud();
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const muted = this.sound.toggleMute();
    this.emitHud();
    return muted;
  }

  public setInput(next: Partial<InputState>): void {
    if (next.forward !== undefined) this.input.forward = next.forward;
    if (next.backward !== undefined) this.input.backward = next.backward;
    if (next.left !== undefined) this.input.left = next.left;
    if (next.right !== undefined) this.input.right = next.right;
    if (next.drift !== undefined) this.input.drift = next.drift;
  }

  public clearInputs = (): void => {
    this.input.forward = false;
    this.input.backward = false;
    this.input.left = false;
    this.input.right = false;
    this.input.drift = false;
  };

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    kind: 'snow' | 'smoke' | 'spark'
  ): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.kind = kind;
        return;
      }
    }
  }

  private emitCallout(text: string, color: string, worldX: number, worldY: number, worldZ: number): void {
    const now = performance.now();
    if (now - this.lastCalloutTime < 220) return;
    this.lastCalloutTime = now;

    _v1.set(worldX, worldY, worldZ).project(this.camera);
    const x = Math.max(12, Math.min(88, (_v1.x * 0.5 + 0.5) * 100));
    const y = Math.max(14, Math.min(82, (-_v1.y * 0.5 + 0.5) * 100));
    this.callbacks.onCallout({ id: this.calloutId++, text, color, x, y, createdAt: now });
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleContextRestored = (): void => {
    this.lastTime = performance.now();
    this.tick();
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // Brief hitstop on hard collisions
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
    } else if (this.phase === 'playing') {
      this.stepGameplay(dt);
    } else {
      // Serene idling beacon, chimney smoke, snowfall on title / clear / pause
      this.truck.beaconPivot.rotation.y += dt * 4.2;
      this.blowerIdle(dt);
      this.updateChimneyAndExhaust(dt, false);
      this.updateParticles(dt);
      this.updateFallingSnow(dt);
      this.updateCameraTitleOrMenu(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private blowerIdle(dt: number): void {
    if (this.truck.blowerGroup.visible) {
      this.truck.blowerChute.rotation.y = Math.sin(this.elapsed * 1.4) * 0.45;
    }
    this.smokeTimer -= dt;
  }

  private stepGameplay(dt: number): void {
    // Countdown clock
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.sound.playCountdownTick(this.timeLeft);
    if (this.bumpCooldown > 0) this.bumpCooldown -= dt;

    // Truck upgrade stats
    const engineLv = this.upgrades.engine;
    const driftLv = this.upgrades.driftTires;
    const bladeLv = this.upgrades.bladeWidth;
    const heatLv = this.upgrades.heatedBlade;
    const blowerLv = this.upgrades.snowBlower;

    const maxSpeed = 10.6 + (engineLv - 1) * 1.45;
    const accel = 18.5 + (engineLv - 1) * 3.1;
    const turnSpeed = 2.65 + (driftLv - 1) * 0.22;
    const bladeHalfWidth = 1.04 + (bladeLv - 1) * 0.26;
    const heatedBonusRadius = (heatLv - 1) * 0.24;

    const fwdInput = (this.input.forward ? 1 : 0) - (this.input.backward ? 1 : 0);
    const steerInput = (this.input.left ? 1 : 0) - (this.input.right ? 1 : 0);

    // Local forward & right basis vectors
    const sinR = Math.sin(this.trot);
    const cosR = Math.cos(this.trot);
    const fx = sinR;
    const fz = cosR;
    const rx = cosR;
    const rz = -sinR;

    // Decompose velocity into forward & lateral components
    let vFwd = this.tvx * fx + this.tvz * fz;
    let vLat = this.tvx * rx + this.tvz * rz;

    const onIce = isPointOnIce(this.tx, this.tz, this.level);
    const speed = Math.hypot(vFwd, vLat);

    // Smooth steering wheel visual
    this.tsteer = THREE.MathUtils.damp(this.tsteer, steerInput * 0.48, 12, dt);

    // Turn rate scales with speed (so you can also pivot gently when slow)
    const dirSign = vFwd >= -0.35 ? 1 : -1;
    const turnFactor = Math.min(1, speed / 3.8);
    const driftTurnBoost = this.input.drift ? 1.38 : onIce ? 1.24 : 1.0;
    this.trot += steerInput * dirSign * turnSpeed * driftTurnBoost * turnFactor * dt;

    // Recompute basis after yaw update
    const nSin = Math.sin(this.trot);
    const nCos = Math.cos(this.trot);
    const nfx = nSin;
    const nfz = nCos;
    const nrx = nCos;
    const nrz = -nSin;

    // Forward acceleration & gentle snow drag
    if (fwdInput > 0) {
      vFwd += accel * dt;
    } else if (fwdInput < 0) {
      vFwd -= accel * 0.72 * dt;
    } else {
      vFwd *= Math.exp(-3.4 * dt);
    }

    // Thick unplowed snow resistance (reduced by engine upgrade!)
    const plowDrag = this.plowSnowRate > 0.1 ? Math.max(0.08, 0.28 - (engineLv - 1) * 0.05) : 0;
    vFwd *= Math.exp(-plowDrag * dt);
    vFwd = THREE.MathUtils.clamp(vFwd, -maxSpeed * 0.48, maxSpeed);

    // Drift lateral grip: loose & buttery when drifting or on ice, snappy otherwise
    const lateralGrip = this.input.drift
      ? Math.max(1.35, 2.2 - (driftLv - 1) * 0.18)
      : onIce
      ? 1.85
      : 8.8;
    vLat *= Math.exp(-lateralGrip * dt);

    // Recombine world velocity
    this.tvx = nfx * vFwd + nrx * vLat;
    this.tvz = nfz * vFwd + nrz * vLat;

    // Integrate position with soft boundary clamp inside town block
    const maxPos = this.level.worldHalfSize - 1.4;
    this.tx = THREE.MathUtils.clamp(this.tx + this.tvx * dt, -maxPos, maxPos);
    this.tz = THREE.MathUtils.clamp(this.tz + this.tvz * dt, -maxPos, maxPos);

    // Resolve building, tree, car, and gazebo collisions
    this.resolveCollisions(speed);

    // Detect clean drifting state
    const slipSpeed = Math.abs(vLat);
    this.isDrifting = (this.input.drift || onIce) && speed > 3.6 && slipSpeed > 1.35;
    if (this.isDrifting && !this.wasDrifting) {
      this.driftCountThisRound++;
    }
    this.wasDrifting = this.isDrifting;

    // Carve real-time 3D snow along the angled front blade!
    const targetBladeAngle = this.isDrifting ? -steerInput * 0.34 : -steerInput * 0.2;
    this.bladeAngle = THREE.MathUtils.damp(this.bladeAngle, targetBladeAngle, 10, dt);

    const bladeCenterX = this.tx + nfx * 2.08;
    const bladeCenterZ = this.tz + nfz * 2.08;
    const samples = 5 + bladeLv;
    let totalRemoved = 0;

    for (let s = 0; s < samples; s++) {
      const t = (s / (samples - 1)) * 2 - 1;
      const offset = t * (bladeHalfWidth * 0.92);
      const sx = bladeCenterX + nrx * offset;
      const sz = bladeCenterZ + nrz * offset;
      const rad = 0.72 + heatedBonusRadius;
      totalRemoved += this.carveCircle(sx, sz, rad, nrx * Math.sign(offset || 1), nrz * Math.sign(offset || 1));
    }

    // Small wheel track clearance under truck body when plowing
    if (speed > 0.8) {
      totalRemoved += this.carveCircle(this.tx, this.tz, 0.95, 0, 0);
    }

    // Smoothly track snow removal rate for audio & particles
    this.plowSnowRate = THREE.MathUtils.damp(this.plowSnowRate, Math.min(1, totalRemoved * 0.32), 14, dt);

    // Scoring & Clean-Drift Combo Ladder
    if (totalRemoved > 0.05) {
      const driftBoost = this.isDrifting ? 2.45 : 1.0;
      const blowerBoost = 1 + (blowerLv - 1) * 0.24;
      const chargeGain = totalRemoved * 0.055 * driftBoost * blowerBoost;
      this.comboCharge += chargeGain;
      this.comboTimer = 1.0;
      this.cleanStreak += totalRemoved * 0.1;

      const pts = Math.round(totalRemoved * 12 * this.combo * (this.isDrifting ? 1.5 : 1));
      this.score += pts;
      if (this.score > this.highScore) this.highScore = this.score;

      if (this.comboCharge >= 1.0 && this.combo < 8) {
        this.comboCharge -= 1.0;
        this.combo = Math.min(8, this.combo + 1);
        this.maxComboThisRound = Math.max(this.maxComboThisRound, this.combo);
        this.sound.playComboChime(this.combo);
        this.emitCallout(
          this.isDrifting ? `×${this.combo} Drift!` : `×${this.combo} Clean`,
          this.isDrifting ? '#f29f24' : '#2c7d5c',
          this.tx,
          2.6,
          this.tz
        );
      }

      // Rooster-tail snow spray particles off the outer blade edges!
      const sprayCount = Math.min(8, Math.ceil(totalRemoved * 0.85) + (this.isDrifting ? 2 : 0));
      for (let i = 0; i < sprayCount; i++) {
        const side = Math.random() > 0.5 ? 1 : -1;
        const edgeX = bladeCenterX + nrx * side * bladeHalfWidth * 0.9;
        const edgeZ = bladeCenterZ + nrz * side * bladeHalfWidth * 0.9;
        const throwMag = (2.8 + Math.min(5.5, speed * 0.45)) * (1 + (blowerLv - 1) * 0.18);
        this.spawnParticle(
          edgeX + (Math.random() - 0.5) * 0.4,
          0.35 + Math.random() * 0.25,
          edgeZ + (Math.random() - 0.5) * 0.4,
          nrx * side * throwMag + this.tvx * 0.35 + (Math.random() - 0.5) * 1.4,
          2.4 + Math.random() * 2.8,
          nrz * side * throwMag + this.tvz * 0.35 + (Math.random() - 0.5) * 1.4,
          0.52 + Math.random() * 0.38,
          'snow'
        );
      }

      // Warm golden drift sparks during high combos
      if (this.isDrifting && this.combo >= 3 && Math.random() < 0.65) {
        this.spawnParticle(
          this.tx - nfx * 1.1 + (Math.random() - 0.5) * 1.1,
          0.25,
          this.tz - nfz * 1.1 + (Math.random() - 0.5) * 1.1,
          -this.tvx * 0.25 + (Math.random() - 0.5) * 2.0,
          1.4 + Math.random() * 1.2,
          -this.tvz * 0.25 + (Math.random() - 0.5) * 2.0,
          0.35,
          'spark'
        );
      }
    } else if (this.comboTimer > 0) {
      // Combo decays gently (slower with Chained Tires upgrade!)
      const decayRate = Math.max(0.18, 0.32 - (driftLv - 1) * 0.038);
      this.comboTimer = Math.max(0, this.comboTimer - decayRate * dt);
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboCharge = 0;
      }
    }

    // Dynamic traffic cones
    this.updateCones(dt);

    // Update snow mesh geometry on dirty frames (throttled slightly on software GL)
    this.normalUpdateTimer += dt;
    const minInterval = this.isSoftwareGl ? 0.14 : 0.04;
    if (this.snowDirty && this.normalUpdateTimer >= minInterval) {
      this.normalUpdateTimer = 0;
      this.updateSnowGeometry();
    }

    // Truck visual kinematics & suspension roll
    this.wheelSpin += vFwd * dt * 2.4;
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, -vLat * 0.045, 9, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, fwdInput * -0.032, 9, dt);

    this.truck.root.position.set(this.tx, 0, this.tz);
    this.truck.root.rotation.y = this.trot;
    this.truck.bodyGroup.rotation.z = this.bodyRoll;
    this.truck.bodyGroup.rotation.x = this.bodyPitch;
    this.truck.bladePivot.rotation.y = this.bladeAngle;
    this.truck.beaconPivot.rotation.y += dt * (this.combo >= 4 ? 10 : 5.5);

    for (const fw of this.truck.frontWheels) {
      fw.rotation.y = this.tsteer;
      fw.children[0].rotation.x = this.wheelSpin;
    }
    for (const rw of this.truck.rearWheels) {
      rw.children[0].rotation.x = this.wheelSpin;
    }

    if (this.truck.blowerGroup.visible) {
      this.truck.blowerChute.rotation.y = Math.sin(this.elapsed * 3.2) * 0.55 - steerInput * 0.4;
    }

    // Audio continuous update
    this.sound.updateContinuous(true, speed / maxSpeed, this.plowSnowRate, this.isDrifting);

    // Exhaust & chimney smoke, particles, falling snow
    this.updateChimneyAndExhaust(dt, true);
    this.updateParticles(dt);
    this.updateFallingSnow(dt);

    // Remaining-snow beacons when near completion
    const clearedPct = this.getClearedPct();
    this.beaconTimer += dt;
    if (clearedPct >= this.level.targetPct - 24) {
      if (this.beaconTimer > 0.35) {
        this.beaconTimer = 0;
        this.updateRemainingBeacons();
      }
      for (const bm of this.beaconMeshes) {
        if (bm.visible) {
          bm.rotation.y += dt * 2.5;
          bm.position.y = 1.6 + Math.sin(this.elapsed * 4.2 + bm.position.x) * 0.28;
        }
      }
    } else {
      for (const bm of this.beaconMeshes) bm.visible = false;
    }

    // Smooth damped isometric chase camera with velocity look-ahead & shake
    const lookTargetX = this.tx + this.tvx * 0.28;
    const lookTargetZ = this.tz + this.tvz * 0.28;
    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, lookTargetX, 5.5, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, lookTargetZ, 5.5, dt);

    const zoomOut = Math.min(4.2, speed * 0.22);
    const desiredCamX = this.camLook.x + 19.5 + zoomOut * 0.6;
    const desiredCamY = 20.5 + zoomOut * 0.7;
    const desiredCamZ = this.camLook.z + 19.5 + zoomOut * 0.6;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredCamX, 4.8, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredCamY, 4.8, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredCamZ, 4.8, dt);

    let sx = 0;
    let sy = 0;
    if (this.shakeStrength > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeStrength;
      sy = (Math.random() - 0.5) * this.shakeStrength;
      this.shakeStrength *= Math.exp(-12 * dt);
    }
    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook.x, 0.3, this.camLook.z);

    // Check victory / time-up!
    if (clearedPct >= this.level.targetPct) {
      this.finishRound(true);
      return;
    }
    if (this.timeLeft <= 0) {
      this.finishRound(false);
      return;
    }

    // Throttle HUD React updates to ~18Hz so React never stalls the 60fps loop
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.055) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private resolveCollisions(speed: number): void {
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const closestX = THREE.MathUtils.clamp(this.tx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(this.tz, c.minZ, c.maxZ);
      const dx = this.tx - closestX;
      const dz = this.tz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < TRUCK_RADIUS * TRUCK_RADIUS) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = TRUCK_RADIUS - dist;
        this.tx += nx * overlap;
        this.tz += nz * overlap;

        const vn = this.tvx * nx + this.tvz * nz;
        if (vn < 0) {
          this.tvx -= nx * vn * 1.45;
          this.tvz -= nz * vn * 1.45;

          const impact = Math.abs(vn);
          if (impact > 4.2 && this.bumpCooldown <= 0) {
            this.bumpCooldown = 0.45;
            this.shakeStrength = Math.min(0.85, impact * 0.09);
            this.hitstopTimer = 0.04;
            this.sound.playBump(impact / 9);
            this.bumpsThisRound++;
            if (this.combo > 1) {
              this.combo = Math.max(1, this.combo - 1);
              this.comboCharge = 0;
              this.emitCallout('Bump!', '#d9534f', this.tx, 2.3, this.tz);
            }
          } else if (speed > 1.5 && impact > 1.5 && this.bumpCooldown <= 0) {
            this.bumpCooldown = 0.35;
            this.sound.playBump(0.4);
          }
        }
      }
    }
  }

  private updateCones(dt: number): void {
    for (const cone of this.cones) {
      const dx = cone.x - this.tx;
      const dz = cone.z - this.tz;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.75 && cone.y < 0.8) {
        const nx = dist > 0.01 ? dx / dist : 1;
        const nz = dist > 0.01 ? dz / dist : 0;
        const pushSpeed = Math.max(5.5, Math.hypot(this.tvx, this.tvz) * 1.25);
        cone.vx = nx * pushSpeed + (Math.random() - 0.5) * 1.5;
        cone.vz = nz * pushSpeed + (Math.random() - 0.5) * 1.5;
        cone.vy = 4.2 + Math.random() * 2.0;
        cone.vrx = (Math.random() - 0.5) * 9;
        cone.vrz = (Math.random() - 0.5) * 9;
        if (!cone.hit) {
          cone.hit = true;
          this.score += 25 * this.combo;
          this.sound.playConePop();
        }
      }

      if (cone.vy !== 0 || cone.vx !== 0 || cone.vz !== 0 || cone.y > 0.02) {
        cone.x += cone.vx * dt;
        cone.y += cone.vy * dt;
        cone.z += cone.vz * dt;
        cone.vy -= 14.5 * dt;
        cone.rx += cone.vrx * dt;
        cone.rz += cone.vrz * dt;
        if (cone.y <= 0.02) {
          cone.y = 0.02;
          if (Math.abs(cone.vy) > 1.2) {
            cone.vy *= -0.35;
          } else {
            cone.vy = 0;
          }
          cone.vx *= 0.72;
          cone.vz *= 0.72;
          cone.vrx *= 0.7;
          cone.vrz *= 0.7;
        }
        cone.mesh.position.set(cone.x, cone.y, cone.z);
        cone.mesh.rotation.set(cone.rx, 0, cone.rz);
      }
    }
  }

  private updateRemainingBeacons(): void {
    const half = this.level.worldHalfSize;
    const cellSize = (half * 2) / GRID_RES;
    const vertsPerSide = GRID_RES + 1;

    // Group remaining snow into coarse 8x8 sectors and pick top 3 densest
    const sectors: Array<{ x: number; z: number; snow: number }> = [];
    const step = 6;
    for (let sz = 0; sz < GRID_RES; sz += step) {
      for (let sx = 0; sx < GRID_RES; sx += step) {
        let sum = 0;
        let wx = 0;
        let wz = 0;
        let n = 0;
        for (let iz = sz; iz < Math.min(GRID_RES, sz + step); iz++) {
          for (let ix = sx; ix < Math.min(GRID_RES, sx + step); ix++) {
            const idx = iz * vertsPerSide + ix;
            if (this.snowIsRoad[idx] && this.snowDepth[idx] > 0.15) {
              sum += this.snowDepth[idx];
              wx += -half + ix * cellSize;
              wz += -half + iz * cellSize;
              n++;
            }
          }
        }
        if (n > 0 && sum > 1.4) {
          sectors.push({ x: wx / n, z: wz / n, snow: sum });
        }
      }
    }
    sectors.sort((a, b) => b.snow - a.snow);
    for (let i = 0; i < this.beaconMeshes.length; i++) {
      if (i < sectors.length) {
        this.beaconMeshes[i].visible = true;
        this.beaconMeshes[i].position.set(sectors[i].x, 1.8, sectors[i].z);
      } else {
        this.beaconMeshes[i].visible = false;
      }
    }
  }

  private updateChimneyAndExhaust(dt: number, driving: boolean): void {
    this.smokeTimer -= dt;
    if (this.smokeTimer > 0) return;
    this.smokeTimer = driving ? 0.14 : 0.28;

    // Truck exhaust steam puff
    this.truck.exhaustTip.getWorldPosition(_v2);
    this.spawnParticle(
      _v2.x,
      _v2.y,
      _v2.z,
      (Math.random() - 0.5) * 0.4,
      1.1 + Math.random() * 0.5,
      (Math.random() - 0.5) * 0.4,
      0.9,
      'smoke'
    );

    // Random cozy chimney puff
    if (this.chimneyTips.length > 0 && Math.random() < 0.7) {
      const tip = this.chimneyTips[Math.floor(Math.random() * this.chimneyTips.length)];
      this.spawnParticle(
        tip.x,
        tip.y,
        tip.z,
        0.35 + Math.random() * 0.25,
        1.15 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.2,
        2.2,
        'smoke'
      );
    }
  }

  private updateParticles(dt: number): void {
    const pos = this.sprayPosAttr.array as Float32Array;
    const col = this.sprayColAttr.array as Float32Array;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) {
        pos[i * 3 + 1] = -50;
        continue;
      }

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        pos[i * 3 + 1] = -50;
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if (p.kind === 'snow') {
        p.vy -= 9.5 * dt;
      } else if (p.kind === 'spark') {
        p.vy -= 5.0 * dt;
      } else {
        p.vx *= 0.99;
        p.vy *= 0.99;
      }

      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;

      const t = Math.min(1, p.life / p.maxLife);
      if (p.kind === 'snow') {
        col[i * 3] = 0.94 + t * 0.06;
        col[i * 3 + 1] = 0.97 + t * 0.03;
        col[i * 3 + 2] = 1.0;
      } else if (p.kind === 'spark') {
        col[i * 3] = 1.0;
        col[i * 3 + 1] = 0.72 + t * 0.2;
        col[i * 3 + 2] = 0.22;
      } else {
        col[i * 3] = 0.84;
        col[i * 3 + 1] = 0.86;
        col[i * 3 + 2] = 0.9;
      }
    }

    this.sprayPosAttr.needsUpdate = true;
    this.sprayColAttr.needsUpdate = true;
  }

  private updateFallingSnow(dt: number): void {
    const arr = this.fallingPosAttr.array as Float32Array;
    for (let i = 0; i < FALLING_SNOW_COUNT; i++) {
      let x = arr[i * 3];
      let y = arr[i * 3 + 1];
      let z = arr[i * 3 + 2];
      x += Math.sin(this.elapsed * 0.5 + i) * 0.65 * dt + 0.5 * dt;
      y -= (1.55 + (i % 5) * 0.25) * dt;
      z += Math.cos(this.elapsed * 0.4 + i) * 0.45 * dt;
      if (y < 0) {
        y = 22 + Math.random() * 4;
        x = (Math.random() - 0.5) * 62;
        z = (Math.random() - 0.5) * 62;
      }
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    this.fallingPosAttr.needsUpdate = true;
  }

  private updateCameraTitleOrMenu(dt: number): void {
    if (this.phase === 'title') {
      this.titleAngle += dt * 0.14;
      const dist = 31;
      const tx = Math.cos(this.titleAngle) * dist;
      const tz = Math.sin(this.titleAngle) * dist;
      this.camera.position.lerp(_v3.set(tx, 21.5, tz), 0.04);
      this.camera.lookAt(0, 1.0, 0);
    }
  }

  private finishRound(success: boolean): void {
    this.clearInputs();
    this.sound.updateContinuous(false, 0, 0, false);
    this.updateSnowGeometry();
    for (const bm of this.beaconMeshes) bm.visible = false;

    const clearedPct = Math.round(this.getClearedPct());
    const scoreGained = this.score - this.roundScoreStart;
    const timeRemaining = Math.max(0, Math.round(this.timeLeft));

    let timeBonus = 0;
    let comboBonus = 0;
    let cleanBonus = 0;
    let coinsEarned = 0;
    let stars = 0;

    if (success) {
      timeBonus = timeRemaining * 18;
      comboBonus = this.maxComboThisRound * 55 + this.driftCountThisRound * 20;
      cleanBonus = this.bumpsThisRound === 0 ? 150 : 0;
      this.score += timeBonus + comboBonus + cleanBonus;
      if (this.score > this.highScore) this.highScore = this.score;

      coinsEarned = 75 + this.round * 25 + Math.round(timeRemaining * 2.2) + this.maxComboThisRound * 12 + (this.bumpsThisRound === 0 ? 35 : 0);
      this.coins += coinsEarned;

      stars = 1;
      if (timeRemaining >= 14 || this.maxComboThisRound >= 4) stars = 2;
      if (timeRemaining >= 24 && this.maxComboThisRound >= 5) stars = 3;

      this.phase = 'roundClear';
      this.sound.playRoundClear();

      // Celebratory golden snow burst around the truck!
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2;
        this.spawnParticle(
          this.tx,
          1.6,
          this.tz,
          Math.cos(ang) * (3 + Math.random() * 4),
          4 + Math.random() * 4,
          Math.sin(ang) * (3 + Math.random() * 4),
          1.35,
          i % 2 === 0 ? 'spark' : 'snow'
        );
      }
    } else {
      // Partial coins so players still feel rewarded & can upgrade!
      coinsEarned = Math.max(20, Math.round(clearedPct * 0.65));
      this.coins += coinsEarned;
      this.phase = 'gameOver';
      this.sound.playTimeUp();
    }

    this.roundSummary = {
      round: this.round,
      blockName: this.level.name,
      clearedPct,
      targetPct: this.level.targetPct,
      timeRemaining,
      scoreGained: scoreGained + timeBonus + comboBonus + cleanBonus,
      maxCombo: this.maxComboThisRound,
      driftCount: this.driftCountThisRound,
      coinsEarned,
      timeBonus,
      comboBonus,
      cleanBonus,
      stars,
      success,
    };

    this.emitHud();
  }

  private emitHud(): void {
    const speed = Math.hypot(this.tvx, this.tvz);
    const clearedPct = this.getClearedPct();
    this.callbacks.onHudUpdate({
      phase: this.phase,
      round: this.round,
      blockName: this.level.name,
      clearedPct,
      targetPct: this.level.targetPct,
      timeLeft: this.timeLeft,
      timeLimit: this.level.timeLimit,
      score: this.score,
      highScore: this.highScore,
      coins: this.coins,
      combo: this.combo,
      comboTimer: this.comboTimer,
      isDrifting: this.isDrifting,
      speedKmh: Math.round(speed * 3.8),
      cleanStreak: Math.round(this.cleanStreak),
      remainingBeaconsActive: this.phase === 'playing' && clearedPct >= this.level.targetPct - 24,
      muted: this.sound.isMuted(),
      upgrades: { ...this.upgrades },
      roundSummary: this.roundSummary,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.clearInputs);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearLevelGroup();
    this.sound.dispose();
    this.puffTex.dispose();
    this.shadowTex.dispose();
    this.snowRoughTex.dispose();
    this.sprayGeo.dispose();
    this.fallingGeo.dispose();
    this.envTex.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
