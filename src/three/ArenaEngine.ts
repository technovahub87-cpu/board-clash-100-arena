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
} from './proceduralTextures';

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

interface FloatingProp {
  mesh: THREE.Object3D;
  baseY: number;
  speed: number;
  phase: number;
  spinY: number;
  spinZ: number;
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
  switch (value) {
    case 1:
      return new THREE.Euler(0, 0, 0);
    case 2:
      return new THREE.Euler(-Math.PI / 2, 0, 0);
    case 3:
      return new THREE.Euler(0, 0, Math.PI / 2);
    case 4:
      return new THREE.Euler(0, 0, -Math.PI / 2);
    case 5:
      return new THREE.Euler(Math.PI / 2, 0, 0);
    case 6:
    default:
      return new THREE.Euler(Math.PI, 0, 0);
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
  private skyMat!: THREE.MeshBasicMaterial;
  private arenaFloor!: THREE.Mesh;
  private arenaFloorMat!: THREE.MeshStandardMaterial;
  private deckMesh!: THREE.Mesh;
  private deckRimMesh!: THREE.Mesh;
  private deckMat!: THREE.MeshStandardMaterial;
  private deckRimMat!: THREE.MeshStandardMaterial;

  private portalRings: THREE.Mesh[] = [];
  private floatingProps: FloatingProp[] = [];

  private particlePoints!: THREE.Points;
  private particleMat!: THREE.PointsMaterial;
  private particleBaseY!: Float32Array;

  private boardTextures: THREE.Texture[] = [];
  private boardGeometries: THREE.BufferGeometry[] = [];
  private boardMaterials: THREE.Material[] = [];
  private sceneryGeometries: THREE.BufferGeometry[] = [];
  private sceneryMaterials: THREE.Material[] = [];

  // Sculpted Animal / Chess Tokens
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

  // Distinct Dice for Player vs Rival
  private playerDiceGroup!: THREE.Group;
  private rivalDiceGroup!: THREE.Group;
  private activeDiceOwner: TurnOwner = 'player';
  private diceAnim: DiceAnimState = {
    active: false,
    crashShake: 0,
    elapsed: 0,
    duration: 0.62,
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
  };

  // Balanced centered 1-100 Board View + dramatic tile zoom focus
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
    this.renderer.toneMappingExposure = 1.1;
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
    this.camera.position.set(0, 32.0, 20.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 66;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.screenSpacePanning = false;
    this.controls.panSpeed = 0.95;
    this.controls.zoomSpeed = 1.1;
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
    this.scene.add(this.boardGroup);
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
    this.hemiLight = new THREE.HemisphereLight(0xfef08a, 0x78350f, 0.9);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff7d6, 2.3);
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

    this.rimLight = new THREE.DirectionalLight(0xf59e0b, 0.9);
    this.rimLight.position.set(-18, 14, -22);
    this.scene.add(this.rimLight);
  }

