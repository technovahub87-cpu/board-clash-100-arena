import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import {
  LevelTheme,
  TileData,
  TileType,
  TokenStyleId,
  TurnOwner,
} from '../types/game';
import {
  createContactShadowTexture,
  createDiceFaceTexture,
  createTileTopTexture,
} from './proceduralTextures';
import {
  buildLayeredTileBezels,
  buildRaisedGoldNumerals,
  buildRoyalBoardFrame,
} from './royalBoardAssets';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _eulerA = new THREE.Euler();

interface TokenAnimState {
  currentTile: number;
  isMoving: boolean;
  curve: THREE.CatmullRomCurve3 | null;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  progress: number;
  duration: number;
  arcHeight: number;
  bouncePhase: number;
  sinkTimer: number;
  sinkDuration: number;
  flinchTimer: number;
  flinchDuration: number;
  submergeMode: 'none' | 'mud_sink' | 'mud_emerge' | 'portal_out' | 'portal_in';
  submergeTimer: number;
  submergeDuration: number;
  funnyMode: 'none' | 'slip' | 'boing_flip' | 'happy_dance';
  funnyTimer: number;
  funnyDuration: number;
}

interface RingBurst {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
}

interface TempEffect {
  age: number;
  duration: number;
  onUpdate: (t: number, delta: number) => void;
  onDispose: () => void;
}

interface DiceAnimState {
  active: boolean;
  crashShake: number;
  elapsed: number;
  duration: number;
  targetQuat: THREE.Quaternion;
  startQuat: THREE.Quaternion;
  anchorPos: THREE.Vector3;
  visibleTimer: number;
}

function detectSoftwareWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function createRoundedSlabShape(width: number, depth: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  shape.moveTo(-hw + radius, -hd);
  shape.lineTo(hw - radius, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + radius);
  shape.lineTo(hw, hd - radius);
  shape.quadraticCurveTo(hw, hd, hw - radius, hd);
  shape.lineTo(-hw + radius, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - radius);
  shape.lineTo(-hw, -hd + radius);
  shape.quadraticCurveTo(-hw, -hd, -hw + radius, -hd);
  return shape;
}

function getDiceTargetEuler(value: number): THREE.Euler {
  // The gameplay camera is now elevated. Keep the rolled value on the die's
  // upward-facing (+Y) face so the number the player sees is the number used
  // by movement. BoxGeometry material order is [+X, -X, +Y, -Y, +Z, -Z].
  switch (value) {
    case 1:
      return new THREE.Euler(0, 0, 0); // +Y
    case 2:
      return new THREE.Euler(-Math.PI / 2, 0, 0); // +Z -> +Y
    case 3:
      return new THREE.Euler(0, 0, Math.PI / 2); // +X -> +Y
    case 4:
      return new THREE.Euler(0, 0, -Math.PI / 2); // -X -> +Y
    case 5:
      return new THREE.Euler(Math.PI / 2, 0, 0); // -Z -> +Y
    case 6:
    default:
      return new THREE.Euler(Math.PI, 0, 0); // -Y -> +Y
  }
}

export class ArenaEngine {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock: THREE.Clock;
  private frameId = 0;
  private disposed = false;
  // Invalidates every in-flight token animation when a new match is loaded.
  private animationGeneration = 0;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;

  private boardGroup = new THREE.Group();
  private effectsGroup = new THREE.Group();
  // One lightweight scenic GLB is staged behind the board per 10-level world.
  // The playable board remains the foreground and is never replaced by scenery.
  private environmentGroup = new THREE.Group();
  private worldGroundTexture: THREE.CanvasTexture | null = null;
  private worldSkyTexture: THREE.CanvasTexture | null = null;
  private environmentRequestId = 0;
  private frameArchitectureRequestId = 0;
  private chestAssetRequestId = 0;
  private readonly frameArchitecturePromises = new Map<string, Promise<THREE.Group>>();
  private readonly environmentAssetPromises = new Map<string, Promise<THREE.Group>>();

  private portalRings: THREE.Mesh[] = [];
  private activePlayerRingMesh: THREE.Mesh | null = null;
  private comboStreak = 0;
  private activeEventRingMesh: THREE.Mesh | null = null;
  private activeEventRingMat: THREE.MeshStandardMaterial | null = null;
  private activeEventTileNum: number | null = null;

  private boardTextures: THREE.Texture[] = [];
  private boardGeometries: THREE.BufferGeometry[] = [];
  private boardMaterials: THREE.Material[] = [];

  private playerToken = new THREE.Group();
  private rivalToken = new THREE.Group();
  private playerVisual = new THREE.Group();
  private rivalVisual = new THREE.Group();
  private tokenVisualRequestId = 0;
  private readonly tokenAssetPromises = new Map<TokenStyleId, Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>>();
  private playerTokenMixer: THREE.AnimationMixer | null = null;
  private playerIdleAction: THREE.AnimationAction | null = null;
  private playerMoveAction: THREE.AnimationAction | null = null;
  private playerActionMoving = false;
  private rivalTokenMixer: THREE.AnimationMixer | null = null;
  private rivalIdleAction: THREE.AnimationAction | null = null;
  private rivalMoveAction: THREE.AnimationAction | null = null;
  private rivalActionMoving = false;
  private playerContactShadow: THREE.Mesh | null = null;
  private rivalContactShadow: THREE.Mesh | null = null;
  private readonly tokenGltfLoader = new GLTFLoader();
  private shieldBubble!: THREE.Mesh;
  private freezeCage!: THREE.Group;
  private playerMudRing!: THREE.Mesh;
  private rivalMudRing!: THREE.Mesh;

  private currentPlayerStyle: TokenStyleId = 'knight';
  private currentPlayerPrimary = 0x06b6d4;
  private currentPlayerAccent = 0xfbbf24;

  private playerDiceGroup!: THREE.Group;
  private rivalDiceGroup!: THREE.Group;
  private activeDiceOwner: TurnOwner = 'player';
  private diceAnim: DiceAnimState = {
    active: false,
    crashShake: 0,
    elapsed: 0,
    duration: 0.56,
    targetQuat: new THREE.Quaternion(),
    startQuat: new THREE.Quaternion(),
    anchorPos: new THREE.Vector3(0, 2.2, 0),
    visibleTimer: 0,
  };

  private tiles: TileData[] = [];
  private playerState: TokenAnimState = {
    currentTile: 1,
    isMoving: false,
    curve: null,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    progress: 1,
    duration: 0.2,
    arcHeight: 0.9,
    bouncePhase: 0,
    sinkTimer: 0,
    sinkDuration: 0.65,
    flinchTimer: 0,
    flinchDuration: 0.55,
    submergeMode: 'none',
    submergeTimer: 0,
    submergeDuration: 1,
    funnyMode: 'none',
    funnyTimer: 0,
    funnyDuration: 1,
  };
  private rivalState: TokenAnimState = {
    currentTile: 1,
    isMoving: false,
    curve: null,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    progress: 1,
    duration: 0.2,
    arcHeight: 0.9,
    bouncePhase: 0,
    sinkTimer: 0,
    sinkDuration: 0.65,
    flinchTimer: 0,
    flinchDuration: 0.55,
    submergeMode: 'none',
    submergeTimer: 0,
    submergeDuration: 1,
    funnyMode: 'none',
    funnyTimer: 0,
    funnyDuration: 1,
  };

  private userInteracting = false;
  private smoothTarget = new THREE.Vector3(0, 0.3, 0.4);
  private desiredCameraPos = new THREE.Vector3(0, 32.0, 20.5);
  private forceCamSnap = true;
  private focusCam = {
    active: false,
    target: new THREE.Vector3(),
    camPos: new THREE.Vector3(),
  };
  // Dedicated multi-shot camera rail used for the final victory sequence.
  private cinematicCam = {
    active: false,
    elapsed: 0,
    duration: 1,
    fromPosition: new THREE.Vector3(),
    toPosition: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  };
  private paused = false;

  private ringBursts: RingBurst[] = [];
  private tempEffects: TempEffect[] = [];
  private waitTimers: Array<{ remaining: number; resolve: () => void }> = [];
  private portalPulseTimer = 0;
  private portalPulsePos = new THREE.Vector3();
  private currentTheme: LevelTheme | null = null;
  private activeBossModel: THREE.Group | null = null;
  private contactShadowTex: THREE.CanvasTexture;
  private resizeObserver: ResizeObserver;
  private onContextLost?: () => void;

