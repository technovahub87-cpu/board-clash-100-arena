import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LevelTheme,
  TileData,
  TileType,
  TokenStyleId,
  TurnOwner,
} from '../types/game';
import {
  createArenaFloorTexture,
  createContactShadowTexture,
  createDiceFaceTexture,
  createSkyDomeTexture,
  createTileTopTexture,
  getBiomeAtmosphere,
} from './proceduralTextures';
import {
  buildAdventureScenery,
  FlowingTextureHandle,
  SceneryFloatingProp,
} from './adventureScenery';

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
  // The arena camera looks straight at the die from world +Z. BoxGeometry's
  // +Z face is material slot 4, so rotate the requested numbered face onto +Z.
  // The previous mapping placed the requested value on the die's top face,
  // while the player was reading the front face (causing 1/6 and 2/5 mismatches).
  switch (value) {
    case 1:
      return new THREE.Euler(Math.PI / 2, 0, 0);
    case 2:
      return new THREE.Euler(0, 0, 0);
    case 3:
      return new THREE.Euler(0, -Math.PI / 2, 0);
    case 4:
      return new THREE.Euler(0, Math.PI / 2, 0);
    case 5:
      return new THREE.Euler(0, Math.PI, 0);
    case 6:
    default:
      return new THREE.Euler(-Math.PI / 2, 0, 0);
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

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;

  private boardGroup = new THREE.Group();
  private sceneryGroup = new THREE.Group();
  private effectsGroup = new THREE.Group();

  private skyDome!: THREE.Mesh;
  private menuStarfield!: THREE.Points;
  private skyMat!: THREE.MeshBasicMaterial;
  private backdropMesh!: THREE.Mesh;
  private backdropMat!: THREE.MeshBasicMaterial;
  private arenaFloor!: THREE.Mesh;
  private arenaFloorMat!: THREE.MeshStandardMaterial;
  private deckMesh!: THREE.Mesh;
  private deckRimMesh!: THREE.Mesh;
  private deckMat!: THREE.MeshStandardMaterial;
  private deckRimMat!: THREE.MeshStandardMaterial;

  private portalRings: THREE.Mesh[] = [];
  private floatingProps: SceneryFloatingProp[] = [];
  private flowingTextures: FlowingTextureHandle[] = [];

  private particlePoints!: THREE.Points;
  private particleMat!: THREE.PointsMaterial;
  private particleBaseY!: Float32Array;

  private boardTextures: THREE.Texture[] = [];
  private boardGeometries: THREE.BufferGeometry[] = [];
  private boardMaterials: THREE.Material[] = [];
  private sceneryTextures: THREE.Texture[] = [];
  private sceneryGeometries: THREE.BufferGeometry[] = [];
  private sceneryMaterials: THREE.Material[] = [];

  private playerToken = new THREE.Group();
  private rivalToken = new THREE.Group();
  private playerVisual = new THREE.Group();
  private rivalVisual = new THREE.Group();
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
  private paused = false;

  private ringBursts: RingBurst[] = [];
  private tempEffects: TempEffect[] = [];
  private waitTimers: Array<{ remaining: number; resolve: () => void }> = [];
  private portalPulseTimer = 0;
  private portalPulsePos = new THREE.Vector3();
  private currentTheme: LevelTheme | null = null;
  private contactShadowTex: THREE.CanvasTexture;
  private resizeObserver: ResizeObserver;
  private onContextLost?: () => void;

  constructor(container: HTMLElement, onContextLost?: () => void) {
    this.container = container;
    this.onContextLost = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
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

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 420);
    this.camera.position.set(0, 0, width < height ? 68 : 38.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = false;
    this.controls.enabled = false;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = width < height ? 68 : 38.5;
    this.controls.maxDistance = width < height ? 68 : 38.5;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.screenSpacePanning = false;
    this.controls.panSpeed = 0.95;
    this.controls.zoomSpeed = 0.45;
    this.controls.rotateSpeed = 0.7;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    this.controls.addEventListener('start', () => {
      this.userInteracting = true;
      this.focusCam.active = false;
    });

    this.clock = new THREE.Clock();
    this.contactShadowTex = createContactShadowTexture();

    this.setupLights();
    this.setupBaseEnvironment();
    this.boardGroup.rotation.x = Math.PI / 2;
    this.scene.add(this.boardGroup);
    this.sceneryGroup.visible = false;
    this.scene.add(this.sceneryGroup);
    this.scene.add(this.effectsGroup);

    this.initTokenContainers();
    this.rebuildTokenVisuals('knight', 0x06b6d4, 0xfbbf24);
    this.buildDice();
    this.buildParticles();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('resize', this.handleResize);

    this.startLoop();
  }

  private setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x86efac, 0x14532d, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 2.4);
    this.keyLight.position.set(16, 28, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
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

    this.rimLight = new THREE.DirectionalLight(0x2dd4bf, 1.0);
    this.rimLight.position.set(-18, 14, -22);
    this.scene.add(this.rimLight);
  }

  private setupBaseEnvironment() {
    const skyGeo = new THREE.SphereGeometry(180, 32, 20);
    this.skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.skyDome.renderOrder = -1000;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Match the main-menu starfield: same midnight-blue base, 720 white-blue
    // points, point size and spread used by AstraCosmosBackground(starfield).
    const menuStarPositions = new Float32Array(720 * 3);
    for (let i = 0; i < 720; i++) {
      menuStarPositions[i * 3] = (Math.random() - 0.5) * 30;
      menuStarPositions[i * 3 + 1] = (Math.random() - 0.5) * 22;
      menuStarPositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    const menuStarGeometry = new THREE.BufferGeometry();
    menuStarGeometry.setAttribute('position', new THREE.BufferAttribute(menuStarPositions, 3));
    const menuStarMaterial = new THREE.PointsMaterial({
      color: 0xe4f3ff,
      size: 0.042,
      transparent: true,
      opacity: 0.95,
      sizeAttenuation: true,
      depthWrite: false,
    });
    this.menuStarfield = new THREE.Points(menuStarGeometry, menuStarMaterial);
    this.menuStarfield.frustumCulled = false;
    this.scene.add(this.menuStarfield);

    // Uploaded level art is applied to the horizontal arena surface below the board.
    // Keep the old wall mesh hidden: scenic artwork must never stand in front of the board.
    const backdropGeo = new THREE.PlaneGeometry(1, 1);
    this.backdropMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false });
    this.backdropMesh = new THREE.Mesh(backdropGeo, this.backdropMat);
    this.backdropMesh.position.set(0, 0, -24);
    this.backdropMesh.renderOrder = -5;
    this.backdropMesh.frustumCulled = false;
    this.backdropMesh.visible = true;
    this.scene.add(this.backdropMesh);

    const floorGeo = new THREE.PlaneGeometry(120, 68);
    floorGeo.rotateX(-Math.PI / 2);
    this.arenaFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.08,
    });
    this.arenaFloor = new THREE.Mesh(floorGeo, this.arenaFloorMat);
    this.arenaFloor.position.y = -0.68;
    this.arenaFloor.visible = false;
    this.arenaFloor.receiveShadow = true;
    this.scene.add(this.arenaFloor);

    const deckShape = createRoundedSlabShape(29.2, 29.2, 1.4);
    const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.54,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.1,
      bevelSegments: 2,
    });
    deckGeo.rotateX(Math.PI / 2);
    this.deckMat = new THREE.MeshStandardMaterial({
      color: 0x291d14,
      roughness: 0.52,
      metalness: 0.32,
    });
    this.deckMesh = new THREE.Mesh(deckGeo, this.deckMat);
    this.deckMesh.position.y = -0.07;
    this.deckMesh.visible = false;
    this.deckMesh.receiveShadow = true;
    this.scene.add(this.deckMesh);

    const rimShape = createRoundedSlabShape(30.2, 30.2, 1.7);
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    rimGeo.rotateX(Math.PI / 2);
    this.deckRimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.75,
    });
    this.deckRimMesh = new THREE.Mesh(rimGeo, this.deckRimMat);
    this.deckRimMesh.position.y = -0.4;
    this.deckRimMesh.visible = false;
    this.scene.add(this.deckRimMesh);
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

    this.playerToken.add(createShadow());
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

    this.rivalToken.add(createShadow());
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

  private buildSculptedPiece(
    style: TokenStyleId,
    primaryHex: number,
    accentHex: number
  ): THREE.Group {
    const piece = new THREE.Group();

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: primaryHex,
      roughness: 0.22,
      metalness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.2,
      metalness: 0.8,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.3,
    });

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.14, 24), accentMat);
    base1.position.y = 0.07;
    base1.castShadow = true;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.1, 24), bodyMat);
    base2.position.y = 0.19;
    base2.castShadow = true;
    piece.add(base1, base2);

    if (style.startsWith('crystal_')) {
      const crystalMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        emissive: primaryHex,
        emissiveIntensity: 0.26,
        roughness: 0.1,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.92,
      });
      const coreMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.35,
      });

      const isFemaleGown = style === 'crystal_girl' || style === 'crystal_mom';
      const isGrandparent = style === 'crystal_grandparent';
      const isDad = style === 'crystal_dad';

      const torsoTopR = isDad ? 0.36 : isFemaleGown ? 0.24 : 0.3;
      const torsoBotR = isFemaleGown || isGrandparent ? 0.44 : 0.26;
      const torsoH = isDad || isGrandparent ? 0.68 : 0.58;
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoTopR, torsoBotR, torsoH, 6),
        crystalMat
      );
      torso.position.y = 0.24 + torsoH / 2;
      torso.castShadow = true;

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat);
      core.position.y = 0.24 + torsoH * 0.55;
      piece.add(torso, core);

      const armGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.38, 6);
      const armL = new THREE.Mesh(armGeo, crystalMat);
      armL.position.set(-(torsoTopR + 0.08), 0.24 + torsoH * 0.65, 0);
      armL.rotation.z = 0.32;

      const armR = new THREE.Mesh(armGeo, crystalMat);
      if (style === 'crystal_friend') {
        armR.position.set(torsoTopR + 0.12, 0.24 + torsoH * 0.95, 0.04);
        armR.rotation.z = -0.85;
      } else {
        armR.position.set(torsoTopR + 0.08, 0.24 + torsoH * 0.65, 0);
        armR.rotation.z = -0.32;
      }
      piece.add(armL, armR);

      const headY = 0.24 + torsoH + 0.23;
      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), crystalMat);
      head.position.set(0, headY, 0);
      head.castShadow = true;
      piece.add(head);

      const eyeGeo = new THREE.SphereGeometry(0.042, 8, 8);
      const eyeL = new THREE.Mesh(eyeGeo, darkMat);
      eyeL.position.set(-0.09, headY + 0.02, 0.23);
      const eyeR = new THREE.Mesh(eyeGeo, darkMat);
      eyeR.position.set(0.09, headY + 0.02, 0.23);
      piece.add(eyeL, eyeR);

      if (style === 'crystal_boy') {
        const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.14, 6), coreMat);
        capCrown.position.set(0, headY + 0.18, -0.02);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.22), coreMat);
        visor.position.set(0, headY + 0.13, 0.18);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 5), crystalMat);
        spike.position.set(0, headY + 0.35, -0.04);
        piece.add(capCrown, visor, spike);
      } else if (style === 'crystal_girl') {
        const tailGeo = new THREE.ConeGeometry(0.12, 0.36, 6);
        const tailL = new THREE.Mesh(tailGeo, coreMat);
        tailL.position.set(-0.28, headY + 0.04, -0.06);
        tailL.rotation.z = 0.85;
        const tailR = new THREE.Mesh(tailGeo, coreMat);
        tailR.position.set(0.28, headY + 0.04, -0.06);
        tailR.rotation.z = -0.85;
        const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), coreMat);
        topGem.position.set(0, headY + 0.32, 0);
        topGem.name = 'crest';
        piece.add(tailL, tailR, topGem);
      } else if (style === 'crystal_mom') {
        const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 8, Math.PI), coreMat);
        tiara.position.set(0, headY + 0.22, 0.04);
        const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), coreMat);
        crestGem.position.set(0, headY + 0.36, 0.04);
        crestGem.name = 'crest';
        const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), coreMat);
        brooch.position.set(0, 0.64, 0.31);
        piece.add(tiara, crestGem, brooch);
      } else if (style === 'crystal_dad') {
        const pauldronGeo = new THREE.OctahedronGeometry(0.17, 0);
        const pL = new THREE.Mesh(pauldronGeo, coreMat);
        pL.position.set(-0.38, 0.84, 0);
        const pR = new THREE.Mesh(pauldronGeo, coreMat);
        pR.position.set(0.38, 0.84, 0);
        const tie = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 4), coreMat);
        tie.rotation.x = Math.PI;
        tie.position.set(0, 0.64, 0.33);
        const hairRidge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.28), crystalMat);
        hairRidge.position.set(0, headY + 0.22, 0);
        piece.add(pL, pR, tie, hairRidge);
      } else if (style === 'crystal_grandparent') {
        const rimGeo = new THREE.TorusGeometry(0.065, 0.018, 6, 12);
        const glassL = new THREE.Mesh(rimGeo, accentMat);
        glassL.position.set(-0.09, headY + 0.02, 0.245);
        const glassR = new THREE.Mesh(rimGeo, accentMat);
        glassR.position.set(0.09, headY + 0.02, 0.245);
        const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.88, 6), accentMat);
        caneShaft.position.set(0.42, 0.52, 0.14);
        const caneOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), coreMat);
        caneOrb.position.set(0.42, 0.99, 0.14);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 12), coreMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, headY + 0.28, 0);
        piece.add(glassL, glassR, caneShaft, caneOrb, halo);
      } else {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 6, 14, Math.PI), coreMat);
        band.position.set(0, headY + 0.04, 0);
        const cupGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8);
        cupGeo.rotateZ(Math.PI / 2);
        const cupL = new THREE.Mesh(cupGeo, coreMat);
        cupL.position.set(-0.28, headY + 0.02, 0);
        const cupR = new THREE.Mesh(cupGeo, coreMat);
        cupR.position.set(0.28, headY + 0.02, 0);
        const starCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), coreMat);
        starCrest.position.set(0, headY + 0.42, 0);
        starCrest.name = 'crest';
        piece.add(band, cupL, cupR, starCrest);
      }
    } else if (style === 'knight') {
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.64, 0.44), bodyMat);
      neck.position.set(0, 0.54, -0.05);
      neck.rotation.x = 0.22;
      neck.castShadow = true;

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.56), bodyMat);
      snout.position.set(0, 0.86, 0.2);
      snout.rotation.x = 0.38;
      snout.castShadow = true;

      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.24), accentMat);
      mane.position.set(0, 0.66, -0.25);
      mane.rotation.x = 0.2;

      const earGeo = new THREE.ConeGeometry(0.08, 0.24, 4);
      const earL = new THREE.Mesh(earGeo, accentMat);
      earL.position.set(-0.11, 1.08, -0.02);
      const earR = new THREE.Mesh(earGeo, accentMat);
      earR.position.set(0.11, 1.08, -0.02);

      const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
      const eyeL = new THREE.Mesh(eyeGeo, darkMat);
      eyeL.position.set(-0.16, 0.92, 0.16);
      const eyeR = new THREE.Mesh(eyeGeo, darkMat);
      eyeR.position.set(0.16, 0.92, 0.16);

      piece.add(neck, snout, mane, earL, earR, eyeL, eyeR);
    } else if (style === 'lion') {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.52, 16), bodyMat);
      torso.position.y = 0.48;
      torso.castShadow = true;

      const maneRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 10, 14), accentMat);
      maneRing.position.set(0, 0.88, 0.04);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), bodyMat);
      head.position.set(0, 0.88, 0.12);
      head.castShadow = true;

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), accentMat);
      snout.position.set(0, 0.82, 0.34);

      const earGeo = new THREE.SphereGeometry(0.09, 8, 8);
      const earL = new THREE.Mesh(earGeo, bodyMat);
      earL.position.set(-0.22, 1.12, 0.08);
      const earR = new THREE.Mesh(earGeo, bodyMat);
      earR.position.set(0.22, 1.12, 0.08);

      const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
      const eyeL = new THREE.Mesh(eyeGeo, darkMat);
      eyeL.position.set(-0.12, 0.93, 0.37);
      const eyeR = new THREE.Mesh(eyeGeo, darkMat);
      eyeR.position.set(0.12, 0.93, 0.37);

      piece.add(torso, maneRing, head, snout, earL, earR, eyeL, eyeR);
    } else if (style === 'fox') {
      const torso = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 14), bodyMat);
      torso.position.y = 0.54;
      torso.castShadow = true;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), bodyMat);
      head.position.set(0, 0.88, 0.08);
      head.castShadow = true;

      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 8), accentMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 0.84, 0.34);

      const earGeo = new THREE.ConeGeometry(0.11, 0.28, 4);
      const earL = new THREE.Mesh(earGeo, bodyMat);
      earL.position.set(-0.16, 1.14, 0.04);
      earL.rotation.z = 0.2;
      const earR = new THREE.Mesh(earGeo, bodyMat);
      earR.position.set(0.16, 1.14, 0.04);
      earR.rotation.z = -0.2;

      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 8), bodyMat);
      tail.position.set(0, 0.45, -0.36);
      tail.rotation.x = -0.65;

      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), accentMat);
      tailTip.position.set(0, 0.62, -0.52);

      piece.add(torso, head, snout, earL, earR, tail, tailTip);
    } else if (style === 'crown') {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.6, 16), bodyMat);
      tower.position.y = 0.52;
      tower.castShadow = true;

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.14, 16), accentMat);
      collar.position.y = 0.86;

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), accentMat);
        merlon.position.set(Math.cos(ang) * 0.28, 1.0, Math.sin(ang) * 0.28);
        piece.add(merlon);
      }

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.17, 0),
        new THREE.MeshPhysicalMaterial({
          color: accentHex,
          emissive: primaryHex,
          emissiveIntensity: 0.55,
          roughness: 0.1,
          clearcoat: 1.0,
        })
      );
      gem.position.y = 1.18;
      gem.name = 'crest';
      piece.add(tower, collar, gem);
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.62, 12), bodyMat);
      body.position.y = 0.54;
      body.castShadow = true;

      const wingGeo = new THREE.BoxGeometry(0.46, 0.36, 0.08);
      const wingL = new THREE.Mesh(wingGeo, accentMat);
      wingL.position.set(-0.36, 0.66, -0.1);
      wingL.rotation.z = 0.35;
      wingL.rotation.y = -0.3;
      const wingR = new THREE.Mesh(wingGeo, accentMat);
      wingR.position.set(0.36, 0.66, -0.1);
      wingR.rotation.z = -0.35;
      wingR.rotation.y = 0.3;

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 6), bodyMat);
      head.rotation.x = Math.PI / 2.4;
      head.position.set(0, 0.96, 0.14);

      const hornGeo = new THREE.ConeGeometry(0.06, 0.28, 4);
      const hornL = new THREE.Mesh(hornGeo, accentMat);
      hornL.position.set(-0.12, 1.16, -0.02);
      hornL.rotation.x = -0.35;
      const hornR = new THREE.Mesh(hornGeo, accentMat);
      hornR.position.set(0.12, 1.16, -0.02);
      hornR.rotation.x = -0.35;

      piece.add(body, wingL, wingR, head, hornL, hornR);
    }

    piece.scale.setScalar(1.38);
    return piece;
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
    piece.scale.setScalar(1.38);
    return piece;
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

  private rebuildTokenVisuals(
    playerStyle: TokenStyleId,
    playerPrimary: number,
    playerAccent: number
  ) {
    this.clearGroupChildren(this.playerVisual);
    this.clearGroupChildren(this.rivalVisual);

    const pMesh = this.buildSculptedPiece(playerStyle, playerPrimary, playerAccent);
    this.playerVisual.add(pMesh);

    const rMesh = this.buildRivalGladiatorPiece();
    this.rivalVisual.add(rMesh);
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

  private buildParticles() {
    const count = 180;
    const positions = new Float32Array(count * 3);
    this.particleBaseY = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 12 + Math.random() * 26;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      const py = 1.2 + Math.random() * 10;
      positions[i * 3 + 1] = py;
      this.particleBaseY[i] = py;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xa3e635,
      size: 0.3,
      transparent: true,
      opacity: 0.78,
      sizeAttenuation: true,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(geo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }

  public loadLevel(tiles: TileData[], theme: LevelTheme) {
    const levelNum = Math.max(1, theme.id || 1);
    this.tiles = tiles;
    this.currentTheme = theme;
    this.applyTheme(theme, levelNum);
    this.rebuildBoardMeshes(tiles, theme);
    this.rebuildAdventureScenery(theme, levelNum);
    this.rebuildTokenVisuals(
      this.currentPlayerStyle,
      this.currentPlayerPrimary,
      this.currentPlayerAccent
    );
    this.resetTokenPositions();
  }

  private applyTheme(theme: LevelTheme, levelNum = 1) {
    const atmo = getBiomeAtmosphere(theme, levelNum);
    // Gameplay uses the exact midnight-blue starfield treatment from the
    // main menu rather than the previously generated horizon/nebula sky.
    this.scene.background = new THREE.Color(0x03091d);
    this.scene.fog = null;
    this.skyDome.visible = false;
    this.menuStarfield.visible = true;

    if (this.skyMat.map) this.skyMat.map.dispose();

    // Use a fully procedural sky for every level. No stretched image planes:
    // each level receives its own biome palette, stars, sun/moon and atmospheric effects.
    if (this.backdropMat.map) {
      this.backdropMat.map.dispose();
      this.backdropMat.map = null;
    }
    this.backdropMesh.visible = false;
    // Keep the full deep-space panorama active behind the exact menu-style
    // star particles; it contains the nebula, bright stars and moon artwork.
    this.skyDome.visible = true;
    this.menuStarfield.visible = true;
    if (this.skyMat.map) this.skyMat.map.dispose();
    this.skyMat.map = createSkyDomeTexture(theme, levelNum);
    this.skyMat.color.setHex(0xffffff);
    this.skyMat.needsUpdate = true;

    // Scenic artwork is loaded directly onto the horizontal floor surface above, under the board/deck.

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    if (this.arenaFloorMat.map) this.arenaFloorMat.map.dispose();
    this.arenaFloorMat.map = createArenaFloorTexture(theme, maxAniso, levelNum);
    this.arenaFloor.visible = false;
    this.arenaFloorMat.color.setHex(0xffffff);
    this.arenaFloorMat.needsUpdate = true;

    this.deckMat.color.setHex(atmo.deckHex);
    this.deckRimMat.color.setHex(atmo.deckRimHex);
    this.deckRimMat.emissive.setHex(atmo.deckRimHex);

    this.keyLight.color.setHex(atmo.keyLightHex);
    this.keyLight.intensity = atmo.keyIntensity;
    this.hemiLight.color.setHex(atmo.hemiSkyHex);
    this.hemiLight.groundColor.setHex(atmo.hemiGroundHex);
    this.rimLight.color.setHex(atmo.rimLightHex);
    this.particleMat.color.setHex(atmo.particleHex);
  }

  private clearBoardGroup() {
    while (this.boardGroup.children.length > 0) {
      this.boardGroup.remove(this.boardGroup.children[0]);
    }
    this.portalRings = [];
    this.boardTextures.forEach((t) => t.dispose());
    this.boardGeometries.forEach((g) => g.dispose());
    this.boardMaterials.forEach((m) => m.dispose());
    this.boardTextures = [];
    this.boardGeometries = [];
    this.boardMaterials = [];
  }

  private rebuildBoardMeshes(tiles: TileData[], theme: LevelTheme) {
    this.clearBoardGroup();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const slabShape = createRoundedSlabShape(2.34, 2.34, 0.22);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    slabGeo.rotateX(Math.PI / 2);
    this.boardGeometries.push(slabGeo);

    const topPlaneGeo = new THREE.PlaneGeometry(2.24, 2.24);
    topPlaneGeo.rotateX(-Math.PI / 2);
    this.boardGeometries.push(topPlaneGeo);

    const slabMats: Record<string, THREE.MeshStandardMaterial> = {
      normal: new THREE.MeshStandardMaterial({
        color: 0x102b4a,
        roughness: 0.18,
        metalness: 0.94,
      }),
      start: new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.28,
        metalness: 0.6,
      }),
      finish: new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0x92400e,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.85,
      }),
      boost: new THREE.MeshStandardMaterial({
        color: 0x059669,
        emissive: 0x064e3b,
        emissiveIntensity: 0.3,
        roughness: 0.28,
        metalness: 0.55,
      }),
      riddle: new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        emissive: 0x115e59,
        emissiveIntensity: 0.4,
        roughness: 0.25,
        metalness: 0.62,
      }),
      puzzle: new THREE.MeshStandardMaterial({
        color: 0x4f46e5,
        emissive: 0x312e81,
        emissiveIntensity: 0.42,
        roughness: 0.25,
        metalness: 0.62,
      }),
      minigame: new THREE.MeshStandardMaterial({
        color: 0xa21caf,
        emissive: 0x701a75,
        emissiveIntensity: 0.48,
        roughness: 0.22,
        metalness: 0.68,
      }),
      risk: new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.45,
        roughness: 0.26,
        metalness: 0.58,
      }),
      clash: new THREE.MeshStandardMaterial({
        color: 0xbe123c,
        emissive: 0x881337,
        emissiveIntensity: 0.48,
        roughness: 0.24,
        metalness: 0.65,
      }),
      lion: new THREE.MeshStandardMaterial({
        color: 0xc2410c,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.45,
      }),
      mud: new THREE.MeshStandardMaterial({
        color: 0x78350f,
        roughness: 0.85,
        metalness: 0.1,
      }),
      portal: new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x1e40af,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.68,
      }),
      trap: new THREE.MeshStandardMaterial({
        color: 0xbe123c,
        emissive: 0x4c0519,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.45,
      }),
      gotostart: new THREE.MeshStandardMaterial({
        color: 0x7f1d1d,
        emissive: 0x450a0a,
        emissiveIntensity: 0.45,
        roughness: 0.28,
        metalness: 0.52,
      }),
      star: new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0x78350f,
        emissiveIntensity: 0.35,
        roughness: 0.24,
        metalness: 0.78,
      }),
      chest: new THREE.MeshStandardMaterial({
        color: 0x6d28d9,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.65,
      }),
      wind: new THREE.MeshStandardMaterial({
        color: 0x0e7490,
        emissive: 0x155e75,
        emissiveIntensity: 0.42,
        roughness: 0.25,
        metalness: 0.62,
      }),
    };
    Object.values(slabMats).forEach((m) => this.boardMaterials.push(m));

    const railMat = new THREE.MeshStandardMaterial({
      color: theme.deckRimHex,
      emissive: theme.deckRimHex,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.68,
    });
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.5,
    });
    const windMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.55,
    });
    const chestBodyMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.35,
      metalness: 0.45,
    });
    const chestGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.85,
    });
    const lionBadgeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.7,
    });
    const goToStartMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.6,
    });
    this.boardMaterials.push(
      railMat,
      portalMat,
      windMat,
      chestBodyMat,
      chestGoldMat,
      lionBadgeMat,
      goToStartMat
    );

    const railGeo = new THREE.BoxGeometry(0.42, 0.1, 0.9);
    const portalTorusGeo = new THREE.TorusGeometry(0.88, 0.06, 10, 28);
    portalTorusGeo.rotateX(Math.PI / 2);
    const lionSpikeGeo = new THREE.ConeGeometry(0.11, 0.28, 4);
    const chestBoxGeo = new THREE.BoxGeometry(0.46, 0.28, 0.32);
    const chestLidGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.46, 8, 1, false, 0, Math.PI);
    chestLidGeo.rotateZ(Math.PI / 2);
    this.boardGeometries.push(
      railGeo,
      portalTorusGeo,
      lionSpikeGeo,
      chestBoxGeo,
      chestLidGeo
    );

    // Levels 1–10: add a premium, instanced gold inlay around every stone tile.
    // Instancing keeps the decorative upgrade to a single draw call on mobile.
    const useAncientTileTrim =
      theme.id >= 1 && theme.id <= 10 && theme.sceneryStyle === 'arcade';
    const tileTrimGeo = useAncientTileTrim
      ? new THREE.BoxGeometry(2.04, 0.045, 0.045)
      : null;
    const tileTrimMat = useAncientTileTrim
      ? new THREE.MeshStandardMaterial({
          color: 0xe8c878,
          emissive: 0x8a5a18,
          emissiveIntensity: 0.22,
          roughness: 0.24,
          metalness: 0.92,
        })
      : null;
    if (tileTrimGeo && tileTrimMat) {
      this.boardGeometries.push(tileTrimGeo);
      this.boardMaterials.push(tileTrimMat);
    }
    const tileTrimMesh =
      tileTrimGeo && tileTrimMat
        ? new THREE.InstancedMesh(tileTrimGeo, tileTrimMat, tiles.length * 4)
        : null;
    if (tileTrimMesh) {
      tileTrimMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      tileTrimMesh.frustumCulled = false;
    }
    // Small raised brass corner studs make each tile read as a carved,
    // hand-built stone plate instead of a flat square with a printed border.
    const cornerStudGeo = useAncientTileTrim
      ? new THREE.IcosahedronGeometry(0.075, 1)
      : null;
    const cornerStudMat = useAncientTileTrim
      ? new THREE.MeshStandardMaterial({
          color: 0xd6ad58,
          emissive: 0x5c3b12,
          emissiveIntensity: 0.12,
          roughness: 0.3,
          metalness: 0.9,
        })
      : null;
    if (cornerStudGeo && cornerStudMat) {
      this.boardGeometries.push(cornerStudGeo);
      this.boardMaterials.push(cornerStudMat);
    }
    const cornerStudMesh =
      cornerStudGeo && cornerStudMat
        ? new THREE.InstancedMesh(cornerStudGeo, cornerStudMat, tiles.length * 4)
        : null;
    if (cornerStudMesh) {
      cornerStudMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      cornerStudMesh.frustumCulled = false;
    }
    const trimTransform = new THREE.Object3D();
    let trimInstance = 0;
    let studInstance = 0;

    // A raised champagne-gold perimeter frame gives the whole vertical board
    // the same premium, machined-metal finish as the main menu.
    const outerFrameMat = new THREE.MeshStandardMaterial({
      color: 0xd5a84f,
      emissive: 0x684512,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.94,
    });
    this.boardMaterials.push(outerFrameMat);
    const frameBars = [
      { geo: new THREE.BoxGeometry(28.55, 0.24, 0.24), pos: [0, 0.42, -14.08] },
      { geo: new THREE.BoxGeometry(28.55, 0.24, 0.24), pos: [0, 0.42, 14.08] },
      { geo: new THREE.BoxGeometry(0.24, 0.24, 28.55), pos: [-14.08, 0.42, 0] },
      { geo: new THREE.BoxGeometry(0.24, 0.24, 28.55), pos: [14.08, 0.42, 0] },
    ];
    frameBars.forEach(({ geo, pos }) => {
      this.boardGeometries.push(geo);
      const bar = new THREE.Mesh(geo, outerFrameMat);
      bar.position.set(pos[0], pos[1], pos[2]);
      bar.castShadow = true;
      this.boardGroup.add(bar);
    });

    // Four corner pillars sit in the narrow frame margin OUTSIDE the corner
    // tiles. All four use mirrored coordinates so none can cover a tile number.
    const pillarBodyMat = new THREE.MeshStandardMaterial({
      color: 0x9b6a2b,
      emissive: 0x4a2b0a,
      emissiveIntensity: 0.28,
      roughness: 0.2,
      metalness: 0.94,
    });
    const pillarCapMat = new THREE.MeshStandardMaterial({
      color: 0xd9ad55,
      emissive: 0x70440d,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      metalness: 0.96,
    });
    this.boardMaterials.push(pillarBodyMat, pillarCapMat);
    const pillarBodyGeo = new THREE.CylinderGeometry(0.27, 0.31, 3.45, 12, 1);
    const pillarCapGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.18, 12);
    const pillarFootGeo = new THREE.CylinderGeometry(0.32, 0.37, 0.18, 12);
    this.boardGeometries.push(pillarBodyGeo, pillarCapGeo, pillarFootGeo);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        // Tile corner centres are at ±11.925; the 13.28 placement keeps
        // each column in the frame margin, just inside the outer gold rail.
        const x = side * 13.28;
        const z = end * 13.28;
        // BoardGroup is rotated +90° around X: local Z is the upright axis.
        const pillar = new THREE.Mesh(pillarBodyGeo, pillarBodyMat);
        pillar.rotation.x = Math.PI / 2;
        pillar.position.set(x, 0.82, z);
        pillar.castShadow = true;
        this.boardGroup.add(pillar);
        const cap = new THREE.Mesh(pillarCapGeo, pillarCapMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(x, 0.82, z + end * 1.82);
        cap.castShadow = true;
        this.boardGroup.add(cap);
        const foot = new THREE.Mesh(pillarFootGeo, pillarCapMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(x, 0.82, z - end * 1.82);
        foot.castShadow = true;
        this.boardGroup.add(foot);
      }
    }

    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];

      const slab = new THREE.Mesh(slabGeo, slabMats[tile.type] ?? slabMats.normal);
      slab.position.set(tile.x, 0.28, tile.z);
      slab.castShadow = true;
      slab.receiveShadow = true;
      this.boardGroup.add(slab);

      const tex = createTileTopTexture(
        tile.number,
        tile.type,
        theme,
        maxAniso,
        tile.linkTo
      );
      this.boardTextures.push(tex);
      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: useAncientTileTrim ? 0.19 : 0.2,
        metalness: useAncientTileTrim ? 0.88 : 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      this.boardMaterials.push(topMat);

      const topDecal = new THREE.Mesh(topPlaneGeo, topMat);
      topDecal.position.set(tile.x, 0.325, tile.z);
      topDecal.receiveShadow = true;
      this.boardGroup.add(topDecal);

      if (tileTrimMesh) {
        const edgeOffset = 1.04;
        const edgeY = 0.37;
        const addTrimInstance = (x: number, z: number, rotationY: number) => {
          trimTransform.position.set(x, edgeY, z);
          trimTransform.rotation.set(0, rotationY, 0);
          trimTransform.updateMatrix();
          tileTrimMesh.setMatrixAt(trimInstance++, trimTransform.matrix);
        };
        addTrimInstance(tile.x, tile.z - edgeOffset, 0);
        addTrimInstance(tile.x, tile.z + edgeOffset, 0);
        addTrimInstance(tile.x - edgeOffset, tile.z, Math.PI / 2);
        addTrimInstance(tile.x + edgeOffset, tile.z, Math.PI / 2);
        if (cornerStudMesh) {
          for (const cx of [-0.91, 0.91]) {
            for (const cz of [-0.91, 0.91]) {
              trimTransform.position.set(tile.x + cx, 0.405, tile.z + cz);
              trimTransform.rotation.set(0.22, Math.PI / 4, 0.18);
              trimTransform.scale.set(1, 0.82, 1);
              trimTransform.updateMatrix();
              cornerStudMesh.setMatrixAt(studInstance++, trimTransform.matrix);
            }
          }
          trimTransform.scale.set(1, 1, 1);
        }
      }

      if (i < tiles.length - 1) {
        const next = tiles[i + 1];
        const mx = (tile.x + next.x) / 2;
        const mz = (tile.z + next.z) / 2;
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(mx, 0.05, mz);
        if (Math.abs(next.x - tile.x) > Math.abs(next.z - tile.z)) {
          rail.rotation.y = Math.PI / 2;
        }
        this.boardGroup.add(rail);
      }

      if (tile.type === 'riddle') {
        const gemGeo = new THREE.OctahedronGeometry(0.16, 0);
        const gemMat = new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.9,
          roughness: 0.18,
          metalness: 0.72,
        });
        this.boardGeometries.push(gemGeo);
        this.boardMaterials.push(gemMat);
        const gem = new THREE.Mesh(gemGeo, gemMat);
        gem.position.set(tile.x + 0.78, 0.58, tile.z - 0.78);
        this.boardGroup.add(gem);
      } else if (tile.type === 'puzzle') {
        const cubeGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
        const cubeMat = new THREE.MeshStandardMaterial({
          color: 0xa5b4fc,
          emissive: 0x6366f1,
          emissiveIntensity: 0.85,
          roughness: 0.22,
          metalness: 0.7,
        });
        this.boardGeometries.push(cubeGeo);
        this.boardMaterials.push(cubeMat);
        const cube = new THREE.Mesh(cubeGeo, cubeMat);
        cube.position.set(tile.x + 0.78, 0.55, tile.z - 0.78);
        cube.rotation.set(0.45, 0.7, 0.2);
        this.boardGroup.add(cube);
      } else if (tile.type === 'minigame') {
        const arcadeRing = new THREE.Mesh(portalTorusGeo, chestGoldMat);
        arcadeRing.scale.setScalar(0.82);
        arcadeRing.position.set(tile.x, 0.41, tile.z);
        this.boardGroup.add(arcadeRing);
        this.portalRings.push(arcadeRing);
      } else if (tile.type === 'risk') {
        const corners = [
          [-0.95, -0.95],
          [0.95, 0.95],
        ];
        corners.forEach(([cx, cz]) => {
          const beacon = new THREE.Mesh(lionSpikeGeo, chestGoldMat);
          beacon.position.set(tile.x + cx, 0.42, tile.z + cz);
          this.boardGroup.add(beacon);
        });
      } else if (tile.type === 'clash') {
        const clashRing = new THREE.Mesh(portalTorusGeo, goToStartMat);
        clashRing.scale.setScalar(0.84);
        clashRing.position.set(tile.x, 0.41, tile.z);
        this.boardGroup.add(clashRing);
        this.portalRings.push(clashRing);
        const corners = [
          [-0.95, -0.95],
          [0.95, 0.95],
        ];
        corners.forEach(([cx, cz]) => {
          const spire = new THREE.Mesh(lionSpikeGeo, chestGoldMat);
          spire.position.set(tile.x + cx, 0.44, tile.z + cz);
          this.boardGroup.add(spire);
        });
      } else if (tile.type === 'portal') {
        const portalRing = new THREE.Mesh(portalTorusGeo, portalMat);
        portalRing.position.set(tile.x, 0.42, tile.z);
        this.boardGroup.add(portalRing);
        this.portalRings.push(portalRing);
      } else if (tile.type === 'lion') {
        const corners = [
          [-0.98, -0.98],
          [0.98, -0.98],
          [-0.98, 0.98],
          [0.98, 0.98],
        ];
        corners.forEach(([cx, cz]) => {
          const spike = new THREE.Mesh(lionSpikeGeo, lionBadgeMat);
          spike.position.set(tile.x + cx, 0.42, tile.z + cz);
          this.boardGroup.add(spike);
        });
      } else if (tile.type === 'gotostart') {
        const corners = [
          [-0.98, -0.98],
          [0.98, -0.98],
          [-0.98, 0.98],
          [0.98, 0.98],
        ];
        corners.forEach(([cx, cz]) => {
          const beacon = new THREE.Mesh(lionSpikeGeo, goToStartMat);
          beacon.position.set(tile.x + cx, 0.44, tile.z + cz);
          this.boardGroup.add(beacon);
        });
      } else if (tile.type === 'chest') {
        const chestBase = new THREE.Mesh(chestBoxGeo, chestBodyMat);
        chestBase.position.set(tile.x + 0.72, 0.46, tile.z - 0.72);
        const chestLid = new THREE.Mesh(chestLidGeo, chestGoldMat);
        chestLid.position.set(tile.x + 0.72, 0.6, tile.z - 0.72);
        this.boardGroup.add(chestBase, chestLid);
      } else if (tile.type === 'wind') {
        const windRing = new THREE.Mesh(portalTorusGeo, windMat);
        windRing.position.set(tile.x, 0.41, tile.z);
        this.boardGroup.add(windRing);
        this.portalRings.push(windRing);
      }

      if (tile.number === 100) {
        const archMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xb45309,
          emissiveIntensity: 0.4,
          roughness: 0.2,
          metalness: 0.88,
        });
        this.boardMaterials.push(archMat);
        const archGeo = new THREE.TorusGeometry(1.12, 0.11, 12, 28, Math.PI);
        this.boardGeometries.push(archGeo);
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(tile.x, 0.32, tile.z - 0.55);
        this.boardGroup.add(arch);
      }
    }

    if (tileTrimMesh) {
      tileTrimMesh.count = trimInstance;
      tileTrimMesh.computeBoundingSphere();
      this.boardGroup.add(tileTrimMesh);
    }
    if (cornerStudMesh) {
      cornerStudMesh.count = studInstance;
      cornerStudMesh.computeBoundingSphere();
      this.boardGroup.add(cornerStudMesh);
    }

    // Ancient Sky Kingdom royal board frame: engraved gold rails, sapphire
    // energy inlays and four sculpted corner pylons. This is art-only; tile
    // coordinates, tile data and all movement/game rules remain untouched.
    if (theme.id >= 1 && theme.id <= 10 && theme.sceneryStyle === 'arcade') {
      const goldFrameMat = new THREE.MeshStandardMaterial({
        color: 0xf3c65e,
        emissive: 0x9b6417,
        emissiveIntensity: 0.18,
        roughness: 0.18,
        metalness: 1.0,
      });
      const blueInlayMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.15,
        roughness: 0.18,
        metalness: 0.48,
      });
      const frameRailGeo = new THREE.BoxGeometry(28.4, 0.48, 0.52);
      const frameInlayGeo = new THREE.BoxGeometry(27.9, 0.12, 0.16);
      const pillarBaseGeo = new THREE.CylinderGeometry(0.92, 1.08, 0.34, 8);
      const pillarGeo = new THREE.BoxGeometry(0.78, 1.75, 0.78);
      const pillarBandGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.13, 8);
      const pillarBlueMat = new THREE.MeshStandardMaterial({
        color: 0x1557a6,
        emissive: 0x063b83,
        emissiveIntensity: 0.28,
        roughness: 0.2,
        metalness: 0.94,
      });
      const pillarCapGeo = new THREE.BoxGeometry(1.08, 0.28, 1.08);
      const crystalGeo = new THREE.OctahedronGeometry(0.52, 1);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.25,
        roughness: 0.12,
        metalness: 0.28,
      });
      this.boardGeometries.push(
        frameRailGeo,
        frameInlayGeo,
        pillarBaseGeo,
        pillarGeo,
        pillarCapGeo,
        pillarBandGeo,
        crystalGeo
      );
      this.boardMaterials.push(goldFrameMat, blueInlayMat, pillarBlueMat, crystalMat);

      for (const z of [-13.95, 13.95]) {
        const rail = new THREE.Mesh(frameRailGeo, goldFrameMat);
        rail.position.set(0, 0.62, z);
        rail.castShadow = true;
        this.boardGroup.add(rail);
        const inlay = new THREE.Mesh(frameInlayGeo, blueInlayMat);
        inlay.position.set(0, 0.91, z);
        this.boardGroup.add(inlay);
      }
      for (const x of [-13.95, 13.95]) {
        const rail = new THREE.Mesh(frameRailGeo, goldFrameMat);
        rail.rotation.y = Math.PI / 2;
        rail.position.set(x, 0.62, 0);
        rail.castShadow = true;
        this.boardGroup.add(rail);
        const inlay = new THREE.Mesh(frameInlayGeo, blueInlayMat);
        inlay.rotation.y = Math.PI / 2;
        inlay.position.set(x, 0.91, 0);
        this.boardGroup.add(inlay);
      }

      for (const x of [-13.65, 13.65]) {
        for (const z of [-13.65, 13.65]) {
          const base = new THREE.Mesh(pillarBaseGeo, goldFrameMat);
          base.position.set(x, 0.72, z);
          const shaft = new THREE.Mesh(pillarGeo, pillarBlueMat);
          shaft.position.set(x, 1.82, z);
          const lowerBand = new THREE.Mesh(pillarBandGeo, goldFrameMat);
          lowerBand.position.set(x, 1.02, z);
          const upperBand = new THREE.Mesh(pillarBandGeo, goldFrameMat);
          upperBand.position.set(x, 2.62, z);
          shaft.castShadow = true;
          const cap = new THREE.Mesh(pillarCapGeo, goldFrameMat);
          cap.position.set(x, 2.82, z);
          const crystal = new THREE.Mesh(crystalGeo, crystalMat);
          crystal.position.set(x, 3.55, z);
          crystal.rotation.set(0.18, Math.PI / 4, 0.18);
          this.boardGroup.add(base, shaft, lowerBand, upperBand, cap, crystal);
        }
      }
    }
  }

  private clearSceneryGroup() {
    while (this.sceneryGroup.children.length > 0) {
      this.sceneryGroup.remove(this.sceneryGroup.children[0]);
    }
    this.floatingProps = [];
    this.flowingTextures = [];
    this.sceneryTextures.forEach((t) => t.dispose());
    this.sceneryGeometries.forEach((g) => g.dispose());
    this.sceneryMaterials.forEach((m) => m.dispose());
    this.sceneryTextures = [];
    this.sceneryGeometries = [];
    this.sceneryMaterials = [];
  }

  private rebuildAdventureScenery(theme: LevelTheme, levelNum = 1) {
    this.clearSceneryGroup();

    // Build the full Ancient Sky Kingdom scenery for the opening levels too.

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.sceneryGeometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      this.sceneryMaterials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      this.sceneryTextures.push(t);
      return t;
    };

    buildAdventureScenery({
      sceneryGroup: this.sceneryGroup,
      theme,
      levelNum,
      maxAniso: this.renderer.capabilities.getMaxAnisotropy(),
      trackGeo,
      trackMat,
      trackTex,
      floatingProps: this.floatingProps,
      flowingTextures: this.flowingTextures,
    });
  }

  private getTileSurfacePos(tileNum: number, owner: TurnOwner): THREE.Vector3 {
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    if (!tile) return new THREE.Vector3(0, 0.32, 0);

    const sameTile = this.playerState.currentTile === this.rivalState.currentTile;
    const offset = sameTile ? (owner === 'player' ? -0.48 : 0.48) : 0;
    return new THREE.Vector3(tile.x + offset, -tile.z, 0.48);
  }

  public resetTokenPositions() {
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
    this.userInteracting = false;
  }

  public focusOnTile(tileNum: number, heightOffset = 9.0, zOffset = 9.2) {
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    if (!tile) return;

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
      tokenPos.y + 0.35,
      tokenPos.z + 1.35
    );
    activeDice.position.copy(this.diceAnim.anchorPos);

    this.diceAnim.startQuat.setFromEuler(
      new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)
    );
    this.diceAnim.targetQuat.setFromEuler(getDiceTargetEuler(rolledValue));
    this.diceAnim.elapsed = 0;
    this.diceAnim.duration = 0.54;
    this.diceAnim.visibleTimer = 1.45;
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
    durationMs = 175
  ): Promise<void> {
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
    state.arcHeight = 0.86;
    state.isMoving = true;

    await this.waitMs(durationMs);
    if (!this.disposed) {
      this.spawnLandingBurst(state.endPos, ringHex);
    }
  }

  public async animateTokenAlongArch(
    owner: TurnOwner,
    toTile: number,
    ringHex: number,
    archHeight = 1.6,
    durationMs = 680
  ): Promise<void> {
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
    mid.z += archHeight;

    state.curve = new THREE.CatmullRomCurve3([start, mid, end]);
    state.endPos.copy(end);
    state.progress = 0;
    state.duration = durationMs / 1000;
    state.isMoving = true;

    await this.waitMs(durationMs);
    if (!this.disposed) {
      this.spawnLandingBurst(state.endPos, ringHex);
    }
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
    await this.waitMs(950);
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
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 8.2, 8.8);
    await this.waitMs(750);
    if (this.disposed) return;

    const rootGrp = new THREE.Group();
    rootGrp.position.set(pos.x, pos.y + 0.9, pos.z);
    this.effectsGroup.add(rootGrp);

    const furMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.62,
      metalness: 0.08,
      transparent: true,
      opacity: 0.98,
    });
    const snoutMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.5,
      metalness: 0.06,
      transparent: true,
      opacity: 0.98,
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      emissive: 0x451a03,
      emissiveIntensity: 0.32,
      roughness: 0.85,
      transparent: true,
      opacity: 0.98,
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: 0x291205,
      roughness: 0.35,
      transparent: true,
      opacity: 0.98,
    });
    const eyeMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.98,
    });
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.22,
      metalness: 0.12,
      transparent: true,
      opacity: 0.98,
    });
    const tongueMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.4,
      transparent: true,
      opacity: 0.98,
    });
    const shockWaveMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const headGeo = new THREE.SphereGeometry(0.68, 14, 12);
    const snoutGeo = new THREE.BoxGeometry(0.56, 0.34, 0.62);
    const maneGeo = new THREE.ConeGeometry(0.32, 0.72, 6);
    const earGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const noseGeo = new THREE.ConeGeometry(0.14, 0.16, 4);
    const eyeGeo = new THREE.SphereGeometry(0.095, 8, 6);
    const fangGeo = new THREE.ConeGeometry(0.068, 0.32, 6);
    const lowerJawGeo = new THREE.BoxGeometry(0.48, 0.2, 0.56);
    const tongueGeo = new THREE.BoxGeometry(0.28, 0.07, 0.36);
    const shockWaveGeo = new THREE.RingGeometry(0.55, 0.82, 24);
    shockWaveGeo.rotateX(-Math.PI / 2);

    const shockWave = new THREE.Mesh(shockWaveGeo, shockWaveMat);
    shockWave.position.set(0, -0.75, 0);
    shockWave.scale.setScalar(0.2);
    rootGrp.add(shockWave);

    const lionHead = new THREE.Group();
    const cranium = new THREE.Mesh(headGeo, furMat);
    cranium.scale.set(1.05, 0.92, 1.12);
    lionHead.add(cranium);

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const tuft = new THREE.Mesh(maneGeo, maneMat);
      tuft.position.set(Math.cos(ang) * 0.64, Math.sin(ang) * 0.62, -0.22);
      tuft.rotation.z = ang - Math.PI / 2;
      tuft.rotation.x = -0.25;
      lionHead.add(tuft);
    }

    [-0.48, 0.48].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(ex, 0.58, -0.05);
      ear.scale.set(1, 0.85, 0.55);
      lionHead.add(ear);
    });
    [-0.25, 0.25].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0.24, 0.62);
      lionHead.add(eye);
    });

    const upperSnout = new THREE.Mesh(snoutGeo, snoutMat);
    upperSnout.position.set(0, -0.02, 0.62);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.rotation.x = Math.PI;
    nose.position.set(0, 0.12, 0.92);
    const upperFangL = new THREE.Mesh(fangGeo, fangMat);
    upperFangL.rotation.x = Math.PI;
    upperFangL.position.set(-0.18, -0.28, 0.84);
    const upperFangR = new THREE.Mesh(fangGeo, fangMat);
    upperFangR.rotation.x = Math.PI;
    upperFangR.position.set(0.18, -0.28, 0.84);
    lionHead.add(upperSnout, nose, upperFangL, upperFangR);

    const lowerJawPivot = new THREE.Group();
    lowerJawPivot.position.set(0, -0.24, 0.28);
    const lowerJaw = new THREE.Mesh(lowerJawGeo, snoutMat);
    lowerJaw.position.set(0, -0.08, 0.28);
    const tongue = new THREE.Mesh(tongueGeo, tongueMat);
    tongue.position.set(0, 0.03, 0.3);
    const lowerFangL = new THREE.Mesh(fangGeo, fangMat);
    lowerFangL.scale.setScalar(0.86);
    lowerFangL.position.set(-0.16, 0.12, 0.48);
    const lowerFangR = new THREE.Mesh(fangGeo, fangMat);
    lowerFangR.scale.setScalar(0.86);
    lowerFangR.position.set(0.16, 0.12, 0.48);
    lowerJawPivot.add(lowerJaw, tongue, lowerFangL, lowerFangR);
    lionHead.add(lowerJawPivot);

    // High-energy leap from afar -> fast lunge & bite snap onto token
    lionHead.position.set(2.8, 2.2, 3.2);
    lionHead.lookAt(0, 0.0, 0);
    rootGrp.add(lionHead);

    let impactFired = false;
    this.spawnLandingBurst(pos, shielded ? 0x22d3ee : 0xfb923c);

    this.tempEffects.push({
      age: 0,
      duration: 4.5,
      onUpdate: (t) => {
        if (t < 0.22) {
          // Fast pounce/lunge from outer edge toward token with wide jaw
          const p = t / 0.22;
          const ease = p * p;
          const arcY = Math.sin(p * Math.PI) * 0.9;
          lionHead.scale.setScalar(0.75 + p * 0.65);
          lionHead.position.set(
            2.8 * (1 - ease * 0.88),
            2.2 * (1 - ease * 0.82) + arcY,
            3.2 * (1 - ease * 0.88)
          );
          lionHead.lookAt(0, 0.0, 0);
          lowerJawPivot.rotation.x = 0.25 + p * 0.65;
          shockWave.scale.setScalar(0.2 + p * 0.8);
          shockWaveMat.opacity = 0.7 * (1 - p);
        } else if (t < 0.28) {
          // Explosive snap bite!
          const p = (t - 0.22) / 0.06;
          lionHead.scale.setScalar(1.4);
          lionHead.position.set(0.34 * (1 - p * 0.72), 0.4 * (1 - p * 0.45), 0.38 * (1 - p * 0.72));
          lionHead.lookAt(0, 0.0, 0);
          lowerJawPivot.rotation.x = 0.9 * (1 - p) + 0.02;
          shockWave.scale.setScalar(0.6 + p * 1.9);
          shockWaveMat.opacity = 0.9 * (1 - p);
        } else if (t < 0.72) {
          if (!impactFired) {
            impactFired = true;
            onBiteImpact?.();
            if (shielded) {
              this.spawnShieldBlockFx(pos);
              this.spawnLandingBurst(pos, 0x22d3ee);
              state.bouncePhase = 1;
            } else {
              this.spawnLandingBurst(pos, 0xef4444);
              this.spawnLandingBurst(pos, 0xfb923c);
              this.spawnDizzyStarsFx(pos, 2.5);
              state.flinchTimer = 2.2;
              state.flinchDuration = 2.2;
            }
          }
          const holdP = (t - 0.28) / 0.44;
          if (shielded) {
            const recoil = Math.sin(Math.min(1, holdP * 2.4) * Math.PI * 0.5);
            lionHead.position.set(0.12 + recoil * 1.1, 0.25 + recoil * 0.65, 0.14 + recoil * 1.2);
            lionHead.lookAt(0, 0.0, 0);
            lowerJawPivot.rotation.x = 0.28;
          } else {
            lionHead.position.set(
              0.1 + Math.sin(holdP * Math.PI * 10) * 0.09,
              0.22 + Math.cos(holdP * Math.PI * 8) * 0.08,
              0.12
            );
            lionHead.lookAt(0, 0.0, 0);
            lowerJawPivot.rotation.x = 0.02 + Math.abs(Math.sin(holdP * Math.PI * 4)) * 0.14;
          }
        } else {
          const outP = (t - 0.72) / 0.28;
          lionHead.position.set(0.1 + outP * 1.8, 0.22 + outP * 1.4, 0.12 + outP * 1.8);
          lionHead.lookAt(0, 0.0, 0);
          lionHead.scale.setScalar(1.4 * (1 - outP * 0.6));
          lowerJawPivot.rotation.x = 0.18 + outP * 0.25;
        }

        const fade = t < 0.8 ? 1 : Math.max(0, (1 - t) / 0.2);
        furMat.opacity = 0.98 * fade;
        snoutMat.opacity = 0.98 * fade;
        maneMat.opacity = 0.98 * fade;
        noseMat.opacity = 0.98 * fade;
        eyeMat.opacity = 0.98 * fade;
        fangMat.opacity = 0.98 * fade;
        tongueMat.opacity = 0.98 * fade;
      },
      onDispose: () => {
        this.effectsGroup.remove(rootGrp);
        headGeo.dispose();
        snoutGeo.dispose();
        maneGeo.dispose();
        earGeo.dispose();
        noseGeo.dispose();
        eyeGeo.dispose();
        fangGeo.dispose();
        lowerJawGeo.dispose();
        tongueGeo.dispose();
        shockWaveGeo.dispose();
        furMat.dispose();
        snoutMat.dispose();
        maneMat.dispose();
        noseMat.dispose();
        eyeMat.dispose();
        fangMat.dispose();
        tongueMat.dispose();
        shockWaveMat.dispose();
      },
    });

    await this.waitMs(2100);
    if (this.disposed) return;
    if (shielded) this.spawnShieldBlockFx(pos);
    else this.spawnLandingBurst(pos, 0xef4444);
    await this.waitMs(2400);
    if (this.disposed) return;
    this.clearCameraFocus();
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

    this.tempEffects.push({
      age: 0,
      duration: 4.5,
      onUpdate: (t) => {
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
        rippleGeo.dispose();
        rippleMat.dispose();
      },
    });

    state.endPos.copy(pos);
    state.submergeMode = 'mud_sink';
    state.submergeTimer = 2.9;
    state.submergeDuration = 2.9;
    await this.waitMs(2900);
    if (this.disposed) return;

    token.visible = false;
    state.submergeMode = 'none';
    state.currentTile = destTileNum;
    state.endPos.copy(emergePos);
    token.position.copy(emergePos);
    if (destTileNum !== tileNum) {
      this.focusOnTile(destTileNum, 7.6, 8.2);
    }
    await this.waitMs(1100);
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
    state.submergeTimer = 1.75;
    state.submergeDuration = 1.75;
    await this.waitMs(1750);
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
    await this.waitMs(900);
    if (this.disposed) return;

    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.3, pos.z);
    this.effectsGroup.add(grp);

    const ringGeo = new THREE.TorusGeometry(1.05, 0.085, 8, 20, Math.PI * 1.45);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isForward ? 0x22d3ee : 0xfbbf24,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(ringGeo, ringMat);
      m.position.y = i * 0.42;
      grp.add(m);
      rings.push(m);
    }

    this.spawnLandingBurst(pos, isForward ? 0x22d3ee : 0xfbbf24);

    this.tempEffects.push({
      age: 0,
      duration: 3.2,
      onUpdate: (t) => {
        ringMat.opacity = 0.95 * (1 - t);
        rings.forEach((m, idx) => {
          m.rotation.y = (isForward ? 1 : -1) * (t * Math.PI * 8 + idx * 1.2);
          m.scale.setScalar(0.9 + t * (0.75 + idx * 0.22));
          m.position.y = idx * 0.35 + t * 1.25;
        });
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        ringGeo.dispose();
        ringMat.dispose();
      },
    });

    await this.waitMs(1700);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, isForward ? 0x22d3ee : 0xfbbf24);
    await this.waitMs(1600);
    if (!keepFocus && !this.disposed) {
      this.clearCameraFocus();
    }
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
    const topGeo = new THREE.PlaneGeometry(2.24, 2.24);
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

  public async playBossIntroZoom(): Promise<void> {
    const tile100 = this.tiles[this.tiles.length - 1];
    if (tile100) {
      this.spawnLandingBurst(new THREE.Vector3(tile100.x, 0.34, tile100.z), 0xef4444);
      this.spawnLandingBurst(new THREE.Vector3(tile100.x, 0.34, tile100.z), 0xfacc15);
    }
    this.focusOnTile(100, 9.6, 10.2);
    await this.waitMs(1200);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playVictoryZoom(owner: TurnOwner): Promise<void> {
    const pos = this.getTileSurfacePos(100, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(100, 8.6, 9.4);
    state.funnyMode = 'happy_dance';
    state.funnyDuration = 4.6;
    state.funnyTimer = 4.6;
    this.spawnConfettiBurst(pos, 26);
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

        sparkles.forEach((s, idx) => {
          const r = 0.45 + ((t * 1.5) % 1) * s.speed * 1.8;
          s.mesh.position.set(
            Math.cos(s.ang + t * 4) * r,
            Math.sin(((t * 2 + idx * 0.1) % 1) * Math.PI) * 2.2,
            Math.sin(s.ang + t * 4) * r
          );
          s.mesh.rotation.y += 0.14;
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
    this.spawnConfettiBurst(pos, 22);
    await this.waitMs(1600);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0x38bdf8);
    await this.waitMs(1600);
    this.clearCameraFocus();
  }

  public spawnLandingBurst(pos: THREE.Vector3, colorHex: number) {
    const geo = new THREE.RingGeometry(0.42, 0.66, 28);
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
    this.ringBursts.push({ mesh, material: mat, age: 0, duration: 0.45 });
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
        token.position.copy(_vec3A);
      } else {
        const eased = 1 - Math.pow(1 - t, 2.2);
        _vec3A.lerpVectors(state.startPos, state.endPos, eased);
        _vec3A.z += Math.sin(t * Math.PI) * state.arcHeight;
        token.position.copy(_vec3A);

        const stretch = 1 + Math.sin(t * Math.PI) * 0.18;
        token.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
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
        token.position.z = state.endPos.z - ease * 2.4;
        token.rotation.z = Math.sin(sinkP * Math.PI * 3) * 0.15 * (1 - sinkP);
        const s = Math.max(0.22, 1 - ease * 0.78);
        token.scale.set(s, s, s);
      } else if (state.submergeMode === 'mud_emerge') {
        token.visible = true;
        const ease = 1 - Math.pow(1 - p, 2.4);
        token.position.z = state.endPos.z - (1 - ease) * 2.1;
        token.rotation.z = Math.sin((1 - p) * Math.PI * 2) * 0.08;
        const s = 0.32 + ease * 0.68;
        token.scale.set(s, s, s);
        if (state.submergeTimer <= 0) {
          token.position.z = state.endPos.z;
          token.scale.set(1, 1, 1);
          token.rotation.z = 0;
        }
      } else if (state.submergeMode === 'portal_out') {
        const ease = p * p;
        const s = Math.max(0.04, 1 - ease * 0.96);
        token.scale.set(s, s, s);
        token.position.z = state.endPos.z + ease * 0.75;
        token.rotation.y += delta * 11;
        token.visible = p < 0.85;
      } else if (state.submergeMode === 'portal_in') {
        token.visible = true;
        const ease = 1 - Math.pow(1 - p, 2.5);
        const s = 0.05 + ease * 0.95;
        token.scale.set(s, s, s);
        token.position.z = state.endPos.z + (1 - ease) * 0.85;
        token.rotation.y = (1 - ease) * Math.PI * 3;
        if (state.submergeTimer <= 0) {
          token.position.z = state.endPos.z;
          token.scale.set(1, 1, 1);
          token.rotation.y = 0;
        }
      }
    } else if (state.funnyTimer > 0 && state.funnyMode !== 'none') {
      state.funnyTimer = Math.max(0, state.funnyTimer - delta);
      const p = 1 - state.funnyTimer / Math.max(0.01, state.funnyDuration);

      if (state.funnyMode === 'slip') {
        token.position.z = state.endPos.z + Math.abs(Math.sin(p * Math.PI * 3)) * 0.62;
        token.rotation.y += delta * 15;
        token.rotation.z = Math.sin(p * Math.PI * 10) * 0.38 * (1 - p * 0.35);
        token.rotation.x = Math.cos(p * Math.PI * 8) * 0.22 * (1 - p * 0.35);
        const sq = 1 - Math.abs(Math.sin(p * Math.PI * 4)) * 0.14;
        token.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      } else if (state.funnyMode === 'boing_flip') {
        const jump = Math.sin(p * Math.PI);
        token.position.z = state.endPos.z + jump * 1.15;
        token.rotation.x = p * Math.PI * 2;
        const sq = 1 + jump * 0.18;
        token.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      } else if (state.funnyMode === 'happy_dance') {
        const hop = Math.abs(Math.sin(p * Math.PI * 6));
        token.position.z = state.endPos.z + hop * 0.68;
        token.rotation.z = Math.sin(p * Math.PI * 6) * 0.24;
        token.rotation.y = Math.sin(p * Math.PI * 4) * 0.65 + p * Math.PI * 2;
        const sq = 1 + hop * 0.14;
        token.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      }

      if (state.funnyTimer <= 0) {
        state.funnyMode = 'none';
        token.position.z = state.endPos.z;
        token.rotation.set(0, 0, 0);
        token.scale.set(1, 1, 1);
      }
    } else if (state.sinkTimer > 0) {
      state.sinkTimer = Math.max(0, state.sinkTimer - delta);
      const p = 1 - state.sinkTimer / state.sinkDuration;
      const sinkWave = Math.sin(p * Math.PI);
      token.position.z = state.endPos.z - sinkWave * 0.18;
      token.scale.set(1 + sinkWave * 0.12, 1 - sinkWave * 0.2, 1 + sinkWave * 0.12);
      token.rotation.z = Math.sin(p * Math.PI * 4) * 0.09 * sinkWave;
      if (state.sinkTimer <= 0) {
        token.position.z = state.endPos.z;
        token.scale.set(1, 1, 1);
        token.rotation.z = 0;
      }
    } else if (state.flinchTimer > 0) {
      state.flinchTimer = Math.max(0, state.flinchTimer - delta);
      const p = 1 - state.flinchTimer / state.flinchDuration;
      const wave = Math.sin(p * Math.PI);
      token.position.z = state.endPos.z + wave * 0.24;
      token.rotation.z = Math.sin(p * Math.PI * 5) * 0.18 * (1 - p);
      token.scale.set(1 + wave * 0.1, 1 - wave * 0.18, 1 + wave * 0.1);
      if (state.flinchTimer <= 0) {
        token.position.z = state.endPos.z;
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
        this.diceAnim.anchorPos.y,
        this.diceAnim.anchorPos.z + bounce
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
    this.camera.position.set(0, 0, this.camera.aspect < 1 ? 68 : 38.5);
    this.camera.lookAt(0, 0, 0);
    this.controls.enabled = false;
    const backdropDistance = Math.max(1, this.camera.position.z - this.backdropMesh.position.z);
    const backdropHeight = 2 * backdropDistance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    this.backdropMesh.scale.set(backdropHeight * this.camera.aspect, backdropHeight, 1);
    return;
    if (this.userInteracting) {
      this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -15, 15);
      this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -15, 15);
      this.controls.update();
      return;
    }

    if (this.focusCam.active) {
      _vec3A.copy(this.focusCam.target);
      _vec3B.copy(this.focusCam.camPos);
      const lambda = 9.0;
      this.smoothTarget.x = THREE.MathUtils.damp(this.smoothTarget.x, _vec3A.x, lambda, delta);
      this.smoothTarget.y = THREE.MathUtils.damp(this.smoothTarget.y, _vec3A.y, lambda, delta);
      this.smoothTarget.z = THREE.MathUtils.damp(this.smoothTarget.z, _vec3A.z, lambda, delta);

      this.desiredCameraPos.x = THREE.MathUtils.damp(this.camera.position.x, _vec3B.x, lambda, delta);
      this.desiredCameraPos.y = THREE.MathUtils.damp(this.camera.position.y, _vec3B.y, lambda, delta);
      this.desiredCameraPos.z = THREE.MathUtils.damp(this.camera.position.z, _vec3B.z, lambda, delta);

      this.camera.position.copy(this.desiredCameraPos);
      this.controls.target.copy(this.smoothTarget);
      this.controls.update();
      return;
    }

    const aspect = this.camera.aspect || 1.6;
    const zoomOut = aspect < 1.25 ? Math.min(1.8, 1.24 / aspect) : 1.0;
    _vec3A.set(0, 0.3, 0.4);
    _vec3B.set(0, 32.0 * zoomOut, 20.5 * zoomOut);

    if (this.forceCamSnap) {
      this.smoothTarget.copy(_vec3A);
      this.camera.position.copy(_vec3B);
      this.controls.target.copy(this.smoothTarget);
      this.forceCamSnap = false;
    } else {
      const lambda = 6.2;
      this.smoothTarget.x = THREE.MathUtils.damp(this.smoothTarget.x, _vec3A.x, lambda, delta);
      this.smoothTarget.y = THREE.MathUtils.damp(this.smoothTarget.y, _vec3A.y, lambda, delta);
      this.smoothTarget.z = THREE.MathUtils.damp(this.smoothTarget.z, _vec3A.z, lambda, delta);

      this.desiredCameraPos.x = THREE.MathUtils.damp(this.camera.position.x, _vec3B.x, lambda, delta);
      this.desiredCameraPos.y = THREE.MathUtils.damp(this.camera.position.y, _vec3B.y, lambda, delta);
      this.desiredCameraPos.z = THREE.MathUtils.damp(this.camera.position.z, _vec3B.z, lambda, delta);

      this.camera.position.copy(this.desiredCameraPos);
      this.controls.target.copy(this.smoothTarget);
    }
    this.controls.update();
  }

  private updateEffects(delta: number, elapsed: number) {
    const posAttr = this.particlePoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.setY(i, this.particleBaseY[i] + Math.sin(elapsed * 0.9 + i * 0.7) * 0.65);
    }
    posAttr.needsUpdate = true;
    this.particlePoints.rotation.y = elapsed * 0.025;

    if (this.portalPulseTimer > 0) {
      this.portalPulseTimer = Math.max(0, this.portalPulseTimer - delta);
    }
    for (let i = 0; i < this.portalRings.length; i++) {
      const ring = this.portalRings[i];
      const isPulsed =
        this.portalPulseTimer > 0 &&
        Math.hypot(ring.position.x - this.portalPulsePos.x, ring.position.z - this.portalPulsePos.z) < 0.8;
      ring.rotation.z += delta * (isPulsed ? 8.5 : 2.2);
      ring.position.y = 0.44 + Math.sin(elapsed * 3 + i) * 0.07 + (isPulsed ? 0.16 : 0);
      ring.scale.setScalar(isPulsed ? 1.4 : 1.0);
    }

    for (let i = 0; i < this.flowingTextures.length; i++) {
      const ft = this.flowingTextures[i];
      ft.texture.offset.x = (ft.texture.offset.x + delta * ft.speedU) % 1;
      ft.texture.offset.y = (ft.texture.offset.y + delta * ft.speedV) % 1;
    }

    for (let i = 0; i < this.floatingProps.length; i++) {
      const fp = this.floatingProps[i];
      if (fp.orbitCenter && fp.orbitRadius && fp.orbitSpeed) {
        const ang = fp.phase + elapsed * fp.orbitSpeed;
        const nx = fp.orbitCenter.x + Math.cos(ang) * fp.orbitRadius;
        const nz = fp.orbitCenter.z + Math.sin(ang) * fp.orbitRadius;
        fp.mesh.position.set(
          nx,
          fp.baseY + Math.sin(elapsed * fp.speed + fp.phase) * 0.55,
          nz
        );
        const tangentX = -Math.sin(ang) * (fp.orbitSpeed >= 0 ? 1 : -1);
        const tangentZ = Math.cos(ang) * (fp.orbitSpeed >= 0 ? 1 : -1);
        fp.mesh.rotation.y = Math.atan2(tangentX, tangentZ);
        fp.mesh.rotation.z = Math.sin(elapsed * 4.5 + fp.phase) * fp.spinZ;
      } else {
        fp.mesh.position.y = fp.baseY + Math.sin(elapsed * fp.speed + fp.phase) * 0.35;
        fp.mesh.rotation.y += delta * fp.spinY;
        fp.mesh.rotation.z = Math.sin(elapsed * 1.4 + fp.phase) * fp.spinZ;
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

      this.updateTokenAnimation(this.playerState, this.playerToken, animDelta, elapsed);
      this.updateTokenAnimation(this.rivalState, this.rivalToken, animDelta, elapsed);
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
    if (width < height) {
      this.camera.position.set(0, 0, 68);
      this.controls.minDistance = 68;
      this.controls.maxDistance = 68;
    } else {
      this.camera.position.set(0, 0, 38.5);
      this.controls.minDistance = 38.5;
      this.controls.maxDistance = 38.5;
    }
    this.controls.target.set(0, 0, 0);
    this.camera.lookAt(0, 0, 0);
    this.controls.enabled = false;
    const backdropDistance = Math.max(1, this.camera.position.z - this.backdropMesh.position.z);
    const backdropHeight = 2 * backdropDistance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    this.backdropMesh.scale.set(backdropHeight * this.camera.aspect, backdropHeight, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    if (this.backdropMat.map) this.backdropMat.map.dispose();

    this.flushWaitTimers();
    this.clearBoardGroup();
    this.clearSceneryGroup();
    this.clearTempEffects();
    this.clearGroupChildren(this.playerVisual);
    this.clearGroupChildren(this.rivalVisual);
    this.contactShadowTex.dispose();
    if (this.skyMat.map) this.skyMat.map.dispose();
    if (this.backdropMat.map) this.backdropMat.map.dispose();
    this.backdropMesh.geometry.dispose();
    this.backdropMat.dispose();
    if (this.arenaFloorMat.map) this.arenaFloorMat.map.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