  private setupBaseEnvironment() {
    const skyGeo = new THREE.SphereGeometry(180, 32, 20);
    this.skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    const floorGeo = new THREE.PlaneGeometry(340, 340);
    floorGeo.rotateX(-Math.PI / 2);
    this.arenaFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.12,
    });
    this.arenaFloor = new THREE.Mesh(floorGeo, this.arenaFloorMat);
    this.arenaFloor.position.y = -0.68;
    this.arenaFloor.receiveShadow = true;
    this.scene.add(this.arenaFloor);

    // Solid unified plinth flush beneath all 100 tiles (zero awkward poles)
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
      color: 0x3b2618,
      roughness: 0.45,
      metalness: 0.4,
    });
    this.deckMesh = new THREE.Mesh(deckGeo, this.deckMat);
    this.deckMesh.position.y = -0.07;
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
      emissive: 0xfbbf24,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.78,
    });
    this.deckRimMesh = new THREE.Mesh(rimGeo, this.deckRimMat);
    this.deckRimMesh.position.y = -0.4;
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

  /**
   * Builds taller, bolder sculpted 3D Animal, Chess, and Crystal Avatar figures (bottom-center pivot y = 0).
   */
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

    // Shared tiered plinth base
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

      // Faceted hexagonal crystal torso/robe
      const torsoTopR = isDad ? 0.36 : isFemaleGown ? 0.24 : 0.3;
      const torsoBotR = isFemaleGown || isGrandparent ? 0.44 : 0.26;
      const torsoH = isDad || isGrandparent ? 0.68 : 0.58;
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoTopR, torsoBotR, torsoH, 6),
        crystalMat
      );
      torso.position.y = 0.24 + torsoH / 2;
      torso.castShadow = true;

      // Glowing inner crystal heart/core
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat);
      core.position.y = 0.24 + torsoH * 0.55;
      piece.add(torso, core);

      // Faceted arms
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

      // Faceted Crystal Head
      const headY = 0.24 + torsoH + 0.23;
      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), crystalMat);
      head.position.set(0, headY, 0);
      head.castShadow = true;
      piece.add(head);

      // Crisp luminous crystal eyes
      const eyeGeo = new THREE.SphereGeometry(0.042, 8, 8);
      const eyeL = new THREE.Mesh(eyeGeo, darkMat);
      eyeL.position.set(-0.09, headY + 0.02, 0.23);
      const eyeR = new THREE.Mesh(eyeGeo, darkMat);
      eyeR.position.set(0.09, headY + 0.02, 0.23);
      piece.add(eyeL, eyeR);

      if (style === 'crystal_boy') {
        // Crystal cap visor & spiky crystal hair crest
        const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.14, 6), coreMat);
        capCrown.position.set(0, headY + 0.18, -0.02);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.22), coreMat);
        visor.position.set(0, headY + 0.13, 0.18);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 5), crystalMat);
        spike.position.set(0, headY + 0.35, -0.04);
        piece.add(capCrown, visor, spike);
      } else if (style === 'crystal_girl') {
        // Twin crystal ponytails + top star gem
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
        // Glowing crystal tiara + chest heart gem
        const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 8, Math.PI), coreMat);
        tiara.position.set(0, headY + 0.22, 0.04);
        const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), coreMat);
        crestGem.position.set(0, headY + 0.36, 0.04);
        crestGem.name = 'crest';
        const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), coreMat);
        brooch.position.set(0, 0.64, 0.31);
        piece.add(tiara, crestGem, brooch);
      } else if (style === 'crystal_dad') {
        // Broad crystal hero pauldrons + chest tie gem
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
        // Round golden spectacles + crystal walking cane + halo crown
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
        // crystal_friend: glowing headphones + floating rotating star crest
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
      // Sculpted Chess Steed / Horse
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
      // Sculpted Savanna Lion with golden radial mane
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
      // Sculpted Swift Fox with pointed ears & bushy tail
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
      // Sculpted Crown Rook Tower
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
      // Sculpted Sky Dragon Crest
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

    // Taller & bolder proportions clearly visible even zoomed out across 1-100 board
    piece.scale.setScalar(1.38);
    return piece;
  }

  /**
   * Builds a distinct opposing Crimson-Obsidian Challenger 3D figure for the Rival / Online opponent.
   */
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
    const count = 160;
    const positions = new Float32Array(count * 3);
    this.particleBaseY = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 12 + Math.random() * 26;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      const py = 1.4 + Math.random() * 11;
      positions[i * 3 + 1] = py;
      this.particleBaseY[i] = py;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.28,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(geo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }

  public loadLevel(tiles: TileData[], theme: LevelTheme) {
    this.tiles = tiles;
    this.currentTheme = theme;
    this.applyTheme(theme);
    this.rebuildBoardMeshes(tiles, theme);
    this.rebuildCartoonScenery(theme);
    this.rebuildTokenVisuals(
      this.currentPlayerStyle,
      this.currentPlayerPrimary,
      this.currentPlayerAccent
    );
    this.resetTokenPositions();
  }

  private applyTheme(theme: LevelTheme) {
    this.scene.background = new THREE.Color(theme.bgHex);
    this.scene.fog = new THREE.FogExp2(theme.fogHex, theme.fogDensity);

    if (this.skyMat.map) this.skyMat.map.dispose();
    this.skyMat.map = createSkyDomeTexture(theme);
    this.skyMat.needsUpdate = true;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    if (this.arenaFloorMat.map) this.arenaFloorMat.map.dispose();
    this.arenaFloorMat.map = createArenaFloorTexture(theme, maxAniso);
    this.arenaFloorMat.needsUpdate = true;

    this.deckMat.color.setHex(theme.deckHex);
    this.deckRimMat.color.setHex(theme.deckRimHex);
    this.deckRimMat.emissive.setHex(theme.deckRimHex);

    this.keyLight.color.setHex(theme.keyLightHex);
    this.keyLight.intensity = theme.keyLightIntensity;
    this.hemiLight.color.setHex(theme.hemiSkyHex);
    this.hemiLight.groundColor.setHex(theme.hemiGroundHex);
    this.rimLight.color.setHex(theme.rimLightHex);
    this.particleMat.color.setHex(theme.particleHex);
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

  private createLadderCenterCurve(
    startTile: TileData,
    endTile: TileData
  ): THREE.CatmullRomCurve3 {
    const p1 = new THREE.Vector3(startTile.x, 0.38, startTile.z);
    const p2 = new THREE.Vector3(endTile.x, 0.38, endTile.z);
    const mid = p1.clone().lerp(p2, 0.5);
    mid.y += 0.72;
    return new THREE.CatmullRomCurve3([p1, mid, p2]);
  }

  private createSnakeCurve(
    startTile: TileData,
    endTile: TileData
  ): THREE.CatmullRomCurve3 {
    const p1 = new THREE.Vector3(startTile.x, 0.42, startTile.z);
    const p2 = new THREE.Vector3(endTile.x, 0.36, endTile.z);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

    const pts: THREE.Vector3[] = [];
    const segs = 7;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const pt = p1.clone().lerp(p2, t);
      const wiggle = Math.sin(t * Math.PI * 3) * 0.55 * Math.sin(t * Math.PI);
      pt.addScaledVector(perp, wiggle);
      pt.y += Math.sin(t * Math.PI) * 0.55;
      pts.push(pt);
    }

    return new THREE.CatmullRomCurve3(pts);
  }

  private build3DLadder(startTile: TileData, endTile: TileData) {
    const p1 = new THREE.Vector3(startTile.x, 0.38, startTile.z);
    const p2 = new THREE.Vector3(endTile.x, 0.38, endTile.z);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(0.3);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.45,
    });
    const rungMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.65,
    });
    this.boardMaterials.push(railMat, rungMat);

    const archHeight = 0.72;
    const makeRailCurve = (offset: THREE.Vector3) => {
      const a = p1.clone().add(offset);
      const b = p2.clone().add(offset);
      const mid = a.clone().lerp(b, 0.5);
      mid.y += archHeight;
      return new THREE.CatmullRomCurve3([a, mid, b]);
    };

    const leftCurve = makeRailCurve(perp);
    const rightCurve = makeRailCurve(perp.clone().negate());

    const leftGeo = new THREE.TubeGeometry(leftCurve, 18, 0.06, 8, false);
    const rightGeo = new THREE.TubeGeometry(rightCurve, 18, 0.06, 8, false);
    this.boardGeometries.push(leftGeo, rightGeo);

    this.boardGroup.add(new THREE.Mesh(leftGeo, railMat));
    this.boardGroup.add(new THREE.Mesh(rightGeo, railMat));

    const rungCount = Math.max(4, Math.floor(len / 1.15));
    const rungGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.6, 8);
    this.boardGeometries.push(rungGeo);

    for (let r = 1; r < rungCount; r++) {
      const t = r / rungCount;
      const lp = leftCurve.getPoint(t);
      const rp = rightCurve.getPoint(t);
      const rung = new THREE.Mesh(rungGeo, rungMat);
      rung.position.copy(lp).lerp(rp, 0.5);
      rung.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        rp.clone().sub(lp).normalize()
      );
      this.boardGroup.add(rung);
    }
  }

  private build3DSnake(startTile: TileData, endTile: TileData) {
    const curve = this.createSnakeCurve(startTile, endTile);
    const p1 = curve.getPoint(0);
    const lookPt = curve.getPoint(0.14);
    const bodyGeo = new THREE.TubeGeometry(curve, 36, 0.14, 10, false);
    const snakeMat = new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x581c87,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.25,
      clearcoat: 0.85,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    this.boardGeometries.push(bodyGeo);
    this.boardMaterials.push(snakeMat, eyeMat);

    const snakeBody = new THREE.Mesh(bodyGeo, snakeMat);
    snakeBody.castShadow = true;
    this.boardGroup.add(snakeBody);

    const headGroup = new THREE.Group();
    headGroup.position.copy(p1).add(new THREE.Vector3(0, 0.12, 0));
    headGroup.lookAt(lookPt);

    const headGeo = new THREE.SphereGeometry(0.24, 14, 12);
    headGeo.scale(1.1, 0.8, 1.35);
    const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8);
    this.boardGeometries.push(headGeo, eyeGeo);

    const headMesh = new THREE.Mesh(headGeo, snakeMat);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.12, 0.1, 0.14);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.12, 0.1, 0.14);
    headGroup.add(headMesh, eyeL, eyeR);
    this.boardGroup.add(headGroup);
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
        color: theme.tileBaseHex,
        roughness: 0.38,
        metalness: 0.4,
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
      ladder: new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        emissive: 0x115e59,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.55,
      }),
      snake: new THREE.MeshStandardMaterial({
        color: 0x7e22ce,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.45,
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
        roughness: 0.3,
        metalness: 0.18,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      this.boardMaterials.push(topMat);

      const topDecal = new THREE.Mesh(topPlaneGeo, topMat);
      topDecal.position.set(tile.x, 0.325, tile.z);
      topDecal.receiveShadow = true;
      this.boardGroup.add(topDecal);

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

      if (tile.type === 'ladder' && tile.linkTo) {
        const dest = tiles[tile.linkTo - 1];
        if (dest) this.build3DLadder(tile, dest);
      } else if (tile.type === 'snake' && tile.linkTo) {
        const dest = tiles[tile.linkTo - 1];
        if (dest) this.build3DSnake(tile, dest);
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
  }

  private clearSceneryGroup() {
    while (this.sceneryGroup.children.length > 0) {
      this.sceneryGroup.remove(this.sceneryGroup.children[0]);
    }
    this.floatingProps = [];
    this.sceneryGeometries.forEach((g) => g.dispose());
    this.sceneryMaterials.forEach((m) => m.dispose());
    this.sceneryGeometries = [];
    this.sceneryMaterials = [];
  }

  /**
   * Lag-free Cartoon Animals & Scenery per theme (no repetitive cones, rings, or plain boxes).
   */
  private rebuildCartoonScenery(theme: LevelTheme) {
    this.clearSceneryGroup();
    const style = theme.sceneryStyle;

    // Shared low-segment helper geometries registered once per theme rebuild
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.sceneryGeometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      this.sceneryMaterials.push(m);
      return m;
    };

    const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
    const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));

    if (style === 'savanna') {
      // Cartoon Savanna: Rolling Hills, Sun, Acacia Trees, Cartoon Giraffes & Elephants
      const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.88 }));
      const sunMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
      const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.75 }));
      const giraffeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55 }));
      const spotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
      const eleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 }));

      const sunGeo = trackGeo(new THREE.CircleGeometry(8.5, 24));
      const hillGeo = trackGeo(new THREE.SphereGeometry(8.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2));
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.52, 4.2, 8));
      const canopyGeo = trackGeo(new THREE.CylinderGeometry(2.6, 1.8, 0.9, 10));
      const bodyGeo = trackGeo(new THREE.CapsuleGeometry(0.75, 1.2, 5, 10));
      const neckGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 2.7, 8));
      const headGeo = trackGeo(new THREE.SphereGeometry(0.45, 10, 8));
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 6));
      const earGeo = trackGeo(new THREE.SphereGeometry(0.65, 10, 8));
      const eyeGeo = trackGeo(new THREE.SphereGeometry(0.09, 6, 6));

      const sun = new THREE.Mesh(sunGeo, sunMat);
      sun.position.set(0, 12.5, -38);
      this.sceneryGroup.add(sun);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const hill = new THREE.Mesh(hillGeo, hillMat);
        hill.position.set(Math.cos(ang) * 32, -0.72, Math.sin(ang) * 32);
        hill.scale.set(1.25, 0.5 + (i % 2) * 0.2, 1.25);
        this.sceneryGroup.add(hill);
      }

      const makeGiraffe = () => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, giraffeMat);
        body.rotation.z = Math.PI / 2;
        body.position.y = 1.65;
        const neck = new THREE.Mesh(neckGeo, giraffeMat);
        neck.position.set(0.65, 3.05, 0);
        neck.rotation.z = -0.2;
        const head = new THREE.Mesh(headGeo, giraffeMat);
        head.position.set(0.95, 4.35, 0);
        const spot = new THREE.Mesh(headGeo, spotMat);
        spot.scale.set(0.7, 0.55, 0.85);
        spot.position.set(0, 1.95, 0);
        g.add(body, neck, head, spot);
        [-0.45, 0.45].forEach((lx) => {
          [-0.35, 0.35].forEach((lz) => {
            const leg = new THREE.Mesh(legGeo, giraffeMat);
            leg.position.set(lx, 0.75, lz);
            g.add(leg);
          });
        });
        const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
        eyeL.position.set(1.22, 4.45, 0.25);
        const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
        eyeR.position.set(1.22, 4.45, -0.25);
        g.add(eyeL, eyeR);
        return g;
      };

      const makeElephant = () => {
        const e = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, eleMat);
        body.rotation.z = Math.PI / 2;
        body.scale.set(1.3, 1.2, 1.3);
        body.position.y = 1.5;
        const head = new THREE.Mesh(earGeo, eleMat);
        head.scale.set(1.05, 1.05, 1.05);
        head.position.set(1.05, 2.0, 0);
        const earL = new THREE.Mesh(earGeo, eleMat);
        earL.scale.set(0.25, 1.1, 1.05);
        earL.position.set(0.85, 2.05, 0.72);
        const earR = new THREE.Mesh(earGeo, eleMat);
        earR.scale.set(0.25, 1.1, 1.05);
        earR.position.set(0.85, 2.05, -0.72);
        const trunk = new THREE.Mesh(neckGeo, eleMat);
        trunk.scale.set(0.65, 0.5, 0.65);
        trunk.position.set(1.58, 1.45, 0);
        trunk.rotation.z = 0.45;
        e.add(body, head, earL, earR, trunk);
        [-0.55, 0.55].forEach((lx) => {
          [-0.45, 0.45].forEach((lz) => {
            const leg = new THREE.Mesh(legGeo, eleMat);
            leg.scale.set(1.3, 0.9, 1.3);
            leg.position.set(lx, 0.68, lz);
            e.add(leg);
          });
        });
        return e;
      };

      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + 0.18;
        const dist = 21 + (i % 2) * 3.5;
        if (i % 3 === 0) {
          const tree = new THREE.Group();
          const t = new THREE.Mesh(trunkGeo, trunkMat);
          t.position.y = 2.1;
          const c1 = new THREE.Mesh(canopyGeo, leafMat);
          c1.position.y = 4.3;
          const c2 = new THREE.Mesh(canopyGeo, leafMat);
          c2.scale.set(0.7, 0.8, 0.7);
          c2.position.set(0.8, 4.9, 0.4);
          tree.add(t, c1, c2);
          tree.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
          this.sceneryGroup.add(tree);
        } else if (i % 2 === 0) {
          const giraffe = makeGiraffe();
          giraffe.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
          giraffe.lookAt(0, -0.68, 0);
          giraffe.rotateY(-Math.PI / 2);
          this.sceneryGroup.add(giraffe);
        } else {
          const elephant = makeElephant();
          elephant.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
          elephant.lookAt(0, -0.68, 0);
          elephant.rotateY(-Math.PI / 2);
          this.sceneryGroup.add(elephant);
        }
      }
    } else if (style === 'comic') {
      // Comic Sky Park: Cartoon Hot-Air Balloons, Fluffy Clouds & Friendly Perched Birds
      const balloonColors = [0xf472b6, 0xfacc15, 0x38bdf8, 0x34d399];
      const balloonMats = balloonColors.map((c) =>
        trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }))
      );
      const basketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 }));
      const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));

      const balloonGeo = trackGeo(new THREE.SphereGeometry(1.75, 14, 12));
      const basketGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.5, 0.75, 8));
      const cloudPuffGeo = trackGeo(new THREE.SphereGeometry(1.3, 10, 8));
      const birdBodyGeo = trackGeo(new THREE.SphereGeometry(0.95, 12, 10));
      const beakGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.6, 6));

      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const dist = 21 + (i % 3) * 3.2;
        if (i % 3 === 0) {
          // Cartoon Perched Bird
          const bird = new THREE.Group();
          const mat = balloonMats[i % balloonMats.length];
          const body = new THREE.Mesh(birdBodyGeo, mat);
          body.position.y = 1.1;
          const belly = new THREE.Mesh(birdBodyGeo, whiteMat);
          belly.scale.set(0.75, 0.75, 0.5);
          belly.position.set(0, 1.0, 0.52);
          const beak = new THREE.Mesh(beakGeo, beakMat);
          beak.rotation.x = Math.PI / 2;
          beak.position.set(0, 1.25, 1.05);
          const wingL = new THREE.Mesh(birdBodyGeo, mat);
          wingL.scale.set(0.3, 0.7, 0.6);
          wingL.position.set(-0.92, 1.1, 0);
          const wingR = new THREE.Mesh(birdBodyGeo, mat);
          wingR.scale.set(0.3, 0.7, 0.6);
          wingR.position.set(0.92, 1.1, 0);
          bird.add(body, belly, beak, wingL, wingR);
          bird.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
          bird.lookAt(0, -0.68, 0);
          this.sceneryGroup.add(bird);
        } else if (i % 3 === 1) {
          // Cartoon Hot-Air Balloon
          const bal = new THREE.Group();
          const env = new THREE.Mesh(balloonGeo, balloonMats[i % balloonMats.length]);
          env.scale.set(1, 1.22, 1);
          env.position.y = 2.0;
          const basket = new THREE.Mesh(basketGeo, basketMat);
          basket.position.y = -0.5;
          bal.add(env, basket);
          const baseY = 5.2 + (i % 3) * 1.4;
          bal.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
          this.sceneryGroup.add(bal);
          this.floatingProps.push({
            mesh: bal,
            baseY,
            speed: 0.9 + (i % 2) * 0.3,
            phase: i * 0.9,
            spinY: 0.16,
            spinZ: 0,
          });
        } else {
          // Fluffy Cartoon Cloud
          const cloud = new THREE.Group();
          const c1 = new THREE.Mesh(cloudPuffGeo, whiteMat);
          const c2 = new THREE.Mesh(cloudPuffGeo, whiteMat);
          c2.scale.setScalar(0.8);
          c2.position.set(-1.1, -0.2, 0.1);
          const c3 = new THREE.Mesh(cloudPuffGeo, whiteMat);
          c3.scale.setScalar(0.75);
          c3.position.set(1.15, -0.18, -0.1);
          cloud.add(c1, c2, c3);
          const baseY = 6.0 + (i % 2) * 1.5;
          cloud.position.set(Math.cos(ang) * (dist + 3), baseY, Math.sin(ang) * (dist + 3));
          this.sceneryGroup.add(cloud);
          this.floatingProps.push({
            mesh: cloud,
            baseY,
            speed: 0.7,
            phase: i * 1.1,
            spinY: 0.06,
            spinZ: 0,
          });
        }
      }
    } else if (style === 'canyon') {
      // Desert Canyon: Layered Sandstone Mesas, Blooming Cacti, Cartoon Desert Foxes & Tortoises
      const mesaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.88 }));
      const capMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.72 }));
      const cactusMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }));
      const bloomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45 }));
      const foxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 }));
      const shellMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.65 }));

      const mesaGeo = trackGeo(new THREE.CylinderGeometry(2.6, 4.4, 5.2, 10));
      const capGeo = trackGeo(new THREE.CylinderGeometry(2.9, 2.7, 0.9, 10));
      const cactusTrunkGeo = trackGeo(new THREE.CapsuleGeometry(0.45, 2.1, 5, 8));
      const cactusArmGeo = trackGeo(new THREE.CapsuleGeometry(0.28, 0.85, 5, 8));
      const bloomGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 6));
      const shellGeo = trackGeo(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));
      const foxBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.5, 1.0, 5, 8));
      const earGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.55, 5));

      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const dist = 22 + (i % 2) * 3.8;
        const grp = new THREE.Group();
        grp.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
        grp.lookAt(0, -0.68, 0);

        if (i % 4 === 0) {
          // Blooming Saguaro Cactus
          const trunk = new THREE.Mesh(cactusTrunkGeo, cactusMat);
          trunk.position.y = 1.55;
          const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
          armL.position.set(-0.65, 1.8, 0);
          armL.rotation.z = 0.55;
          const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
          armR.position.set(0.65, 2.1, 0);
          armR.rotation.z = -0.55;
          const flower = new THREE.Mesh(bloomGeo, bloomMat);
          flower.position.y = 3.05;
          grp.add(trunk, armL, armR, flower);
        } else if (i % 4 === 1) {
          // Cartoon Desert Tortoise
          const shell = new THREE.Mesh(shellGeo, shellMat);
          shell.position.y = 0.35;
          const head = new THREE.Mesh(bloomGeo, capMat);
          head.scale.setScalar(1.4);
          head.position.set(0, 0.55, 1.15);
          const legOffsets = [
            [-0.65, 0.25, 0.6],
            [0.65, 0.25, 0.6],
            [-0.65, 0.25, -0.6],
            [0.65, 0.25, -0.6],
          ];
          legOffsets.forEach(([lx, ly, lz]) => {
            const leg = new THREE.Mesh(bloomGeo, shellMat);
            leg.position.set(lx, ly, lz);
            grp.add(leg);
          });
          grp.add(shell, head);
        } else if (i % 4 === 2) {
          // Cartoon Desert Fox
          const body = new THREE.Mesh(foxBodyGeo, foxMat);
          body.rotation.x = Math.PI / 2;
          body.position.y = 0.75;
          const head = new THREE.Mesh(bloomGeo, foxMat);
          head.scale.setScalar(1.7);
          head.position.set(0, 1.25, 0.75);
          const earL = new THREE.Mesh(earGeo, foxMat);
          earL.position.set(-0.28, 1.85, 0.72);
          const earR = new THREE.Mesh(earGeo, foxMat);
          earR.position.set(0.28, 1.85, 0.72);
          const tail = new THREE.Mesh(cactusArmGeo, whiteMat);
          tail.position.set(0, 0.95, -0.9);
          tail.rotation.x = -0.7;
          grp.add(body, head, earL, earR, tail);
        } else {
          // Rounded Sandstone Mesa
          const hScale = 0.7 + (i % 2) * 0.35;
          const mesa = new THREE.Mesh(mesaGeo, mesaMat);
          mesa.scale.y = hScale;
          mesa.position.y = (5.2 * hScale) / 2;
          const cap = new THREE.Mesh(capGeo, capMat);
          cap.position.y = 5.2 * hScale + 0.45;
          grp.add(mesa, cap);
        }
        this.sceneryGroup.add(grp);
      }
    } else if (style === 'crystal') {
      // Frost Wildlife: Cute Cartoon Penguins & Polar Bears on Ice Floes + Smooth Snowdrifts
      const iceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.3 }));
      const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.7 }));
      const penguinBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
      const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));

      const floeGeo = trackGeo(new THREE.CylinderGeometry(2.2, 2.6, 0.55, 10));
      const snowDriftGeo = trackGeo(new THREE.SphereGeometry(3.8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));
      const pBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.68, 1.15, 6, 10));
      const pBellyGeo = trackGeo(new THREE.SphereGeometry(0.62, 10, 8));
      const beakGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.45, 6));
      const bearBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.8, 1.2, 6, 10));
      const bearHeadGeo = trackGeo(new THREE.SphereGeometry(0.65, 10, 8));
      const earGeo = trackGeo(new THREE.SphereGeometry(0.22, 8, 6));

      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const dist = 21.5 + (i % 2) * 3.8;
        const grp = new THREE.Group();
        grp.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
        grp.lookAt(0, -0.68, 0);

        if (i % 3 === 0) {
          // Cute Cartoon Penguin on Ice Floe
          const floe = new THREE.Mesh(floeGeo, iceMat);
          floe.position.y = 0.25;
          const body = new THREE.Mesh(pBodyGeo, penguinBlackMat);
          body.position.y = 1.5;
          const belly = new THREE.Mesh(pBellyGeo, whiteMat);
          belly.scale.set(0.85, 1.2, 0.55);
          belly.position.set(0, 1.35, 0.44);
          const beak = new THREE.Mesh(beakGeo, beakMat);
          beak.rotation.x = Math.PI / 2;
          beak.position.set(0, 2.0, 0.72);
          const footL = new THREE.Mesh(earGeo, beakMat);
          footL.scale.set(1.2, 0.5, 1.6);
          footL.position.set(-0.34, 0.62, 0.35);
          const footR = new THREE.Mesh(earGeo, beakMat);
          footR.scale.set(1.2, 0.5, 1.6);
          footR.position.set(0.34, 0.62, 0.35);
          grp.add(floe, body, belly, beak, footL, footR);
        } else if (i % 3 === 1) {
          // Cartoon Polar Bear on Ice Floe
          const floe = new THREE.Mesh(floeGeo, iceMat);
          floe.scale.set(1.2, 1, 1.2);
          floe.position.y = 0.25;
          const body = new THREE.Mesh(bearBodyGeo, snowMat);
          body.rotation.x = Math.PI / 2;
          body.position.y = 1.2;
          const head = new THREE.Mesh(bearHeadGeo, snowMat);
          head.position.set(0, 1.65, 1.0);
          const earL = new THREE.Mesh(earGeo, snowMat);
          earL.position.set(-0.42, 2.15, 0.95);
          const earR = new THREE.Mesh(earGeo, snowMat);
          earR.position.set(0.42, 2.15, 0.95);
          const nose = new THREE.Mesh(earGeo, penguinBlackMat);
          nose.scale.setScalar(0.55);
          nose.position.set(0, 1.6, 1.6);
          grp.add(floe, body, head, earL, earR, nose);
        } else {
          // Smooth Polar Snowbank
          const drift = new THREE.Mesh(snowDriftGeo, snowMat);
          drift.scale.set(1.15, 0.65, 1.15);
          grp.add(drift);
        }
        this.sceneryGroup.add(grp);
      }
    } else if (style === 'arcade') {
      // Neon Toybox Sky: Cute Cartoon Robo-Pups & Floating Toy Blimps
      const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }));
      const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.65, roughness: 0.3 }));
      const blimpMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x818cf8, roughness: 0.35 }));
      const visorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));

      const roboBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.65, 0.8, 5, 10));
      const roboHeadGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.9, 1.0));
      const visorGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.4, 0.12));
      const blimpHullGeo = trackGeo(new THREE.SphereGeometry(1.4, 12, 10));
      const finGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.9, 0.9));

      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const dist = 21.5 + (i % 2) * 3.5;

        if (i % 2 === 0) {
          // Cute Cartoon Robo-Pup Mascot
          const bot = new THREE.Group();
          bot.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
          bot.lookAt(0, -0.68, 0);
          const torso = new THREE.Mesh(roboBodyGeo, bodyMat);
          torso.position.y = 1.0;
          const head = new THREE.Mesh(roboHeadGeo, whiteMat);
          head.position.y = 2.05;
          const visor = new THREE.Mesh(visorGeo, visorMat);
          visor.position.set(0, 2.08, 0.48);
          const ant = new THREE.Mesh(finGeo, trimMat);
          ant.scale.set(0.7, 0.6, 0.2);
          ant.position.y = 2.75;
          bot.add(torso, head, visor, ant);
          this.sceneryGroup.add(bot);
        } else {
          // Floating Cartoon Toy Blimp
          const blimp = new THREE.Group();
          const hull = new THREE.Mesh(blimpHullGeo, blimpMat);
          hull.scale.set(1.0, 0.95, 2.1);
          const gondola = new THREE.Mesh(roboHeadGeo, trimMat);
          gondola.scale.set(0.6, 0.45, 1.1);
          gondola.position.y = -1.3;
          const fin = new THREE.Mesh(finGeo, trimMat);
          fin.position.set(0, 0.55, -2.2);
          blimp.add(hull, gondola, fin);
          const baseY = 5.0 + (i % 3) * 1.3;
          blimp.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
          blimp.lookAt(0, baseY, 0);
          this.sceneryGroup.add(blimp);
          this.floatingProps.push({
            mesh: blimp,
            baseY,
            speed: 1.0,
            phase: i * 0.8,
            spinY: 0.12,
            spinZ: 0,
          });
        }
      }
    } else {
      // Volcanic Ember Ridge: Cartoon Lava Turtles, Rounded Volcanoes & Floating Smoke Puffs
      const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b1d1e, roughness: 0.85 }));
      const lavaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.9, roughness: 0.35 }));
      const smokeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }));
      const turtleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.7 }));

      const volcanoGeo = trackGeo(new THREE.CylinderGeometry(1.6, 4.2, 5.0, 12));
      const craterGeo = trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 0.4, 12));
      const puffGeo = trackGeo(new THREE.SphereGeometry(0.95, 10, 8));
      const shellGeo = trackGeo(new THREE.SphereGeometry(1.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));

      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const dist = 22.5 + (i % 2) * 3.8;
        const grp = new THREE.Group();
        grp.position.set(Math.cos(ang) * dist, -0.68, Math.sin(ang) * dist);
        grp.lookAt(0, -0.68, 0);

        if (i % 2 === 0) {
          // Cartoon Volcano with Glowing Magma Rim & Floating Smoke Puff
          const body = new THREE.Mesh(volcanoGeo, rockMat);
          body.position.y = 2.5;
          const magma = new THREE.Mesh(craterGeo, lavaMat);
          magma.position.y = 4.95;
          grp.add(body, magma);
          this.sceneryGroup.add(grp);

          const smoke = new THREE.Mesh(puffGeo, smokeMat);
          const baseY = 5.9 + (i % 2) * 0.6;
          smoke.position.set(grp.position.x, baseY, grp.position.z);
          this.sceneryGroup.add(smoke);
          this.floatingProps.push({
            mesh: smoke,
            baseY,
            speed: 0.9,
            phase: i,
            spinY: 0.15,
            spinZ: 0,
          });
        } else {
          // Cute Cartoon Lava Turtle
          const shell = new THREE.Mesh(shellGeo, rockMat);
          shell.position.y = 0.35;
          const crest = new THREE.Mesh(puffGeo, lavaMat);
          crest.scale.set(0.65, 0.35, 0.65);
          crest.position.y = 1.55;
          const head = new THREE.Mesh(puffGeo, turtleMat);
          head.scale.setScalar(0.55);
          head.position.set(0, 0.65, 1.45);
          grp.add(shell, crest, head);
          this.sceneryGroup.add(grp);
        }
      }
    }
  }

  private getTileSurfacePos(tileNum: number, owner: TurnOwner): THREE.Vector3 {
    const idx = Math.max(0, Math.min(this.tiles.length - 1, tileNum - 1));
    const tile = this.tiles[idx];
    if (!tile) return new THREE.Vector3(0, 0.32, 0);

    const sameTile = this.playerState.currentTile === this.rivalState.currentTile;
    const offset = sameTile ? (owner === 'player' ? -0.48 : 0.48) : 0;
    return new THREE.Vector3(tile.x + offset, 0.32, tile.z);
  }

  public resetTokenPositions() {
    this.playerState.currentTile = 1;
    this.playerState.isMoving = false;
    this.playerState.curve = null;
    this.playerState.sinkTimer = 0;
    this.playerState.flinchTimer = 0;
    this.playerState.submergeMode = 'none';
    this.playerState.submergeTimer = 0;
    this.rivalState.currentTile = 1;
    this.rivalState.isMoving = false;
    this.rivalState.curve = null;
    this.rivalState.sinkTimer = 0;
    this.rivalState.flinchTimer = 0;
    this.rivalState.submergeMode = 'none';
    this.rivalState.submergeTimer = 0;

    this.playerToken.visible = true;
    this.rivalToken.visible = true;
    this.playerToken.position.copy(this.getTileSurfacePos(1, 'player'));
    this.rivalToken.position.copy(this.getTileSurfacePos(1, 'rival'));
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
      THREE.MathUtils.clamp(tokenPos.x, -9, 9),
      2.2,
      THREE.MathUtils.clamp(tokenPos.z + 1.4, -10, 12)
    );
    activeDice.position.copy(this.diceAnim.anchorPos);

    this.diceAnim.startQuat.setFromEuler(
      new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)
    );
    this.diceAnim.targetQuat.setFromEuler(getDiceTargetEuler(rolledValue));
    this.diceAnim.elapsed = 0;
    this.diceAnim.duration = 0.62;
    this.diceAnim.visibleTimer = 1.65;
    this.diceAnim.crashShake = 0;
    this.diceAnim.active = true;

    await this.waitMs(660);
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
    durationMs = 180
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
    mid.y += archHeight;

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
    travelMs = 1150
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

  public async playLadderClimbEffect(
    owner: TurnOwner,
    fromTileNum: number,
    toTileNum: number,
    onRungStep?: (rungIndex: number) => void
  ): Promise<void> {
    const startIdx = Math.max(0, Math.min(this.tiles.length - 1, fromTileNum - 1));
    const endIdx = Math.max(0, Math.min(this.tiles.length - 1, toTileNum - 1));
    const startTile = this.tiles[startIdx];
    const endTile = this.tiles[endIdx];
    if (!startTile || !endTile) return;

    const state = owner === 'player' ? this.playerState : this.rivalState;
    const token = owner === 'player' ? this.playerToken : this.rivalToken;
    const otherOwner: TurnOwner = owner === 'player' ? 'rival' : 'player';
    const otherToken = owner === 'player' ? this.rivalToken : this.playerToken;
    const otherState = owner === 'player' ? this.rivalState : this.playerState;

    // 1) Slow dramatic zoom onto ladder base (~1050ms)
    this.focusOnTile(fromTileNum, 7.8, 8.4);
    this.spawnLandingBurst(this.getTileSurfacePos(fromTileNum, owner), 0x2dd4bf);
    await this.waitMs(1050);
    if (this.disposed) return;

    // 2) Step-by-step slow-mo climb up 7 rungs along the visible 3D ladder (~5390ms)
    const ladderCurve = this.createLadderCenterCurve(startTile, endTile);
    const totalRungs = 7;
    const dir = new THREE.Vector3(endTile.x - startTile.x, 0, endTile.z - startTile.z);
    const sidePerp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (sidePerp.lengthSq() > 0.0001) sidePerp.normalize();

    state.currentTile = toTileNum;
    if (!otherState.isMoving) {
      otherToken.position.copy(this.getTileSurfacePos(otherState.currentTile, otherOwner));
    }
    const finalSurface = this.getTileSurfacePos(toTileNum, owner);
    const midTileNum = Math.round((fromTileNum + toTileNum) / 2);

    for (let r = 0; r < totalRungs; r++) {
      if (this.disposed) return;
      onRungStep?.(r);

      if (r === 2) {
        this.focusOnTile(midTileNum, 8.4, 9.0);
      } else if (r === 5) {
        this.focusOnTile(toTileNum, 8.2, 8.8);
      }

      const prevPt = r === 0 ? token.position.clone() : ladderCurve.getPoint(r / totalRungs);
      const nextPt =
        r === totalRungs - 1 ? finalSurface.clone() : ladderCurve.getPoint((r + 1) / totalRungs);

      const midPt = prevPt.clone().lerp(nextPt, 0.5);
      midPt.y += 0.3;
      midPt.addScaledVector(sidePerp, r % 2 === 0 ? 0.15 : -0.15);

      state.curve = new THREE.CatmullRomCurve3([prevPt, midPt, nextPt]);
      state.endPos.copy(nextPt);
      state.progress = 0;
      state.duration = 0.74;
      state.isMoving = true;

      this.spawnLandingBurst(nextPt, r % 2 === 0 ? 0x5eead4 : 0xfde047);
      await this.waitMs(770);
    }

    if (this.disposed) return;
    this.spawnLandingBurst(finalSurface, 0x5eead4);
    this.spawnLandingBurst(finalSurface, 0xfacc15);
    await this.waitMs(950);
    this.clearCameraFocus();
  }

  public async playSnakeBiteEffect(
    owner: TurnOwner,
    fromTileNum: number,
    toTileNum: number
  ): Promise<void> {
    const startIdx = Math.max(0, Math.min(this.tiles.length - 1, fromTileNum - 1));
    const endIdx = Math.max(0, Math.min(this.tiles.length - 1, toTileNum - 1));
    const startTile = this.tiles[startIdx];
    const endTile = this.tiles[endIdx];
    if (!startTile || !endTile) return;

    const pos = this.getTileSurfacePos(fromTileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    const otherOwner: TurnOwner = owner === 'player' ? 'rival' : 'player';
    const otherToken = owner === 'player' ? this.rivalToken : this.playerToken;
    const otherState = owner === 'player' ? this.rivalState : this.playerState;

    // 1) Dramatic camera zoom onto snake head + token (~1150ms)
    this.focusOnTile(fromTileNum, 7.6, 8.2);
    await this.waitMs(1150);
    if (this.disposed) return;

    // 2) Slow-Mo Sculpted 3D Snake Head Strike & Venom Splash FX (~2550ms hold)
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.05, pos.z);
    this.effectsGroup.add(grp);

    const snakeHeadGeo = new THREE.ConeGeometry(0.46, 1.05, 6);
    snakeHeadGeo.rotateX(Math.PI / 2);
    const snakeHeadMat = new THREE.MeshStandardMaterial({
      color: 0x7e22ce,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.25,
      transparent: true,
      opacity: 0.96,
    });
    const snakeEyeGeo = new THREE.SphereGeometry(0.09, 8, 6);
    const snakeEyeMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.98,
    });
    const fangGeo = new THREE.ConeGeometry(0.11, 0.58, 8);
    fangGeo.rotateX(Math.PI);
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xa855f7,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      transparent: true,
      opacity: 0.96,
    });
    const venomGeo = new THREE.TorusGeometry(1.0, 0.1, 8, 22);
    venomGeo.rotateX(Math.PI / 2);
    const venomMat = new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });

    const snakeHead = new THREE.Group();
    const snout = new THREE.Mesh(snakeHeadGeo, snakeHeadMat);
    snout.scale.set(1.15, 0.65, 1.05);
    const eyeL = new THREE.Mesh(snakeEyeGeo, snakeEyeMat);
    eyeL.position.set(-0.24, 0.18, 0.08);
    const eyeR = new THREE.Mesh(snakeEyeGeo, snakeEyeMat);
    eyeR.position.set(0.24, 0.18, 0.08);
    const fangL = new THREE.Mesh(fangGeo, fangMat);
    fangL.position.set(-0.18, -0.34, 0.28);
    fangL.rotation.z = 0.12;
    const fangR = new THREE.Mesh(fangGeo, fangMat);
    fangR.position.set(0.18, -0.34, 0.28);
    fangR.rotation.z = -0.12;
    snakeHead.add(snout, eyeL, eyeR, fangL, fangR);
    snakeHead.position.set(0, 1.35, -0.65);
    snakeHead.rotation.x = 0.55;

    const venomRing = new THREE.Mesh(venomGeo, venomMat);
    venomRing.position.y = -0.85;
    grp.add(snakeHead, venomRing);

    state.flinchTimer = 2.4;
    state.flinchDuration = 2.4;
    this.spawnLandingBurst(pos, 0xe879f9);
    this.spawnLandingBurst(pos, 0xef4444);

    this.tempEffects.push({
      age: 0,
      duration: 2.8,
      onUpdate: (t) => {
        const strike = t < 0.24 ? t / 0.24 : Math.max(0.25, 1 - (t - 0.24) * 0.45);
        snakeHead.position.set(0, 1.4 - strike * 1.12, -0.65 + strike * 0.62);
        snakeHead.rotation.x = 0.35 + strike * 0.42;
        venomRing.scale.setScalar(0.6 + t * 1.25);
        const fade = t < 0.72 ? 1 : Math.max(0, (1 - t) / 0.28);
        snakeHeadMat.opacity = 0.96 * fade;
        snakeEyeMat.opacity = 0.98 * fade;
        fangMat.opacity = 0.96 * fade;
        venomMat.opacity = 0.92 * fade;
      },
      onDispose: () => {
        this.effectsGroup.remove(grp);
        snakeHeadGeo.dispose();
        snakeHeadMat.dispose();
        snakeEyeGeo.dispose();
        snakeEyeMat.dispose();
        fangGeo.dispose();
        fangMat.dispose();
        venomGeo.dispose();
        venomMat.dispose();
      },
    });

    await this.waitMs(2550);
    if (this.disposed) return;

    // 3) Smooth 3.1s slow-mo slide down the exact 3D snake S-curve + camera glide (~3850ms)
    state.currentTile = toTileNum;
    if (!otherState.isMoving && otherState.submergeMode === 'none') {
      otherToken.position.copy(this.getTileSurfacePos(otherState.currentTile, otherOwner));
    }
    const snakeCurve = this.createSnakeCurve(startTile, endTile);
    const tailSurface = this.getTileSurfacePos(toTileNum, owner);
    state.curve = snakeCurve;
    state.endPos.copy(tailSurface);
    state.progress = 0;
    state.duration = 3.1;
    state.isMoving = true;

    await this.waitMs(1500);
    if (this.disposed) return;
    this.focusOnTile(toTileNum, 8.4, 9.0);
    await this.waitMs(1650);
    if (this.disposed) return;

    this.spawnLandingBurst(tailSurface, 0xe879f9);
    await this.waitMs(700);
    this.clearCameraFocus();
  }

  public async playLionBiteEffect(
    owner: TurnOwner,
    tileNum: number,
    shielded: boolean,
    onBiteImpact?: () => void
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 7.6, 8.2);
    await this.waitMs(1000);
    if (this.disposed) return;

    // Composite 12+ Part 3D Sculpted Lion Head + Articulated Lower Jaw
    const rootGrp = new THREE.Group();
    rootGrp.position.set(pos.x, pos.y + 0.95, pos.z);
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
      emissiveIntensity: 0.28,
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

    const headGeo = new THREE.SphereGeometry(0.68, 14, 12);
    const snoutGeo = new THREE.BoxGeometry(0.56, 0.34, 0.62);
    const maneGeo = new THREE.ConeGeometry(0.32, 0.72, 6);
    const earGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const noseGeo = new THREE.ConeGeometry(0.14, 0.16, 4);
    const eyeGeo = new THREE.SphereGeometry(0.095, 8, 6);
    const fangGeo = new THREE.ConeGeometry(0.068, 0.32, 6);
    const lowerJawGeo = new THREE.BoxGeometry(0.48, 0.2, 0.56);
    const tongueGeo = new THREE.BoxGeometry(0.28, 0.07, 0.36);

    const lionHead = new THREE.Group();
    const cranium = new THREE.Mesh(headGeo, furMat);
    cranium.scale.set(1.05, 0.92, 1.12);
    lionHead.add(cranium);

    // Sculpted Radial Lion Mane Crown
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const tuft = new THREE.Mesh(maneGeo, maneMat);
      tuft.position.set(Math.cos(ang) * 0.64, Math.sin(ang) * 0.62, -0.22);
      tuft.rotation.z = ang - Math.PI / 2;
      tuft.rotation.x = -0.25;
      lionHead.add(tuft);
    }

    // Ears & Fierce Glowing Eyes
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

    // Upper Snout, Nose Pad & Upper Canine Fangs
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

    // Articulated Lower Jaw Pivot (Opens Wide & Snaps Shut onto Token)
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

    // Position Lion Head facing toward token from front-right
    lionHead.position.set(0.95, 0.9, 1.45);
    lionHead.lookAt(0, -0.35, 0);
    rootGrp.add(lionHead);

    let impactFired = false;
    this.spawnLandingBurst(pos, shielded ? 0x22d3ee : 0xfb923c);

    // 5.65s Lion Stalk + Snap/Bite + Clench/Recoil + Retreat (~6.65s + knockback = ~7.6s total)
    this.tempEffects.push({
      age: 0,
      duration: 5.65,
      onUpdate: (t) => {
        // Phase 0..0.24 (0..1.35s): Stalk forward, scale up, open jaw wide
        // Phase 0.24..0.30 (1.35..1.68s): Lunge & SNAP jaw shut!
        // Phase 0.30..0.72 (1.68..4.05s): Clenched bite hold (or shield bounce!)
        // Phase 0.72..1.0 (4.05..5.65s): Pull back & fade out
        if (t < 0.24) {
          const p = t / 0.24;
          const ease = 1 - Math.pow(1 - p, 2);
          lionHead.scale.setScalar(0.2 + ease * 1.05);
          lionHead.position.set(0.85 * (1 - ease * 0.55), 0.95 - ease * 0.35, 1.55 - ease * 0.72);
          lowerJawPivot.rotation.x = ease * 0.78;
        } else if (t < 0.3) {
          const p = (t - 0.24) / 0.06;
          lionHead.scale.setScalar(1.25);
          lionHead.position.set(0.38 * (1 - p * 0.75), 0.6 - p * 0.32, 0.83 - p * 0.68);
          lowerJawPivot.rotation.x = 0.78 * (1 - p) + 0.04;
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
              state.flinchTimer = 2.6;
              state.flinchDuration = 2.6;
            }
          }
          const holdP = (t - 0.3) / 0.42;
          if (shielded) {
            const recoil = Math.sin(Math.min(1, holdP * 2.2) * Math.PI * 0.5);
            lionHead.position.set(0.1 + recoil * 0.65, 0.3 + recoil * 0.4, 0.15 + recoil * 0.95);
            lionHead.rotation.z = Math.sin(holdP * Math.PI * 6) * 0.18 * (1 - holdP);
            lowerJawPivot.rotation.x = 0.22;
          } else {
            lionHead.position.set(
              0.08 + Math.sin(holdP * Math.PI * 8) * 0.08,
              0.26 + Math.cos(holdP * Math.PI * 6) * 0.06,
              0.14
            );
            lionHead.rotation.z = Math.sin(holdP * Math.PI * 7) * 0.14;
            lowerJawPivot.rotation.x = 0.04 + Math.abs(Math.sin(holdP * Math.PI * 3)) * 0.1;
          }
        } else {
          const outP = (t - 0.72) / 0.28;
          lionHead.position.set(0.1 + outP * 0.9, 0.3 + outP * 0.85, 0.15 + outP * 1.1);
          lionHead.scale.setScalar(1.25 * (1 - outP * 0.5));
          lowerJawPivot.rotation.x = 0.15 + outP * 0.25;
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
        furMat.dispose();
        snoutMat.dispose();
        maneMat.dispose();
        noseMat.dispose();
        eyeMat.dispose();
        fangMat.dispose();
        tongueMat.dispose();
      },
    });

    await this.waitMs(2650);
    if (this.disposed) return;
    if (shielded) this.spawnShieldBlockFx(pos);
    else this.spawnLandingBurst(pos, 0xef4444);
    await this.waitMs(3000);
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
    await this.waitMs(1000);
    if (this.disposed) return;

    if (shielded) {
      this.spawnShieldBlockFx(pos);
      this.spawnLandingBurst(pos, 0x22d3ee);
      state.bouncePhase = 1;
      await this.waitMs(2950);
      if (this.disposed) return;
      this.spawnShieldBlockFx(pos);
      await this.waitMs(3150);
      this.clearCameraFocus();
      return;
    }

    // True 7.6s Slow-Mo Mud Sink-and-Emerge (NO upward brown dirt scatter!)
    // Flat glossy dark mud sinkhole + horizontal expanding mud ripple rings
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
      duration: 5.0,
      onUpdate: (t) => {
        const openScale = t < 0.16 ? 0.35 + (t / 0.16) * 0.72 : t > 0.8 ? 1.07 * (1 - (t - 0.8) / 0.2) : 1.07;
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

    // Phase 1: Slow-mo sink downward until completely submerged & invisible (3400ms)
    state.endPos.copy(pos);
    state.submergeMode = 'mud_sink';
    state.submergeTimer = 3.4;
    state.submergeDuration = 3.4;
    await this.waitMs(3400);
    if (this.disposed) return;

    // Phase 2: Hold completely submerged/invisible while panning to emerge spot (1250ms)
    token.visible = false;
    state.currentTile = destTileNum;
    state.endPos.copy(emergePos);
    if (destTileNum !== tileNum) {
      this.focusOnTile(destTileNum, 7.6, 8.2);
    }
    await this.waitMs(1250);
    if (this.disposed) return;

    // Spawn emerge mud puddle & ripple at destination spot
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
      duration: 2.2,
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

    // Phase 3: Pop/emerge slowly back up at destination/next spot (1950ms)
    onEmerge?.();
    token.visible = true;
    state.submergeMode = 'mud_emerge';
    state.submergeTimer = 1.95;
    state.submergeDuration = 1.95;
    await this.waitMs(1950);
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
      await this.waitMs(950);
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

      // Token spirals & disappears into the portal
      state.endPos.copy(pos);
      state.submergeMode = 'portal_out';
      state.submergeTimer = 2.0;
      state.submergeDuration = 2.0;

      this.tempEffects.push({
        age: 0,
        duration: 2.1,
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

      await this.waitMs(2100);
      if (this.disposed) return;
      token.visible = false;
      state.submergeMode = 'none';
      return;
    }

    // Reappear at Destination Portal (~3.3s)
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
    state.submergeTimer = 2.2;
    state.submergeDuration = 2.2;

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
      duration: 2.3,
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

    await this.waitMs(2300);
    if (this.disposed) return;
    state.submergeMode = 'none';
    token.visible = true;
    token.position.copy(pos);
    token.scale.set(1, 1, 1);
    await this.waitMs(950);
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
    await this.waitMs(1050);
    if (this.disposed) return;

    if (shielded) {
      this.spawnShieldBlockFx(pos);
      this.spawnLandingBurst(pos, 0x22d3ee);
      state.bouncePhase = 1;
      await this.waitMs(2950);
      if (this.disposed) return;
      this.spawnShieldBlockFx(pos);
      await this.waitMs(3150);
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

    state.flinchTimer = 3.9;
    state.flinchDuration = 3.9;
    this.spawnLandingBurst(pos, 0xef4444);

    this.tempEffects.push({
      age: 0,
      duration: 4.1,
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

    await this.waitMs(2100);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xf87171);
    await this.waitMs(2150);
    this.clearCameraFocus();
  }

  public async playMysteryChestEffect(owner: TurnOwner, tileNum: number): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 7.9, 8.3);
    await this.waitMs(1050);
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
    this.spawnLandingBurst(pos, 0xfacc15);
    this.spawnLandingBurst(pos, 0xc084fc);

    this.tempEffects.push({
      age: 0,
      duration: 4.9,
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

    await this.waitMs(2550);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xfacc15);
    await this.waitMs(2500);
    if (this.disposed) return;
    await this.waitMs(1200);
    this.clearCameraFocus();
  }

  public async playWindStampedeEffect(
    owner: TurnOwner,
    tileNum: number,
    isForward: boolean
  ): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    this.focusOnTile(tileNum, 8.2, 8.6);
    await this.waitMs(1000);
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
      duration: 3.8,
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

    await this.waitMs(2000);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, isForward ? 0x22d3ee : 0xfbbf24);
    await this.waitMs(1950);
    this.clearCameraFocus();
  }

  public async playTripleSixCrashEffect(owner: TurnOwner, tileNum: number): Promise<void> {
    const pos = this.getTileSurfacePos(tileNum, owner);
    const state = owner === 'player' ? this.playerState : this.rivalState;
    this.focusOnTile(tileNum, 8.2, 8.6);
    this.triggerDiceCrashEffect(owner);
    state.flinchTimer = 5.4;
    state.flinchDuration = 5.4;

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
      duration: 6.2,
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

    await this.waitMs(3600);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xef4444);
    await this.waitMs(3600);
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
    await this.waitMs(750);
    if (this.disposed) return;

    // Dynamically overlay the mutated 3D tile slab & crisp label + hazard props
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
    await this.waitMs(1850);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playBossIntroZoom(): Promise<void> {
    const tile100 = this.tiles[this.tiles.length - 1];
    if (tile100) {
      this.spawnLandingBurst(new THREE.Vector3(tile100.x, 0.34, tile100.z), 0xef4444);
      this.spawnLandingBurst(new THREE.Vector3(tile100.x, 0.34, tile100.z), 0xfacc15);
    }
    this.focusOnTile(100, 9.6, 10.2);
    await this.waitMs(1350);
    if (!this.disposed) this.clearCameraFocus();
  }

  public async playVictoryZoom(owner: TurnOwner): Promise<void> {
    const pos = this.getTileSurfacePos(100, owner);
    this.focusOnTile(100, 8.6, 9.4);
    await this.waitMs(550);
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
      duration: 5.2,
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

    await this.waitMs(1750);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0xfacc15);
    await this.waitMs(1750);
    if (this.disposed) return;
    this.spawnLandingBurst(pos, 0x38bdf8);
    await this.waitMs(1750);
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

  private updateTokenAnimation(state: TokenAnimState, token: THREE.Group, delta: number) {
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
        _vec3A.y += Math.sin(t * Math.PI) * state.arcHeight;
        token.position.copy(_vec3A);

        const stretch = 1 + Math.sin(t * Math.PI) * 0.18;
        token.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      }

      if (t >= 1) {
        state.isMoving = false;
        state.curve = null;
        state.bouncePhase = 1;
        token.position.copy(state.endPos);
      }
    } else if (state.submergeTimer > 0 && state.submergeMode !== 'none') {
      state.submergeTimer = Math.max(0, state.submergeTimer - delta);
      const p = 1 - state.submergeTimer / Math.max(0.01, state.submergeDuration);

      if (state.submergeMode === 'mud_sink') {
        const ease = p * p;
        token.position.y = state.endPos.y - ease * 2.35;
        token.rotation.z = Math.sin(p * Math.PI * 3) * 0.14 * (1 - p);
        const s = Math.max(0.28, 1 - ease * 0.72);
        token.scale.set(s, s, s);
        token.visible = p < 0.74;
      } else if (state.submergeMode === 'mud_emerge') {
        token.visible = true;
        const ease = 1 - Math.pow(1 - p, 2.4);
        token.position.y = state.endPos.y - (1 - ease) * 2.05;
        token.rotation.z = Math.sin((1 - p) * Math.PI * 2) * 0.08;
        const s = 0.35 + ease * 0.65;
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
      token.scale.set(1, 1, 1);
      token.rotation.z = 0;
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
        1.1 + bounce,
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
        activeDice.position.y = 1.1;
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
    if (this.userInteracting) {
      // Keep drag-to-pan within the 1-100 arena bounds
      this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -15, 15);
      this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -15, 15);
      this.controls.update();
      return;
    }

    if (this.focusCam.active) {
      _vec3A.copy(this.focusCam.target);
      _vec3B.copy(this.focusCam.camPos);
      const lambda = 7.4;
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

    // Balanced medium-sized centered 1-100 Board View showing board + surrounding cartoon scenery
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
      const lambda = 4.8;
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

    for (let i = 0; i < this.floatingProps.length; i++) {
      const fp = this.floatingProps[i];
      fp.mesh.position.y = fp.baseY + Math.sin(elapsed * fp.speed + fp.phase) * 0.8;
      fp.mesh.rotation.y += delta * fp.spinY;
      fp.mesh.rotation.z += delta * fp.spinZ;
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

      this.updateTokenAnimation(this.playerState, this.playerToken, animDelta);
      this.updateTokenAnimation(this.rivalState, this.rivalToken, animDelta);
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

    this.flushWaitTimers();
    this.clearBoardGroup();
    this.clearSceneryGroup();
    this.clearTempEffects();
    this.clearGroupChildren(this.playerVisual);
    this.clearGroupChildren(this.rivalVisual);
    this.contactShadowTex.dispose();
    if (this.skyMat.map) this.skyMat.map.dispose();
    if (this.arenaFloorMat.map) this.arenaFloorMat.map.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