  constructor(container: HTMLElement, onContextLost?: () => void) {
    this.container = container;
    this.onContextLost = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, width < 700 ? 1.35 : 1.75));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextLost?.();
    });

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.scene.fog = null;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const initCamZ = this.computeCameraDistance(width / height);
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 420);
    // A subtle 3/4 angle gives the board real depth without sacrificing tile readability.
    this.camera.position.set(0, initCamZ * 0.68, initCamZ * 0.733);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enabled = true;
    this.controls.dampingFactor = 0.075;
    this.controls.minDistance = initCamZ * 0.72;
    this.controls.maxDistance = initCamZ * 1.52;
    // Keep the camera above the tabletop: the board can be inspected from
    // shallow to steep angles without ever flipping underneath the arena.
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = 1.22;
    this.controls.screenSpacePanning = false;
    this.controls.panSpeed = 0.95;
    this.controls.zoomSpeed = 0.45;
    this.controls.rotateSpeed = 0.7;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    this.controls.addEventListener('start', () => {
      this.userInteracting = true;
      this.focusCam.active = false;
      this.activeEventTileNum = null;
    });

    this.clock = new THREE.Clock();
    this.contactShadowTex = createContactShadowTexture();

    this.setupLights();
    // Board meshes are authored on the XZ tabletop plane; keep the board horizontal.
    this.scene.add(this.environmentGroup);
    this.environmentGroup.position.set(0, -0.02, 0);
    this.environmentGroup.visible = false;
    this.scene.add(this.boardGroup);
    this.scene.add(this.effectsGroup);

    this.initTokenContainers();
    this.rebuildTokenVisuals('savanna_lion', 0xe7a52d, 0xffe7a0);
    this.buildDice();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('resize', this.handleResize);

    this.startLoop();
  }

  private computeCameraDistance(aspect: number): number {
    const halfTan = Math.tan(THREE.MathUtils.degToRad(21));
    if (aspect < 1) {
      const safeAspect = Math.max(0.42, aspect);
      return Math.max(73, 16.0 / (halfTan * safeAspect));
    }
    return Math.max(42, 15.9 / halfTan);
  }

  private setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xe4efff, 0x283047, 1.04);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe4b8, 1.86);
    this.keyLight.position.set(6, 10, 34);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set((this.container.clientWidth || window.innerWidth) < 700 ? 1024 : 2048, (this.container.clientWidth || window.innerWidth) < 700 ? 1024 : 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    const d = 22;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x9bcfff, 0.88);
    this.rimLight.position.set(-16, 12, -20);
    this.scene.add(this.rimLight);
  }

  private initTokenContainers() {
    const createShadow = () => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, 2.15),
        new THREE.MeshBasicMaterial({
          map: this.contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.62,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.015;
      return m;
    };

    this.playerContactShadow = createShadow();
    this.playerToken.add(this.playerContactShadow);

    // Dedicated player-only glow ring: keeps the selected animal visually
    // anchored to its tile without adding another heavy shadow-casting mesh.
    const playerAuraGeo = new THREE.RingGeometry(0.66, 0.82, 48);
    playerAuraGeo.rotateX(-Math.PI / 2);
    const playerAuraMat = new THREE.MeshBasicMaterial({
      color: 0x38d9ff,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const playerAura = new THREE.Mesh(playerAuraGeo, playerAuraMat);
    playerAura.position.y = 0.025;
    playerAura.renderOrder = 2;
    this.playerToken.add(playerAura);
    this.playerToken.add(this.playerVisual);
    this.scene.add(this.playerToken);

    const shieldGeo = new THREE.SphereGeometry(1.32, 24, 18);
    const shieldMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      depthWrite: false,
    });
    this.shieldBubble = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldBubble.position.y = 0.96;
    this.shieldBubble.visible = false;
    this.playerToken.add(this.shieldBubble);

    const mudGeo = new THREE.TorusGeometry(0.95, 0.14, 8, 22);
    mudGeo.rotateX(Math.PI / 2);
    const mudMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.9,
      metalness: 0.05,
    });
    this.playerMudRing = new THREE.Mesh(mudGeo, mudMat);
    this.playerMudRing.position.y = 0.12;
    this.playerMudRing.visible = false;
    this.playerToken.add(this.playerMudRing);

    this.rivalContactShadow = createShadow();
    this.rivalToken.add(this.rivalContactShadow);
    this.rivalToken.add(this.rivalVisual);
    this.scene.add(this.rivalToken);

    this.rivalMudRing = new THREE.Mesh(mudGeo, mudMat);
    this.rivalMudRing.position.y = 0.12;
    this.rivalMudRing.visible = false;
    this.rivalToken.add(this.rivalMudRing);

    this.freezeCage = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.65,
      roughness: 0.15,
      metalness: 0.3,
    });
    const iceRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.08, 8, 6), iceMat);
    iceRing.rotation.x = Math.PI / 2;
    iceRing.position.y = 0.68;
    this.freezeCage.add(iceRing);
    for (let i = 0; i < 6; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.05, 4), iceMat);
      const ang = (i / 6) * Math.PI * 2;
      shard.position.set(Math.cos(ang) * 0.98, 0.68, Math.sin(ang) * 0.98);
      shard.rotation.z = -Math.cos(ang) * 0.2;
      shard.rotation.x = Math.sin(ang) * 0.2;
      this.freezeCage.add(shard);
    }
    this.freezeCage.visible = false;
    this.rivalToken.add(this.freezeCage);
  }

  private clearGroupChildren(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }
  }

  private buildRivalGladiatorPiece(): THREE.Group {
    const piece = new THREE.Group();

    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e1b2e,
      emissive: 0x450a0a,
      emissiveIntensity: 0.35,
      roughness: 0.24,
      metalness: 0.55,
      clearcoat: 0.85,
    });
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.65,
    });
    const visorMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.14, 8), crimsonMat);
    base1.position.y = 0.07;
    base1.castShadow = true;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.12, 8), obsidianMat);
    base2.position.y = 0.2;
    base2.castShadow = true;

    const armor = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.62, 8), obsidianMat);
    armor.position.y = 0.56;
    armor.castShadow = true;

    const shoulderGeo = new THREE.ConeGeometry(0.19, 0.34, 4);
    const shL = new THREE.Mesh(shoulderGeo, crimsonMat);
    shL.position.set(-0.42, 0.82, 0);
    shL.rotation.z = 0.65;
    const shR = new THREE.Mesh(shoulderGeo, crimsonMat);
    shR.position.set(0.42, 0.82, 0);
    shR.rotation.z = -0.65;

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 8), obsidianMat);
    helm.position.y = 1.04;
    helm.castShadow = true;

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.12), visorMat);
    visor.position.set(0, 1.04, 0.22);

    const hornGeo = new THREE.ConeGeometry(0.08, 0.34, 4);
    const hornL = new THREE.Mesh(hornGeo, crimsonMat);
    hornL.position.set(-0.2, 1.28, -0.02);
    hornL.rotation.z = 0.35;
    const hornR = new THREE.Mesh(hornGeo, crimsonMat);
    hornR.position.set(0.2, 1.28, -0.02);
    hornR.rotation.z = -0.35;

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), crimsonMat);
    crest.position.y = 1.38;
    crest.name = 'crest';

    piece.add(base1, base2, armor, shL, shR, helm, visor, hornL, hornR, crest);
    piece.scale.setScalar(2.02);
    return piece;
  }

  public setComboStreak(streak: number) {
    this.comboStreak = Math.max(0, Math.min(12, Math.floor(streak)));
  }

  public setPlayerTokenStyle(
    style: TokenStyleId,
    primaryHex: number,
    accentHex: number
  ) {
    this.currentPlayerStyle = style;
    this.currentPlayerPrimary = primaryHex;
    this.currentPlayerAccent = accentHex;
    this.rebuildTokenVisuals(style, primaryHex, accentHex);
  }

  private createImportedTokenPiece(template: THREE.Group): THREE.Group {
    const piece = cloneSkeleton(template);
    piece.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry = mesh.geometry.clone();
      const sourceMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const clonedMaterials = sourceMaterials.map((sourceMaterial) => sourceMaterial.clone());
      mesh.material = Array.isArray(mesh.material) ? clonedMaterials : clonedMaterials[0];
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
    });

    piece.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(piece);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);

    piece.position.set(-center.x, -bounds.min.y, -center.z);
    const normalized = new THREE.Group();
    normalized.add(piece);
    // Creature tokens share a measured tile footprint: slightly compact enough
    // to leave a visible tile margin, while preserving a readable heroic silhouette.
    // Lion and tiger receive the same normalization so neither dominates the rival.
    const tokenHeight = 2.28;
    normalized.scale.setScalar(tokenHeight / height);
    normalized.scale.x *= 1.045;
    normalized.scale.z *= 1.045;
    normalized.position.y = 0;
    // 3/4 presentation: reveal the animal's body, mane and tail from the board camera.
    normalized.rotation.y = 0;
    return normalized;
  }

  private loadPlayerBoardToken(style: TokenStyleId, requestId: number) {
    const assetPaths: Partial<Record<TokenStyleId, string>> = {
      savanna_lion: '/assets/african-lion.glb',
      crown_rook: '/assets/african-elephant.glb',
      storm_falcon: '/assets/arctic-fox.glb',
      astral_wolf: '/assets/black-leopard.glb',
      chrono_monarch: '/assets/chimpanzee.glb',
      giant_panda_cub: '/assets/giant-panda-cub.glb',
      titan_golem: '/assets/giant-tortoise.glb',
      abyss_hydra: '/assets/king-cobra.glb',
      mandrill_monkey: '/assets/mandrill-monkey.glb',
      swift_fox: '/assets/red-fox.glb',
      solar_phoenix: '/assets/snowy-owl.glb',
      sky_dragon: '/assets/white-tiger.glb',
    };
    const assetPath = assetPaths[style];
    if (!assetPath) return;

    let assetPromise = this.tokenAssetPromises.get(style);
    if (!assetPromise) {
      assetPromise = this.tokenGltfLoader.loadAsync(assetPath).then((gltf) => ({ scene: gltf.scene, animations: gltf.animations }));
      this.tokenAssetPromises.set(style, assetPromise);
      assetPromise.catch((error) => {
        this.tokenAssetPromises.delete(style);
        console.error('Player token GLB failed to load:', assetPath, error);
      });
    }

    assetPromise.then((asset) => {
      if (this.disposed || requestId !== this.tokenVisualRequestId || this.currentPlayerStyle !== style) return;
      this.playerTokenMixer?.stopAllAction();
      this.playerTokenMixer = null;
      this.clearGroupChildren(this.playerVisual);
      const importedPiece = this.createImportedTokenPiece(asset.scene);
      this.playerVisual.add(importedPiece);
      if (asset.animations.length > 0) {
        this.playerTokenMixer = new THREE.AnimationMixer(importedPiece);
        const idleClip = asset.animations.find((clip) => /idle|stand|breath|rest/i.test(clip.name)) ?? asset.animations[0];
        const moveClip = asset.animations.find((clip) => /walk|run|move|gait|step|locomotion|travel/i.test(clip.name) && clip !== idleClip)
          ?? asset.animations.find((clip) => clip !== idleClip && clip.duration >= 0.45)
          ?? null;
        this.playerIdleAction = this.playerTokenMixer.clipAction(idleClip);
        this.playerIdleAction.reset().setEffectiveWeight(1).play();
        this.playerMoveAction = moveClip ? this.playerTokenMixer.clipAction(moveClip) : null;
        if (this.playerMoveAction) this.playerMoveAction.reset().setEffectiveWeight(0).play();
        this.playerActionMoving = false;
        console.info(`Loaded ${asset.animations.length} GLB animation(s) for ${style}; idle=${idleClip.name}, move=${moveClip?.name ?? 'procedural hop'}.`);
      } else {
        console.info(`No embedded GLB animation clips found for ${style}; procedural movement remains active.`);
      }
      this.playerVisual.visible = true;
    }).catch(() => {
      // Keep the player slot clean rather than showing a retired procedural avatar.
    });
  }

  private rebuildTokenVisuals(
    playerStyle: TokenStyleId,
    playerPrimary: number,
    playerAccent: number
  ) {
    const requestId = ++this.tokenVisualRequestId;
    this.playerTokenMixer?.stopAllAction();
    this.rivalTokenMixer?.stopAllAction();
    this.playerTokenMixer = null;
    this.playerIdleAction = null;
    this.playerMoveAction = null;
    this.playerActionMoving = false;
    this.rivalTokenMixer = null;
    this.rivalIdleAction = null;
    this.rivalMoveAction = null;
    this.rivalActionMoving = false;
    this.clearGroupChildren(this.playerVisual);
    this.clearGroupChildren(this.rivalVisual);

    // Every player avatar is now loaded from its matching GLB. No legacy sculpted fallback.
    this.playerVisual.visible = false;
    this.loadPlayerBoardToken(playerStyle, requestId);

    this.rivalVisual.visible = false;
    this.loadRivalBoardToken(requestId);
  }


  /**
   * The rival is a creature champion, not the retired placeholder gladiator.
   * Its own GLB mixer is driven independently so both sides animate during turns.
   */
  private loadRivalBoardToken(requestId: number) {
    const assetPath = '/assets/white-tiger.glb';
    let assetPromise = this.tokenAssetPromises.get('sky_dragon');
    if (!assetPromise) {
      assetPromise = this.tokenGltfLoader.loadAsync(assetPath).then((gltf) => ({
        scene: gltf.scene,
        animations: gltf.animations,
      }));
      this.tokenAssetPromises.set('sky_dragon', assetPromise);
      assetPromise.catch((error) => {
        this.tokenAssetPromises.delete('sky_dragon');
        console.error('Rival creature GLB failed to load:', assetPath, error);
      });
    }
    assetPromise.then((asset) => {
      if (this.disposed || requestId !== this.tokenVisualRequestId) return;
      this.rivalTokenMixer?.stopAllAction();
      this.rivalTokenMixer = null;
      this.clearGroupChildren(this.rivalVisual);
      const rivalPiece = this.createImportedTokenPiece(asset.scene);
      this.rivalVisual.add(rivalPiece);
      if (asset.animations.length > 0) {
        this.rivalTokenMixer = new THREE.AnimationMixer(rivalPiece);
        const idleClip = asset.animations.find((clip) => /idle|stand|breath|rest/i.test(clip.name)) ?? asset.animations[0];
        const moveClip = asset.animations.find((clip) => /walk|run|move|gait|step|locomotion|travel/i.test(clip.name) && clip !== idleClip)
          ?? asset.animations.find((clip) => clip !== idleClip && clip.duration >= 0.45)
          ?? null;
        this.rivalIdleAction = this.rivalTokenMixer.clipAction(idleClip);
        this.rivalIdleAction.reset().setEffectiveWeight(1).play();
        this.rivalMoveAction = moveClip ? this.rivalTokenMixer.clipAction(moveClip) : null;
        if (this.rivalMoveAction) this.rivalMoveAction.reset().setEffectiveWeight(0).play();
      }
      this.rivalVisual.visible = true;
    }).catch(() => {
      // Keep the rival slot clear if the optional creature asset cannot be loaded.
    });
  }

  private createDieMeshGroup(owner: TurnOwner): THREE.Group {
    const group = new THREE.Group();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const faceOrder = [3, 4, 1, 6, 2, 5];
    const faceMaterials = faceOrder.map(
      (v) =>
        new THREE.MeshPhysicalMaterial({
          map: createDiceFaceTexture(v, maxAniso, owner),
          roughness: owner === 'player' ? 0.18 : 0.25,
          metalness: owner === 'player' ? 0.08 : 0.22,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
        })
    );

    const coreGeo = new THREE.BoxGeometry(1.22, 1.22, 1.22);
    const coreMesh = new THREE.Mesh(coreGeo, faceMaterials);
    coreMesh.castShadow = true;
    group.add(coreMesh);

    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.25, 1.25, 1.25));
    const edgeMat = new THREE.LineBasicMaterial({
      color: owner === 'player' ? 0x22d3ee : 0xf97316,
    });
    group.add(new THREE.LineSegments(edgeGeo, edgeMat));
    group.visible = false;
    return group;
  }

  private buildDice() {
    this.playerDiceGroup = this.createDieMeshGroup('player');
    this.rivalDiceGroup = this.createDieMeshGroup('rival');
    this.scene.add(this.playerDiceGroup);
    this.scene.add(this.rivalDiceGroup);
  }

  public loadLevel(tiles: TileData[], theme: LevelTheme) {
    this.tiles = tiles;
    this.currentTheme = theme;
    // Biome-tinted atmospheric depth separates the board, landmarks and far horizon.
    // Keep density restrained so every tile number stays crisp and readable.
    this.scene.fog = new THREE.FogExp2(
      theme.fogHex,
      Math.min(0.0048, Math.max(0.0018, theme.fogDensity * 0.42))
    );
    // Each ten-level world gets its own cinematic lighting palette.
    this.keyLight.color.setHex(theme.keyLightHex);
    this.keyLight.intensity = theme.keyLightIntensity;
    this.hemiLight.color.setHex(theme.hemiSkyHex);
    this.hemiLight.groundColor.setHex(theme.hemiGroundHex);
    this.hemiLight.intensity = 1.08;
    this.rimLight.color.setHex(theme.rimLightHex);
    this.rimLight.intensity = 0.96;
    this.applyCleanBackground(theme.id);
    this.loadWorldEnvironment(theme);
    this.rebuildBoardMeshes(tiles, theme);
    this.loadTreasureChestModels(tiles);
    // Keep the perimeter silhouette clean: the imported arch kit contains
    // detached decorative pieces that read as floating corner blocks at phone scale.
    // The continuous royal frame and its integrated corner details are built procedurally.
    this.rebuildTokenVisuals(
      this.currentPlayerStyle,
      this.currentPlayerPrimary,
      this.currentPlayerAccent
    );
    this.resetTokenPositions();
  }

  /**
   * Loads one of the repository's real environment GLBs as distant scenery.
   * These are complete architectural scenes, not board-base or tile assets.
   * Only one is shown at a time and the 10x10 playable board stays untouched.
   */
  private loadWorldEnvironment(theme: LevelTheme) {
    const sceneryByStyle: Record<LevelTheme['sceneryStyle'], string[]> = {
      savanna: [
        '/assets/board/scene-decor/nature/tree_A.glb',
        '/assets/board/scene-decor/nature/tree_oak.glb',
        '/assets/board/scene-decor/nature/bush_large.glb',
        '/assets/board/scene-decor/nature/rock-cluster-01.glb',
        '/assets/board/scene-decor/nature/tree_A.glb',
        '/assets/board/scene-decor/nature/bush_large.glb',
        '/assets/board/scene-decor/medieval-kingdom/Tower_A.glb',
        '/assets/board/scene-decor/medieval-kingdom/Church.glb',
        '/assets/board/scene-decor/medieval-kingdom/stone-wall-tower-01.glb',
        '/assets/board/scene-decor/nature/tree_B.glb',
      ],
      jungle: [
        '/assets/board/scene-decor/nature/hill_treeA.glb',
        '/assets/board/scene-decor/nature/tree_1.glb',
        '/assets/board/scene-decor/nature/bush3_1.glb',
        '/assets/board/scene-decor/nature/rock-cluster-01.glb',
        '/assets/board/scene-decor/nature/grass_1.glb',
        '/assets/board/scene-decor/nature/tree_1.glb',
        '/assets/board/scene-decor/medieval-kingdom/Bridge_A.glb',
        '/assets/board/scene-decor/ruins-details/Statue_stage.glb',
        '/assets/board/scene-decor/nature/dead_tree_2.glb',
        '/assets/board/scene-decor/nature/hill_treeB.glb',
      ],
      comic: [
        '/assets/board/scene-decor/ruins-details/ruined-wall.glb',
        '/assets/board/scene-decor/ruins-details/broken-column.glb',
        '/assets/board/scene-decor/ruins-details/Statue_Fox.glb',
        '/assets/board/scene-decor/ruins-details/stone-lantern.glb',
        '/assets/board/scene-decor/ruins-details/broken-column.glb',
        '/assets/board/scene-decor/ruins-details/ruined-wall.glb',
        '/assets/board/architecture/Arch_Gothic.glb',
        '/assets/board/scene-decor/ruins-details/SKULL.glb',
        '/assets/board/scene-decor/ruins-details/Candles_1.glb',
        '/assets/board/scene-decor/ruins-details/rubble-pile.glb',
      ],
      temple: [
        '/assets/board/scene-decor/ruins-details/Statue_stage.glb',
        '/assets/board/scene-decor/ruins-details/Statue_Fox.glb',
        '/assets/board/scene-decor/ruins-details/ruined-wall.glb',
        '/assets/board/scene-decor/ruins-details/tourch.glb',
        '/assets/board/scene-decor/ruins-details/Candles_2.glb',
        '/assets/board/scene-decor/ruins-details/broken-column.glb',
        '/assets/board/architecture/Arch_Round.glb',
        '/assets/board/architecture/Arch_Gothic_RoundColumn.glb',
        '/assets/board/architecture/Wall_Overgrown.glb',
        '/assets/board/scene-decor/ruins-details/tourch.glb',
      ],
      canyon: [
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/Rock_A.glb',
        '/assets/board/scene-decor/nature/dead_tree_1.glb',
        '/assets/board/scene-decor/nature/rock_large.glb',
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/Rock_A.glb',
        '/assets/board/architecture/Arch_Gothic.glb',
        '/assets/board/architecture/Wall_Broken.glb',
        '/assets/board/scene-decor/ruins-details/Statue_stage.glb',
        '/assets/board/scene-decor/nature/dead_tree_3.glb',
      ],
      village: [
        '/assets/board/scene-decor/village-details/medieval-cottage-01.glb',
        '/assets/board/scene-decor/village-details/market-stall-01.glb',
        '/assets/board/scene-decor/village-details/stone-well-01.glb',
        '/assets/board/scene-decor/village-details/wooden-cart-01.glb',
        '/assets/board/scene-decor/village-details/lamp_post.glb',
        '/assets/board/scene-decor/village-details/medieval-cottage-01.glb',
        '/assets/board/scene-decor/medieval-kingdom/Church.glb',
        '/assets/board/scene-decor/medieval-kingdom/watchtower-01.glb',
        '/assets/board/scene-decor/village-details/blacksmith-forge-01.glb',
        '/assets/board/scene-decor/village-details/wooden-fence-01.glb',
      ],
      pirate: [
        '/assets/board/scene-decor/medieval-kingdom/Bridge_A.glb',
        '/assets/board/scene-decor/medieval-kingdom/Market.glb',
        '/assets/board/scene-decor/medieval-kingdom/bridge.glb',
        '/assets/board/scene-decor/medieval-kingdom/flag_round.glb',
        '/assets/board/scene-decor/medieval-kingdom/house_shop.glb',
        '/assets/board/scene-decor/medieval-kingdom/Bridge_A.glb',
        '/assets/board/scene-decor/medieval-kingdom/Wall_Gate.glb',
        '/assets/board/scene-decor/medieval-kingdom/stone-wall-tower-01.glb',
        '/assets/board/scene-decor/medieval-kingdom/house_stone.glb',
        '/assets/board/scene-decor/medieval-kingdom/flag_gothic.glb',
      ],
      aurora: [
        '/assets/board/scene-decor/nature/pine-tree-01.glb',
        '/assets/board/scene-decor/nature/tree_birch.glb',
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/rock_large.glb',
        '/assets/board/scene-decor/nature/bush_small.glb',
        '/assets/board/scene-decor/nature/pine-tree-01.glb',
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/dead_tree_1.glb',
        '/assets/board/scene-decor/nature/rock-cluster-01.glb',
        '/assets/board/scene-decor/nature/tree_pine.glb',
      ],
      sky: [
        '/assets/board/scene-decor/medieval-kingdom/Castle_Blue.glb',
        '/assets/board/scene-decor/medieval-kingdom/Tower_A.glb',
        '/assets/board/scene-decor/medieval-kingdom/Church.glb',
        '/assets/board/scene-decor/medieval-kingdom/Wall_Gate.glb',
        '/assets/board/scene-decor/medieval-kingdom/flag_blue.glb',
        '/assets/board/scene-decor/medieval-kingdom/flag_gothic.glb',
      ],
      arcade: [
        '/assets/board/scene-decor/medieval-kingdom/Castle_Blue.glb',
        '/assets/board/scene-decor/medieval-kingdom/Tower_A.glb',
        '/assets/board/scene-decor/medieval-kingdom/Church.glb',
        '/assets/board/scene-decor/medieval-kingdom/Wall_Gate.glb',
        '/assets/board/scene-decor/medieval-kingdom/flag_blue.glb',
        '/assets/board/scene-decor/medieval-kingdom/flag_gothic.glb',
      ],
      ruins: [
        '/assets/board/scene-decor/ruins-details/ruined-wall.glb',
        '/assets/board/scene-decor/ruins-details/broken-column.glb',
        '/assets/board/scene-decor/ruins-details/rubble-pile.glb',
        '/assets/board/scene-decor/ruins-details/SKULL.glb',
        '/assets/board/scene-decor/ruins-details/tourch.glb',
        '/assets/board/scene-decor/ruins-details/broken-column.glb',
      ],
      volcanic: [
        '/assets/board/scene-decor/ruins-details/ruined-wall.glb',
        '/assets/board/scene-decor/ruins-details/stone-lantern.glb',
        '/assets/board/scene-decor/ruins-details/rubble-pile.glb',
        '/assets/board/scene-decor/ruins-details/tourch.glb',
        '/assets/board/scene-decor/ruins-details/Candles_1.glb',
        '/assets/board/scene-decor/ruins-details/stone-lantern.glb',
        '/assets/board/architecture/Arch_Gothic.glb',
        '/assets/board/architecture/Wall_Broken.glb',
        '/assets/board/scene-decor/ruins-details/SKULL.glb',
        '/assets/board/scene-decor/ruins-details/broken-column.glb',
      ],
      crystal: [
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/pine-tree-01.glb',
        '/assets/board/scene-decor/nature/tree_birch.glb',
        '/assets/board/scene-decor/nature/rock_large.glb',
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/pine-tree-01.glb',
        '/assets/board/scene-decor/nature/Mountain_A.glb',
        '/assets/board/scene-decor/nature/rock_large.glb',
        '/assets/board/scene-decor/nature/tree_birch.glb',
        '/assets/board/scene-decor/nature/bush_small.glb',
      ],
    };
    // Level 1 keeps its own Ancient Sky Kingdom architecture. Its landmarks
    // belong beyond the far end of the board, directly in front of Tile 100 —
    // never behind the Tile-1 / Go To Start end. Other levels keep their biome sets.
    const isStartLevel = theme.id === 1;
    const basePaths = sceneryByStyle[theme.sceneryStyle] ?? sceneryByStyle.arcade;
    const levelAssetOffset = (theme.id - 1) % basePaths.length;
    // Use the same visible U-shaped placement density in every world.
    // Repeat biome-appropriate assets as needed; keep the open area beyond the
    // outer scenic line empty so orbiting never reveals a hidden rear clutter row.
    const paths = Array.from(
      { length: 18 },
      (_, index) => basePaths[(index + levelAssetOffset) % basePaths.length]
    );
    const requestId = ++this.environmentRequestId;
    this.clearGroupChildren(this.environmentGroup);
    this.worldGroundTexture?.dispose();
    this.worldGroundTexture = null;
    this.worldSkyTexture?.dispose();
    this.worldSkyTexture = null;
    this.environmentGroup.visible = false;

    // Generate a lightweight biome-specific surface texture. This is a real
    // repeating material map (not a flat color swap), with different detail
    // language for jungle, desert, frost, ruins and volcanic worlds.
    const surfaceCanvas = document.createElement('canvas');
    surfaceCanvas.width = 384;
    surfaceCanvas.height = 384;
    const surfaceContext = surfaceCanvas.getContext('2d');
    if (surfaceContext) {
      const image = surfaceContext.createImageData(384, 384);
      let seed = (theme.id * 7919 + theme.bgHex) >>> 0;
      const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < image.data.length; i += 4) {
        const shade = 218 + Math.floor(random() * 37);
        image.data[i] = shade;
        image.data[i + 1] = shade;
        image.data[i + 2] = shade;
        image.data[i + 3] = 255;
      }
      surfaceContext.putImageData(image, 0, 0);
      const style = theme.sceneryStyle;
      const detailColor =
        style === 'jungle' || style === 'savanna' ? 'rgba(35,75,42,.18)' :
        style === 'canyon' || style === 'volcanic' ? 'rgba(75,30,18,.22)' :
        style === 'aurora' || style === 'crystal' ? 'rgba(180,235,255,.32)' :
        style === 'temple' || style === 'ruins' ? 'rgba(65,48,76,.2)' :
        'rgba(70,90,100,.18)';
      surfaceContext.strokeStyle = detailColor;
      surfaceContext.fillStyle = detailColor;
      if (style === 'canyon' || style === 'volcanic') {
        for (let i = 0; i < 34; i++) {
          const y = random() * 384;
          surfaceContext.lineWidth = 1 + random() * 3;
          surfaceContext.beginPath();
          surfaceContext.moveTo(0, y);
          surfaceContext.bezierCurveTo(110, y - 18, 250, y + 22, 384, y + (random() - .5) * 28);
          surfaceContext.stroke();
        }
      } else if (style === 'aurora' || style === 'crystal') {
        for (let i = 0; i < 150; i++) {
          const x = random() * 384, y = random() * 384, r = 1 + random() * 5;
          surfaceContext.beginPath();
          surfaceContext.moveTo(x, y - r);
          surfaceContext.lineTo(x + r, y);
          surfaceContext.lineTo(x, y + r);
          surfaceContext.lineTo(x - r, y);
          surfaceContext.closePath();
          surfaceContext.fill();
        }
      } else {
        for (let i = 0; i < 260; i++) {
          const x = random() * 384, y = random() * 384, r = 1 + random() * 4;
          surfaceContext.beginPath();
          surfaceContext.arc(x, y, r, 0, Math.PI * 2);
          surfaceContext.fill();
        }
      }
    }
    const surfaceTexture = new THREE.CanvasTexture(surfaceCanvas);
    surfaceTexture.colorSpace = THREE.SRGBColorSpace;
    surfaceTexture.wrapS = THREE.RepeatWrapping;
    surfaceTexture.wrapT = THREE.RepeatWrapping;
    surfaceTexture.repeat.set(13, 13);
    surfaceTexture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.worldGroundTexture = surfaceTexture;

    // A level-specific panoramic gradient replaces the generic blue starfield.
    // It is lightweight, follows camera rotation naturally and fills the horizon
    // even when the player orbits to the back corners of the arena.
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512;
    skyCanvas.height = 256;
    const skyContext = skyCanvas.getContext('2d');
    if (skyContext) {
      const gradient = skyContext.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, theme.skyTop);
      gradient.addColorStop(0.52, theme.bgHex ? `#${theme.bgHex.toString(16).padStart(6, '0')}` : theme.skyTop);
      gradient.addColorStop(1, theme.skyBottom);
      skyContext.fillStyle = gradient;
      skyContext.fillRect(0, 0, 512, 256);
      const haze = skyContext.createRadialGradient(256, 176, 8, 256, 176, 210);
      haze.addColorStop(0, 'rgba(255,238,190,0.26)');
      haze.addColorStop(1, 'rgba(255,238,190,0)');
      skyContext.fillStyle = haze;
      skyContext.fillRect(0, 0, 512, 256);

      // Cinematic horizon layers stop the arena from reading as a plain colour
      // card. These are baked into one tiny sky texture for mobile GPU efficiency.
      const style = theme.sceneryStyle;
      const horizon = skyContext.createLinearGradient(0, 150, 0, 256);
      horizon.addColorStop(0, 'rgba(5,12,30,0)');
      horizon.addColorStop(1, style === 'jungle' ? 'rgba(7,42,30,.72)' :
        style === 'canyon' || style === 'volcanic' ? 'rgba(48,18,15,.72)' :
        style === 'aurora' || style === 'crystal' ? 'rgba(9,40,63,.66)' :
        style === 'temple' || style === 'ruins' ? 'rgba(27,17,43,.72)' :
        'rgba(13,30,55,.62)');
      skyContext.fillStyle = horizon;
      skyContext.fillRect(0, 145, 512, 111);

      // Distant mountain / canopy silhouette with a soft atmospheric edge.
      skyContext.beginPath();
      skyContext.moveTo(0, 204);
      for (let x = 0; x <= 512; x += 16) {
        const wave = Math.sin(x * 0.021 + theme.id * 0.7) * 12 +
          Math.sin(x * 0.047 + theme.id) * 7;
        const ridge = style === 'jungle' ? 190 + wave :
          style === 'canyon' || style === 'volcanic' ? 168 + wave :
          style === 'aurora' || style === 'crystal' ? 174 + wave :
          183 + wave;
        skyContext.lineTo(x, ridge);
      }
      skyContext.lineTo(512, 256);
      skyContext.lineTo(0, 256);
      skyContext.closePath();
      skyContext.fillStyle = style === 'jungle' ? 'rgba(5,48,34,.48)' :
        style === 'canyon' || style === 'volcanic' ? 'rgba(65,28,22,.46)' :
        style === 'aurora' || style === 'crystal' ? 'rgba(17,58,78,.42)' :
        style === 'temple' || style === 'ruins' ? 'rgba(42,28,55,.46)' :
        'rgba(22,43,68,.42)';
      skyContext.fill();

      // Layered atmospheric bands give every biome a cinematic horizon.
      // Drawn into the existing small sky texture so mobile GPU cost stays low.
      const farHaze = style === 'jungle' ? 'rgba(115,205,145,.20)' :
        style === 'canyon' || style === 'volcanic' ? 'rgba(255,154,91,.20)' :
        style === 'aurora' || style === 'crystal' ? 'rgba(120,232,255,.22)' :
        style === 'temple' || style === 'ruins' ? 'rgba(202,151,255,.18)' :
        'rgba(151,205,255,.18)';
      const distantRidge = skyContext.createLinearGradient(0, 150, 0, 218);
      distantRidge.addColorStop(0, 'rgba(255,255,255,0)');
      distantRidge.addColorStop(1, farHaze);
      skyContext.fillStyle = distantRidge;
      skyContext.beginPath();
      skyContext.moveTo(0, 190);
      for (let x = 0; x <= 512; x += 12) {
        const wave = Math.sin(x * .018 + theme.id) * 10 + Math.sin(x * .039 + theme.id * .4) * 5;
        skyContext.lineTo(x, 177 + wave);
      }
      skyContext.lineTo(512, 225);
      skyContext.lineTo(0, 225);
      skyContext.closePath();
      skyContext.fill();

      // Long, soft cloud ribbons create scale without obscuring the arena.
      for (let band = 0; band < 4; band++) {
        const y = 52 + band * 24 + (theme.id % 3) * 5;
        const cloud = skyContext.createLinearGradient(0, y, 512, y + 8);
        cloud.addColorStop(0, 'rgba(255,255,255,0)');
        cloud.addColorStop(.28, farHaze);
        cloud.addColorStop(.72, 'rgba(255,255,255,.08)');
        cloud.addColorStop(1, 'rgba(255,255,255,0)');
        skyContext.strokeStyle = cloud;
        skyContext.lineWidth = band % 2 === 0 ? 8 : 4;
        skyContext.beginPath();
        skyContext.moveTo(-10, y + 7);
        skyContext.bezierCurveTo(118, y - 13, 286, y + 18, 522, y - 4);
        skyContext.stroke();
      }

      // Biome signature in the sky: aurora curtains, ember trails or jungle mist.
      if (style === 'aurora' || style === 'crystal') {
        for (let ribbon = 0; ribbon < 3; ribbon++) {
          const x = 80 + ribbon * 145;
          const aurora = skyContext.createLinearGradient(x, 12, x + 90, 155);
          aurora.addColorStop(0, 'rgba(80,255,220,0)');
          aurora.addColorStop(.48, 'rgba(89,245,222,.18)');
          aurora.addColorStop(1, 'rgba(104,160,255,0)');
          skyContext.fillStyle = aurora;
          skyContext.beginPath();
          skyContext.moveTo(x, 8);
          skyContext.quadraticCurveTo(x + 72, 62, x + 30, 154);
          skyContext.quadraticCurveTo(x + 92, 82, x + 90, 8);
          skyContext.closePath();
          skyContext.fill();
        }
      } else if (style === 'volcanic' || style === 'canyon') {
        for (let ember = 0; ember < 34; ember++) {
          const x = (ember * 97 + theme.id * 31) % 512;
          const y = 92 + (ember * 37) % 100;
          skyContext.fillStyle = `rgba(255,190,112,${ember % 3 === 0 ? .48 : .2})`;
          skyContext.fillRect(x, y, ember % 4 === 0 ? 2 : 1, ember % 4 === 0 ? 2 : 1);
        }
      } else if (style === 'jungle' || style === 'savanna') {
        const mist = skyContext.createLinearGradient(0, 150, 0, 218);
        mist.addColorStop(0, 'rgba(220,255,194,0)');
        mist.addColorStop(.55, 'rgba(220,255,194,.13)');
        mist.addColorStop(1, 'rgba(220,255,194,0)');
        skyContext.fillStyle = mist;
        skyContext.fillRect(0, 145, 512, 75);
      }

      // A restrained celestial disc and fine stars add depth without visual noise.
      const orbX = 385 - (theme.id % 4) * 34;
      const orbY = 74 + (theme.id % 3) * 13;
      const orb = skyContext.createRadialGradient(orbX, orbY, 2, orbX, orbY, 42);
      orb.addColorStop(0, 'rgba(255,244,211,.82)');
      orb.addColorStop(.18, 'rgba(255,222,157,.28)');
      orb.addColorStop(1, 'rgba(255,222,157,0)');
      skyContext.fillStyle = orb;
      skyContext.fillRect(orbX - 44, orbY - 44, 88, 88);
      for (let i = 0; i < 92; i++) {
        const sx = (i * 73 + theme.id * 29) % 512;
        const sy = (i * 41 + theme.id * 17) % 150;
        const radius = i % 11 === 0 ? 1.35 : 0.55;
        skyContext.fillStyle = `rgba(235,246,255,${i % 4 === 0 ? .48 : .22})`;
        skyContext.beginPath();
        skyContext.arc(sx, sy, radius, 0, Math.PI * 2);
        skyContext.fill();
      }
    }
    const skyTexture = new THREE.CanvasTexture(skyCanvas);
    skyTexture.colorSpace = THREE.SRGBColorSpace;
    this.worldSkyTexture = skyTexture;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(145, 40, 24),
      new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    skyDome.name = `level-${theme.id}-sky-dome`;
    skyDome.position.y = 14;
    this.environmentGroup.add(skyDome);

    // A continuous textured biome floor ties the scenery and board into one
    // grounded arena instead of leaving imported props suspended on a flat plane.
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: theme.groundHex,
      map: surfaceTexture,
      roughness: 0.94,
      metalness: 0.025,
      envMapIntensity: 0.18,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(92, 92), groundMaterial);
    ground.name = 'themed-world-ground';
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.68;
    ground.receiveShadow = true;
    this.environmentGroup.add(ground);

    if (theme.id % 20 === 0) {
      const bossRingMat = new THREE.MeshStandardMaterial({ color: theme.deckHex, metalness: 0.62, roughness: 0.34 });
      const bossGlowMat = new THREE.MeshBasicMaterial({ color: theme.rimLightHex, transparent: true, opacity: 0.58 });
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const x = Math.cos(angle) * 25.5;
        const z = Math.sin(angle) * 25.5;
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.3, 0.42, 8), bossRingMat);
        plinth.position.set(x, -0.36, z);
        plinth.castShadow = true;
        this.environmentGroup.add(plinth);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.56, 4.8, 8), bossRingMat);
        pillar.position.set(x, 2.15, z);
        pillar.castShadow = true;
        this.environmentGroup.add(pillar);
        const crown = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.075, 6, 16), bossGlowMat);
        crown.position.set(x, 4.58, z);
        crown.rotation.x = Math.PI / 2;
        this.environmentGroup.add(crown);
      }
    }

    // Low-contrast concentric arena inlays add scale and depth without
    // competing with the 1–100 play path.
    const inlayMaterial = new THREE.MeshBasicMaterial({
      color: theme.deckRimHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    [24, 31, 39].forEach((radius, index) => {
      const inlay = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.045, radius + 0.045, 128),
        inlayMaterial
      );
      inlay.rotation.x = -Math.PI / 2;
      inlay.position.y = -0.665 + index * 0.001;
      inlay.name = 'world-arena-inlay';
      this.environmentGroup.add(inlay);
    });

    Promise.all(paths.map((path) => {
      let promise = this.environmentAssetPromises.get(path);
      if (!promise) {
        promise = this.tokenGltfLoader.loadAsync(path).then((gltf) => gltf.scene);
        this.environmentAssetPromises.set(path, promise);
        promise.catch((error) => {
          this.environmentAssetPromises.delete(path);
          console.warn('Optional level scenery could not be loaded:', path, error);
        });
      }
      return promise.then((template) => ({ path, template })).catch(() => null);
    })).then((loaded) => {
      if (this.disposed || requestId !== this.environmentRequestId) return;
      loaded.forEach((entry, index) => {
        if (!entry) return;
        const model = entry.template.clone(true);
        model.name = `level-${theme.id}-scenery-${index}`;
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry = mesh.geometry.clone();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const clones = materials.map((material) => material.clone());
          mesh.material = Array.isArray(mesh.material) ? clones : clones[0];
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          // Imported GLB bounds can be misleading after nested transforms; keep the
          // eight curated landmarks available to the camera from every orbit angle.
          mesh.frustumCulled = false;
        });

        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        if (bounds.isEmpty()) return;
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
        const isRoyalStage = isStartLevel || theme.sceneryStyle === 'arcade' || theme.sceneryStyle === 'sky';
        const isRoyalFlag = isRoyalStage && index >= 4;
        const isRoyalArchitecture = isRoyalStage && index >= 2 && index < 4;
        const targetSize = isRoyalFlag ? 4.2 : isRoyalArchitecture ? 7.0 : index < 2 ? 8.4 : 5.8;
        const fitScale = Math.min(2.1, targetSize / maxDimension);
        // The final boss architecture is concentrated in the camera-facing foreground.
        // The far/rear side remains clear so the castle silhouettes are visible in normal play.
        // One consistent U-shaped scenic border for Levels 1–100:
        // both board flanks are filled from the Start end toward Tile 100,
        // then the far edge is rounded across the Tile-100 end.
        // Nothing is placed behind this U-shaped line.
        const perimeter = [
          { x: -24.0, z: 15.0, yaw: Math.PI / 2 },
          { x: -24.5, z: 7.0, yaw: Math.PI / 2 },
          { x: -25.0, z: -1.0, yaw: Math.PI / 2 },
          { x: -24.5, z: -9.0, yaw: Math.PI / 2 },
          { x: -23.0, z: -17.0, yaw: Math.PI / 3 },
          { x: -19.0, z: -23.0, yaw: Math.PI / 4 },
          { x: -13.0, z: -27.0, yaw: Math.PI / 6 },
          { x: -7.0, z: -29.0, yaw: Math.PI / 10 },
          { x: 0.0, z: -30.0, yaw: 0 },
          { x: 7.0, z: -29.0, yaw: -Math.PI / 10 },
          { x: 13.0, z: -27.0, yaw: -Math.PI / 6 },
          { x: 19.0, z: -23.0, yaw: -Math.PI / 4 },
          { x: 23.0, z: -17.0, yaw: -Math.PI / 3 },
          { x: 24.5, z: -9.0, yaw: -Math.PI / 2 },
          { x: 25.0, z: -1.0, yaw: -Math.PI / 2 },
          { x: 24.5, z: 7.0, yaw: -Math.PI / 2 },
          { x: 24.0, z: 15.0, yaw: -Math.PI / 2 },
          { x: 0.0, z: -35.0, yaw: 0 },
        ];
        const anchor = perimeter[index % perimeter.length];
        // Each individual level rotates its landmark ring a little, so the
        // same world family gets a fresh silhouette across its ten stages.
        // Keep the scenic border aligned identically across all 100 levels.
        const stageRotation = 0;
        // Nudge the U-shaped landmarks slightly toward the board-side foreground
        // so towers and biome props remain visible in the normal play camera.
        const anchorX = anchor.x * 0.94;
        const anchorZ = anchor.z * 0.94;
        const stageScale = fitScale * (0.96 + ((theme.id + index) % 3) * 0.025);
        model.scale.setScalar(stageScale);
        model.rotation.y = anchor.yaw + stageRotation;
        model.position.set(
          anchorX - center.x * stageScale,
          -bounds.min.y * stageScale,
          anchorZ - center.z * stageScale
        );

        // Every landmark sits on a matching low stone dais. The top is aligned
        // with the model's feet so trees, ruins and towers feel physically planted.
        const daisRadius = Math.max(2.35, Math.min(3.55, targetSize * 0.39));
        const dais = new THREE.Mesh(
          new THREE.CylinderGeometry(daisRadius * 0.92, daisRadius, 0.22, 40, 1),
          new THREE.MeshPhysicalMaterial({
            color: theme.deckHex,
            roughness: 0.42,
            metalness: 0.48,
            clearcoat: 0.62,
            envMapIntensity: 0.55,
          })
        );
        dais.name = 'scenery-grounded-stone-dais';
        dais.position.set(anchorX, -0.13, anchorZ);
        dais.castShadow = true;
        dais.receiveShadow = true;
        this.environmentGroup.add(dais);

        const daisTrim = new THREE.Mesh(
          new THREE.TorusGeometry(daisRadius * 0.88, 0.055, 8, 48),
          new THREE.MeshStandardMaterial({
            color: theme.deckRimHex,
            emissive: theme.deckRimHex,
            emissiveIntensity: 0.16,
            metalness: 0.82,
            roughness: 0.24,
          })
        );
        daisTrim.rotation.x = Math.PI / 2;
        daisTrim.position.set(anchorX, -0.012, anchorZ);
        this.environmentGroup.add(daisTrim);
        this.environmentGroup.add(model);
      });
      this.environmentGroup.visible = this.environmentGroup.children.length > 0;
    }).catch(() => {
      // Decorative scenery is optional; never block or replace the playable board.
    });
    // A second, low-profile U-shaped prop line adds the near layer without
    // entering the playable tiles or filling the open space behind the outer U.
    this.loadNearWorldAccents(theme, requestId);
  }

  private loadNearWorldAccents(theme: LevelTheme, requestId: number) {
    const nearAssetsByStyle: Record<LevelTheme['sceneryStyle'], string[]> = {
      savanna: ['/assets/board/scene-decor/nature/bush_large.glb','/assets/board/scene-decor/nature/rock-cluster-01.glb','/assets/board/scene-decor/nature/grass.glb'],
      jungle: ['/assets/board/scene-decor/nature/bush3_1.glb','/assets/board/scene-decor/nature/grass_1.glb','/assets/board/scene-decor/nature/rock-cluster-01.glb'],
      comic: ['/assets/board/scene-decor/ruins-details/Candles_1.glb','/assets/board/scene-decor/ruins-details/rubble-pile.glb','/assets/board/scene-decor/ruins-details/broken-column.glb'],
      temple: ['/assets/board/scene-decor/ruins-details/tourch.glb','/assets/board/scene-decor/ruins-details/Candles_2.glb','/assets/board/scene-decor/ruins-details/stone-lantern.glb'],
      canyon: ['/assets/board/scene-decor/nature/Rock_A.glb','/assets/board/scene-decor/nature/rock_large.glb','/assets/board/scene-decor/nature/dead_tree_1.glb'],
      village: ['/assets/board/scene-decor/village-details/lamp_post.glb','/assets/board/scene-decor/village-details/barrel.glb','/assets/board/scene-decor/village-details/wooden-fence-01.glb'],
      pirate: ['/assets/board/scene-decor/village-details/barrel.glb','/assets/board/scene-decor/village-details/crate.glb','/assets/board/scene-decor/medieval-kingdom/flag_round.glb'],
      aurora: ['/assets/board/scene-decor/nature/bush_small.glb','/assets/board/scene-decor/nature/rock_small.glb','/assets/board/scene-decor/nature/pine-tree-01.glb'],
      sky: ['/assets/board/scene-decor/medieval-kingdom/flag_blue.glb','/assets/board/scene-decor/medieval-kingdom/flag_gothic.glb','/assets/board/scene-decor/ruins-details/stone-lantern.glb'],
      arcade: ['/assets/board/scene-decor/medieval-kingdom/flag_blue.glb','/assets/board/scene-decor/medieval-kingdom/flag_gothic.glb','/assets/board/scene-decor/ruins-details/stone-lantern.glb'],
      ruins: ['/assets/board/scene-decor/ruins-details/stone-lantern.glb','/assets/board/scene-decor/ruins-details/Candles_1.glb','/assets/board/scene-decor/ruins-details/rubble-pile.glb'],
      volcanic: ['/assets/board/scene-decor/ruins-details/stone-lantern.glb','/assets/board/scene-decor/ruins-details/SKULL.glb','/assets/board/scene-decor/ruins-details/rubble-pile.glb'],
      crystal: ['/assets/board/scene-decor/nature/rock_small.glb','/assets/board/scene-decor/nature/bush_small.glb','/assets/board/scene-decor/nature/pine-tree-01.glb'],
    };
    const anchors = [
      { x: -18.2, z: 10.5 }, { x: -18.5, z: 0 }, { x: -18.2, z: -10.5 },
      { x: -12, z: -18.2 }, { x: -4, z: -18.8 }, { x: 4, z: -18.8 }, { x: 12, z: -18.2 },
      { x: 18.2, z: -10.5 }, { x: 18.5, z: 0 }, { x: 18.2, z: 10.5 },
    ];
    const paths = nearAssetsByStyle[theme.sceneryStyle] ?? nearAssetsByStyle.sky;
    Promise.all(anchors.map((_, index) => {
      const path = paths[(index + theme.id) % paths.length];
      let promise = this.environmentAssetPromises.get(path);
      if (!promise) {
        promise = this.tokenGltfLoader.loadAsync(path).then((gltf) => gltf.scene);
        this.environmentAssetPromises.set(path, promise);
        promise.catch(() => this.environmentAssetPromises.delete(path));
      }
      return promise.then((template) => ({ template, path })).catch(() => null);
    })).then((loaded) => {
      if (this.disposed || requestId !== this.environmentRequestId) return;
      loaded.forEach((entry, index) => {
        if (!entry) return;
        const model = entry.template.clone(true);
        model.name = `level-${theme.id}-near-accent-${index}`;
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry = mesh.geometry.clone();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const clones = materials.map((material) => material.clone());
          mesh.material = Array.isArray(mesh.material) ? clones : clones[0];
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          mesh.frustumCulled = true;
        });
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        if (bounds.isEmpty()) return;
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
        const fitScale = Math.min(1.7, 2.55 / maxDimension);
        const anchor = anchors[index];
        model.scale.setScalar(fitScale);
        model.rotation.y = ((theme.id + index) % 8) * Math.PI / 4;
        model.position.set(
          anchor.x - center.x * fitScale,
          -0.66 - bounds.min.y * fitScale,
          anchor.z - center.z * fitScale
        );
        this.environmentGroup.add(model);
      });
      this.environmentGroup.visible = this.environmentGroup.children.length > 0;
    }).catch(() => {
      // Near-layer props are optional and must never interrupt the board.
    });
  }

  /** Uses the uploaded production chest GLB on treasure tiles instead of placeholder boxes. */
  private loadTreasureChestModels(tiles: TileData[]) {
    const chestTiles = tiles.filter((tile) => tile.type === 'chest');
    if (chestTiles.length === 0) return;
    const requestId = ++this.chestAssetRequestId;
    const path = '/assets/board/scene-decor/props/Chest_Gold.glb';
    let promise = this.environmentAssetPromises.get(path);
    if (!promise) {
      promise = this.tokenGltfLoader.loadAsync(path).then((gltf) => gltf.scene);
      this.environmentAssetPromises.set(path, promise);
      promise.catch((error) => {
        this.environmentAssetPromises.delete(path);
        console.warn('Optional treasure chest model could not be loaded:', error);
      });
    }
    promise.then((template) => {
      if (this.disposed || requestId !== this.chestAssetRequestId || this.tiles !== tiles) return;
      chestTiles.forEach((tile) => {
        const chest = template.clone(true);
        chest.name = `treasure-chest-tile-${tile.number}`;
        chest.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry = mesh.geometry.clone();
          this.boardGeometries.push(mesh.geometry);
          const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const clones = source.map((material) => {
            const clone = material.clone();
            this.boardMaterials.push(clone);
            return clone;
          });
          mesh.material = Array.isArray(mesh.material) ? clones : clones[0];
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = true;
        });
        chest.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(chest);
        if (bounds.isEmpty()) return;
        const size = bounds.getSize(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
        const scale = Math.min(1, 0.92 / maxDimension);
        const center = bounds.getCenter(new THREE.Vector3());
        chest.scale.setScalar(scale);
        chest.position.set(
          tile.x + 0.72 - center.x * scale,
          0.37 - bounds.min.y * scale,
          tile.z - 0.72 - center.z * scale
        );
        this.boardGroup.add(chest);
      });
    }).catch(() => {
      // Procedural tile ornament remains a safe fallback if the optional GLB fails.
    });
  }

  /**
   * Stages one lightweight architectural arch behind the north edge of the board.
   * The model is normalized from its own bounds and kept outside all playable tiles.
   */
  private loadFrameArchitecture(level: number) {
    const paths = [
      '/assets/board/architecture/Arch_Gothic_RoundColumn.glb',
      '/assets/board/architecture/Arch_Round_RoundColumn.glb',
      '/assets/board/architecture/Wall_ArchRound.glb',
    ];
    const path = paths[Math.floor(Math.max(1, level - 1) / 10) % paths.length];
    const requestId = ++this.frameArchitectureRequestId;

    let promise = this.frameArchitecturePromises.get(path);
    if (!promise) {
      promise = this.tokenGltfLoader.loadAsync(path).then((gltf) => gltf.scene);
      this.frameArchitecturePromises.set(path, promise);
      promise.catch((error) => {
        this.frameArchitecturePromises.delete(path);
        console.warn('Optional frame architecture could not be loaded:', path, error);
      });
    }

    promise.then((template) => {
      if (this.disposed || requestId !== this.frameArchitectureRequestId) return;
      const arch = template.clone(true);
      arch.name = `astra-frame-arch-level-${level}`;
      arch.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        this.boardGeometries.push(mesh.geometry);
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const clones = materials.map((material) => {
          const clone = material.clone();
          this.boardMaterials.push(clone);
          return clone;
        });
        mesh.material = Array.isArray(mesh.material) ? clones : clones[0];
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;
      });

      arch.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(arch);
      if (bounds.isEmpty()) return;
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const fitHeight = 4.1 / Math.max(size.y, 0.001);
      const fitWidth = 7.2 / Math.max(size.x, 0.001);
      const scale = Math.min(fitHeight, fitWidth, 1.8);
      arch.scale.setScalar(scale);
      arch.position.set(
        -center.x * scale,
        -bounds.min.y * scale + 0.025,
        -17.15 - center.z * scale
      );
      this.boardGroup.add(arch);
    }).catch(() => {
      // Keep the board playable if an optional architecture model is missing.
    });
  }

  private applyCleanBackground(level: number) {
    // Keep the CSS canvas transparent, but let the level-owned sky dome provide
    // the actual in-world horizon, gradient and atmospheric depth.
    this.scene.background = null;
    const theme = this.currentTheme;
    if (!theme) return;
    this.scene.fog = new THREE.FogExp2(theme.fogHex, Math.max(0.0012, theme.fogDensity * 0.42));
  }

    private clearBoardGroup() {
    this.boardGroup.traverse((obj) => {
      if ((obj as THREE.InstancedMesh).isInstancedMesh) {
        (obj as THREE.InstancedMesh).dispose();
      }
    });
    while (this.boardGroup.children.length > 0) {
      this.boardGroup.remove(this.boardGroup.children[0]);
    }
    this.portalRings = [];
    this.activePlayerRingMesh = null;
    this.activeEventRingMesh = null;
    this.activeEventRingMat = null;
    this.activeEventTileNum = null;
    this.boardTextures.forEach((t) => t.dispose());
    this.boardGeometries.forEach((g) => g.dispose());
    this.boardMaterials.forEach((m) => m.dispose());
    this.boardTextures = [];
    this.boardGeometries = [];
    this.boardMaterials = [];
  }

  private rebuildBoardMeshes(tiles: TileData[], theme: LevelTheme) {
    this.clearBoardGroup();

    // A continuous load-bearing royal plinth beneath all 100 tile slabs.
    // Its top meets the underside of the existing tile bases without covering
    // their enamel surfaces or changing any tile coordinates.
    const plinthGeo = new THREE.BoxGeometry(27.45, 0.58, 27.45);
    const plinthMat = new THREE.MeshPhysicalMaterial({
      color: 0x101b31,
      roughness: 0.34,
      metalness: 0.58,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.62,
    });
    this.boardGeometries.push(plinthGeo);
    this.boardMaterials.push(plinthMat);
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -0.31, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinth.frustumCulled = false;
    this.boardGroup.add(plinth);

    // Champagne-gold perimeter rails make the new platform read as a finished
    // architectural base while staying outside the 10x10 playable tile area.
    const trimGeo = new THREE.BoxGeometry(27.55, 0.10, 0.16);
    const trimSideGeo = new THREE.BoxGeometry(0.16, 0.10, 27.55);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xc69a4a,
      metalness: 0.82,
      roughness: 0.24,
      emissive: 0x6d4518,
      emissiveIntensity: 0.12,
    });
    this.boardGeometries.push(trimGeo, trimSideGeo);
    this.boardMaterials.push(trimMat);
    for (const z of [-13.66, 13.66]) {
      const rail = new THREE.Mesh(trimGeo, trimMat);
      rail.position.set(0, -0.015, z);
      rail.castShadow = true;
      this.boardGroup.add(rail);
    }
    for (const x of [-13.66, 13.66]) {
      const rail = new THREE.Mesh(trimSideGeo, trimMat);
      rail.position.set(x, -0.015, 0);
      rail.castShadow = true;
      this.boardGroup.add(rail);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Layer 1: Structural sapphire-blue base slab (2.36x2.36 + 0.045 bevel = 2.45 outer width;
    // safely spaced on TILE_SPACING = 2.65 and inside ±13.32 frame aperture)
    const slabShape = createRoundedSlabShape(2.36, 2.36, 0.22);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.045,
      bevelSegments: 2,
    });
    slabGeo.rotateX(Math.PI / 2);
    this.boardGeometries.push(slabGeo);

    // Layer 4: Recessed tile enamel plane tucked cleanly under Layer 3 inner bevel (±0.906)
    const topPlaneGeo = new THREE.PlaneGeometry(1.92, 1.92);
    topPlaneGeo.rotateX(-Math.PI / 2);
    this.boardGeometries.push(topPlaneGeo);

    const slabCategoryColors: Record<string, number> = {
      normal: 0x081a3a,
      start: 0x073554,
      finish: 0x70450c,
      boost: 0x03452f,
      riddle: 0x42136f,
      puzzle: 0x391575,
      minigame: 0x64136e,
      risk: 0x713205,
      clash: 0x5d0d17,
      lion: 0x520b20,
      mud: 0x3e2815,
      portal: 0x15358f,
      trap: 0x5f0c25,
      gotostart: 0x520f14,
      star: 0x603908,
      chest: 0x63400a,
      wind: 0x08485b,
    };

    const slabInstMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.38,
      metalness: 0.32,
      envMapIntensity: 0.42,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
    });
    this.boardMaterials.push(slabInstMat);

    const slabInst = new THREE.InstancedMesh(slabGeo, slabInstMat, Math.max(1, tiles.length));
    slabInst.count = tiles.length;
    slabInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    slabInst.castShadow = true;
    slabInst.receiveShadow = true;
    slabInst.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      dummy.position.set(tile.x, 0.26, tile.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slabInst.setMatrixAt(i, dummy.matrix);

      const baseHex =
        tile.type === 'normal'
          ? tile.number % 2 === 0
            ? 0x0e2f66
            : 0x0a224d
          : slabCategoryColors[tile.type] ?? 0x0c2858;
      tmpColor.setHex(baseHex);
      slabInst.setColorAt(i, tmpColor);
    }
    slabInst.instanceMatrix.needsUpdate = true;
    if (slabInst.instanceColor) slabInst.instanceColor.needsUpdate = true;
    slabInst.computeBoundingSphere();
    this.boardGroup.add(slabInst);

    const railMat = new THREE.MeshStandardMaterial({
      color: theme.deckRimHex,
      emissive: theme.deckRimHex,
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.58,
      envMapIntensity: 0.5,
    });
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 0.42,
      roughness: 0.26,
      metalness: 0.48,
      envMapIntensity: 0.55,
    });
    const windMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.4,
      roughness: 0.26,
      metalness: 0.48,
      envMapIntensity: 0.55,
    });
    const chestBodyMat = new THREE.MeshStandardMaterial({
      color: 0x925410,
      roughness: 0.38,
      metalness: 0.42,
      envMapIntensity: 0.48,
    });
    const chestGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf6d16b,
      emissive: 0x8a5208,
      emissiveIntensity: 0.22,
      roughness: 0.26,
      metalness: 0.78,
      envMapIntensity: 0.65,
    });
    const lionBadgeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.55,
      envMapIntensity: 0.55,
    });
    const cobraMat = new THREE.MeshStandardMaterial({
      color: 0x84cc16,
      emissive: 0x3f6212,
      emissiveIntensity: 0.48,
      roughness: 0.28,
      metalness: 0.58,
      envMapIntensity: 0.62,
    });
    const goToStartMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.34,
      roughness: 0.32,
      metalness: 0.48,
      envMapIntensity: 0.55,
    });
    const riddleGemMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: 0x9333ea,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.55,
      envMapIntensity: 0.6,
    });
    const puzzleCubeMat = new THREE.MeshStandardMaterial({
      color: 0xc4b5fd,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.4,
      roughness: 0.26,
      metalness: 0.55,
      envMapIntensity: 0.58,
    });
    this.boardMaterials.push(
      railMat,
      portalMat,
      windMat,
      chestBodyMat,
      chestGoldMat,
      lionBadgeMat,
      cobraMat,
      goToStartMat,
      riddleGemMat,
      puzzleCubeMat
    );

    const railGeo = new THREE.BoxGeometry(0.42, 0.1, 0.9);
    const portalTorusGeo = new THREE.TorusGeometry(0.82, 0.036, 10, 28);
    portalTorusGeo.rotateX(Math.PI / 2);
    const lionSpikeGeo = new THREE.ConeGeometry(0.105, 0.26, 4);
    const chestBoxGeo = new THREE.BoxGeometry(0.44, 0.26, 0.3);
    const chestLidGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.44, 8, 1, false, 0, Math.PI);
    chestLidGeo.rotateZ(Math.PI / 2);
    const riddleGemGeo = new THREE.OctahedronGeometry(0.15, 0);
    const puzzleCubeGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.boardGeometries.push(
      railGeo,
      portalTorusGeo,
      lionSpikeGeo,
      chestBoxGeo,
      chestLidGeo,
      riddleGemGeo,
      puzzleCubeGeo
    );

    // Batched path connector rails between consecutive tiles (1 InstancedMesh draw call)
    if (tiles.length > 1) {
      const railInst = new THREE.InstancedMesh(railGeo, railMat, tiles.length - 1);
      railInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      railInst.receiveShadow = true;
      railInst.frustumCulled = false;

      for (let i = 0; i < tiles.length - 1; i++) {
        const cur = tiles[i];
        const next = tiles[i + 1];
        const mx = (cur.x + next.x) / 2;
        const mz = (cur.z + next.z) / 2;
        dummy.position.set(mx, 0.05, mz);
        dummy.rotation.set(
          0,
          Math.abs(next.x - cur.x) > Math.abs(next.z - cur.z) ? Math.PI / 2 : 0,
          0
        );
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railInst.setMatrixAt(i, dummy.matrix);
      }
      railInst.instanceMatrix.needsUpdate = true;
      railInst.computeBoundingSphere();
      this.boardGroup.add(railInst);
    }

    const trackBoardGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.boardGeometries.push(g);
      return g;
    };
    const trackBoardMat = <T extends THREE.Material>(m: T): T => {
      this.boardMaterials.push(m);
      return m;
    };

    // Layers 2, 3, 6 & Royal Frame: stepped metallic bezels, recessed midnight-sapphire inner bevels,
    // dual-tone raised 3D champagne-gold numerals (1-100), and royal architectural board frame.
    buildLayeredTileBezels(tiles, this.boardGroup, trackBoardGeo, trackBoardMat);
    buildRaisedGoldNumerals(tiles, this.boardGroup, trackBoardGeo, trackBoardMat);
    buildRoyalBoardFrame(this.boardGroup, trackBoardGeo, trackBoardMat);

    // Layer 4 & 5: Pooled procedural enamel textures & materials batched via InstancedMesh
    const topBuckets = new Map<
      string,
      { mat: THREE.MeshStandardMaterial; items: TileData[] }
    >();

    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const isSpecial = tile.type !== 'normal';
      // All board positions use the same material treatment on every level.
      // Do not apply a separate upper-row brightness or color multiplier.
      const cacheKey =
        tile.type === 'normal'
          ? `normal:${tile.number % 2 === 0 ? 'e' : 'o'}:${theme.id > 10 ? 'h' : 'l'}`
          : tile.type === 'portal' || tile.type === 'wind'
          ? `${tile.type}:${tile.number}:${tile.linkTo ?? ''}`
          : tile.type;

      let bucket = topBuckets.get(cacheKey);
      if (!bucket) {
        const tex = createTileTopTexture(
          tile.number,
          tile.type,
          theme,
          maxAniso,
          tile.linkTo
        );
        this.boardTextures.push(tex);

        const isGoldEnamel =
          tile.type === 'chest' || tile.type === 'star' || tile.type === 'finish';
        const isMud = tile.type === 'mud';
        const accentHex = slabCategoryColors[tile.type] ?? 0x0b1d38;

        const topMat = new THREE.MeshPhysicalMaterial({
          map: tex,
          color: 0xffffff,
          roughness: isMud ? 0.62 : isGoldEnamel ? 0.17 : isSpecial ? 0.2 : 0.19,
          metalness: isMud ? 0.08 : isGoldEnamel ? 0.76 : isSpecial ? 0.62 : 0.52,
          envMapIntensity: isMud ? 0.18 : isGoldEnamel ? 1.08 : isSpecial ? 0.98 : 0.88,
          clearcoat: isMud ? 0.08 : isGoldEnamel ? 1.0 : isSpecial ? 0.98 : 0.96,
          clearcoatRoughness: 0.16,
          emissive: isSpecial ? accentHex : theme.gridLineHex,
          emissiveIntensity: isMud ? 0.02 : isSpecial ? 0.18 : 0.035,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        this.boardMaterials.push(topMat);
        bucket = { mat: topMat, items: [] };
        topBuckets.set(cacheKey, bucket);
      }
      bucket.items.push(tile);

      // Special tile 3D ornaments cleanly positioned so they never clip Layer 3 or numerals
      if (tile.type === 'riddle') {
        const gem = new THREE.Mesh(riddleGemGeo, riddleGemMat);
        gem.position.set(tile.x + 0.76, 0.56, tile.z - 0.76);
        this.boardGroup.add(gem);
      } else if (tile.type === 'puzzle') {
        const cube = new THREE.Mesh(puzzleCubeGeo, puzzleCubeMat);
        cube.position.set(tile.x + 0.76, 0.54, tile.z - 0.76);
        cube.rotation.set(0.45, 0.7, 0.2);
        this.boardGroup.add(cube);
      } else if (tile.type === 'minigame') {
        const arcadeRing = new THREE.Mesh(portalTorusGeo, chestGoldMat);
        arcadeRing.position.set(tile.x, 0.385, tile.z);
        this.boardGroup.add(arcadeRing);
        this.portalRings.push(arcadeRing);
      } else if (tile.type === 'risk') {
        const corners = [
          [-0.985, -0.985],
          [0.985, 0.985],
        ];
        corners.forEach(([cx, cz]) => {
          const beacon = new THREE.Mesh(lionSpikeGeo, chestGoldMat);
          beacon.position.set(tile.x + cx, 0.5, tile.z + cz);
          this.boardGroup.add(beacon);
        });
      } else if (tile.type === 'clash') {
        const clashRing = new THREE.Mesh(portalTorusGeo, goToStartMat);
        clashRing.position.set(tile.x, 0.385, tile.z);
        this.boardGroup.add(clashRing);
        this.portalRings.push(clashRing);
        const corners = [
          [-0.985, -0.985],
          [0.985, 0.985],
        ];
        corners.forEach(([cx, cz]) => {
          const spire = new THREE.Mesh(lionSpikeGeo, chestGoldMat);
          spire.position.set(tile.x + cx, 0.5, tile.z + cz);
          this.boardGroup.add(spire);
        });
      } else if (tile.type === 'portal') {
        const portalRing = new THREE.Mesh(portalTorusGeo, portalMat);
        portalRing.position.set(tile.x, 0.385, tile.z);
        this.boardGroup.add(portalRing);
        this.portalRings.push(portalRing);
      } else if (tile.type === 'lion') {
        const corners = [
          [-0.985, -0.985],
          [0.985, -0.985],
          [-0.985, 0.985],
          [0.985, 0.985],
        ];
        corners.forEach(([cx, cz]) => {
          const spike = new THREE.Mesh(lionSpikeGeo, lionBadgeMat);
          spike.position.set(tile.x + cx, 0.5, tile.z + cz);
          this.boardGroup.add(spike);
        });
      } else if (tile.type === 'cobra') {
        const corners = [
          [-0.985, -0.985],
          [0.985, -0.985],
          [-0.985, 0.985],
          [0.985, 0.985],
        ];
        corners.forEach(([cx, cz]) => {
          const spike = new THREE.Mesh(lionSpikeGeo, cobraMat);
          spike.position.set(tile.x + cx, 0.5, tile.z + cz);
          spike.rotation.z = Math.PI;
          this.boardGroup.add(spike);
        });
      } else if (tile.type === 'gotostart') {
        const corners = [
          [-0.985, -0.985],
          [0.985, -0.985],
          [-0.985, 0.985],
          [0.985, 0.985],
        ];
        corners.forEach(([cx, cz]) => {
          const beacon = new THREE.Mesh(lionSpikeGeo, goToStartMat);
          beacon.position.set(tile.x + cx, 0.5, tile.z + cz);
          this.boardGroup.add(beacon);
        });
      } else if (tile.type === 'chest') {
        // The uploaded Chest_Gold GLB is added after the batched tile build.
      } else if (tile.type === 'wind') {
        const windRing = new THREE.Mesh(portalTorusGeo, windMat);
        windRing.position.set(tile.x, 0.385, tile.z);
        this.boardGroup.add(windRing);
        this.portalRings.push(windRing);
      }

      if (tile.number === 100) {
        const archMat = new THREE.MeshStandardMaterial({
          color: 0xf7d674,
          emissive: 0x7a4908,
          emissiveIntensity: 0.24,
          roughness: 0.22,
          metalness: 0.86,
          envMapIntensity: 0.68,
        });
        this.boardMaterials.push(archMat);
        const archGeo = new THREE.TorusGeometry(1.12, 0.105, 12, 28, Math.PI);
        this.boardGeometries.push(archGeo);
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(tile.x, 0.38, tile.z - 0.62);
        this.boardGroup.add(arch);
      }
    }

    for (const { mat, items } of topBuckets.values()) {
      if (items.length === 1) {
        const t = items[0];
        const topDecal = new THREE.Mesh(topPlaneGeo, mat);
        topDecal.position.set(t.x, 0.308, t.z);
        topDecal.receiveShadow = true;
        this.boardGroup.add(topDecal);
      } else {
        const topInst = new THREE.InstancedMesh(topPlaneGeo, mat, items.length);
        topInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        topInst.receiveShadow = true;
        topInst.frustumCulled = false;

        for (let k = 0; k < items.length; k++) {
          const t = items[k];
          dummy.position.set(t.x, 0.308, t.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          topInst.setMatrixAt(k, dummy.matrix);
        }
        topInst.instanceMatrix.needsUpdate = true;
        topInst.computeBoundingSphere();
        this.boardGroup.add(topInst);
      }
    }

    // Perimeter tile highlight frames (outer bezel only — never obscure tile numbers)
    const buildHighlightFrameGeo = (outerSize: number, innerSize: number, cornerR: number) => {
      const shape = createRoundedSlabShape(outerSize, outerSize, cornerR);
      const hole = new THREE.Path();
      const hw = innerSize / 2;
      const r = Math.max(0.06, cornerR - 0.04);
      hole.moveTo(-hw + r, -hw);
      hole.lineTo(hw - r, -hw);
      hole.quadraticCurveTo(hw, -hw, hw, -hw + r);
      hole.lineTo(hw, hw - r);
      hole.quadraticCurveTo(hw, hw, hw - r, hw);
      hole.lineTo(-hw + r, hw);
      hole.quadraticCurveTo(-hw, hw, -hw, hw - r);
      hole.lineTo(-hw, -hw + r);
      hole.quadraticCurveTo(-hw, -hw, -hw + r, -hw);
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
      geo.rotateX(Math.PI / 2);
      return geo;
    };

    const playerRingGeo = buildHighlightFrameGeo(2.38, 2.12, 0.2);
    const playerRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.35,
    });
    const eventRingGeo = buildHighlightFrameGeo(2.46, 2.2, 0.22);
    const eventRingMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.4,
    });
    this.boardGeometries.push(playerRingGeo, eventRingGeo);
    this.boardMaterials.push(playerRingMat, eventRingMat);

    this.activePlayerRingMesh = new THREE.Mesh(playerRingGeo, playerRingMat);
    this.activePlayerRingMesh.visible = false;
    this.boardGroup.add(this.activePlayerRingMesh);

    this.activeEventRingMat = eventRingMat;
    this.activeEventRingMesh = new THREE.Mesh(eventRingGeo, eventRingMat);
    this.activeEventRingMesh.visible = false;
    this.boardGroup.add(this.activeEventRingMesh);
  }

  private getTileSurfacePos(tileNum: number, owner: TurnOwner): THREE.Vector3 {
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    if (!tile) return new THREE.Vector3(0, 0.32, 0);

    const sameTile = this.playerState.currentTile === this.rivalState.currentTile;
    const side = owner === 'player' ? -1 : 1;
    // Slightly shrink only the sculpted pieces when sharing a tile; shadows and
    // status effects retain their normal size. Diagonal spacing keeps both pieces readable.
    this.playerVisual.scale.setScalar(sameTile ? 0.78 : 1);
    this.rivalVisual.scale.setScalar(sameTile ? 0.72 : 0.84);
    const offsetX = sameTile ? side * 0.46 : 0;
    const offsetY = sameTile ? side * 0.5 : 0;
    return new THREE.Vector3(tile.x + offsetX, 0.308, tile.z + offsetY);
  }

  public resetTokenPositions() {
    // Cancel old match movement before touching either token's transform.
    this.animationGeneration += 1;
    this.flushWaitTimers();
    this.clearTempEffects();
    this.ringBursts = [];
    this.playerState.currentTile = 1;
    this.playerState.isMoving = false;
    this.playerState.curve = null;
    this.playerState.sinkTimer = 0;
    this.playerState.flinchTimer = 0;
    this.playerState.submergeMode = 'none';
    this.playerState.submergeTimer = 0;
    this.playerState.funnyMode = 'none';
    this.playerState.funnyTimer = 0;
    this.rivalState.currentTile = 1;
    this.rivalState.isMoving = false;
    this.rivalState.curve = null;
    this.rivalState.sinkTimer = 0;
    this.rivalState.flinchTimer = 0;
    this.rivalState.submergeMode = 'none';
    this.rivalState.submergeTimer = 0;
    this.rivalState.funnyMode = 'none';
    this.rivalState.funnyTimer = 0;

    this.playerToken.visible = true;
    this.rivalToken.visible = true;
    this.playerToken.position.copy(this.getTileSurfacePos(1, 'player'));
    this.rivalToken.position.copy(this.getTileSurfacePos(1, 'rival'));
    this.playerState.startPos.copy(this.playerToken.position);
    this.playerState.endPos.copy(this.playerToken.position);
    this.rivalState.startPos.copy(this.rivalToken.position);
    this.rivalState.endPos.copy(this.rivalToken.position);
    this.playerToken.scale.set(1, 1, 1);
    this.rivalToken.scale.set(1, 1, 1);
    this.playerToken.rotation.set(0, 0, 0);
    this.rivalToken.rotation.set(0, 0, 0);

    this.shieldBubble.visible = false;
    this.shieldBubble.scale.setScalar(1);
    this.freezeCage.visible = false;
    this.playerMudRing.visible = false;
    this.rivalMudRing.visible = false;
    this.playerDiceGroup.visible = false;
    this.rivalDiceGroup.visible = false;

    this.flushWaitTimers();
    this.clearTempEffects();
    this.portalPulseTimer = 0;
    this.focusCam.active = false;
    this.userInteracting = false;
    this.forceCamSnap = true;
  }

  public setShieldActive(active: boolean) {
    this.shieldBubble.visible = active;
    this.shieldBubble.scale.setScalar(1);
  }

  public setFreezeActive(active: boolean) {
    this.freezeCage.visible = active;
  }

  public setMudActive(owner: TurnOwner, active: boolean) {
    if (owner === 'player') {
      this.playerMudRing.visible = active;
    } else {
      this.rivalMudRing.visible = active;
    }
  }

  public resetCameraView() {
    this.focusCam.active = false;
    this.cinematicCam.active = false;
    this.activeEventTileNum = null;
    this.userInteracting = false;
    const distance = this.computeCameraDistance(this.camera.aspect);
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(0, distance * 0.68, distance * 0.733);
    this.camera.lookAt(0, 0, 0);
    this.controls.enabled = true;
    this.controls.update();
  }

  public focusOnTile(tileNum: number, heightOffset = 9.0, zOffset = 9.2) {
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    if (!tile) return;

    this.activeEventTileNum = tile.number;
    this.userInteracting = false;
    const aspect = this.camera.aspect || 1.6;
    const zoomScale = aspect < 1.25 ? Math.min(1.42, 1.22 / aspect) : 1.0;

    this.focusCam.active = true;
    this.focusCam.target.set(tile.x, 0.55, tile.z);
    this.focusCam.camPos.set(
      tile.x * 0.72,
      heightOffset * zoomScale,
      tile.z + zOffset * zoomScale
    );
  }

  public clearCameraFocus() {
    this.focusCam.active = false;
    this.activeEventTileNum = null;
  }

  public setActiveEventTile(tileNum: number | null) {
    this.activeEventTileNum = tileNum;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public async animateDiceRoll(rolledValue: number, owner: TurnOwner): Promise<void> {
    this.activeDiceOwner = owner;

    this.playerDiceGroup.visible = owner === 'player';
    this.rivalDiceGroup.visible = owner === 'rival';
    const activeDice = owner === 'player' ? this.playerDiceGroup : this.rivalDiceGroup;

    const tokenPos = owner === 'player' ? this.playerToken.position : this.rivalToken.position;
    this.diceAnim.anchorPos.set(
      THREE.MathUtils.clamp(tokenPos.x + 1.18, -12.2, 12.2),
      // The die is 1.22 units tall; keep its lower face clearly above the
      // 0.38-unit tile surface throughout the roll and landing animation.
      Math.max(tokenPos.y + 0.98, 1.42),
      tokenPos.z + 1.35
    );
    activeDice.position.copy(this.diceAnim.anchorPos);

    this.diceAnim.startQuat.setFromEuler(
      new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)
    );
    this.diceAnim.targetQuat.setFromEuler(getDiceTargetEuler(rolledValue));
    this.diceAnim.elapsed = 0;
    this.diceAnim.duration = 0.54;
    this.diceAnim.visibleTimer = 1.85;
    this.diceAnim.crashShake = 0;
    this.diceAnim.active = true;

    await this.waitMs(580);
  }

  public triggerDiceCrashEffect(owner: TurnOwner) {
    this.activeDiceOwner = owner;
    this.diceAnim.crashShake = 3.2;
    this.diceAnim.visibleTimer = 6.2;
    const tokenPos = owner === 'player' ? this.playerToken.position : this.rivalToken.position;
    this.spawnLandingBurst(tokenPos, 0xef4444);
  }

  public async animateTokenStep(
    owner: TurnOwner,
    toTile: number,
    ringHex: number,
    durationMs = 430
  ): Promise<void> {
    const generation = this.animationGeneration;
    const state = owner === 'player' ? this.playerState : this.rivalState;
    const token = owner === 'player' ? this.playerToken : this.rivalToken;

    token.visible = true;
    state.submergeMode = 'none';
    state.submergeTimer = 0;
    state.currentTile = toTile;
    const otherOwner: TurnOwner = owner === 'player' ? 'rival' : 'player';
    const otherToken = owner === 'player' ? this.rivalToken : this.playerToken;
    const otherState = owner === 'player' ? this.rivalState : this.playerState;
    if (!otherState.isMoving && otherState.submergeMode === 'none') {
      otherToken.position.copy(this.getTileSurfacePos(otherState.currentTile, otherOwner));
    }

    state.curve = null;
    state.startPos.copy(token.position);
    state.endPos.copy(this.getTileSurfacePos(toTile, owner));
    state.progress = 0;
    state.duration = durationMs / 1000;
    // A lower travel arc reads as a grounded stride; embedded GLB walk/run clips
    // supply creature-specific leg cycles whenever the selected asset has them.
    state.arcHeight = 0.012;
    token.rotation.y = Math.atan2(state.endPos.x - state.startPos.x, state.endPos.z - state.startPos.z);
    state.isMoving = true;
    // A soft take-off ring makes each hop read as a deliberate movement,
    // while the landing rings below provide the brighter impact cue.
    this.spawnLandingBurst(
      new THREE.Vector3(state.startPos.x, state.startPos.y + 0.02, state.startPos.z),
      ringHex,
      0.38
    );
    if (owner === 'player') {
      // Six small rising gem sparks follow the lion's landing path and remain
      // readable for just over a second without flooding the mobile renderer.
      this.playSparkleMoment(owner, toTile, ringHex);
    }

    await this.waitMs(durationMs);
    if (this.disposed || generation !== this.animationGeneration) return;
    {
      // A longer, wider landing ripple gives each player hop a readable
      // touchdown cue on mobile instead of a flash that vanishes instantly.
      this.spawnLandingBurst(state.endPos, ringHex, 0.72);
      this.spawnLandingBurst(
        new THREE.Vector3(state.endPos.x, state.endPos.y + 0.015, state.endPos.z),
        0xfbbf24,
        0.58
      );
    }
  }

  public async animateTokenAlongArch(
    owner: TurnOwner,
    toTile: number,
    ringHex: number,
    archHeight = 1.6,
    durationMs = 680
  ): Promise<void> {
    const generation = this.animationGeneration;
    const state = owner === 'player' ? this.playerState : this.rivalState;
    const token = owner === 'player' ? this.playerToken : this.rivalToken;

    token.visible = true;
    state.submergeMode = 'none';
    state.submergeTimer = 0;
    state.currentTile = toTile;
    const otherOwner: TurnOwner = owner === 'player' ? 'rival' : 'player';
    const otherToken = owner === 'player' ? this.rivalToken : this.playerToken;
    const otherState = owner === 'player' ? this.rivalState : this.playerState;
    if (!otherState.isMoving && otherState.submergeMode === 'none') {
      otherToken.position.copy(this.getTileSurfacePos(otherState.currentTile, otherOwner));
    }

    const start = token.position.clone();
    const end = this.getTileSurfacePos(toTile, owner);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += archHeight;

    state.curve = new THREE.CatmullRomCurve3([start, mid, end]);
    state.endPos.copy(end);
    state.progress = 0;
    state.duration = durationMs / 1000;
    state.isMoving = true;

    await this.waitMs(durationMs);
    if (this.disposed || generation !== this.animationGeneration) return;
    this.spawnLandingBurst(state.endPos, ringHex);
  }

  public async teleportTokenSilently(
    owner: TurnOwner,
    toTile: number,
    travelMs = 1050
  ): Promise<void> {
    const state = owner === 'player' ? this.playerState : this.rivalState;
    const token = owner === 'player' ? this.playerToken : this.rivalToken;
    state.currentTile = toTile;
    const dest = this.getTileSurfacePos(toTile, owner);
    state.endPos.copy(dest);
    state.startPos.copy(dest);
    token.position.copy(dest);
    token.visible = false;
    this.focusOnTile(toTile, 8.4, 8.8);
    await this.waitMs(travelMs);
  }

  private clearTempEffects() {
    for (let i = this.tempEffects.length - 1; i >= 0; i--) {
      this.tempEffects[i].onDispose();
    }
    this.tempEffects = [];
  }

  private flushWaitTimers() {
    const pending = this.waitTimers.splice(0);
    pending.forEach((timer) => timer.resolve());
  }

  private updateWaitTimers(delta: number) {
    if (delta <= 0 || this.waitTimers.length === 0) return;
    for (let i = this.waitTimers.length - 1; i >= 0; i--) {
      const timer = this.waitTimers[i];
      timer.remaining -= delta * 1000;
      if (timer.remaining <= 0) {
        this.waitTimers.splice(i, 1);
        timer.resolve();
      }
    }
  }

  private waitMs(ms: number): Promise<void> {
    if (this.disposed || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      this.waitTimers.push({ remaining: ms, resolve });
    });
  }

  private spawnShieldBlockFx(pos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.55, pos.z);
    this.effectsGroup.add(grp);

    const domeGeo = new THREE.SphereGeometry(1.05, 16, 12);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.72,
      wireframe: true,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);

    const hexGeo = new THREE.TorusGeometry(1.15, 0.08, 8, 8);
    hexGeo.rotateX(Math.PI / 2);
    const hexMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const hexRing = new THREE.Mesh(hexGeo, hexMat);
    grp.add(dome, hexRing);

    this.tempEffects.push({
      age: 0,
      duration: 0.48,
      onUpdate: (t) => {
        const s = 0.85 + t * 0.75;
        dome.scale.setScalar(s);
        dome.rotation.y = t * Math.PI * 1.6;
        domeMat.opacity = 0.72 * (1 - t);
        hexRing.scale.setScalar(0.9 + t * 1.1);
        hexRing.rotation.y = -t * Math.PI * 2;
        hexMat.opacity = 0.92 * (1 - t);
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        domeGeo.dispose();
        domeMat.dispose();
        hexGeo.dispose();
        hexMat.dispose();
      },
    });
  }

  public async playTileChallengeOutcomeEffect(
    owner: TurnOwner,
    fromTileNum: number,
    toTileNum: number,
    won: boolean
  ): Promise<void> {
    const burstColor = won ? 0x34d399 : 0xfb7185;
    const fromPos = this.getTileSurfacePos(fromTileNum, owner);
    this.focusOnTile(fromTileNum, 8.2, 8.8);
    this.spawnLandingBurst(fromPos, burstColor);
    await this.waitMs(380);
    if (this.disposed) return;

    const dir = toTileNum >= fromTileNum ? 1 : -1;
    let curr = fromTileNum;
    while (curr !== toTileNum) {
      if (this.disposed) return;
      curr += dir;
      await this.animateTokenStep(owner, curr, burstColor, 185);
    }

    if (this.disposed) return;
    const endPos = this.getTileSurfacePos(toTileNum, owner);
    this.focusOnTile(toTileNum, 8.4, 9.0);
    this.spawnLandingBurst(endPos, won ? 0xfacc15 : 0xf97316);
    await this.waitMs(420);
    this.clearCameraFocus();
  }

  public async playRivalClashEffect(
    actorOwner: TurnOwner,
    fromTileNum: number,
    toTileNum: number,
    otherOwner: TurnOwner,
    otherFromTile: number,
    otherToTile: number,
    won: boolean
  ): Promise<void> {
    const burstColor = won ? 0xfacc15 : 0xf43f5e;
    const actorPos = this.getTileSurfacePos(fromTileNum, actorOwner);
    const otherPos = this.getTileSurfacePos(otherFromTile, otherOwner);

    this.focusOnTile(fromTileNum, 8.0, 8.8);
    this.spawnLandingBurst(actorPos, burstColor);
    this.spawnLandingBurst(otherPos, won ? 0xfb7185 : 0x22d3ee);
    await this.waitMs(360);
    if (this.disposed) return;

    if (otherToTile !== otherFromTile) {
      const otherDir = otherToTile >= otherFromTile ? 1 : -1;
      let oc = otherFromTile;
      while (oc !== otherToTile) {
        if (this.disposed) return;
        oc += otherDir;
        await this.animateTokenStep(
          otherOwner,
          oc,
          won ? 0xfb7185 : 0x34d399,
          170
        );
      }
    }

    if (toTileNum !== fromTileNum) {
      const dir = toTileNum >= fromTileNum ? 1 : -1;
      let curr = fromTileNum;
      while (curr !== toTileNum) {
        if (this.disposed) return;
        curr += dir;
        await this.animateTokenStep(actorOwner, curr, burstColor, 180);
      }
    }

    if (this.disposed) return;
    this.focusOnTile(toTileNum, 8.4, 9.0);
    this.spawnLandingBurst(
      this.getTileSurfacePos(toTileNum, actorOwner),
      won ? 0x34d399 : 0xf97316
    );
    await this.waitMs(380);
    this.clearCameraFocus();
  }

  public async focusOnTileForEvent(
    owner: TurnOwner,
    tileNum: number,
    accentHex = 0x38bdf8,
    holdMs = 520,
    keepFocus = false
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 7.8, 8.4);
    this.spawnLandingBurst(pos, accentHex);
    await this.waitMs(holdMs);
    if (!keepFocus && !this.disposed) {
      this.clearCameraFocus();
    }
  }

  public async playSurpriseRevealEffect(
    owner: TurnOwner,
    tileNum: number,
    keepFocus = false
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 7.6, 8.2);
    this.spawnLandingBurst(pos, 0xd946ef);
    this.spawnLandingBurst(pos, 0xfacc15);
    this.playSparkleMoment(owner, tileNum, 0xfacc15);
    await this.waitMs(450);
    if (this.disposed) return;

    // Show the uploaded 3D card face at the reveal tile instead of relying
    // only on a flat particle burst. The model is temporary and lazy-loaded.
    try {
      const gltf = await this.tokenGltfLoader.loadAsync('/assets/board/cards-events/card-art/Card_Front.glb');
      if (this.disposed) return;
      const card = cloneSkeleton(gltf.scene);
      card.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((material) => material.clone())
          : mesh.material.clone();
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      });
      card.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(card);
      if (!bounds.isEmpty()) {
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const fit = 1.75 / Math.max(size.x, size.y, size.z, 0.001);
        const display = new THREE.Group();
        display.add(card);
        card.position.set(-center.x, -center.y, -center.z);
        display.position.set(pos.x, pos.y + 1.05, pos.z);
        display.scale.setScalar(fit);
        display.rotation.y = -0.45;
        this.effectsGroup.add(display);

        this.tempEffects.push({
          age: 0,
          duration: 2.6,
          onUpdate: (t, delta) => {
            const reveal = Math.min(1, t * 5);
            display.rotation.y += delta * (t < 0.5 ? 1.5 : 0.35);
            display.position.y = pos.y + 0.85 + Math.sin(t * Math.PI) * 0.55;
            display.scale.setScalar(fit * reveal);
          },
          onDispose: () => {
            this.effectsGroup.remove(display);
            card.traverse((object) => {
              const mesh = object as THREE.Mesh;
              if (!mesh.isMesh) return;
              mesh.geometry.dispose();
              if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
              else mesh.material.dispose();
            });
          },
        });
      }
    } catch {
      // The sparkle/burst reveal remains available if the optional card GLB fails.
    }

    await this.waitMs(1050);
    if (!keepFocus && !this.disposed) {
      this.clearCameraFocus();
    }
  }

  public async playShieldBlockHighlightEffect(
    owner: TurnOwner,
    tileNum: number
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 7.8, 8.4);
    this.spawnShieldBlockFx(pos);
    this.spawnLandingBurst(pos, 0x22d3ee);
    state.bouncePhase = 1;
    await this.waitMs(550);
    if (this.disposed) return;
    this.spawnShieldBlockFx(pos);
    await this.waitMs(650);
    if (!this.disposed) {
      this.clearCameraFocus();
    }
  }

  public async playFireworkBurstEffect(
    owner: TurnOwner,
    tileNum: number
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 7.8, 8.4);
    this.spawnConfettiBurst(pos, 26);
    const colors = [0xfacc15, 0x22d3ee, 0xf472b6, 0x34d399];
    for (let i = 0; i < colors.length; i++) {
      if (this.disposed) return;
      _vec3A.copy(pos);
      _vec3A.y += 0.45 + (i % 2) * 0.72;
      _vec3A.x += Math.cos(i * 1.57) * 0.62;
      _vec3A.z += Math.sin(i * 1.57) * 0.62;
      this.spawnLandingBurst(_vec3A, colors[i]);
      if (i % 2 === 1) {
        this.spawnConfettiBurst(_vec3A, 14);
      }
      await this.waitMs(175);
    }
    await this.waitMs(420);
    if (!this.disposed) {
      this.clearCameraFocus();
    }
  }

  public async playLionBiteEffect(
    owner: TurnOwner,
    tileNum: number,
    shielded: boolean,
    onBiteImpact?: () => void
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 7.6, 8.2);
    await this.waitMs(320);
    if (this.disposed) return;

    let lion: THREE.Group;
    let mixer: THREE.AnimationMixer | null = null;
    try {
      const gltf = await this.tokenGltfLoader.loadAsync('/assets/african-lion.glb');
      lion = this.createImportedTokenPiece(gltf.scene);
      gltf.scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
        else mesh.material.dispose();
      });
      lion.scale.multiplyScalar(0.78);
      const attackClip = gltf.animations.find((clip) => /attack|bite|maul|claw|roar/i.test(clip.name)) ?? gltf.animations.find((clip) => /run|walk/i.test(clip.name)) ?? gltf.animations[0];
      if (attackClip) {
        mixer = new THREE.AnimationMixer(lion);
        const action = mixer.clipAction(attackClip);
        action.reset().setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
    } catch {
      lion = new THREE.Group();
      const mane = new THREE.Mesh(new THREE.SphereGeometry(0.9, 22, 16), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 }));
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.62 }));
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.54), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }));
      face.position.set(0, 0.04, 0.42);
      jaw.position.set(0, -0.34, 0.72);
      lion.add(mane, face, jaw);
    }

    const root = new THREE.Group();
    const start = new THREE.Vector3(pos.x + (owner === 'player' ? -2.7 : 2.7), pos.y + 0.1, pos.z + (owner === 'player' ? 1.7 : -1.7));
    root.position.copy(start);
    root.rotation.y = Math.atan2(pos.x - start.x, pos.z - start.z);
    root.add(lion);
    const impactLight = new THREE.PointLight(0xf97316, 0, 6, 2);
    impactLight.position.set(0, 1.1, 0.5);
    root.add(impactLight);
    this.effectsGroup.add(root);

    const shockGeo = new THREE.RingGeometry(0.55, 0.78, 32);
    shockGeo.rotateX(-Math.PI / 2);
    const shockMat = new THREE.MeshBasicMaterial({ color: shielded ? 0x67e8f9 : 0xf97316, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const shock = new THREE.Mesh(shockGeo, shockMat);
    shock.position.set(pos.x, pos.y + 0.035, pos.z);
    this.effectsGroup.add(shock);
    let impactDone = false;

    this.tempEffects.push({
      age: 0,
      duration: 5.4,
      onUpdate: (t) => {
        const approach = Math.min(1, t / 0.36);
        const ease = approach * approach * (3 - 2 * approach);
        const retreat = t > 0.72 ? Math.min(1, (t - 0.72) / 0.28) : 0;
        root.position.lerpVectors(start, pos, ease);
        if (retreat > 0) root.position.lerpVectors(pos, start, retreat * retreat);
        root.position.y += Math.abs(Math.sin(t * Math.PI * 4)) * 0.018;
        root.rotation.x = t > 0.38 && t < 0.68 ? -Math.sin(((t - 0.38) / 0.3) * Math.PI) * 0.16 : 0;
        lion.rotation.z = Math.sin(t * Math.PI * 7) * 0.035;
        mixer?.setTime(t * 5.4);
        if (!impactDone && t >= 0.47) {
          impactDone = true;
          onBiteImpact?.();
          impactLight.intensity = shielded ? 2.5 : 5.2;
          shockMat.opacity = 0.92;
          this.spawnLandingBurst(pos, shielded ? 0x67e8f9 : 0xf97316, 1.2);
          if (shielded) this.spawnShieldBlockFx(pos);
          else { this.spawnLandingBurst(pos, 0x92400e, 0.9); this.spawnLandingBurst(pos, 0xf97316, 0.65); }
        }
        if (t > 0.47) {
          const pulse = Math.max(0, 1 - (t - 0.47) / 0.4);
          shock.scale.setScalar(1 + (1 - pulse) * 1.9);
          shockMat.opacity = pulse * 0.92;
          impactLight.intensity = pulse * (shielded ? 2.5 : 5.2);
        }
      },
      onDispose: () => {
        this.effectsGroup.remove(root, shock);
        mixer?.stopAllAction();
        root.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
          else mesh.material.dispose();
        });
        shockGeo.dispose();
        shockMat.dispose();
      },
    });

    await this.waitMs(5400);
    if (!this.disposed) {
      if (!impactDone) onBiteImpact?.();
      this.clearCameraFocus();
    }
  }

  public async playCobraBiteEffect(owner: TurnOwner, tileNum: number, shielded: boolean, onBiteImpact?: () => void): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 7.2, 7.9);
    await this.waitMs(260);
    if (this.disposed) return;

    let cobra: THREE.Group;
    let mixer: THREE.AnimationMixer | null = null;
    let jawPivot: THREE.Group | null = null;
    try {
      const gltf = await this.tokenGltfLoader.loadAsync('/assets/king-cobra.glb');
      if (this.disposed) return;
      cobra = cloneSkeleton(gltf.scene) as THREE.Group;
      cobra.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const cloned = mats.map((m) => m.clone());
        mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
        mesh.castShadow = true;
      });
      const clip = gltf.animations.find((a) => /hood|strike|attack|bite|spit|idle|rise/i.test(a.name)) ?? gltf.animations[0];
      if (clip) {
        mixer = new THREE.AnimationMixer(cobra);
        const action = mixer.clipAction(clip);
        action.reset().setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
    } catch {
      cobra = new THREE.Group();
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 16), new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 }));
      hood.scale.set(1.05, 1.25, 0.42);
      hood.position.y = 1.05;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.45, 12), new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.62 }));
      neck.position.y = 0.48;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.4 }));
      head.position.set(0, 1.55, 0.3);
      cobra.add(neck, hood, head);
    }

    const root = new THREE.Group();
    root.position.set(pos.x, pos.y - 0.08, pos.z);
    root.rotation.y = owner === 'player' ? Math.PI : 0;
    root.add(cobra);
    this.effectsGroup.add(root);

    const groundGeo = new THREE.RingGeometry(0.55, 0.82, 40);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshBasicMaterial({ color: 0x9bdc28, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
    const groundRing = new THREE.Mesh(groundGeo, groundMat);
    groundRing.position.set(pos.x, pos.y + 0.025, pos.z);
    this.effectsGroup.add(groundRing);

    const fangGeo = new THREE.ConeGeometry(0.07, 0.28, 8);
    const fangMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
    const fangFlash = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const fang = new THREE.Mesh(fangGeo, fangMat);
      fang.position.set((i ? 1 : -1) * 0.18, 0.12, 0.34);
      fang.rotation.x = Math.PI;
      fangFlash.add(fang);
    }
    fangFlash.visible = false;
    cobra.add(fangFlash);
    const venomGeo = new THREE.SphereGeometry(0.075, 10, 8);
    const venomMat = new THREE.MeshBasicMaterial({ color: 0xc6f66b, transparent: true, opacity: 0.96 });
    const venomDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const drop = new THREE.Mesh(venomGeo, venomMat);
      drop.visible = false; root.add(drop); venomDrops.push(drop);
    }
    const venomFlashGeo = new THREE.RingGeometry(0.16, 0.28, 28);
    venomFlashGeo.rotateX(-Math.PI / 2);
    const venomFlashMat = new THREE.MeshBasicMaterial({ color: 0xb5f23d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const venomFlash = new THREE.Mesh(venomFlashGeo, venomFlashMat);
    venomFlash.position.set(pos.x, pos.y + 0.06, pos.z);
    this.effectsGroup.add(venomFlash);

    let impactDone = false;
    this.tempEffects.push({
      age: 0,
      duration: 5.2,
      onUpdate: (t, delta) => {
        const rise = t < 0.26 ? t / 0.26 : t < 0.54 ? 1 : Math.max(0.72, 1 - (t - 0.54) * 0.42);
        const strike = t > 0.54 && t < 0.72 ? Math.sin(((t - 0.54) / 0.18) * Math.PI) : 0;
        root.position.y = pos.y - 0.08 + rise * 0.86 - strike * 0.22;
        root.position.z = pos.z + (owner === 'player' ? 1 : -1) * strike * 0.82;
        cobra.rotation.x = -strike * 0.52 + Math.sin(t * 8) * 0.018;
        cobra.rotation.z = Math.sin(t * 5.5) * 0.025;
        mixer?.update(delta);
        fangFlash.visible = strike > 0.55;
        venomDrops.forEach((drop, i) => {
          const active = t > 0.58 && t < 0.84;
          drop.visible = active;
          const fan = (i - 3) * 0.105;
          const progress = Math.max(0, Math.min(1, (t - 0.62) / 0.18));
          drop.position.set(fan * progress, 1.38 - progress * (0.55 + Math.abs(fan)), 0.34 + progress * (0.75 + Math.abs(fan)));
          drop.scale.setScalar(0.7 + progress * 0.8);
        });
        venomFlash.scale.setScalar(0.7 + Math.max(0, t - 0.62) * 5.5);
        venomFlashMat.opacity = t > 0.62 && t < 0.88 ? 0.72 * (1 - (t - 0.62) / 0.26) : 0;
        groundRing.scale.setScalar(0.78 + t * 1.3);
        groundMat.opacity = 0.82 * (1 - t * 0.78);
        if (!impactDone && t >= 0.64) {
          impactDone = true;
          onBiteImpact?.();
          state.flinchTimer = 0.72;
          if (shielded) this.spawnShieldBlockFx(pos);
          else {
            this.spawnLandingBurst(pos, 0x9bdc28, 1.15);
            this.spawnLandingBurst(pos, 0xeab308, 0.72);
          }
        }
      },
      onDispose: () => {
        this.effectsGroup.remove(root, groundRing, venomFlash);
        venomFlashGeo.dispose(); venomFlashMat.dispose();
        mixer?.stopAllAction();
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        });
        groundGeo.dispose();
        groundMat.dispose();
        venomGeo.dispose(); venomMat.dispose();
        fangGeo.dispose();
        fangMat.dispose();
      },
    });
    await this.waitMs(5200);
    if (!this.disposed) {
      if (!impactDone) onBiteImpact?.();
      this.clearCameraFocus();
    }
  }

  public async playMudTrapEffect(
    owner: TurnOwner,
    tileNum: number,
    shielded: boolean,
    onEmerge?: () => void,
    emergeTileNum?: number
  ): Promise<void> {
    const destTileNum = emergeTileNum ?? tileNum;
    const pos = this.getTileSurfacePos(tileNum, owner);
    const emergePos = this.getTileSurfacePos(destTileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    const token = owner === 'player' ? this.playerToken : this.rivalToken;
    this.focusOnTile(tileNum, 7.6, 8.2);
    await this.waitMs(450);
    if (this.disposed) return;

    if (shielded) {
      this.spawnShieldBlockFx(pos);
      this.spawnLandingBurst(pos, 0x22d3ee);
      state.bouncePhase = 1;
      await this.waitMs(1250);
      if (this.disposed) return;
      this.spawnShieldBlockFx(pos);
      await this.waitMs(2400);
      this.clearCameraFocus();
      return;
    }

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.03, pos.z);
    this.effectsGroup.add(grp);

    const puddleGeo = new THREE.CircleGeometry(1.24, 24);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddleMat = new THREE.MeshStandardMaterial({
      color: 0x3b1d0a,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const puddle = new THREE.Mesh(puddleGeo, puddleMat);

    const rippleGeo = new THREE.RingGeometry(0.42, 0.56, 24);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x92400e,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const r1 = new THREE.Mesh(rippleGeo, rippleMat);
    const r2 = new THREE.Mesh(rippleGeo, rippleMat);
    r1.position.y = 0.015;
    r2.position.y = 0.02;
    grp.add(puddle, r1, r2);

    const clodGeo = new THREE.DodecahedronGeometry(0.13, 0);
    const clodMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.94 });
    const clods: THREE.Mesh[] = [];
    for (let i = 0; i < 14; i++) {
      const clod = new THREE.Mesh(clodGeo, clodMat);
      clod.position.set(Math.cos(i * 2.399) * (0.42 + (i % 3) * 0.16), 0.08, Math.sin(i * 2.399) * (0.42 + (i % 3) * 0.16));
      clod.scale.setScalar(0.55 + (i % 4) * 0.22);
      grp.add(clod); clods.push(clod);
    }
    const suctionGeo = new THREE.TorusGeometry(0.76, 0.045, 8, 42);
    const suctionMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72 });
    const suction = new THREE.Mesh(suctionGeo, suctionMat);
    suction.rotation.x = Math.PI / 2; suction.position.y = 0.035; grp.add(suction);

    let emergenceFocused = false;
    this.tempEffects.push({
      age: 0,
      duration: 4.5,
      onUpdate: (t) => {
        // Shift the camera to the exit tile during the emergence beat so the
        // sink -> disappearance -> reappearance reads as one directed sequence.
        if (!emergenceFocused && t >= 0.62 && destTileNum !== tileNum) {
          emergenceFocused = true;
          this.focusOnTile(destTileNum, 6.4, 7.2);
        }
        suction.rotation.z = t * Math.PI * 9;
        suction.scale.setScalar(0.7 + Math.sin(t * Math.PI * 7) * 0.16 + t * 0.25);
        suctionMat.opacity = 0.72 * (1 - t * 0.72);
        clods.forEach((clod, i) => { const a = i * 2.399 + t * 5.5; const r = 0.42 + (i % 3) * 0.16 + t * 0.58; clod.position.x = Math.cos(a) * r; clod.position.z = Math.sin(a) * r; clod.position.y = 0.08 + Math.sin(t * Math.PI * 3 + i) * 0.14 + t * 0.18; clod.rotation.set(t * 5 + i, t * 4, t * 3); });
        const openScale =
          t < 0.16
            ? 0.35 + (t / 0.16) * 0.72
            : t > 0.8
              ? 1.07 * (1 - (t - 0.8) / 0.2)
              : 1.07;
        puddle.scale.setScalar(Math.max(0.05, openScale));
        puddleMat.opacity = t > 0.78 ? 0.95 * ((1 - t) / 0.22) : 0.95;

        const w1 = (t * 3.6) % 1;
        const w2 = (t * 3.6 + 0.5) % 1;
        r1.scale.setScalar(0.5 + w1 * 1.45);
        r2.scale.setScalar(0.5 + w2 * 1.45);
        rippleMat.opacity = 0.78 * (1 - Math.max(0, t - 0.75) / 0.25);
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        puddleGeo.dispose();
        puddleMat.dispose();
        clodGeo.dispose(); clodMat.dispose(); suctionGeo.dispose(); suctionMat.dispose();
        rippleGeo.dispose();
        rippleMat.dispose();
      },
    });

    state.endPos.copy(pos);
    state.submergeMode = 'mud_sink';
    state.submergeTimer = 1.65;
    state.submergeDuration = 1.65;
    await this.waitMs(1650);
    if (this.disposed) return;

    token.visible = false;
    state.submergeMode = 'none';
    state.currentTile = destTileNum;
    state.endPos.copy(emergePos);
    token.position.copy(emergePos);
    if (destTileNum !== tileNum) {
      this.focusOnTile(destTileNum, 7.6, 8.2);
    }
    await this.waitMs(400);
    if (this.disposed) return;

    const emergeGrp = new THREE.Group();
    emergeGrp.position.set(emergePos.x, emergePos.y + 0.03, emergePos.z);
    this.effectsGroup.add(emergeGrp);
    const ePuddleGeo = new THREE.CircleGeometry(1.18, 24);
    ePuddleGeo.rotateX(-Math.PI / 2);
    const ePuddleMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const ePuddle = new THREE.Mesh(ePuddleGeo, ePuddleMat);
    const eRippleGeo = new THREE.RingGeometry(0.4, 0.56, 24);
    eRippleGeo.rotateX(-Math.PI / 2);
    const eRippleMat = new THREE.MeshBasicMaterial({
      color: 0xb45309,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const er1 = new THREE.Mesh(eRippleGeo, eRippleMat);
    er1.position.y = 0.02;
    emergeGrp.add(ePuddle, er1);

    this.tempEffects.push({
      age: 0,
      duration: 2.0,
      onUpdate: (t) => {
        const s = t < 0.2 ? 0.4 + (t / 0.2) * 0.65 : t > 0.78 ? 1.05 * (1 - (t - 0.78) / 0.22) : 1.05;
        ePuddle.scale.setScalar(Math.max(0.05, s));
        ePuddleMat.opacity = t > 0.75 ? 0.95 * ((1 - t) / 0.25) : 0.95;
        er1.scale.setScalar(0.55 + ((t * 2.2) % 1) * 1.45);
        eRippleMat.opacity = 0.85 * (1 - Math.max(0, t - 0.7) / 0.3);
      },
      onDispose: () => {
        this.effectsGroup.remove(emergeGrp);
        ePuddleGeo.dispose();
        ePuddleMat.dispose();
        eRippleGeo.dispose();
        eRippleMat.dispose();
      },
    });

    onEmerge?.();
    token.visible = true;
    state.submergeMode = 'mud_emerge';
    state.submergeTimer = 1.5;
    state.submergeDuration = 1.5;
    await this.waitMs(1500);
    if (this.disposed) return;

    state.submergeMode = 'none';
    token.visible = true;
    token.position.copy(emergePos);
    token.scale.set(1, 1, 1);
    this.clearCameraFocus();
  }

  public async playPortalWarpEffect(
    owner: TurnOwner,
    tileNum: number,
    phase: 'launch' | 'land',
    onEmerge?: () => void
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    const state = owner === 'player' ? this.playerState : this.rivalState;
    const token = owner === 'player' ? this.playerToken : this.rivalToken;

    if (phase === 'launch') {
      this.focusOnTile(tileNum, 8.0, 8.4);
      await this.waitMs(900);
      if (this.disposed) return;

      if (tile) {
        this.portalPulseTimer = 2.4;
        this.portalPulsePos.set(tile.x, 0, tile.z);
      }

      // The uploaded Water Dragon appears as the guardian of a portal launch.
      // Lazy loading keeps this heavyweight creature out of normal board startup.
      try {
        const dragonGltf = await this.tokenGltfLoader.loadAsync('/assets/board/cards-events/special-cards/18_WaterDragon.glb');
        if (this.disposed) return;
        const dragon = cloneSkeleton(dragonGltf.scene);
        dragon.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry = mesh.geometry.clone();
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((material) => material.clone())
            : mesh.material.clone();
          mesh.castShadow = true;
        });
        const dragonBounds = new THREE.Box3().setFromObject(dragon);
        const dragonSize = dragonBounds.getSize(new THREE.Vector3());
        const dragonCenter = dragonBounds.getCenter(new THREE.Vector3());
        const dragonMax = Math.max(dragonSize.x, dragonSize.y, dragonSize.z, 0.001);
        const dragonFit = 2.8 / dragonMax;
        dragon.scale.setScalar(dragonFit);
        dragon.position.set(
          pos.x - dragonCenter.x * dragonFit,
          pos.y + 1.25 - dragonBounds.min.y * dragonFit,
          pos.z - dragonCenter.z * dragonFit
        );
        dragon.rotation.y = Math.PI * 0.5;
        this.effectsGroup.add(dragon);
        this.tempEffects.push({
          age: 0,
          duration: 2.5,
          onUpdate: (t, delta) => {
            dragon.position.y += Math.sin(t * Math.PI) * delta * 0.7;
            dragon.rotation.y += delta * 0.55;
            const fade = t > 0.72 ? Math.max(0, (1 - t) / 0.28) : 1;
            dragon.traverse((object) => {
              const mesh = object as THREE.Mesh;
              if (!mesh.isMesh) return;
              const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              materials.forEach((material) => {
                if ('transparent' in material) {
                  material.transparent = true;
                  material.opacity = fade;
                }
              });
            });
          },
          onDispose: () => {
            this.effectsGroup.remove(dragon);
            dragon.traverse((object) => {
              const mesh = object as THREE.Mesh;
              if (!mesh.isMesh) return;
              mesh.geometry.dispose();
              const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              materials.forEach((material) => material.dispose());
            });
          },
        });
      } catch {
        // The portal's built-in rings remain as a safe fallback.
      }

      const grp = new THREE.Group();
      grp.position.set(pos.x, pos.y + 0.1, pos.z);
      this.effectsGroup.add(grp);

      const haloGeo = new THREE.TorusGeometry(1.12, 0.095, 8, 24);
      haloGeo.rotateX(Math.PI / 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const r1 = new THREE.Mesh(haloGeo, haloMat);
      const r2 = new THREE.Mesh(haloGeo, haloMat);
      r2.position.y = 0.55;
      grp.add(r1, r2);

      state.endPos.copy(pos);
      state.submergeMode = 'portal_out';
      state.submergeTimer = 1.85;
      state.submergeDuration = 1.85;

      this.tempEffects.push({
        age: 0,
        duration: 1.95,
        onUpdate: (t) => {
          r1.position.y = t * 2.4;
          r1.scale.setScalar(1 + t * 0.65);
          r2.position.y = 0.45 + t * 2.6;
          r2.scale.setScalar(0.85 + t * 0.85);
          haloMat.opacity = 0.95 * (1 - t);
        },
        onDispose: () => {
          this.effectsGroup.remove(grp);
          haloGeo.dispose();
          haloMat.dispose();
        },
      });

      await this.waitMs(1950);
      if (this.disposed) return;
      token.visible = false;
      state.submergeMode = 'none';
      return;
    }

    this.focusOnTile(tileNum, 8.2, 8.6);
    onEmerge?.();
    if (tile) {
      this.portalPulseTimer = 2.4;
      this.portalPulsePos.set(tile.x, 0, tile.z);
    }
    this.spawnLandingBurst(pos, 0x38bdf8);
    this.spawnLandingBurst(pos, 0xfacc15);

    token.visible = true;
    state.endPos.copy(pos);
    state.submergeMode = 'portal_in';
    state.submergeTimer = 1.95;
    state.submergeDuration = 1.95;

    const sparkGrp = new THREE.Group();
    sparkGrp.position.set(pos.x, pos.y + 0.4, pos.z);
    this.effectsGroup.add(sparkGrp);

    const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.58);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const sparks: Array<{ mesh: THREE.Mesh; ang: number; speed: number }> = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      m.rotation.y = -ang + Math.PI / 2;
      sparkGrp.add(m);
      sparks.push({ mesh: m, ang, speed: 1.6 + (i % 3) * 0.45 });
    }

    this.tempEffects.push({
      age: 0,
      duration: 2.05,
      onUpdate: (t) => {
        sparkMat.opacity = 0.95 * (1 - t);
        sparks.forEach((s) => {
          const dist = 0.42 + t * s.speed * 1.65;
          s.mesh.position.set(
            Math.cos(s.ang) * dist,
            Math.sin(t * Math.PI) * 1.15,
            Math.sin(s.ang) * dist
          );
          s.mesh.scale.set(1, 1, Math.max(0.2, 1 - t * 0.6));
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(sparkGrp);
        sparkGeo.dispose();
        sparkMat.dispose();
      },
    });

    await this.waitMs(2050);
    if (this.disposed) return;
    state.submergeMode = 'none';
    token.visible = true;
    token.position.copy(pos);
    token.scale.set(1, 1, 1);
    await this.waitMs(800);
    this.clearCameraFocus();
  }

  public async playGoToStartEffect(
    owner: TurnOwner,
    tileNum: number,
    shielded: boolean
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 8.0, 8.4);
    await this.waitMs(950);
    if (this.disposed) return;

    if (shielded) {
      this.spawnShieldBlockFx(pos);
      this.spawnLandingBurst(pos, 0x22d3ee);
      state.bouncePhase = 1;
      await this.waitMs(2400);
      if (this.disposed) return;
      this.spawnShieldBlockFx(pos);
      await this.waitMs(2400);
      this.clearCameraFocus();
      return;
    }

    // A short-lived Fireball GLB makes the unshielded trap feel like an actual strike.
    try {
      const fireGltf = await this.tokenGltfLoader.loadAsync('/assets/board/cards-events/Fireball.glb');
      if (this.disposed) return;
      const fireball = cloneSkeleton(fireGltf.scene);
      fireball.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((material) => material.clone())
          : mesh.material.clone();
      });
      const fireBounds = new THREE.Box3().setFromObject(fireball);
      const fireSize = fireBounds.getSize(new THREE.Vector3());
      const fireCenter = fireBounds.getCenter(new THREE.Vector3());
      const fireMax = Math.max(fireSize.x, fireSize.y, fireSize.z, 0.001);
      const fireFit = 1.8 / fireMax;
      fireball.scale.setScalar(fireFit);
      fireball.position.set(
        pos.x - fireCenter.x * fireFit,
        pos.y + 2.4 - fireCenter.y * fireFit,
        pos.z - fireCenter.z * fireFit
      );
      this.effectsGroup.add(fireball);
      this.tempEffects.push({
        age: 0,
        duration: 1.65,
        onUpdate: (t, delta) => {
          fireball.position.y -= delta * 1.25;
          fireball.position.x += Math.sin(t * Math.PI * 2) * delta * 0.45;
          fireball.rotation.y += delta * 3.8;
          fireball.scale.setScalar(fireFit * (0.7 + Math.sin(t * Math.PI) * 0.5));
        },
        onDispose: () => {
          this.effectsGroup.remove(fireball);
          fireball.traverse((object) => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => material.dispose());
          });
        },
      });
    } catch {
      // Existing red rings and landing bursts remain as the fallback.
    }

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.15, pos.z);
    this.effectsGroup.add(grp);

    const ringGeo = new THREE.TorusGeometry(1.08, 0.1, 8, 22);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const r1 = new THREE.Mesh(ringGeo, ringMat);
    const r2 = new THREE.Mesh(ringGeo, ringMat);
    grp.add(r1, r2);

    state.flinchTimer = 3.2;
    state.flinchDuration = 3.2;
    this.spawnLandingBurst(pos, 0xef4444);

    this.tempEffects.push({
      age: 0,
      duration: 3.4,
      onUpdate: (t) => {
        r1.position.y = Math.sin(t * Math.PI) * 1.65;
        r1.scale.setScalar(1.4 - t * 0.55);
        r2.position.y = Math.cos(t * Math.PI * 0.5) * 1.3;
        r2.scale.setScalar(0.8 + t * 0.8);
        ringMat.opacity = 0.95 * (1 - t);
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        ringGeo.dispose();
        ringMat.dispose();
      },
    });

    await this.waitMs(1750);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xf87171);
    await this.waitMs(1750);
    this.clearCameraFocus();
  }

  public async playRelicLanternEffect(owner: TurnOwner, tileNum: number): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 7.8, 8.4);
    await this.waitMs(260);
    if (this.disposed) return;

    let relic: THREE.Group;
    try {
      const gltf = await this.tokenGltfLoader.loadAsync('/assets/board/scene-decor/ruins-details/stone-lantern.glb');
      relic = this.createImportedTokenPiece(gltf.scene);
      gltf.scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
        else mesh.material.dispose();
      });
      relic.scale.multiplyScalar(0.58);
    } catch {
      relic = new THREE.Group();
      const gold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.15, metalness: 0.72, roughness: 0.22 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.8, transparent: true, opacity: 0.82, roughness: 0.12 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.16, 20), gold);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 12, 1, true), gold);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), glass);
      cage.position.y = 0.44; flame.position.y = 0.46;
      relic.add(base, cage, flame);
    }

    const root = new THREE.Group();
    root.position.set(pos.x, pos.y + 0.22, pos.z);
    root.add(relic);
    const haloGeo = new THREE.TorusGeometry(0.86, 0.045, 8, 48);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9 });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.08;
    root.add(halo);
    const runeGeo = new THREE.TorusGeometry(1.22, 0.025, 6, 48);
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.78, depthWrite: false });
    const runeRing = new THREE.Mesh(runeGeo, runeMat);
    runeRing.rotation.x = Math.PI / 2; runeRing.position.y = -0.02; root.add(runeRing);
    const glow = new THREE.PointLight(0xfbbf24, 3.4, 7, 2);
    glow.position.y = 1.05;
    root.add(glow);
    this.effectsGroup.add(root);

    this.tempEffects.push({
      age: 0,
      duration: 2.85,
      onUpdate: (t) => {
        const rise = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5);
        root.position.y = pos.y + 0.22 + rise * 0.72;
        root.rotation.y = t * Math.PI * 3.2;
        relic.rotation.z = Math.sin(t * Math.PI * 5) * 0.07;
        halo.rotation.z = -t * Math.PI * 4;
        runeRing.rotation.z = t * Math.PI * 2.8;
        runeRing.scale.setScalar(0.85 + Math.sin(t * Math.PI * 6) * 0.12);
        runeMat.opacity = 0.78 * (1 - t * 0.55);
        halo.scale.setScalar(0.72 + t * 0.48);
        haloMat.opacity = 0.9 * (1 - t * 0.58);
        glow.intensity = 3.4 + Math.sin(t * Math.PI * 8) * 1.1;
      },
      onDispose: () => {
        this.effectsGroup.remove(root);
        root.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
          else mesh.material.dispose();
        });
        haloGeo.dispose();
        haloMat.dispose(); runeGeo.dispose(); runeMat.dispose();
      },
    });
    this.spawnLandingBurst(pos, 0xfbbf24, 1.25);
    await this.waitMs(1450);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0x67e8f9, 0.9);
    await this.waitMs(1400);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playMysteryChestEffect(
    owner: TurnOwner,
    tileNum: number,
    keepFocus = false
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 7.9, 8.3);
    await this.waitMs(950);
    if (this.disposed) return;

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.35, pos.z);
    this.effectsGroup.add(grp);

    // Reveal the uploaded chest model above the tile while the reward particles orbit.
    try {
      const chestGltf = await this.tokenGltfLoader.loadAsync('/assets/board/scene-decor/props/Chest_Gold.glb');
      if (this.disposed) return;
      const rewardChest = cloneSkeleton(chestGltf.scene);
      rewardChest.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((material) => material.clone())
          : mesh.material.clone();
        mesh.castShadow = true;
      });
      const chestBounds = new THREE.Box3().setFromObject(rewardChest);
      const chestSize = chestBounds.getSize(new THREE.Vector3());
      const chestCenter = chestBounds.getCenter(new THREE.Vector3());
      const chestMax = Math.max(chestSize.x, chestSize.y, chestSize.z, 0.001);
      const chestFit = 1.65 / chestMax;
      rewardChest.scale.setScalar(chestFit);
      rewardChest.position.set(
        pos.x - chestCenter.x * chestFit,
        pos.y + 0.5 - chestBounds.min.y * chestFit,
        pos.z - chestCenter.z * chestFit
      );
      this.effectsGroup.add(rewardChest);
      this.tempEffects.push({
        age: 0,
        duration: 3.2,
        onUpdate: (t, delta) => {
          rewardChest.position.y += Math.sin(t * Math.PI) * delta * 0.48;
          rewardChest.rotation.y += delta * 0.32;
          const revealScale = chestFit * (0.72 + Math.min(1, t * 5) * 0.28);
          rewardChest.scale.setScalar(revealScale);
        },
        onDispose: () => {
          this.effectsGroup.remove(rewardChest);
          rewardChest.traverse((object) => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => material.dispose());
          });
        },
      });
    } catch {
      // Keep the existing orbital coin/gem reward effect if the optional model fails.
    }

    // Jumanji-style relic gateway: the Gothic arch is a real uploaded GLB,
    // with an animated emerald vortex layered inside its opening.
    let portalFrame: THREE.Group | null = null;
    try {
      const archGltf = await this.tokenGltfLoader.loadAsync('/assets/board/architecture/Arch_Gothic.glb');
      if (this.disposed) return;
      portalFrame = cloneSkeleton(archGltf.scene);
      portalFrame.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((material) => material.clone())
          : mesh.material.clone();
        mesh.castShadow = true;
      });
      portalFrame.updateMatrixWorld(true);
      const archBounds = new THREE.Box3().setFromObject(portalFrame);
      const archSize = archBounds.getSize(new THREE.Vector3());
      const archCenter = archBounds.getCenter(new THREE.Vector3());
      const archFit = 3.25 / Math.max(archSize.x, archSize.y, archSize.z, 0.001);
      portalFrame.scale.setScalar(archFit);
      portalFrame.position.set(
        pos.x - archCenter.x * archFit,
        pos.y + 0.12 - archBounds.min.y * archFit,
        pos.z - 1.05 - archCenter.z * archFit
      );
      this.effectsGroup.add(portalFrame);
      const vortexGeo = new THREE.RingGeometry(0.32, 1.22, 48, 2);
      vortexGeo.rotateY(Math.PI / 2);
      const vortexMat = new THREE.MeshBasicMaterial({
        color: 0x45f0b4, transparent: true, opacity: 0.0,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const vortex = new THREE.Mesh(vortexGeo, vortexMat);
      vortex.position.set(pos.x, pos.y + 1.55, pos.z - 1.12);
      this.effectsGroup.add(vortex);
      this.tempEffects.push({
        age: 0,
        duration: 4.2,
        onUpdate: (t, delta) => {
          const reveal = Math.min(1, t * 5);
          portalFrame?.scale.setScalar(archFit * reveal);
          vortex.rotation.z += delta * (t < 0.55 ? 2.8 : -1.8);
          vortex.scale.setScalar(0.55 + Math.sin(t * Math.PI) * 0.7);
          vortexMat.opacity = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.62;
        },
        onDispose: () => {
          this.effectsGroup.remove(vortex);
          vortexGeo.dispose(); vortexMat.dispose();
          if (portalFrame) {
            this.effectsGroup.remove(portalFrame);
            portalFrame.traverse((object) => {
              const mesh = object as THREE.Mesh;
              if (!mesh.isMesh) return;
              mesh.geometry.dispose();
              const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              materials.forEach((material) => material.dispose());
            });
          }
        },
      });
    } catch {
      // The treasure reveal remains playable if the optional arch GLB is unavailable.
    }

    const orbGeo = new THREE.OctahedronGeometry(0.22, 0);
    const orbMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.95,
    });
    const haloGeo = new THREE.TorusGeometry(1.15, 0.09, 8, 24);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    grp.add(halo);

    const orbs: Array<{ mesh: THREE.Mesh; ang: number }> = [];
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      grp.add(orb);
      orbs.push({ mesh: orb, ang: (i / 6) * Math.PI * 2 });
    }

    state.bouncePhase = 1;
    state.funnyMode = 'happy_dance';
    state.funnyDuration = 1.6;
    state.funnyTimer = 1.6;
    this.spawnConfettiBurst(pos, 18);
    this.spawnLandingBurst(pos, 0xfacc15);
    this.spawnLandingBurst(pos, 0xc084fc);

    this.tempEffects.push({
      age: 0,
      duration: 4.1,
      onUpdate: (t) => {
        halo.scale.setScalar(0.8 + t * 1.15);
        halo.position.y = t * 1.85;
        haloMat.opacity = 0.95 * (1 - t);
        orbMat.opacity = t < 0.82 ? 0.95 : Math.max(0, (1 - t) / 0.18);
        orbs.forEach((o, idx) => {
          const spin = o.ang + t * Math.PI * 6.5;
          const r = 0.62 + Math.sin(t * Math.PI) * 0.78;
          o.mesh.position.set(
            Math.cos(spin) * r,
            0.35 + t * 2.0 + (idx % 2) * 0.24,
            Math.sin(spin) * r
          );
          o.mesh.rotation.y = spin * 2;
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        orbGeo.dispose();
        orbMat.dispose();
        haloGeo.dispose();
        haloMat.dispose();
      },
    });

    await this.waitMs(2100);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xfacc15);
    await this.waitMs(2100);
    if (!keepFocus && !this.disposed) {
      this.clearCameraFocus();
    }
  }

  public async playWindStampedeEffect(
    owner: TurnOwner,
    tileNum: number,
    isForward: boolean,
    keepFocus = false
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 8.2, 8.6);
    await this.waitMs(420);
    if (this.disposed) return;

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.12, pos.z);
    this.effectsGroup.add(grp);
    const tint = isForward ? 0x67e8f9 : 0xfbbf24;
    const vortexGeo = new THREE.TorusGeometry(0.9, 0.075, 8, 28);
    const vortexMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.9, depthWrite: false });
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(vortexGeo, vortexMat);
      ring.position.y = i * 0.38;
      ring.rotation.x = Math.PI / 2 + (i % 2 ? 0.22 : -0.22);
      grp.add(ring);
      rings.push(ring);
    }

    const dustGeo = new THREE.SphereGeometry(0.075, 6, 5);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xd6c7a0, transparent: true, opacity: 0.78 });
    const dust: THREE.Mesh[] = [];
    for (let i = 0; i < 34; i++) {
      const particle = new THREE.Mesh(dustGeo, dustMat);
      particle.userData = { angle: (i / 34) * Math.PI * 2, height: (i % 9) * 0.31, radius: 0.42 + (i % 4) * 0.16, speed: 2.2 + (i % 5) * 0.24 };
      grp.add(particle);
      dust.push(particle);
    }
    const groundShockGeo = new THREE.RingGeometry(0.72, 1.02, 40);
    groundShockGeo.rotateX(-Math.PI / 2);
    const groundShockMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
    const groundShock = new THREE.Mesh(groundShockGeo, groundShockMat);
    groundShock.position.y = 0.025;
    grp.add(groundShock);

    const state = owner === 'player' ? this.playerState : this.rivalState;
    state.flinchTimer = 0.65;
    state.flinchDuration = 0.65;
    this.spawnLandingBurst(pos, tint, 0.9);
    this.tempEffects.push({
      age: 0,
      duration: 3.85,
      onUpdate: (t) => {
        const fade = t > 0.76 ? Math.max(0, (1 - t) / 0.24) : 1;
        rings.forEach((ring, index) => {
          const phase = t * Math.PI * 7 * (index % 2 ? -1 : 1);
          ring.rotation.y = phase + index * 0.8;
          ring.rotation.x = Math.PI / 2 + Math.sin(t * Math.PI * 3 + index) * 0.18;
          ring.position.y = index * 0.34 + t * 0.72;
          ring.scale.setScalar(0.72 + Math.sin(t * Math.PI * 2 + index) * 0.09 + t * 0.18);
        });
        dust.forEach((particle) => {
          const data = particle.userData as { angle: number; height: number; radius: number; speed: number };
          const angle = data.angle + t * data.speed * Math.PI * 2;
          const climb = (data.height + t * 5.2) % 4.4;
          const radius = data.radius * (0.92 + 0.18 * Math.sin(t * 8 + data.angle));
          particle.position.set(Math.cos(angle) * radius, climb, Math.sin(angle) * radius);
          particle.scale.setScalar(0.65 + 0.45 * Math.sin(t * 9 + data.angle));
        });
        vortexMat.opacity = 0.9 * fade;
        dustMat.opacity = 0.78 * fade;
        groundShock.scale.setScalar(0.8 + t * 2.7);
        groundShockMat.opacity = 0.82 * (1 - t);
        grp.rotation.y += 0.018;
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        vortexGeo.dispose(); vortexMat.dispose();
        dustGeo.dispose(); dustMat.dispose();
        groundShockGeo.dispose(); groundShockMat.dispose();
      },
    });
    await this.waitMs(3850);
    if (!keepFocus && !this.disposed) this.clearCameraFocus();
  }

  public async playTripleSixCrashEffect(owner: TurnOwner, tileNum: number): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 8.2, 8.6);
    this.triggerDiceCrashEffect(owner);
    this.spawnDizzyStarsFx(pos, 3.8);
    state.flinchTimer = 4.4;
    state.flinchDuration = 4.4;

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.25, pos.z);
    this.effectsGroup.add(grp);

    const ringGeo = new THREE.TorusGeometry(1.12, 0.095, 8, 24);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(ringGeo, ringMat);
      grp.add(m);
      rings.push(m);
    }

    this.tempEffects.push({
      age: 0,
      duration: 5.0,
      onUpdate: (t) => {
        ringMat.opacity = 0.95 * (1 - t);
        rings.forEach((m, idx) => {
          const wave = (t * 3 + idx * 0.33) % 1;
          m.scale.setScalar(0.65 + wave * 1.65);
          m.position.y = wave * 1.65;
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        ringGeo.dispose();
        ringMat.dispose();
      },
    });

    await this.waitMs(2600);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xef4444);
    await this.waitMs(2500);
    if (!this.disposed) this.clearCameraFocus();
  }

  public playSparkleMoment(owner: TurnOwner, tileNum: number, colorHex = 0x34d399) {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.spawnLandingBurst(pos, colorHex);

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.4, pos.z);
    this.effectsGroup.add(grp);

    const gemGeo = new THREE.OctahedronGeometry(0.14, 0);
    const gemMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
    });
    const gems: Array<{ mesh: THREE.Mesh; ang: number }> = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(gemGeo, gemMat);
      grp.add(m);
      gems.push({ mesh: m, ang: (i / 6) * Math.PI * 2 });
    }

    this.tempEffects.push({
      age: 0,
      duration: 1.05,
      onUpdate: (t) => {
        gemMat.opacity = 0.95 * (1 - t);
        gems.forEach((g) => {
          const r = 0.35 + t * 0.95;
          g.mesh.position.set(
            Math.cos(g.ang + t * 3) * r,
            Math.sin(t * Math.PI) * 1.25,
            Math.sin(g.ang + t * 3) * r
          );
          g.mesh.rotation.y += 0.16;
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        gemGeo.dispose();
        gemMat.dispose();
      },
    });
  }

  public spawnDizzyStarsFx(pos: THREE.Vector3, duration = 2.4) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 2.35, pos.z);
    this.effectsGroup.add(grp);

    const starGeo = new THREE.OctahedronGeometry(0.2, 0);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.96,
    });
    const haloGeo = new THREE.TorusGeometry(0.78, 0.036, 6, 18);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    grp.add(halo);

    const stars: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const star = new THREE.Mesh(starGeo, starMat);
      grp.add(star);
      stars.push(star);
    }

    this.tempEffects.push({
      age: 0,
      duration,
      onUpdate: (t) => {
        const fade = t < 0.78 ? 1 : Math.max(0, (1 - t) / 0.22);
        starMat.opacity = 0.96 * fade;
        haloMat.opacity = 0.55 * fade;
        grp.rotation.z = Math.sin(t * Math.PI * 4) * 0.16;
        grp.position.y = pos.y + 2.4 + Math.sin(t * Math.PI * 5) * 0.08;
        stars.forEach((s, idx) => {
          const ang = (idx / 3) * Math.PI * 2 + t * Math.PI * 7;
          s.position.set(Math.cos(ang) * 0.78, 0.06, Math.sin(ang) * 0.78);
          s.rotation.y = ang * 2;
          s.rotation.x = t * Math.PI * 6;
          s.scale.setScalar(0.95 + Math.sin(t * Math.PI * 8 + idx) * 0.2);
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        starGeo.dispose();
        starMat.dispose();
        haloGeo.dispose();
        haloMat.dispose();
      },
    });
  }

  public spawnConfettiBurst(pos: THREE.Vector3, count = 18) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.85, pos.z);
    this.effectsGroup.add(grp);

    const pieceGeo = new THREE.PlaneGeometry(0.18, 0.11);
    const palette = [0xfacc15, 0x22d3ee, 0xf43f5e, 0x34d399, 0xc084fc];
    const mats = palette.map(
      (c) =>
        new THREE.MeshBasicMaterial({
          color: c,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        })
    );

    const pieces: Array<{
      mesh: THREE.Mesh;
      ang: number;
      radSpeed: number;
      vy: number;
      spin: number;
    }> = [];

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(pieceGeo, mats[i % mats.length]);
      grp.add(m);
      pieces.push({
        mesh: m,
        ang: (i / count) * Math.PI * 2 + (i % 3) * 0.28,
        radSpeed: 0.95 + (i % 4) * 0.35,
        vy: 2.3 + (i % 5) * 0.35,
        spin: (i % 2 === 0 ? 1 : -1) * (5 + (i % 4) * 2),
      });
    }

    this.tempEffects.push({
      age: 0,
      duration: 1.55,
      onUpdate: (t) => {
        const fade = t < 0.7 ? 0.95 : Math.max(0, 0.95 * ((1 - t) / 0.3));
        mats.forEach((mat) => {
          mat.opacity = fade;
        });
        pieces.forEach((p, idx) => {
          const r = t * p.radSpeed * 1.45;
          const y = Math.max(-0.55, p.vy * t - 2.6 * t * t);
          p.mesh.position.set(
            Math.cos(p.ang + t * 1.6) * r,
            y,
            Math.sin(p.ang + t * 1.6) * r
          );
          p.mesh.rotation.set(t * p.spin, t * p.spin * 0.8 + idx, t * p.spin * 0.5);
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        pieceGeo.dispose();
        mats.forEach((mat) => mat.dispose());
      },
    });
  }

  public async playFunnySlipEffect(
    owner: TurnOwner,
    fromTile: number,
    toTile: number
  ): Promise<void> {
    const pos = this.getTileSurfacePos(fromTile, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(fromTile, 8.2, 8.8);

    // Spawn comical 3D banana peel under token
    const peelGrp = new THREE.Group();
    peelGrp.position.set(pos.x, pos.y + 0.08, pos.z);
    this.effectsGroup.add(peelGrp);

    const peelGeo = new THREE.ConeGeometry(0.16, 0.52, 6);
    const peelMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      transparent: true,
      opacity: 0.96,
    });
    const tipGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0x713f12,
      roughness: 0.7,
      transparent: true,
      opacity: 0.96,
    });
    const stem = new THREE.Mesh(tipGeo, tipMat);
    stem.position.y = 0.24;
    peelGrp.add(stem);

    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.35;
      const petal = new THREE.Mesh(peelGeo, peelMat);
      petal.position.set(Math.cos(ang) * 0.24, 0.08, Math.sin(ang) * 0.24);
      petal.rotation.z = -Math.cos(ang) * 1.15;
      petal.rotation.x = Math.sin(ang) * 1.15;
      peelGrp.add(petal);
    }

    state.funnyMode = 'slip';
    state.funnyDuration = 1.45;
    state.funnyTimer = 1.45;
    this.spawnDizzyStarsFx(pos, 2.4);
    this.spawnLandingBurst(pos, 0xfacc15);

    this.tempEffects.push({
      age: 0,
      duration: 2.1,
      onUpdate: (t) => {
        const s = t < 0.15 ? 0.5 + (t / 0.15) * 0.6 : 1.1;
        peelGrp.scale.setScalar(s);
        peelGrp.rotation.y = t * Math.PI * 3;
        const fade = t < 0.75 ? 1 : Math.max(0, (1 - t) / 0.25);
        peelMat.opacity = 0.96 * fade;
        tipMat.opacity = 0.96 * fade;
      },
      onDispose: () => {
        this.effectsGroup.remove(peelGrp);
        peelGeo.dispose();
        peelMat.dispose();
        tipGeo.dispose();
        tipMat.dispose();
      },
    });

    await this.waitMs(1350);
    if (this.disposed) return;

    if (toTile !== fromTile) {
      await this.animateTokenAlongArch(owner, toTile, 0xf97316, 1.55, 620);
      if (this.disposed) return;
      this.spawnDizzyStarsFx(this.getTileSurfacePos(toTile, owner), 1.4);
    }
    await this.waitMs(650);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playFunnyBounceEffect(
    owner: TurnOwner,
    fromTile: number,
    toTile: number
  ): Promise<void> {
    const startPos = this.getTileSurfacePos(fromTile, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(fromTile, 8.0, 8.6);
    this.spawnLandingBurst(startPos, 0x34d399);
    state.sinkTimer = 0.14;
    state.sinkDuration = 0.14;

    await this.waitMs(240);
    if (this.disposed) return;

    this.focusOnTile(toTile, 8.2, 8.8);
    state.funnyMode = 'boing_flip';
    state.funnyDuration = 0.7;
    state.funnyTimer = 0.7;
    await this.animateTokenAlongArch(owner, toTile, 0x34d399, 2.75, 700);
    if (this.disposed) return;
    const endPos = this.getTileSurfacePos(toTile, owner);
    this.spawnConfettiBurst(endPos, 18);
    await this.waitMs(520);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playHappyDanceEffect(owner: TurnOwner, tileNum: number): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 7.8, 8.4);
    state.funnyMode = 'happy_dance';
    state.funnyDuration = 1.65;
    state.funnyTimer = 1.65;
    this.spawnConfettiBurst(pos, 22);
    this.spawnLandingBurst(pos, 0xfacc15);
    await this.waitMs(1500);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playBossTwistEffect(
    tileNum: number,
    newType: TileType,
    linkTo?: number
  ): Promise<void> {
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    const theme = this.currentTheme;
    if (!tile || !theme) return;

    tile.type = newType;
    tile.linkTo = linkTo;

    this.focusOnTile(tileNum, 8.2, 8.8);
    await this.waitMs(700);
    if (this.disposed) return;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const slabColor =
      newType === 'lion' ? 0xc2410c : newType === 'mud' ? 0x78350f : 0xbe123c;
    const slabShape = createRoundedSlabShape(2.34, 2.34, 0.22);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.29,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    slabGeo.rotateX(Math.PI / 2);
    const slabMat = new THREE.MeshStandardMaterial({
      color: slabColor,
      emissive: slabColor,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.45,
    });
    const topGeo = new THREE.PlaneGeometry(2.06, 2.06);
    topGeo.rotateX(-Math.PI / 2);
    const tex = createTileTopTexture(tile.number, newType, theme, maxAniso, linkTo);
    const topMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.boardGeometries.push(slabGeo, topGeo);
    this.boardMaterials.push(slabMat, topMat);
    this.boardTextures.push(tex);

    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.set(tile.x, 0.285, tile.z);
    slab.receiveShadow = true;
    const topDecal = new THREE.Mesh(topGeo, topMat);
    topDecal.position.set(tile.x, 0.335, tile.z);
    this.boardGroup.add(slab, topDecal);

    if (newType === 'lion') {
      const spikeGeo = new THREE.ConeGeometry(0.12, 0.32, 4);
      const spikeMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.7,
        roughness: 0.28,
        metalness: 0.65,
      });
      this.boardGeometries.push(spikeGeo);
      this.boardMaterials.push(spikeMat);
      [
        [-0.98, -0.98],
        [0.98, -0.98],
        [-0.98, 0.98],
        [0.98, 0.98],
      ].forEach(([cx, cz]) => {
        const spike = new THREE.Mesh(spikeGeo, spikeMat);
        spike.position.set(tile.x + cx, 0.44, tile.z + cz);
        this.boardGroup.add(spike);
      });
    }

    const pos = new THREE.Vector3(tile.x, 0.38, tile.z);
    this.spawnLandingBurst(pos, 0xef4444);
    this.spawnLandingBurst(pos, 0xfacc15);
    await this.waitMs(1600);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playGuardianEntrance(tileNumber: number): Promise<void> {
    const target = this.getTileSurfacePos(tileNumber, 'rival');
    this.focusOnTile(tileNumber, 5.4, 6.6);
    const guardian = this.activeBossModel;
    const origin = guardian?.position.clone();
    const originScale = guardian?.scale.clone();
    if (guardian && origin && originScale) {
      guardian.visible = true;
      guardian.position.y = origin.y - 2.4;
      guardian.scale.copy(originScale).multiplyScalar(0.82);
    }
    const ringGeo = new THREE.RingGeometry(0.5, 1.25, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(target.x, target.y + 0.035, target.z);
    this.effectsGroup.add(ring);
    const pillarGeo = new THREE.CylinderGeometry(0.12, 0.32, 3.4, 12, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(target.x, target.y + 1.7, target.z);
    this.effectsGroup.add(pillar);
    this.spawnLandingBurst(new THREE.Vector3(target.x, target.y + 0.1, target.z), 0xfbbf24, 2.0);
    this.tempEffects.push({
      age: 0, duration: 3.8,
      onUpdate: (t) => {
        const rise = t < 0.55 ? (t / 0.55) : 1;
        if (guardian && origin && originScale) {
          guardian.position.set(origin.x, origin.y - 2.4 + rise * 2.4, origin.z);
          guardian.scale.copy(originScale).multiplyScalar(0.82 + rise * 0.18 + Math.sin(t * 18) * 0.018);
          guardian.rotation.y += 0.012;
        }
        ring.scale.setScalar(0.55 + t * 2.8);
        ringMat.opacity = 0.9 * (1 - t);
        pillar.scale.y = 0.35 + Math.sin(t * Math.PI) * 0.95;
        pillarMat.opacity = Math.sin(t * Math.PI) * 0.32;
      },
      onDispose: () => {
        this.effectsGroup.remove(ring, pillar);
        ringGeo.dispose(); ringMat.dispose(); pillarGeo.dispose(); pillarMat.dispose();
        if (guardian && origin && originScale) { guardian.position.copy(origin); guardian.scale.copy(originScale); }
      },
    });
    await this.waitMs(3800);
    this.clearCameraFocus();
  }

  public async playBossPhaseAttack(tileNumber: number, phase: number): Promise<void> {
    const safePhase = Math.max(1, Math.min(3, phase));
    const tilePos = this.getTileSurfacePos(tileNumber, 'player');
    this.focusOnTile(tileNumber, safePhase === 3 ? 5.8 : 6.6, safePhase === 3 ? 6.8 : 7.4);
    await this.waitMs(180);
    if (this.disposed) return;
    const tint = safePhase === 1 ? 0xfbbf24 : safePhase === 2 ? 0xef4444 : 0xa78bfa;
    const arena = new THREE.Group();
    arena.position.set(tilePos.x, tilePos.y + 0.04, tilePos.z);
    this.effectsGroup.add(arena);
    const ringGeo = new THREE.RingGeometry(0.62, safePhase === 3 ? 1.08 : 0.86, 56);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    arena.add(ring);
    const shards: THREE.Mesh[] = [];
    const shardGeo = new THREE.ConeGeometry(safePhase === 2 ? 0.16 : 0.22, safePhase === 3 ? 1.15 : 0.78, 5);
    const shardMat = new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 1.15, roughness: 0.34, metalness: 0.5 });
    for (let i = 0; i < 8; i++) {
      const shard = new THREE.Mesh(shardGeo, shardMat);
      const angle = i / 8 * Math.PI * 2;
      shard.position.set(Math.cos(angle) * 1.35, 0.22, Math.sin(angle) * 1.35);
      shard.rotation.z = Math.PI;
      arena.add(shard); shards.push(shard);
    }
    const boss = this.activeBossModel;
    const bossStart = boss?.position.clone();
    const bossRotation = boss?.rotation.y ?? 0;
    const bossScale = boss?.scale.clone();
    this.spawnLandingBurst(new THREE.Vector3(tilePos.x, tilePos.y + 0.12, tilePos.z), tint, safePhase === 3 ? 1.8 : 1.15);
    if (safePhase === 1) this.spawnConfettiBurst(new THREE.Vector3(tilePos.x, tilePos.y + 0.3, tilePos.z), 14);
    this.tempEffects.push({
      age: 0, duration: safePhase === 1 ? 2.8 : safePhase === 2 ? 3.2 : 3.7,
      onUpdate: (t) => {
        const pulse = Math.sin(t * Math.PI);
        ring.scale.setScalar(0.65 + t * (safePhase === 3 ? 3.5 : 2.7));
        ring.rotation.z = safePhase === 2 ? t * Math.PI * 4 : 0;
        ringMat.opacity = 0.9 * (1 - t);
        shards.forEach((shard, i) => {
          const a = i / shards.length * Math.PI * 2 + t * (safePhase === 2 ? 8 : 3.2);
          const radius = safePhase === 2 ? 1.35 + pulse * 0.9 : 1.35 + t * 1.1;
          shard.position.set(Math.cos(a) * radius, 0.2 + pulse * (safePhase === 3 ? 1.25 : 0.62), Math.sin(a) * radius);
          shard.rotation.z = Math.PI + pulse * 0.45;
        });
        if (boss && bossStart && bossScale) {
          const lunge = safePhase === 2 ? Math.sin(t * Math.PI * 2) * 0.48 : Math.sin(t * Math.PI * 3) * 0.12;
          boss.position.x = bossStart.x + lunge;
          boss.position.y = bossStart.y + pulse * (safePhase === 3 ? 0.48 : 0.18);
          boss.rotation.y = bossRotation + (safePhase === 2 ? Math.sin(t * Math.PI * 2) * 0.34 : pulse * 0.08);
          boss.scale.copy(bossScale).multiplyScalar(1 + pulse * (safePhase === 3 ? 0.11 : 0.045));
        }
      },
      onDispose: () => {
        this.effectsGroup.remove(arena);
        ringGeo.dispose(); ringMat.dispose(); shardGeo.dispose(); shardMat.dispose();
        if (boss && bossStart && bossScale) { boss.position.copy(bossStart); boss.rotation.y = bossRotation; boss.scale.copy(bossScale); }
      },
    });
    await this.waitMs(safePhase === 1 ? 2800 : safePhase === 2 ? 3200 : 3700);
    this.clearCameraFocus();
  }

  public async playWhirlwindEffect(owner: TurnOwner, tileNum: number, forward: boolean): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 6.8, 7.6);
    await this.waitMs(120);
    if (this.disposed) return;
    const vortex = new THREE.Group();
    vortex.position.set(pos.x, pos.y, pos.z);
    this.effectsGroup.add(vortex);
    const ribbons: THREE.Mesh[] = [];
    const mats: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.TorusGeometry(0.48 + i * 0.16, 0.055 + i * 0.008, 8, 48);
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0x67e8f9 : 0xfbbf24, transparent: true, opacity: 0.82, depthWrite: false });
      const ribbon = new THREE.Mesh(geo, mat);
      ribbon.rotation.x = Math.PI / 2 + (i - 2) * 0.13;
      ribbon.position.y = 0.28 + i * 0.34;
      vortex.add(ribbon); ribbons.push(ribbon); mats.push(mat);
    }
    const dustGeo = new THREE.OctahedronGeometry(0.095, 0);
    const dustMat = new THREE.MeshBasicMaterial({ color: forward ? 0xfef3c7 : 0x93c5fd });
    const dust: THREE.Mesh[] = [];
    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(dustGeo, dustMat);
      vortex.add(p); dust.push(p);
    }
    this.tempEffects.push({
      age: 0, duration: 5.0,
      onUpdate: (t) => {
        vortex.rotation.y = t * Math.PI * 7 * (forward ? 1 : -1);
        const fade = Math.min(1, t * 5) * Math.min(1, (1 - t) * 5);
        ribbons.forEach((r, i) => { r.rotation.z = t * (8 + i * 1.4) * (i % 2 ? -1 : 1); r.scale.setScalar(0.72 + Math.sin(t * 16 + i) * 0.12 + t * 0.42); mats[i].opacity = 0.82 * fade; });
        dust.forEach((p, i) => { const a = i / dust.length * Math.PI * 2 + t * 13; const h = (t * 2.8 + i * 0.17) % 2.8; const radius = 0.28 + h * 0.34; p.position.set(Math.cos(a) * radius, h, Math.sin(a) * radius); p.scale.setScalar(0.45 + fade * 0.7); });
      },
      onDispose: () => { this.effectsGroup.remove(vortex); ribbons.forEach(r => r.geometry.dispose()); mats.forEach(m => m.dispose()); dustGeo.dispose(); dustMat.dispose(); },
    });
    await this.waitMs(5000);
    this.clearCameraFocus();
  }

  public playBossCombatImpact(tileNumber: number, colorHex = 0xfbbf24, strength = 1) {
    const tile = this.tiles[Math.max(0, Math.min(this.tiles.length - 1, tileNumber - 1))];
    if (!tile || this.disposed) return;
    const pos = new THREE.Vector3(tile.x, 0.42, tile.z);
    const bossLevel = this.currentTheme?.id ?? 20;
    const phase = Math.max(1, Math.min(3, Math.floor((bossLevel - 1) / 20) % 3 + 1));
    const phaseColor = phase === 1 ? 0xf59e0b : phase === 2 ? 0xef4444 : 0xa855f7;
    colorHex = bossLevel >= 20 ? phaseColor : colorHex;
    this.spawnLandingBurst(pos, colorHex, 0.82);
    this.spawnLandingBurst(new THREE.Vector3(tile.x, 0.46, tile.z), 0xffffff, 0.48);
    this.playSparkleMoment('player', tileNumber, colorHex);
    if (strength >= 2) this.spawnConfettiBurst(pos, 18);

    const shockGeo = new THREE.RingGeometry(phase === 1 ? 0.5 : phase === 2 ? 0.34 : 0.62, phase === 1 ? 0.78 : phase === 2 ? 1.02 : 0.9, phase === 3 ? 6 : 48);
    shockGeo.rotateX(-Math.PI / 2);
    const shockMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    const shock = new THREE.Mesh(shockGeo, shockMat);
    shock.position.set(tile.x, 0.455, tile.z);
    this.effectsGroup.add(shock);
    this.tempEffects.push({
      age: 0,
      duration: phase === 1 ? 0.9 : phase === 2 ? 1.15 : 1.35,
      onUpdate: (t) => {
        shock.rotation.y = phase === 2 ? t * Math.PI * 2.5 : phase === 3 ? t * Math.PI * 1.5 : 0;
        shock.scale.setScalar(0.65 + t * (phase === 3 ? 3.0 : 2.2 + strength * 0.35));
        shockMat.opacity = 0.92 * (1 - t);
      },
      onDispose: () => {
        this.effectsGroup.remove(shock);
        shockGeo.dispose();
        shockMat.dispose();
      },
    });

    if (this.activeBossModel && tileNumber === this.currentTheme?.id) {
      const boss = this.activeBossModel;
      const basePosition = boss.position.clone();
      const baseRotation = boss.rotation.z;
      const baseScale = boss.scale.clone();
      this.tempEffects.push({
        age: 0,
        duration: 0.82,
        onUpdate: (t) => {
          const impact = Math.sin(t * Math.PI);
          boss.position.x = basePosition.x + Math.sin(t * Math.PI * 7) * 0.24 * (1 - t);
          boss.position.y = basePosition.y + impact * (0.24 + strength * 0.035);
          boss.rotation.z = baseRotation + Math.sin(t * Math.PI * 5) * 0.095 * (1 - t);
          boss.scale.copy(baseScale).multiplyScalar(1 - impact * 0.075);
        },
        onDispose: () => {
          boss.position.copy(basePosition);
          boss.rotation.z = baseRotation;
          boss.scale.copy(baseScale);
        },
      });
    }
  }

  public async playBossIntroZoom(): Promise<void> {
    // Boss reveals belong to the active milestone tile (20, 40, 60, 80 or 100),
    // not always Tile 100. This keeps the Level 20 King reveal on its own arena.
    const bossTileNumber = this.currentTheme?.id ?? this.tiles.length;
    const bossTile = this.tiles[
      Math.max(0, Math.min(this.tiles.length - 1, bossTileNumber - 1))
    ];
    if (bossTile) {
      this.spawnLandingBurst(new THREE.Vector3(bossTile.x, 0.34, bossTile.z), 0xef4444);
      this.spawnLandingBurst(new THREE.Vector3(bossTile.x, 0.34, bossTile.z), 0xfacc15);

      // Load a different uploaded boss GLB for each 20-level showdown.
      // These heavyweight models are loaded only for boss encounters.
      try {
        const bossModelByLevel: Record<number, string> = {
          20: 'african-lion.glb',
          40: 'Executioner.glb',
          60: '18_WaterDragon.glb',
          80: 'LightningWizard.glb',
          100: '24_Element_Dark.glb',
        };
        const bossModelFile = bossModelByLevel[bossTileNumber] ?? 'King.glb';
        const gltf = await this.tokenGltfLoader.loadAsync(
          bossTileNumber === 20
            ? `/assets/${bossModelFile}`
            : `/assets/board/cards-events/special-cards/${bossModelFile}`
        );
        if (this.disposed) return;
        const boss = cloneSkeleton(gltf.scene);
        boss.traverse((object) => {
          // The supplied King GLB contains a separate Plane.036 backdrop mesh
          // using a black unlit atlas. Hide that backdrop; retain the animated
          // King geometry and its diffuse material intact.
          if (object.name === '6_King_bg' || object.name === 'Plane.036') {
            object.visible = false;
            return;
          }
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry = mesh.geometry.clone();
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((material) => material.clone())
            : mesh.material.clone();
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = true;
        });
        boss.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(boss);
        if (!bounds.isEmpty()) {
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const fit = Math.min(1, (bossTileNumber === 20 ? 4.25 : 3.6) / Math.max(size.x, size.y, size.z, 0.001));
          const normalized = new THREE.Group();
          normalized.add(boss);
          normalized.scale.setScalar(fit);
          boss.position.set(-center.x, -bounds.min.y, -center.z);
          normalized.position.set(bossTile.x, 0.38, bossTile.z);
          normalized.scale.setScalar(fit * (bossTileNumber === 20 ? 0.92 : 0.72));
          normalized.rotation.y = Math.PI * 0.18;
          this.effectsGroup.add(normalized);
          this.activeBossModel = normalized;

          const mixer = gltf.animations.length
            ? new THREE.AnimationMixer(boss)
            : null;
          const idleClip = gltf.animations.find((item) => /idle|stand|breath/i.test(item.name))
            ?? gltf.animations[0];
          const attackClip = gltf.animations.find((item) => /roar|attack|hit|cast|spell/i.test(item.name))
            ?? gltf.animations.find((item) => item !== idleClip);
          let activeBossAction: THREE.AnimationAction | null = null;
          let bossAttackTriggered = false;
          let bossReturnTriggered = false;
          if (mixer && idleClip) {
            activeBossAction = mixer.clipAction(idleClip);
            activeBossAction.reset().fadeIn(0.18).play();
          }

          this.tempEffects.push({
            age: 0,
            // Keep the summoned boss in the arena for the full match; it is
            // disposed automatically when the level is rebuilt or the effect expires.
            duration: 240,
            onUpdate: (t, delta) => {
              const elapsed = t * 240;
              const entrance = Math.max(0, 1 - elapsed / 1.45);
              normalized.position.y = 0.38 + entrance * 0.9 + Math.sin(elapsed * 1.9) * 0.075;
              normalized.rotation.y += delta * 0.18;
              const reveal = Math.min(1, elapsed * 4.5);
              const pulse = 1 + Math.sin(elapsed * 3.2) * 0.012;
              normalized.scale.setScalar(fit * (bossTileNumber === 20 ? 0.92 : 0.72) * reveal * pulse);
              if (mixer && attackClip && !bossAttackTriggered && elapsed >= 1.25) {
                const nextAction = mixer.clipAction(attackClip);
                activeBossAction?.fadeOut(0.12);
                nextAction.reset().setLoop(THREE.LoopOnce, 1);
                nextAction.clampWhenFinished = true;
                nextAction.fadeIn(0.12).play();
                activeBossAction = nextAction;
                bossAttackTriggered = true;
              } else if (mixer && idleClip && bossAttackTriggered && !bossReturnTriggered && elapsed >= 3.5) {
                const nextAction = mixer.clipAction(idleClip);
                activeBossAction?.fadeOut(0.18);
                nextAction.reset().fadeIn(0.18).play();
                activeBossAction = nextAction;
                bossReturnTriggered = true;
              }
              mixer?.update(delta);
            },
            onDispose: () => {
              this.effectsGroup.remove(normalized);
              if (this.activeBossModel === normalized) this.activeBossModel = null;
              mixer?.stopAllAction();
              boss.traverse((object) => {
                const mesh = object as THREE.Mesh;
                if (!mesh.isMesh) return;
                mesh.geometry.dispose();
                if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
                else mesh.material.dispose();
              });
            },
          });
        }
      } catch {
        // Keep the procedural boss intro if the optional King GLB cannot load.
      }
    }
    if (bossTile) {
      const bossTarget = new THREE.Vector3(bossTile.x, 0.85, bossTile.z);
      const mobileScale = this.camera.aspect < 1.2 ? 1.12 : 1;
      await this.runCinematicCameraShot(
        bossTarget,
        new THREE.Vector3(bossTile.x, 9.2 * mobileScale, bossTile.z + 13.2 * mobileScale),
        1050
      );
      if (this.disposed) return;
      await this.runCinematicCameraShot(
        bossTarget,
        new THREE.Vector3(bossTile.x + 9.5 * mobileScale, 7.4 * mobileScale, bossTile.z + 9.5 * mobileScale),
        1100
      );
      if (this.disposed) return;
      // Hold on the boss long enough for the GLB idle/attack/return animation
      // to read clearly on a phone before the wide-arena pullback.
      await this.waitMs(2200);
      if (this.disposed) return;
      await this.runCinematicCameraShot(
        new THREE.Vector3(0, 0.3, 0),
        new THREE.Vector3(0, this.computeCameraDistance(this.camera.aspect) * 0.68, this.computeCameraDistance(this.camera.aspect) * 0.733),
        850
      );
    }
  }

  public async playDefeatZoom(owner: TurnOwner = 'rival'): Promise<void> {
    const tileNum = owner === 'player' ? this.playerState.currentTile : this.rivalState.currentTile;
    const pos = this.getTileSurfacePos(Math.max(1, tileNum), owner);
    this.spawnLandingBurst(pos, 0xf43f5e);
    this.spawnLandingBurst(pos, 0x7f1d1d);
    const mobileScale = this.camera.aspect < 1.2 ? 1.16 : 1;
    await this.runCinematicCameraShot(
      new THREE.Vector3(pos.x, pos.y + 0.65, pos.z),
      new THREE.Vector3(pos.x + 8.5 * mobileScale, pos.y + 7.2 * mobileScale, pos.z + 11.5 * mobileScale),
      850
    );
    if (this.disposed) return;
    await this.runCinematicCameraShot(
      new THREE.Vector3(0, 0.3, 0),
      new THREE.Vector3(0, this.computeCameraDistance(this.camera.aspect) * 0.68, this.computeCameraDistance(this.camera.aspect) * 0.733),
      900
    );
  }

  private async runCinematicCameraShot(
    target: THREE.Vector3,
    cameraPosition: THREE.Vector3,
    durationMs: number
  ): Promise<void> {
    if (this.disposed) return;
    this.cinematicCam.fromPosition.copy(this.camera.position);
    this.cinematicCam.toPosition.copy(cameraPosition);
    this.camera.getWorldDirection(_vec3A);
    this.cinematicCam.fromTarget.copy(this.camera.position).add(_vec3A.multiplyScalar(10));
    this.cinematicCam.toTarget.copy(target);
    this.cinematicCam.elapsed = 0;
    this.cinematicCam.duration = Math.max(0.25, durationMs / 1000);
    this.cinematicCam.active = true;
    await this.waitMs(durationMs);
    if (!this.disposed) {
      this.cinematicCam.active = false;
      this.camera.position.copy(this.cinematicCam.toPosition);
      this.camera.lookAt(this.cinematicCam.toTarget);
    }
  }

  public async playVictoryZoom(owner: TurnOwner): Promise<void> {
    const pos = this.getTileSurfacePos(100, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.activeEventTileNum = 100;
    this.cinematicCam.active = false;
    state.funnyMode = 'happy_dance';
    state.funnyDuration = 6.2;
    state.funnyTimer = 6.2;
    this.spawnConfettiBurst(pos, 34);

    // Three cinematic shots: hero close-up, sweeping three-quarter orbit, then a
    // wide royal-arena reveal. The last shot returns smoothly to the normal view.
    const mobileScale = this.camera.aspect < 1.2 ? 1.18 : 1;
    await this.runCinematicCameraShot(
      new THREE.Vector3(pos.x, pos.y + 0.85, pos.z),
      new THREE.Vector3(pos.x, pos.y + 10.5 * mobileScale, pos.z + 15.5 * mobileScale),
      900
    );
    if (this.disposed) return;
    await this.runCinematicCameraShot(
      new THREE.Vector3(pos.x, pos.y + 0.7, pos.z),
      new THREE.Vector3(pos.x + 12.5 * mobileScale, pos.y + 8.2 * mobileScale, pos.z + 8.5 * mobileScale),
      1100
    );
    if (this.disposed) return;
    const normalDistance = this.computeCameraDistance(this.camera.aspect);
    await this.runCinematicCameraShot(
      new THREE.Vector3(0, 0.3, 0),
      new THREE.Vector3(0, normalDistance * 0.68, normalDistance * 0.733),
      1050
    );
    if (this.disposed) return;
    await this.waitMs(500);
    if (this.disposed) return;

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.2, pos.z);
    this.effectsGroup.add(grp);

    const coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.07, 14);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.96,
    });

    const gemGeo = new THREE.OctahedronGeometry(0.2, 0);
    const cyanMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
    });

    const fallingCoins: Array<{
      mesh: THREE.Mesh;
      x: number;
      z: number;
      startY: number;
      speed: number;
      phase: number;
    }> = [];
    for (let i = 0; i < 28; i++) {
      const coin = new THREE.Mesh(coinGeo, coinMat);
      const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.4;
      const rad = 0.35 + (i % 5) * 0.62;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const startY = 7.5 + (i % 7) * 1.15;
      coin.position.set(x, startY, z);
      grp.add(coin);
      fallingCoins.push({
        mesh: coin,
        x,
        z,
        startY,
        speed: 0.9 + (i % 4) * 0.24,
        phase: (i * 0.19) % 1,
      });
    }

    const sparkles: Array<{ mesh: THREE.Mesh; ang: number; speed: number }> = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(gemGeo, cyanMat);
      grp.add(m);
      sparkles.push({
        mesh: m,
        ang: (i / 14) * Math.PI * 2,
        speed: 1.1 + (i % 3) * 0.35,
      });
    }

    this.spawnLandingBurst(pos, 0xfacc15);
    this.spawnLandingBurst(pos, 0x38bdf8);

    this.tempEffects.push({
      age: 0,
      duration: 4.8,
      onUpdate: (t) => {
        const fade = t < 0.82 ? 1 : Math.max(0, (1 - t) / 0.18);
        coinMat.opacity = 0.96 * fade;
        cyanMat.opacity = 0.95 * fade;

        fallingCoins.forEach((c, idx) => {
          const cycle = (t * c.speed * 1.8 + c.phase) % 1;
          const fallY = c.startY * (1 - cycle * cycle);
          const bounce = cycle > 0.85 ? Math.sin(((cycle - 0.85) / 0.15) * Math.PI) * 0.75 : 0;
          c.mesh.position.set(
            c.x + Math.sin(t * 4 + idx) * 0.14,
            Math.max(0.18, fallY + bounce),
            c.z + Math.cos(t * 4 + idx) * 0.14
          );
          c.mesh.rotation.y += 0.18;
          c.mesh.rotation.z += 0.1;
        });

        sparkles.forEach((sparkle, idx) => {
          const radius = 0.45 + ((t * 1.5) % 1) * sparkle.speed * 1.8;
          sparkle.mesh.position.set(
            Math.cos(sparkle.ang + t * 4) * radius,
            Math.sin(((t * 2 + idx * 0.1) % 1) * Math.PI) * 2.2,
            Math.sin(sparkle.ang + t * 4) * radius
          );
          sparkle.mesh.rotation.y += 0.14;
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        coinGeo.dispose();
        coinMat.dispose();
        gemGeo.dispose();
        cyanMat.dispose();
      },
    });

    await this.waitMs(1600);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xfacc15);
    this.spawnConfettiBurst(pos, 28);
    await this.waitMs(1600);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0x38bdf8);
    await this.waitMs(1600);
    this.clearCameraFocus();
  }
  public spawnLandingBurst(pos: THREE.Vector3, colorHex: number, duration = 0.45) {
    const geo = new THREE.RingGeometry(0.42, 0.66, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + 0.04, pos.z);
    this.effectsGroup.add(mesh);
    this.ringBursts.push({ mesh, material: mat, age: 0, duration });
  }

  public playMiniGameBackdropPulse(accentHex = 0xf59e0b) {
    if (this.disposed) return;
    _vec3A.set(0, 0.45, 0);
    this.spawnLandingBurst(_vec3A, accentHex);
    this.spawnLandingBurst(this.playerToken.position, 0x38bdf8);
    this.spawnConfettiBurst(_vec3A, 14);
    this.playerState.funnyMode = 'boing_flip';
    this.playerState.funnyDuration = 0.85;
    this.playerState.funnyTimer = 0.85;
  }

  public playMiniGameActionBurst(
    kind: 'coin' | 'fever' | 'vault' | 'hit',
    accentHex = 0xf59e0b
  ) {
    if (this.disposed) return;
    if (kind === 'hit') {
      this.spawnLandingBurst(this.playerToken.position, 0xf43f5e);
      return;
    }
    this.spawnLandingBurst(this.playerToken.position, accentHex);
    if (kind === 'fever' || kind === 'vault') {
      this.spawnConfettiBurst(this.playerToken.position, kind === 'fever' ? 16 : 10);
      this.playerState.funnyMode = 'boing_flip';
      this.playerState.funnyDuration = 0.55;
      this.playerState.funnyTimer = 0.55;
    }
  }

  public playMiniGameSuccessBurst(accentHex = 0xfacc15) {
    if (this.disposed) return;
    const pos = this.playerToken.position;
    this.spawnConfettiBurst(pos, 26);
    this.spawnLandingBurst(pos, accentHex);
    this.spawnLandingBurst(pos, 0x38bdf8);
    this.playerState.funnyMode = 'happy_dance';
    this.playerState.funnyDuration = 1.8;
    this.playerState.funnyTimer = 1.8;
  }

  public resetBoardViewForMatch() {
    if (this.disposed) return;
    this.clearTempEffects();
    this.flushWaitTimers();
    this.playerDiceGroup.visible = false;
    this.rivalDiceGroup.visible = false;
    this.diceAnim.active = false;
    this.diceAnim.visibleTimer = 0;
    this.diceAnim.crashShake = 0;
    this.focusCam.active = false;
    this.userInteracting = false;
    this.forceCamSnap = true;
  }

  private updateTokenAnimation(
    state: TokenAnimState,
    token: THREE.Group,
    delta: number,
    elapsed = 0
  ) {
    if (state.isMoving) {
      state.progress = Math.min(1, state.progress + delta / state.duration);
      const t = state.progress;

      if (state.curve) {
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        state.curve.getPoint(eased, _vec3A);
        const stridePhase = t * Math.PI * 8;
        const footfall = Math.pow(Math.max(0, Math.sin(stridePhase)), 2);
        _vec3A.y += footfall * 0.01;
        token.position.copy(_vec3A);
        token.rotation.z = Math.sin(stridePhase * 0.5) * 0.012;
        token.rotation.x = Math.cos(stridePhase) * 0.009;
        const gaitVisual = token === this.playerToken ? this.playerVisual : this.rivalVisual;
        gaitVisual.rotation.z = Math.sin(stridePhase * 0.5) * 0.025;
        gaitVisual.rotation.x = Math.sin(stridePhase) * 0.018;
        gaitVisual.position.y = footfall * 0.018;
      } else {
        // Smoothstep gives the hop a softer take-off and touchdown instead
        // of the abrupt easing that can make the lion look like it is sliding.
        // Grounded creature gait: travel along the tile surface, with alternating
        // footfall pulses and a subtle shoulder roll instead of the old pogo-hop.
        const eased = t * t * (3 - 2 * t);
        _vec3A.lerpVectors(state.startPos, state.endPos, eased);
        const stridePhase = t * Math.PI * 8;
        const footfall = Math.pow(Math.max(0, Math.sin(stridePhase)), 2);
        _vec3A.y += state.arcHeight + footfall * 0.008;
        token.position.copy(_vec3A);
        token.rotation.z = Math.sin(stridePhase * 0.5) * 0.012;
        token.rotation.x = Math.cos(stridePhase) * 0.009;
        const gaitVisual = token === this.playerToken ? this.playerVisual : this.rivalVisual;
        gaitVisual.rotation.z = Math.sin(stridePhase * 0.5) * 0.025;
        gaitVisual.rotation.x = Math.sin(stridePhase) * 0.018;
        gaitVisual.position.y = footfall * 0.018;
        const compression = 1 - footfall * 0.012;
        token.scale.set(1 / Math.sqrt(compression), compression, 1 / Math.sqrt(compression));
      }

      if (state.funnyTimer > 0 && state.funnyMode === 'boing_flip') {
        state.funnyTimer = Math.max(0, state.funnyTimer - delta);
        const fp = 1 - state.funnyTimer / Math.max(0.01, state.funnyDuration);
        token.rotation.x = fp * Math.PI * 2;
        token.rotation.z = Math.sin(fp * Math.PI * 2) * 0.15;
      }

      if (t >= 1) {
        state.isMoving = false;
        state.curve = null;
        state.bouncePhase = 1;
        token.position.copy(state.endPos);
        token.rotation.x = 0;
        token.rotation.z = 0;
        token.scale.set(1, 1, 1);
        const settledVisual = token === this.playerToken ? this.playerVisual : this.rivalVisual;
        settledVisual.rotation.set(0, 0, 0);
        settledVisual.position.y = 0;
        if (state.funnyMode === 'boing_flip') {
          state.funnyMode = 'none';
          state.funnyTimer = 0;
        }
      }
    } else if (state.submergeTimer > 0 && state.submergeMode !== 'none') {
      state.submergeTimer = Math.max(0, state.submergeTimer - delta);
      const p = 1 - state.submergeTimer / Math.max(0.01, state.submergeDuration);

      if (state.submergeMode === 'mud_sink') {
        token.visible = p < 0.65;
        const sinkP = Math.min(1, p / 0.65);
        const ease = sinkP * sinkP;
        token.position.y = state.endPos.y - ease * 2.4;
        token.rotation.z = Math.sin(sinkP * Math.PI * 3) * 0.15 * (1 - sinkP);
        const s = Math.max(0.22, 1 - ease * 0.78);
        token.scale.set(s, s, s);
      } else if (state.submergeMode === 'mud_emerge') {
        token.visible = true;
        const ease = 1 - Math.pow(1 - p, 2.4);
        token.position.y = state.endPos.y - (1 - ease) * 2.1;
        token.rotation.z = Math.sin((1 - p) * Math.PI * 2) * 0.08;
        const s = 0.32 + ease * 0.68;
        token.scale.set(s, s, s);
        if (state.submergeTimer <= 0) {
          token.position.y = state.endPos.y;
          token.scale.set(1, 1, 1);
          token.rotation.z = 0;
        }
      } else if (state.submergeMode === 'portal_out') {
        const ease = p * p;
        const s = Math.max(0.04, 1 - ease * 0.96);
        token.scale.set(s, s, s);
        token.position.y = state.endPos.y + ease * 0.75;
        token.rotation.y += delta * 11;
        token.visible = p < 0.85;
      } else if (state.submergeMode === 'portal_in') {
        token.visible = true;
        const ease = 1 - Math.pow(1 - p, 2.5);
        const s = 0.05 + ease * 0.95;
        token.scale.set(s, s, s);
        token.position.y = state.endPos.y + (1 - ease) * 0.85;
        token.rotation.y = (1 - ease) * Math.PI * 3;
        if (state.submergeTimer <= 0) {
          token.position.y = state.endPos.y;
          token.scale.set(1, 1, 1);
          token.rotation.y = 0;
        }
      }
    } else if (state.funnyTimer > 0 && state.funnyMode !== 'none') {
      state.funnyTimer = Math.max(0, state.funnyTimer - delta);
      const p = 1 - state.funnyTimer / Math.max(0.01, state.funnyDuration);

      if (state.funnyMode === 'slip') {
        token.position.y = state.endPos.y + Math.abs(Math.sin(p * Math.PI * 3)) * 0.62;
        token.rotation.y += delta * 15;
        token.rotation.z = Math.sin(p * Math.PI * 10) * 0.38 * (1 - p * 0.35);
        token.rotation.x = Math.cos(p * Math.PI * 8) * 0.22 * (1 - p * 0.35);
        const sq = 1 - Math.abs(Math.sin(p * Math.PI * 4)) * 0.14;
        token.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      } else if (state.funnyMode === 'boing_flip') {
        const jump = Math.sin(p * Math.PI);
        token.position.y = state.endPos.y + jump * 1.15;
        token.rotation.x = p * Math.PI * 2;
        const sq = 1 + jump * 0.18;
        token.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      } else if (state.funnyMode === 'happy_dance') {
        const hop = Math.abs(Math.sin(p * Math.PI * 6));
        token.position.y = state.endPos.y + hop * 0.68;
        token.rotation.z = Math.sin(p * Math.PI * 6) * 0.24;
        token.rotation.y = Math.sin(p * Math.PI * 4) * 0.65 + p * Math.PI * 2;
        const sq = 1 + hop * 0.14;
        token.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      }

      if (state.funnyTimer <= 0) {
        state.funnyMode = 'none';
        token.position.y = state.endPos.y;
        token.rotation.set(0, 0, 0);
        token.scale.set(1, 1, 1);
      }
    } else if (state.sinkTimer > 0) {
      state.sinkTimer = Math.max(0, state.sinkTimer - delta);
      const p = 1 - state.sinkTimer / state.sinkDuration;
      const sinkWave = Math.sin(p * Math.PI);
      token.position.y = state.endPos.y - sinkWave * 0.18;
      token.scale.set(1 + sinkWave * 0.12, 1 - sinkWave * 0.2, 1 + sinkWave * 0.12);
      token.rotation.z = Math.sin(p * Math.PI * 4) * 0.09 * sinkWave;
      if (state.sinkTimer <= 0) {
        token.position.y = state.endPos.y;
        token.scale.set(1, 1, 1);
        token.rotation.z = 0;
      }
    } else if (state.flinchTimer > 0) {
      state.flinchTimer = Math.max(0, state.flinchTimer - delta);
      const p = 1 - state.flinchTimer / state.flinchDuration;
      const wave = Math.sin(p * Math.PI);
      token.position.y = state.endPos.y + wave * 0.24;
      token.rotation.z = Math.sin(p * Math.PI * 5) * 0.18 * (1 - p);
      token.scale.set(1 + wave * 0.1, 1 - wave * 0.18, 1 + wave * 0.1);
      if (state.flinchTimer <= 0) {
        token.position.y = state.endPos.y;
        token.scale.set(1, 1, 1);
        token.rotation.z = 0;
      }
    } else if (state.bouncePhase > 0) {
      state.bouncePhase = Math.max(0, state.bouncePhase - delta * 5.2);
      const squash = 1 - Math.sin(state.bouncePhase * Math.PI) * 0.16;
      token.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    } else {
      // Gentle alive breathing & subtle idle sway with grounded base
      const phase = token === this.playerToken ? 0 : 1.7;
      const breathe = 1 + Math.sin(elapsed * 2.4 + phase) * 0.028;
      token.position.y = state.endPos.y;
      token.position.z = state.endPos.z;
      token.scale.set(1 / Math.sqrt(breathe), breathe, 1 / Math.sqrt(breathe));
      token.rotation.z = Math.sin(elapsed * 1.5 + phase) * 0.032;
      token.rotation.x = 0;
    }

    const shadow = token === this.playerToken ? this.playerContactShadow : this.rivalContactShadow;
    if (shadow) {
      const lift = Math.max(0, token.position.y - state.endPos.y);
      const moving = state.isMoving || state.bouncePhase > 0 || state.funnyTimer > 0;
      const spread = 1 + Math.min(0.42, lift * 0.22);
      shadow.scale.set(spread, spread, 1);
      const material = shadow.material as THREE.MeshBasicMaterial;
      material.opacity = THREE.MathUtils.clamp(0.62 - lift * 0.2 - (moving ? 0.08 : 0), 0.22, 0.62);
    }

    const crest = token.getObjectByName('crest');
    if (crest) {
      crest.rotation.y += delta * 1.4;
    }
  }

  private updateDiceAnimation(delta: number) {
    const activeDice =
      this.activeDiceOwner === 'player' ? this.playerDiceGroup : this.rivalDiceGroup;
    if (!activeDice.visible) return;

    if (this.diceAnim.active) {
      this.diceAnim.elapsed += delta;
      const t = Math.min(1, this.diceAnim.elapsed / this.diceAnim.duration);
      const easeOut = 1 - Math.pow(1 - t, 3);

      const bounce = Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * 2.1;
      activeDice.position.set(
        this.diceAnim.anchorPos.x,
        this.diceAnim.anchorPos.y + bounce,
        this.diceAnim.anchorPos.z
      );

      const extraSpin = (1 - easeOut) * Math.PI * 6;
      _eulerA.set(extraSpin, extraSpin * 0.7, extraSpin * 0.4);
      _quatA.setFromEuler(_eulerA);
      _quatB.copy(this.diceAnim.targetQuat).multiply(_quatA);
      activeDice.quaternion.slerpQuaternions(this.diceAnim.startQuat, _quatB, easeOut);

      if (t >= 1) {
        this.diceAnim.active = false;
        activeDice.quaternion.copy(this.diceAnim.targetQuat);
        activeDice.position.copy(this.diceAnim.anchorPos);
      }
    } else {
      if (this.diceAnim.crashShake > 0) {
        this.diceAnim.crashShake = Math.max(0, this.diceAnim.crashShake - delta);
        activeDice.position.x =
          this.diceAnim.anchorPos.x + Math.sin(this.diceAnim.crashShake * 55) * 0.35;
      }
      this.diceAnim.visibleTimer -= delta;
      if (this.diceAnim.visibleTimer <= 0) {
        activeDice.visible = false;
      }
    }
  }

  private updateCameraFollow(delta: number) {
    this.controls.enabled = !this.cinematicCam.active;
    if (this.cinematicCam.active) {
      this.cinematicCam.elapsed = Math.min(
        this.cinematicCam.duration,
        this.cinematicCam.elapsed + delta
      );
      const linear = this.cinematicCam.elapsed / this.cinematicCam.duration;
      const eased = linear * linear * (3 - 2 * linear);
      this.camera.position.lerpVectors(
        this.cinematicCam.fromPosition,
        this.cinematicCam.toPosition,
        eased
      );
      _vec3B.lerpVectors(
        this.cinematicCam.fromTarget,
        this.cinematicCam.toTarget,
        eased
      );
      this.camera.lookAt(_vec3B);
      return;
    }
    // While the player is inspecting the arena, OrbitControls owns the camera.
    // Do not overwrite its orbit or zoom with the automatic framing pass.
    if (this.userInteracting) {
      this.controls.enabled = true;
      this.controls.update();
      return;
    }
    this.controls.target.set(0, 0, 0);
    const camZ = this.computeCameraDistance(this.camera.aspect);
    // Preserve the polished default 3/4 view whenever Reset View is selected.
    this.camera.position.set(0, camZ * 0.68, camZ * 0.733);
    this.camera.lookAt(0, 0, 0);
  }

  private updateEffects(delta: number, elapsed: number) {

    if (this.portalPulseTimer > 0) {
      this.portalPulseTimer = Math.max(0, this.portalPulseTimer - delta);
    }
    for (let i = 0; i < this.portalRings.length; i++) {
      const ring = this.portalRings[i];
      const isPulsed =
        this.portalPulseTimer > 0 &&
        Math.hypot(ring.position.x - this.portalPulsePos.x, ring.position.z - this.portalPulsePos.z) < 0.8;
      ring.rotation.y += delta * (isPulsed ? 8.5 : 2.2);
      ring.position.y = 0.385 + Math.sin(elapsed * 2.8 + i) * 0.025 + (isPulsed ? 0.14 : 0);
      ring.scale.setScalar(isPulsed ? 1.24 : 0.96 + Math.sin(elapsed * 3.0 + i) * 0.025);
    }

    if (this.activePlayerRingMesh) {
      const pTile = this.tiles[Math.max(0, Math.min(this.tiles.length - 1, this.playerState.currentTile - 1))];
      if (pTile) {
        this.activePlayerRingMesh.visible = true;
        this.activePlayerRingMesh.position.set(pTile.x, 0.415, pTile.z);
      } else {
        this.activePlayerRingMesh.visible = false;
      }
    }

    if (this.activeEventRingMesh) {
      const eTile =
        this.activeEventTileNum !== null
          ? this.tiles[Math.max(0, Math.min(this.tiles.length - 1, this.activeEventTileNum - 1))]
          : null;
      if (eTile) {
        this.activeEventRingMesh.visible = true;
        this.activeEventRingMesh.position.set(eTile.x, 0.428, eTile.z);
        if (this.activeEventRingMat) {
          this.activeEventRingMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 5.2) * 0.22;
        }
      } else {
        this.activeEventRingMesh.visible = false;
      }
    }

    if (this.shieldBubble.visible) this.shieldBubble.rotation.y += delta * 0.8;
    if (this.freezeCage.visible) this.freezeCage.rotation.y -= delta * 0.9;

    for (let i = this.ringBursts.length - 1; i >= 0; i--) {
      const b = this.ringBursts[i];
      b.age += delta;
      const t = Math.min(1, b.age / b.duration);
      const scale = 1 + t * 2.2;
      b.mesh.scale.set(scale, scale, 1);
      b.material.opacity = 0.9 * (1 - t);
      if (t >= 1) {
        this.effectsGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.material.dispose();
        this.ringBursts.splice(i, 1);
      }
    }

    for (let i = this.tempEffects.length - 1; i >= 0; i--) {
      const fx = this.tempEffects[i];
      fx.age += delta;
      const t = Math.min(1, fx.age / fx.duration);
      fx.onUpdate(t, delta);
      if (t >= 1) {
        fx.onDispose();
        this.tempEffects.splice(i, 1);
      }
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(0.08, this.clock.getDelta());
      const animDelta = this.paused ? 0 : delta;
      const elapsed = this.clock.elapsedTime;

      if (this.playerMoveAction && this.playerIdleAction && this.playerActionMoving !== this.playerState.isMoving) {
        this.playerActionMoving = this.playerState.isMoving;
        this.playerIdleAction.setEffectiveWeight(this.playerActionMoving ? 0 : 1);
        this.playerMoveAction.setEffectiveWeight(this.playerActionMoving ? 1 : 0);
        this.playerIdleAction.fadeIn(0.16);
        if (this.playerActionMoving) this.playerMoveAction.fadeIn(0.16);
        else this.playerMoveAction.fadeOut(0.16);
      }
      this.playerTokenMixer?.update(animDelta);
      if (this.rivalMoveAction && this.rivalIdleAction && this.rivalActionMoving !== this.rivalState.isMoving) {
        this.rivalActionMoving = this.rivalState.isMoving;
        this.rivalIdleAction.setEffectiveWeight(this.rivalActionMoving ? 0 : 1);
        this.rivalMoveAction.setEffectiveWeight(this.rivalActionMoving ? 1 : 0);
        this.rivalIdleAction.fadeIn(0.16);
        if (this.rivalActionMoving) this.rivalMoveAction.fadeIn(0.16);
        else this.rivalMoveAction.fadeOut(0.16);
      }
      this.rivalTokenMixer?.update(animDelta);
      this.updateTokenAnimation(this.playerState, this.playerToken, animDelta, elapsed);
      this.updateTokenAnimation(this.rivalState, this.rivalToken, animDelta, elapsed);
      if (this.activePlayerRingMesh) {
        const ring = this.activePlayerRingMesh;
        ring.visible = this.comboStreak > 0;
        if (ring.visible) {
          ring.position.set(this.playerToken.position.x, 0.337, this.playerToken.position.z);
          const pulse = 1 + Math.sin(elapsed * 5.2) * 0.025 + Math.min(0.08, this.comboStreak * 0.006);
          ring.scale.setScalar(pulse);
          const material = ring.material as THREE.MeshStandardMaterial;
          material.opacity = 0.66 + Math.sin(elapsed * 4.2) * 0.12;
          material.transparent = true;
          material.emissiveIntensity = 0.65 + this.comboStreak * 0.08;
        }
      }
      this.updateDiceAnimation(animDelta);
      this.updateCameraFollow(delta);
      this.updateEffects(animDelta, elapsed);
      this.updateWaitTimers(animDelta);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;

    this.camera.aspect = width / height;
    const nextCamZ = this.computeCameraDistance(this.camera.aspect);
    this.camera.position.set(0, nextCamZ * 0.68, nextCamZ * 0.733);
    this.controls.minDistance = nextCamZ;
    this.controls.maxDistance = nextCamZ;
    this.controls.target.set(0, 0, 0);
    this.camera.lookAt(0, 0, 0);
    this.controls.enabled = false;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, width < 700 ? 1.35 : 1.75));
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver.disconnect();
    this.controls.dispose();

    this.flushWaitTimers();
    this.clearBoardGroup();
    this.clearTempEffects();
    this.clearGroupChildren(this.playerVisual);
    this.clearGroupChildren(this.rivalVisual);
    this.clearGroupChildren(this.environmentGroup);
    this.worldGroundTexture?.dispose();
    this.worldGroundTexture = null;
    this.environmentAssetPromises.forEach((promise) => {
      promise.then((scene) => {
        scene.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => material.dispose());
        });
      }).catch(() => undefined);
    });
    this.environmentAssetPromises.clear();
    this.contactShadowTex.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}