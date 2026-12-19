import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BLOCK_DEFS,
  DEFAULT_CAPES,
  DEFAULT_SKINS,
} from '../data/defaults';
import {
  BlockId,
  CapeId,
  ClientSettings,
  GameMode,
  HudTelemetry,
  ProjectedWaypoint,
  SkinId,
  Waypoint,
  WorldSave,
} from '../types/client';
import { voxelAudio } from './audio';
import {
  ATLAS_COLS,
  ATLAS_ROWS,
  buildBlockIcons,
  createVoxelAtlasTexture,
  FaceDir,
  getTileIndex,
} from './textures';
import {
  inBounds,
  VoxelWorldData,
  WORLD_HEIGHT,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
} from './worldGen';

interface FaceDef {
  dir: [number, number, number];
  face: FaceDir;
  shade: number;
  corners: Array<[number, number, number]>;
  uvs: Array<[number, number]>;
}

// CCW outward winding for all 6 cube faces
const FACES: FaceDef[] = [
  {
    dir: [0, 1, 0],
    face: 'top',
    shade: 1.0,
    corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
  },
  {
    dir: [0, -1, 0],
    face: 'bottom',
    shade: 0.56,
    corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
  },
  {
    dir: [1, 0, 0],
    face: 'side',
    shade: 0.84,
    corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
  },
  {
    dir: [-1, 0, 0],
    face: 'side',
    shade: 0.78,
    corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
  },
  {
    dir: [0, 0, 1],
    face: 'side',
    shade: 0.9,
    corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
  },
  {
    dir: [0, 0, -1],
    face: 'side',
    shade: 0.72,
    corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
  },
];

interface RayHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  distance: number;
  blockId: BlockId;
}

interface BreakParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

// Reusable module-scope math objects (zero GC in loop)
const _projVec = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EngineCallbacks {
  onTelemetry: (t: HudTelemetry) => void;
  onPointerLockChange: (locked: boolean) => void;
  onEditsChanged: (edits: Record<string, number>, playerPos: { x: number; y: number; z: number; yaw: number; pitch: number }) => void;
  onBlockIconsReady: (icons: Partial<Record<BlockId, string>>) => void;
  onContextLost: (lost: boolean) => void;
}

export class VoxelEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private world: VoxelWorldData;
  private settings: ClientSettings;
  private gameMode: GameMode;
  private edits: Record<string, number>;
  private waypoints: Waypoint[];

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private atlasTexture: THREE.CanvasTexture;
  private solidMat: THREE.MeshStandardMaterial;
  private transMat: THREE.MeshStandardMaterial;
  private solidMesh: THREE.Mesh | null = null;
  private transMesh: THREE.Mesh | null = null;
  private meshDirty = true;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skySun: THREE.Mesh;
  private skyMoon: THREE.Mesh;
  private cloudGroup: THREE.Group;
  private stars: THREE.Points;
  private envMapTex: THREE.Texture;

  private targetOutline: THREE.LineSegments;
  private heldGroup: THREE.Group;
  private heldBlockMesh: THREE.Mesh;
  private playerAvatar: THREE.Group;
  private avatarLimbs: {
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    cape: THREE.Mesh;
    head: THREE.Mesh;
    torso: THREE.Mesh;
  };
  private capeTexture: THREE.CanvasTexture | null = null;
  private particles: BreakParticle[] = [];
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  // Player state
  private pos = new THREE.Vector3(0.5, 14, 0.5);
  private vel = new THREE.Vector3();
  private yaw = 0;
  private pitch = -0.1;
  private grounded = false;
  private flying = false;
  private sprinting = false;
  private thirdPerson = false;
  private zooming = false;
  private activeBlock: BlockId = BlockId.Grass;
  private health = 20;
  private hunger = 20;
  private bobTime = 0;
  private swingTime = 0;
  private stepAccum = 0;
  private timeOfDay = 0.25; // 0..1 (0.25 = morning/noon)
  private lastJumpTap = 0;
  private isLocked = false;
  private paused = false;

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchSprint = false;
  private touchJump = false;
  private touchDown = false;
  private lmbDown = false;
  private rmbDown = false;
  private lmbTimes: number[] = [];
  private rmbTimes: number[] = [];
  private lastHit: RayHit | null = null;

  // Telemetry timing
  private lastTime = performance.now();
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;
  private telemetryTimer = 0;
  private saveDebounceTimer: number | null = null;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapTimer = 0;

  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundPointerLockChange: () => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(
    container: HTMLElement,
    worldSave: WorldSave,
    settings: ClientSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.settings = settings;
    this.callbacks = callbacks;
    this.gameMode = worldSave.gameMode;
    this.edits = { ...worldSave.edits };
    this.waypoints = [...worldSave.waypoints];
    this.flying = this.gameMode === 'creative';
    voxelAudio.enabled = settings.soundEnabled;

    this.world = new VoxelWorldData(worldSave.preset, worldSave.seed, this.edits);
    if (worldSave.playerPos) {
      this.pos.set(worldSave.playerPos.x, worldSave.playerPos.y, worldSave.playerPos.z);
      this.yaw = worldSave.playerPos.yaw;
      this.pitch = worldSave.playerPos.pitch;
    } else {
      this.pos.set(this.world.spawnPoint.x, this.world.spawnPoint.y, this.world.spawnPoint.z);
    }

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#78B7F0');
    this.scene.fog = new THREE.Fog('#9BCBF7', settings.renderDistance * 0.55, settings.renderDistance * 1.45);

    this.camera = new THREE.PerspectiveCamera(
      settings.baseFov,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      260,
    );
    this.scene.add(this.camera);

    // Studio environment reflection via RoomEnvironment (zero external HDR assets)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMapTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMapTex;
    this.scene.environmentIntensity = 0.25;
    pmrem.dispose();

    // Lighting rig: warm directional sun key + cool hemisphere fill + subtle rim
    this.hemiLight = new THREE.HemisphereLight('#C7E5FF', '#53473C', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFF3DC', 1.55);
    this.sunLight.position.set(36, 58, 28);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 160;
      this.sunLight.shadow.camera.left = -45;
      this.sunLight.shadow.camera.right = 45;
      this.sunLight.shadow.camera.top = 45;
      this.sunLight.shadow.camera.bottom = -45;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#93C5FD', 0.35);
    this.rimLight.position.set(-30, 22, -32);
    this.scene.add(this.rimLight);

    // Procedural voxel texture atlas
    const atlas = createVoxelAtlasTexture(this.renderer);
    this.atlasTexture = atlas.texture;
    callbacks.onBlockIconsReady(buildBlockIcons(atlas.canvas));

    this.solidMat = new THREE.MeshStandardMaterial({
      map: this.atlasTexture,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
    });
    this.transMat = new THREE.MeshStandardMaterial({
      map: this.atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      roughness: 0.25,
      metalness: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Sky bodies: pixel sun, moon, drifting clouds, night starfield
    this.skySun = new THREE.Mesh(
      new THREE.BoxGeometry(9, 9, 9),
      new THREE.MeshBasicMaterial({ color: '#FFF4C2', fog: false }),
    );
    this.scene.add(this.skySun);

    this.skyMoon = new THREE.Mesh(
      new THREE.BoxGeometry(7, 7, 7),
      new THREE.MeshBasicMaterial({ color: '#E2E8F0', fog: false }),
    );
    this.scene.add(this.skyMoon);

    this.cloudGroup = this.buildClouds();
    this.scene.add(this.cloudGroup);

    this.stars = this.buildStarfield();
    this.scene.add(this.stars);

    // Target block wireframe highlight
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008));
    this.targetOutline = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({ color: '#0F172A', transparent: true, opacity: 0.65 }),
    );
    this.targetOutline.visible = false;
    this.scene.add(this.targetOutline);

    // First-person held block in camera corner
    this.heldGroup = new THREE.Group();
    this.heldBlockMesh = new THREE.Mesh(
      this.createSingleBlockGeometry(this.activeBlock),
      this.solidMat,
    );
    this.heldBlockMesh.scale.set(0.32, 0.32, 0.32);
    this.heldBlockMesh.rotation.set(0.28, -0.62, 0.08);
    this.heldGroup.position.set(0.56, -0.44, -0.78);
    this.heldGroup.add(this.heldBlockMesh);
    this.camera.add(this.heldGroup);

    // Composite 3D Player Avatar with customizable skin + Lunar Cape
    const avatarBuilt = this.buildPlayerAvatar(settings.selectedSkinId, settings.selectedCapeId);
    this.playerAvatar = avatarBuilt.group;
    this.avatarLimbs = avatarBuilt.limbs;
    this.playerAvatar.visible = false;
    this.scene.add(this.playerAvatar);

    // Build initial chunk mesh
    this.rebuildWorldMesh();
    this.applySkyLighting(0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.boundResize = () => this.handleResize();
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundMouseMove = (e) => this.handleMouseMove(e);
    this.boundMouseDown = (e) => this.handleMouseDown(e);
    this.boundMouseUp = (e) => this.handleMouseUp(e);
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundPointerLockChange = () => {
      this.isLocked = document.pointerLockElement === this.renderer.domElement;
      this.callbacks.onPointerLockChange(this.isLocked);
    };
    this.boundContextLost = (e) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.boundContextRestored = () => {
      this.callbacks.onContextLost(false);
    };

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    this.renderer.domElement.addEventListener('contextmenu', this.boundContextMenu);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.lastTime = performance.now();
    this.tick();
  }

  private buildClouds(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.72, fog: true });
    const geo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(geo, mat);
      const w = 6 + (i % 4) * 3;
      const d = 4 + ((i + 2) % 3) * 2.5;
      m.scale.set(w, 1.3, d);
      m.position.set(
        ((i * 19) % 130) - 65,
        36 + (i % 3) * 1.4,
        ((i * 29) % 130) - 65,
      );
      group.add(m);
    }
    return group;
  }

  private buildStarfield(): THREE.Points {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 135;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r + 15;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: '#F8FAFC', size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
    return new THREE.Points(geo, mat);
  }

  private createCapeTexture(capeId: CapeId): THREE.CanvasTexture {
    const cape = DEFAULT_CAPES.find((c) => c.id === capeId) || DEFAULT_CAPES[0];
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 64, 96);
    grad.addColorStop(0, cape.primary);
    grad.addColorStop(1, cape.secondary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 96);

    // Subtle geometric trim
    ctx.strokeStyle = cape.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 56, 88);

    // Crescent moon crest centered
    ctx.fillStyle = cape.accent;
    ctx.beginPath();
    ctx.arc(32, 42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cape.primary;
    ctx.beginPath();
    ctx.arc(39, 38, 13, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }

  private buildPlayerAvatar(skinId: SkinId, capeId: CapeId) {
    const skin = DEFAULT_SKINS.find((s) => s.id === skinId) || DEFAULT_SKINS[0];
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: skin.skin, roughness: 0.85 });
    const hairMat = new THREE.MeshStandardMaterial({ color: skin.hair, roughness: 0.92 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: skin.shirt, roughness: 0.72 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: skin.pants, roughness: 0.86 });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), skinMat);
    head.position.set(0, 1.56, 0);
    const hairCap = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.16, 0.51), hairMat);
    hairCap.position.set(0, 0.18, 0);
    head.add(hairCap);
    // Subtle dark eyes on front (-Z face)
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#0F172A' });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), eyeMat);
    eyeL.position.set(-0.11, 0.02, -0.245);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    head.add(eyeL, eyeR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.66, 0.24), shirtMat);
    torso.position.set(0, 0.98, 0);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), skinMat);
    leftArm.position.set(-0.36, 0.98, 0);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), skinMat);
    rightArm.position.set(0.36, 0.98, 0);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.65, 0.23), pantsMat);
    leftLeg.position.set(-0.13, 0.33, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.65, 0.23), pantsMat);
    rightLeg.position.set(0.13, 0.33, 0);

    this.capeTexture = this.createCapeTexture(capeId);
    const capeMat = new THREE.MeshStandardMaterial({
      map: this.capeTexture,
      roughness: 0.6,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.88, 0.03), capeMat);
    cape.position.set(0, 0.92, 0.18);
    cape.rotation.x = 0.18;

    group.add(head, torso, leftArm, rightArm, leftLeg, rightLeg, cape);
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.castShadow = !this.isSoftwareGl;
    });

    return {
      group,
      limbs: { head, torso, leftArm, rightArm, leftLeg, rightLeg, cape },
    };
  }

  public updateAppearance(skinId: SkinId, capeId: CapeId) {
    const skin = DEFAULT_SKINS.find((s) => s.id === skinId) || DEFAULT_SKINS[0];
    (this.avatarLimbs.head.material as THREE.MeshStandardMaterial).color.set(skin.skin);
    (this.avatarLimbs.torso.material as THREE.MeshStandardMaterial).color.set(skin.shirt);
    (this.avatarLimbs.leftArm.material as THREE.MeshStandardMaterial).color.set(skin.skin);
    (this.avatarLimbs.rightArm.material as THREE.MeshStandardMaterial).color.set(skin.skin);
    (this.avatarLimbs.leftLeg.material as THREE.MeshStandardMaterial).color.set(skin.pants);
    (this.avatarLimbs.rightLeg.material as THREE.MeshStandardMaterial).color.set(skin.pants);

    if (this.capeTexture) this.capeTexture.dispose();
    this.capeTexture = this.createCapeTexture(capeId);
    const capeMat = this.avatarLimbs.cape.material as THREE.MeshStandardMaterial;
    capeMat.map = this.capeTexture;
    capeMat.needsUpdate = true;
  }

  private createSingleBlockGeometry(blockId: BlockId): THREE.BufferGeometry {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    let vertOffset = 0;

    for (const f of FACES) {
      const tile = getTileIndex(blockId, f.face);
      const col = tile % ATLAS_COLS;
      const row = Math.floor(tile / ATLAS_COLS);
      const eps = 0.001;
      const u0 = col / ATLAS_COLS + eps;
      const u1 = (col + 1) / ATLAS_COLS - eps;
      const v1 = 1 - row / ATLAS_ROWS - eps;
      const v0 = 1 - (row + 1) / ATLAS_ROWS + eps;

      for (let i = 0; i < 4; i++) {
        const c = f.corners[i];
        positions.push(c[0] - 0.5, c[1] - 0.5, c[2] - 0.5);
        normals.push(f.dir[0], f.dir[1], f.dir[2]);
        uvs.push(f.uvs[i][0] === 0 ? u0 : u1, f.uvs[i][1] === 0 ? v0 : v1);
        colors.push(f.shade, f.shade, f.shade);
      }
      indices.push(vertOffset, vertOffset + 1, vertOffset + 2, vertOffset, vertOffset + 2, vertOffset + 3);
      vertOffset += 4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    return geo;
  }

  private rebuildWorldMesh() {
    this.meshDirty = false;
    const sPos: number[] = [];
    const sNorm: number[] = [];
    const sUv: number[] = [];
    const sCol: number[] = [];
    const sIdx: number[] = [];
    let sVert = 0;

    const tPos: number[] = [];
    const tNorm: number[] = [];
    const tUv: number[] = [];
    const tCol: number[] = [];
    const tIdx: number[] = [];
    let tVert = 0;

    const isOpaque = (x: number, y: number, z: number): boolean => {
      const b = this.world.get(x, y, z);
      if (b === BlockId.Air) return false;
      return !BLOCK_DEFS[b].transparent;
    };

    const eps = 0.001;

    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let z = WORLD_MIN_Z; z <= WORLD_MAX_Z; z++) {
        for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x++) {
          const id = this.world.get(x, y, z);
          if (id === BlockId.Air) continue;
          const def = BLOCK_DEFS[id];
          const isTrans = Boolean(def.transparent);

          for (const f of FACES) {
            const nx = x + f.dir[0];
            const ny = y + f.dir[1];
            const nz = z + f.dir[2];
            const nb = this.world.get(nx, ny, nz);
            if (isTrans) {
              if (nb === id || (!BLOCK_DEFS[nb].transparent && nb !== BlockId.Air)) continue;
            } else {
              if (nb !== BlockId.Air && !BLOCK_DEFS[nb].transparent) continue;
            }

            const tile = getTileIndex(id, f.face);
            const col = tile % ATLAS_COLS;
            const row = Math.floor(tile / ATLAS_COLS);
            const u0 = col / ATLAS_COLS + eps;
            const u1 = (col + 1) / ATLAS_COLS - eps;
            const v1 = 1 - row / ATLAS_ROWS - eps;
            const v0 = 1 - (row + 1) / ATLAS_ROWS + eps;

            // Slightly lower top surface of water blocks like real Minecraft
            const waterDrop = id === BlockId.Water && f.face === 'top' ? -0.14 : 0;

            const posArr = isTrans ? tPos : sPos;
            const normArr = isTrans ? tNorm : sNorm;
            const uvArr = isTrans ? tUv : sUv;
            const colArr = isTrans ? tCol : sCol;
            const idxArr = isTrans ? tIdx : sIdx;
            const baseV = isTrans ? tVert : sVert;

            for (let i = 0; i < 4; i++) {
              const c = f.corners[i];
              const wy = y + c[1] + (c[1] === 1 && id === BlockId.Water ? waterDrop : 0);
              posArr.push(x + c[0], wy, z + c[2]);
              normArr.push(f.dir[0], f.dir[1], f.dir[2]);
              uvArr.push(f.uvs[i][0] === 0 ? u0 : u1, f.uvs[i][1] === 0 ? v0 : v1);

              // Subtle vertex ambient occlusion for solid blocks
              let ao = 1.0;
              if (!isTrans) {
                const sx = c[0] === 0 ? -1 : 1;
                const sy = c[1] === 0 ? -1 : 1;
                const sz = c[2] === 0 ? -1 : 1;
                let occ = 0;
                if (f.dir[1] !== 0) {
                  if (isOpaque(x + sx, ny, z)) occ++;
                  if (isOpaque(x, ny, z + sz)) occ++;
                  if (isOpaque(x + sx, ny, z + sz)) occ++;
                } else if (f.dir[0] !== 0) {
                  if (isOpaque(nx, y + sy, z)) occ++;
                  if (isOpaque(nx, y, z + sz)) occ++;
                  if (isOpaque(nx, y + sy, z + sz)) occ++;
                } else {
                  if (isOpaque(x + sx, y, nz)) occ++;
                  if (isOpaque(x, y + sy, nz)) occ++;
                  if (isOpaque(x + sx, y + sy, nz)) occ++;
                }
                ao = occ === 0 ? 1.0 : occ === 1 ? 0.87 : occ === 2 ? 0.74 : 0.62;
              }
              const s = def.emissive ? 1.15 : f.shade * ao;
              colArr.push(s, s, s);
            }

            idxArr.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
            if (isTrans) tVert += 4;
            else sVert += 4;
          }
        }
      }
    }

    if (this.solidMesh) {
      this.scene.remove(this.solidMesh);
      this.solidMesh.geometry.dispose();
    }
    const solidGeo = new THREE.BufferGeometry();
    solidGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    solidGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sNorm, 3));
    solidGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
    solidGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 3));
    solidGeo.setIndex(sIdx);
    this.solidMesh = new THREE.Mesh(solidGeo, this.solidMat);
    this.solidMesh.receiveShadow = !this.isSoftwareGl;
    this.solidMesh.castShadow = !this.isSoftwareGl;
    this.scene.add(this.solidMesh);

    if (this.transMesh) {
      this.scene.remove(this.transMesh);
      this.transMesh.geometry.dispose();
    }
    const transGeo = new THREE.BufferGeometry();
    transGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
    transGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tNorm, 3));
    transGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
    transGeo.setAttribute('color', new THREE.Float32BufferAttribute(tCol, 3));
    transGeo.setIndex(tIdx);
    this.transMesh = new THREE.Mesh(transGeo, this.transMat);
    this.transMesh.renderOrder = 2;
    this.scene.add(this.transMesh);
  }

  public updateSettings(next: ClientSettings) {
    const appearanceChanged =
      next.selectedSkinId !== this.settings.selectedSkinId ||
      next.selectedCapeId !== this.settings.selectedCapeId;
    this.settings = next;
    voxelAudio.enabled = next.soundEnabled;
    if (appearanceChanged) {
      this.updateAppearance(next.selectedSkinId, next.selectedCapeId);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = next.renderDistance * 0.55;
      this.scene.fog.far = next.renderDistance * 1.45;
    }
  }

  public setWaypoints(wps: Waypoint[]) {
    this.waypoints = wps;
  }

  public setGameMode(mode: GameMode) {
    this.gameMode = mode;
    if (mode === 'survival') this.flying = false;
  }

  public setActiveBlock(id: BlockId) {
    this.activeBlock = id;
    this.heldBlockMesh.geometry.dispose();
    this.heldBlockMesh.geometry = this.createSingleBlockGeometry(id);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
  }

  public requestPointerLock() {
    if (this.paused) return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Mobile browsers skip pointer lock gracefully
    }
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null) {
    this.minimapCanvas = canvas;
  }

  // Mobile touch input API
  public setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public addTouchLook(dx: number, dy: number) {
    const sens = 0.0042 * this.settings.sensitivity;
    this.yaw -= dx * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
  }

  public setTouchJump(active: boolean) {
    if (active && !this.touchJump) {
      this.triggerJumpPress();
    }
    this.touchJump = active;
  }

  public setTouchDown(active: boolean) {
    this.touchDown = active;
  }

  public toggleTouchSprint() {
    this.touchSprint = !this.touchSprint;
    this.sprinting = this.touchSprint;
    voxelAudio.playClick();
  }

  public setZooming(active: boolean) {
    this.zooming = active && this.settings.mods.zoom;
  }

  public togglePerspective() {
    this.thirdPerson = !this.thirdPerson;
    this.playerAvatar.visible = this.thirdPerson;
    this.heldGroup.visible = !this.thirdPerson;
    voxelAudio.playClick();
  }

  public toggleFly() {
    if (this.gameMode === 'creative') {
      this.flying = !this.flying;
      this.vel.y = 0;
      voxelAudio.playClick();
    }
  }

  public triggerBreak() {
    this.lmbTimes.push(performance.now());
    this.swingTime = 1.0;
    const hit = this.raycastVoxel(5.5);
    if (!hit) return;
    const def = BLOCK_DEFS[hit.blockId];
    if (hit.blockId === BlockId.Bedrock && this.gameMode === 'survival') return;
    if (hit.blockId === BlockId.Water) return;

    this.spawnBreakParticles(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, def.accentColor);
    this.world.set(hit.x, hit.y, hit.z, BlockId.Air);
    this.edits[`${hit.x},${hit.y},${hit.z}`] = BlockId.Air;
    this.meshDirty = true;
    voxelAudio.playBreak();
    this.scheduleSave();
  }

  public triggerPlace() {
    this.rmbTimes.push(performance.now());
    this.swingTime = 1.0;
    const hit = this.raycastVoxel(5.5);
    if (!hit) return;
    const tx = hit.x + hit.nx;
    const ty = hit.y + hit.ny;
    const tz = hit.z + hit.nz;
    if (!inBounds(tx, ty, tz)) return;
    const def = BLOCK_DEFS[this.activeBlock];
    if (!def.placeable) return;

    // Prevent placing block inside the player bounding box
    const px = this.pos.x;
    const py = this.pos.y;
    const pz = this.pos.z;
    const overlapsPlayer =
      tx + 1 > px - 0.32 &&
      tx < px + 0.32 &&
      tz + 1 > pz - 0.32 &&
      tz < pz + 0.32 &&
      ty + 1 > py - 1.55 &&
      ty < py + 0.15;
    if (overlapsPlayer) return;

    this.world.set(tx, ty, tz, this.activeBlock);
    this.edits[`${tx},${ty},${tz}`] = this.activeBlock;
    this.meshDirty = true;
    voxelAudio.playPlace();
    this.scheduleSave();
  }

  public teleportTo(x: number, y: number, z: number) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.scheduleSave();
  }

  public setTimePreset(mode: 'day' | 'sunset' | 'night') {
    if (mode === 'day') this.timeOfDay = 0.25;
    if (mode === 'sunset') this.timeOfDay = 0.52;
    if (mode === 'night') this.timeOfDay = 0.78;
  }

  public captureScreenshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public getPosition() {
    return { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw, pitch: this.pitch };
  }

  private scheduleSave() {
    if (this.saveDebounceTimer !== null) {
      window.clearTimeout(this.saveDebounceTimer);
    }
    this.saveDebounceTimer = window.setTimeout(() => {
      this.callbacks.onEditsChanged({ ...this.edits }, this.getPosition());
      this.saveDebounceTimer = null;
    }, 350);
  }

  private spawnBreakParticles(cx: number, cy: number, cz: number, colorHex: string) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(
        cx + (Math.random() - 0.5) * 0.55,
        cy + (Math.random() - 0.5) * 0.55,
        cz + (Math.random() - 0.5) * 0.55,
      );
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 3.8,
        Math.random() * 3.5 + 1.2,
        (Math.random() - 0.5) * 3.8,
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0.45 });
    }
  }

  private triggerJumpPress() {
    const now = performance.now();
    if (this.gameMode === 'creative' && now - this.lastJumpTap < 280) {
      this.flying = !this.flying;
      this.vel.y = 0;
      voxelAudio.playClick();
      this.lastJumpTap = 0;
      return;
    }
    this.lastJumpTap = now;
    if (!this.flying && this.grounded) {
      this.vel.y = 8.4;
      this.grounded = false;
      voxelAudio.playJump();
    }
  }

  private handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.paused) return;
    if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
      return;
    }

    this.keys.add(e.code);

    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerJumpPress();
    } else if (e.code === 'KeyR' && this.settings.mods.toggleSprint) {
      this.sprinting = !this.sprinting;
    } else if (e.code === 'KeyC' && this.settings.mods.zoom) {
      this.zooming = true;
    } else if (e.code === 'F5') {
      e.preventDefault();
      this.togglePerspective();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
    if (e.code === 'KeyC') {
      this.zooming = false;
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (this.paused || !this.isLocked) return;
    const sens = 0.0022 * this.settings.sensitivity;
    this.yaw -= e.movementX * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
  }

  private handleMouseDown(e: MouseEvent) {
    if (this.paused) return;
    if (!this.isLocked) {
      this.requestPointerLock();
      return;
    }
    if (e.button === 0) {
      this.lmbDown = true;
      this.triggerBreak();
    } else if (e.button === 2) {
      this.rmbDown = true;
      this.triggerPlace();
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (e.button === 0) this.lmbDown = false;
    if (e.button === 2) this.rmbDown = false;
  }

  // Exact fast DDA voxel raymarch from camera eye
  private raycastVoxel(maxDist: number): RayHit | null {
    const ox = this.pos.x;
    const oy = this.pos.y;
    const oz = this.pos.z;

    const cp = Math.cos(this.pitch);
    const dx = -Math.sin(this.yaw) * cp;
    const dy = Math.sin(this.pitch);
    const dz = -Math.cos(this.yaw) * cp;

    let x = Math.floor(ox);
    let y = Math.floor(oy);
    let z = Math.floor(oz);

    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;

    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
    const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
    const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;

    let tMaxX = dx > 0 ? (x + 1 - ox) * tDeltaX : (ox - x) * tDeltaX;
    let tMaxY = dy > 0 ? (y + 1 - oy) * tDeltaY : (oy - y) * tDeltaY;
    let tMaxZ = dz > 0 ? (z + 1 - oz) * tDeltaZ : (oz - z) * tDeltaZ;

    let dist = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;

    for (let i = 0; i < 64 && dist <= maxDist; i++) {
      const id = this.world.get(x, y, z);
      if (id !== BlockId.Air && id !== BlockId.Water) {
        return { x, y, z, nx, ny, nz, distance: dist, blockId: id };
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          x += stepX;
          dist = tMaxX;
          tMaxX += tDeltaX;
          nx = -stepX; ny = 0; nz = 0;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0; ny = 0; nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          y += stepY;
          dist = tMaxY;
          tMaxY += tDeltaY;
          nx = 0; ny = -stepY; nz = 0;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0; ny = 0; nz = -stepZ;
        }
      }
    }
    return null;
  }

  private isSolidAt(x: number, y: number, z: number): boolean {
    const id = this.world.get(Math.floor(x), Math.floor(y), Math.floor(z));
    return BLOCK_DEFS[id].solid;
  }

  private collidesAt(cx: number, eyeY: number, cz: number): boolean {
    const hw = 0.28;
    const feetY = eyeY - 1.56;
    const headY = eyeY + 0.14;
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        const px = cx + sx * hw;
        const pz = cz + sz * hw;
        if (this.isSolidAt(px, feetY, pz)) return true;
        if (this.isSolidAt(px, feetY + 0.85, pz)) return true;
        if (this.isSolidAt(px, headY, pz)) return true;
      }
    }
    return false;
  }

  private applySkyLighting(dt: number) {
    const mode = this.settings.mods.timeChanger ? this.settings.timeMode : 'cycle';
    if (mode === 'cycle') {
      this.timeOfDay = (this.timeOfDay + dt * 0.008) % 1;
    } else if (mode === 'day') {
      this.timeOfDay = THREE.MathUtils.damp(this.timeOfDay, 0.25, 4, dt);
    } else if (mode === 'sunset') {
      this.timeOfDay = THREE.MathUtils.damp(this.timeOfDay, 0.51, 4, dt);
    } else {
      this.timeOfDay = THREE.MathUtils.damp(this.timeOfDay, 0.78, 4, dt);
    }

    const angle = this.timeOfDay * Math.PI * 2;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);
    this.skySun.position.set(this.pos.x + sunX * 105, this.pos.y + sunY * 105, this.pos.z - 22);
    this.skyMoon.position.set(this.pos.x - sunX * 105, this.pos.y - sunY * 105, this.pos.z + 22);
    this.sunLight.position.set(this.pos.x + sunX * 48, Math.max(12, Math.abs(sunY) * 60), this.pos.z + 24);
    this.sunLight.target.position.copy(this.pos);
    this.sunLight.target.updateMatrixWorld();

    const dayFactor = THREE.MathUtils.clamp((sunY + 0.15) / 0.75, 0, 1);
    const sunsetFactor = Math.max(0, 1 - Math.abs(sunY - 0.05) * 4.2);

    const skyColor = new THREE.Color('#0B1021');
    const daySky = new THREE.Color('#70B4F2');
    const duskSky = new THREE.Color('#E38B62');
    skyColor.lerp(daySky, dayFactor).lerp(duskSky, sunsetFactor * 0.65);

    this.scene.background = skyColor;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(skyColor);
    }

    const fullbright = this.settings.mods.fullbright;
    this.hemiLight.intensity = fullbright ? 2.1 : THREE.MathUtils.lerp(0.45, 1.25, dayFactor);
    this.sunLight.intensity = fullbright ? 1.7 : THREE.MathUtils.lerp(0.32, 1.65, dayFactor);
    this.sunLight.color.set(sunsetFactor > 0.35 ? '#FFC88A' : dayFactor > 0.3 ? '#FFF3DC' : '#A5C8FF');
    (this.stars.material as THREE.PointsMaterial).opacity = fullbright ? 0.25 : Math.max(0, 0.9 - dayFactor * 1.4);
  }

  private renderMinimap() {
    const canvas = this.minimapCanvas;
    if (!canvas || !this.settings.mods.minimap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const rad = 18;
    const cell = size / (rad * 2);
    const px = Math.floor(this.pos.x);
    const pz = Math.floor(this.pos.z);

    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, size, size);

    for (let dz = -rad; dz < rad; dz++) {
      for (let dx = -rad; dx < rad; dx++) {
        const wx = px + dx;
        const wz = pz + dz;
        let topId = BlockId.Air;
        for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
          const b = this.world.get(wx, y, wz);
          if (b !== BlockId.Air) {
            topId = b;
            break;
          }
        }
        if (topId !== BlockId.Air) {
          ctx.fillStyle = BLOCK_DEFS[topId].accentColor;
          ctx.fillRect((dx + rad) * cell, (dz + rad) * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    // Center player arrow oriented to yaw
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-this.yaw);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private getCompassDir(yawRad: number): string {
    const deg = (((-yawRad * 180) / Math.PI) % 360 + 360) % 360;
    if (deg >= 337.5 || deg < 22.5) return 'N';
    if (deg < 67.5) return 'NE';
    if (deg < 112.5) return 'E';
    if (deg < 157.5) return 'SE';
    if (deg < 202.5) return 'S';
    if (deg < 247.5) return 'SW';
    if (deg < 292.5) return 'W';
    return 'NW';
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.meshDirty) {
      this.rebuildWorldMesh();
    }

    this.fpsFrames++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.45) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    // Drift clouds gently
    this.cloudGroup.position.x = ((now * 0.0014) % 40) - 20;

    if (!this.paused) {
      this.updatePhysics(dt);
    }

    this.applySkyLighting(dt);
    this.updateCameraAndAvatar(dt);
    this.updateParticles(dt);

    // Target outline
    this.lastHit = this.raycastVoxel(5.5);
    if (this.lastHit && !this.paused) {
      this.targetOutline.visible = true;
      this.targetOutline.position.set(this.lastHit.x + 0.5, this.lastHit.y + 0.5, this.lastHit.z + 0.5);
    } else {
      this.targetOutline.visible = false;
    }

    this.renderer.render(this.scene, this.camera);

    // Minimap throttle
    this.minimapTimer += dt;
    if (this.minimapTimer >= 0.14) {
      this.minimapTimer = 0;
      this.renderMinimap();
    }

    // Telemetry throttle (~16Hz keeps React HUD super crisp with minimal overhead)
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.065) {
      this.telemetryTimer = 0;
      this.emitTelemetry(now);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updatePhysics(dt: number) {
    let inputF = 0;
    let inputR = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputF += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputF -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputR += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputR -= 1;

    // Combine mobile virtual joystick
    inputF -= this.touchMove.y;
    inputR += this.touchMove.x;

    const moving = Math.abs(inputF) > 0.05 || Math.abs(inputR) > 0.05;
    if (!this.settings.mods.toggleSprint) {
      this.sprinting = this.keys.has('ControlLeft') || this.touchSprint;
    } else if (this.keys.has('ControlLeft')) {
      this.sprinting = true;
    } else if (!moving && !this.touchSprint) {
      this.sprinting = false;
    }

    const sneaking = this.keys.has('ShiftLeft') || this.touchDown;
    const speed = this.flying
      ? (this.sprinting ? 13.5 : 8.5)
      : sneaking
        ? 3.1
        : this.sprinting
          ? 7.2
          : 4.9;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _moveDir.set(0, 0, 0).addScaledVector(_forward, inputF).addScaledVector(_right, inputR);
    if (_moveDir.lengthSq() > 1) _moveDir.normalize();

    const targetVx = _moveDir.x * speed;
    const targetVz = _moveDir.z * speed;
    const accel = this.grounded ? 16 : 7;
    this.vel.x = THREE.MathUtils.damp(this.vel.x, targetVx, accel, dt);
    this.vel.z = THREE.MathUtils.damp(this.vel.z, targetVz, accel, dt);

    const feetBlock = this.world.get(Math.floor(this.pos.x), Math.floor(this.pos.y - 1.3), Math.floor(this.pos.z));
    const inWater = feetBlock === BlockId.Water;

    if (this.flying) {
      let vy = 0;
      if (this.keys.has('Space') || this.touchJump) vy += 7.5;
      if (sneaking) vy -= 7.5;
      this.vel.y = THREE.MathUtils.damp(this.vel.y, vy, 12, dt);
    } else if (inWater) {
      this.vel.y -= 9.5 * dt;
      if (this.keys.has('Space') || this.touchJump) this.vel.y = 3.8;
      this.vel.y = Math.max(this.vel.y, -3.2);
    } else {
      this.vel.y -= 23.0 * dt;
      if (this.grounded && (this.keys.has('Space') || this.touchJump)) {
        this.vel.y = 8.4;
        this.grounded = false;
      }
    }

    // Move X
    const nx = this.pos.x + this.vel.x * dt;
    if (!this.collidesAt(nx, this.pos.y, this.pos.z)) {
      this.pos.x = nx;
    } else {
      this.vel.x = 0;
    }

    // Move Z
    const nz = this.pos.z + this.vel.z * dt;
    if (!this.collidesAt(this.pos.x, this.pos.y, nz)) {
      this.pos.z = nz;
    } else {
      this.vel.z = 0;
    }

    // Move Y
    const ny = this.pos.y + this.vel.y * dt;
    if (!this.collidesAt(this.pos.x, ny, this.pos.z)) {
      this.pos.y = ny;
      this.grounded = false;
    } else {
      if (this.vel.y < 0) this.grounded = true;
      this.vel.y = 0;
    }

    // Keep safely within world void reset
    if (this.pos.y < -12) {
      this.pos.set(this.world.spawnPoint.x, this.world.spawnPoint.y, this.world.spawnPoint.z);
      this.vel.set(0, 0, 0);
    }
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, WORLD_MIN_X + 0.6, WORLD_MAX_X + 0.4);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, WORLD_MIN_Z + 0.6, WORLD_MAX_Z + 0.4);

    // Footsteps & walk bob
    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (hSpeed > 0.6 && this.grounded && !this.flying) {
      this.bobTime += dt * (this.sprinting ? 13 : 9.5);
      this.stepAccum += dt * hSpeed;
      if (this.stepAccum > 2.3) {
        this.stepAccum = 0;
        voxelAudio.playStep();
      }
    } else {
      this.bobTime = THREE.MathUtils.damp(this.bobTime, 0, 8, dt);
    }

    // Animate limb swing in 3rd person
    const swing = Math.sin(this.bobTime) * Math.min(0.65, hSpeed * 0.12);
    this.avatarLimbs.leftLeg.rotation.x = swing;
    this.avatarLimbs.rightLeg.rotation.x = -swing;
    this.avatarLimbs.leftArm.rotation.x = -swing * 0.8;
    this.avatarLimbs.rightArm.rotation.x = swing * 0.8;
    this.avatarLimbs.cape.rotation.x = 0.18 + Math.min(0.65, hSpeed * 0.08) + Math.sin(performance.now() * 0.004) * 0.04;
  }

  private updateCameraAndAvatar(dt: number) {
    // Smooth FOV: zoom mod + dynamic sprint FOV
    const baseFov = this.settings.baseFov;
    const targetFov = this.zooming
      ? this.settings.zoomFov
      : this.settings.mods.dynamicFov && (this.sprinting || this.flying)
        ? baseFov + 10
        : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 11, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.thirdPerson) {
      const dist = 4.2;
      const ox = Math.sin(this.yaw) * Math.cos(this.pitch) * dist;
      const oy = -Math.sin(this.pitch) * dist + 0.5;
      const oz = Math.cos(this.yaw) * Math.cos(this.pitch) * dist;
      this.camera.position.set(this.pos.x + ox, this.pos.y + oy, this.pos.z + oz);
      this.camera.lookAt(this.pos.x, this.pos.y - 0.1, this.pos.z);

      this.playerAvatar.position.set(this.pos.x, this.pos.y - 1.56, this.pos.z);
      this.playerAvatar.rotation.y = this.yaw;
      this.avatarLimbs.head.rotation.x = this.pitch * 0.6;
    } else {
      const bobY = Math.sin(this.bobTime * 2) * 0.032;
      this.camera.position.set(this.pos.x, this.pos.y + bobY, this.pos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
    }

    // Held block swing animation
    this.swingTime = Math.max(0, this.swingTime - dt * 5.2);
    const swingCurve = Math.sin(this.swingTime * Math.PI);
    this.heldGroup.position.set(
      0.56 - swingCurve * 0.14,
      -0.44 + Math.sin(this.bobTime) * 0.018 + swingCurve * 0.12,
      -0.78 - swingCurve * 0.16,
    );
    this.heldBlockMesh.rotation.set(
      0.28 + swingCurve * 0.65,
      -0.62 - swingCurve * 0.4,
      0.08,
    );
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.01, p.life / 0.45);
      p.mesh.scale.setScalar(s);
    }
  }

  private emitTelemetry(now: number) {
    const cutoff = now - 1000;
    while (this.lmbTimes.length && this.lmbTimes[0] < cutoff) this.lmbTimes.shift();
    while (this.rmbTimes.length && this.rmbTimes[0] < cutoff) this.rmbTimes.shift();

    const projectedWaypoints: ProjectedWaypoint[] = [];
    if (this.settings.mods.waypoints) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      for (const wp of this.waypoints) {
        _projVec.set(wp.x + 0.5, wp.y + 1.2, wp.z + 0.5);
        const dist = _projVec.distanceTo(this.pos);
        _projVec.project(this.camera);
        const visible = _projVec.z < 1 && _projVec.z > -1 && _projVec.x > -1.05 && _projVec.x < 1.05 && _projVec.y > -1.05 && _projVec.y < 1.05;
        projectedWaypoints.push({
          id: wp.id,
          name: wp.name,
          color: wp.color,
          distance: Math.round(dist),
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible,
        });
      }
    }

    const totalMins = Math.floor(this.timeOfDay * 24 * 60);
    const hh = String(Math.floor(totalMins / 60) % 24).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');

    this.callbacks.onTelemetry({
      fps: this.currentFps,
      lmbCps: this.lmbTimes.length,
      rmbCps: this.rmbTimes.length,
      x: Math.floor(this.pos.x),
      y: Math.floor(this.pos.y - 1.5),
      z: Math.floor(this.pos.z),
      yawDeg: Math.round((((-this.yaw * 180) / Math.PI) % 360 + 360) % 360),
      direction: this.getCompassDir(this.yaw),
      reach: this.lastHit ? Number(this.lastHit.distance.toFixed(2)) : null,
      targetBlock: this.lastHit ? BLOCK_DEFS[this.lastHit.blockId].name : null,
      timeLabel: `${hh}:${mm}`,
      sprinting: this.sprinting,
      flying: this.flying,
      zooming: this.zooming,
      thirdPerson: this.thirdPerson,
      health: this.health,
      hunger: this.hunger,
      keys: {
        w: this.keys.has('KeyW') || this.touchMove.y < -0.25,
        a: this.keys.has('KeyA') || this.touchMove.x < -0.25,
        s: this.keys.has('KeyS') || this.touchMove.y > 0.25,
        d: this.keys.has('KeyD') || this.touchMove.x > 0.25,
        space: this.keys.has('Space') || this.touchJump,
        lmb: this.lmbDown,
        rmb: this.rmbDown,
      },
      projectedWaypoints,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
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

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.saveDebounceTimer !== null) {
      window.clearTimeout(this.saveDebounceTimer);
      this.callbacks.onEditsChanged({ ...this.edits }, this.getPosition());
    }

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.boundContextMenu);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);

    this.solidMesh?.geometry.dispose();
    this.transMesh?.geometry.dispose();
    this.solidMat.dispose();
    this.transMat.dispose();
    this.atlasTexture.dispose();
    this.envMapTex.dispose();
    this.capeTexture?.dispose();
    this.particleGeo.dispose();
    this.heldBlockMesh.geometry.dispose();
    this.targetOutline.geometry.dispose();
    this.renderer.dispose();
  }
}
