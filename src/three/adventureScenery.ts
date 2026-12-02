import * as THREE from 'three';
import { LevelTheme } from '../types/game';
import {
  AdventureBiomeId,
  createFlowingWaterTexture,
  resolveAdventureBiome,
} from './proceduralTextures';

export interface SceneryFloatingProp {
  mesh: THREE.Object3D;
  baseY: number;
  speed: number;
  phase: number;
  spinY: number;
  spinZ: number;
  orbitCenter?: THREE.Vector3;
  orbitRadius?: number;
  orbitSpeed?: number;
}

export interface FlowingTextureHandle {
  texture: THREE.Texture;
  speedU: number;
  speedV: number;
}

export interface SceneryBuildContext {
  sceneryGroup: THREE.Group;
  theme: LevelTheme;
  levelNum: number;
  maxAniso: number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  floatingProps: SceneryFloatingProp[];
  flowingTextures: FlowingTextureHandle[];
}

function seededRandom(seed: number): () => number {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const GROUND_Y = -0.68;

export function buildAdventureScenery(ctx: SceneryBuildContext): AdventureBiomeId {
  const {
    sceneryGroup,
    theme,
    levelNum,
    maxAniso,
    trackGeo,
    trackMat,
    trackTex,
    floatingProps,
    flowingTextures,
  } = ctx;

  const biome = resolveAdventureBiome(theme.sceneryStyle, levelNum);
  const rand = seededRandom(levelNum * 137 + 19);
  const isBoss = levelNum % 20 === 0;
  const layoutAngleOffset = biome === 'sky_sanctuary' ? 0.35 : ((levelNum * 0.618) % 1) * Math.PI * 2;

  // Shared organic multi-part builders
  const addBanyanTree = (
    x: number,
    z: number,
    scale: number,
    leafPrimaryMat: THREE.Material,
    leafHighlightMat: THREE.Material,
    barkMat: THREE.Material,
    vineMat: THREE.Material,
    rockMat?: THREE.Material,
    withOrchids = true
  ) => {
    const tree = new THREE.Group();
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.62, 4.4, 8));
    const branchGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.24, 2.35, 6));
    const rootGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.34, 1.9, 6));
    const canopyGeo = trackGeo(new THREE.IcosahedronGeometry(1.55, 1));
    const vineGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.02, 2.6, 5));

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 2.2;
    trunk.castShadow = true;
    tree.add(trunk);

    // Flared banyan buttress roots
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + 0.35;
      const root = new THREE.Mesh(rootGeo, barkMat);
      root.position.set(Math.cos(a) * 0.44, 0.72, Math.sin(a) * 0.44);
      root.rotation.z = -Math.cos(a) * 0.48;
      root.rotation.x = Math.sin(a) * 0.48;
      tree.add(root);
    }

    // 3 angled upper branches supporting the foliage clusters
    const branchSpecs = [
      { ang: 0.4, tilt: 0.62, y: 3.7, lenScale: 1.0 },
      { ang: 2.5, tilt: 0.56, y: 3.85, lenScale: 0.92 },
      { ang: 4.6, tilt: 0.65, y: 3.55, lenScale: 0.95 },
    ];
    branchSpecs.forEach((b, idx) => {
      const br = new THREE.Mesh(branchGeo, barkMat);
      br.scale.set(1, b.lenScale, 1);
      br.position.set(Math.cos(b.ang) * 0.75, b.y, Math.sin(b.ang) * 0.75);
      br.rotation.z = -Math.cos(b.ang) * b.tilt;
      br.rotation.x = Math.sin(b.ang) * b.tilt;
      br.castShadow = true;
      tree.add(br);

      const puff = new THREE.Mesh(
        canopyGeo,
        idx % 2 === 0 ? leafHighlightMat : leafPrimaryMat
      );
      puff.scale.set(1.05, 0.74, 1.0);
      puff.position.set(Math.cos(b.ang) * 1.45, b.y + 0.9, Math.sin(b.ang) * 1.45);
      puff.castShadow = true;
      tree.add(puff);
    });

    // Multi-layered lush top canopy clusters
    const cCrown = new THREE.Mesh(canopyGeo, leafPrimaryMat);
    cCrown.scale.set(1.38, 0.82, 1.32);
    cCrown.position.set(0, 5.15, 0);
    cCrown.castShadow = true;

    const cTopAccent = new THREE.Mesh(canopyGeo, leafHighlightMat);
    cTopAccent.scale.set(0.92, 0.66, 0.92);
    cTopAccent.position.set(0.45, 5.65, -0.35);

    tree.add(cCrown, cTopAccent);

    // Hanging jungle vines
    for (let v = 0; v < 3; v++) {
      const va = v * 2.1 + 0.5;
      const vine = new THREE.Mesh(vineGeo, vineMat);
      vine.position.set(Math.cos(va) * 1.45, 3.15, Math.sin(va) * 1.45);
      tree.add(vine);
    }

    // Ground fern tufts & mossy boulder cluster at base
    if (withOrchids) {
      const fernGeo = trackGeo(new THREE.ConeGeometry(0.42, 0.95, 5));
      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2 + 0.2;
        const fern = new THREE.Mesh(fernGeo, leafHighlightMat);
        fern.position.set(Math.cos(fa) * 0.95, 0.32, Math.sin(fa) * 0.95);
        fern.rotation.z = -Math.cos(fa) * 0.62;
        fern.rotation.x = Math.sin(fa) * 0.62;
        tree.add(fern);
      }
    }
    if (rockMat) {
      const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.55, 0));
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.scale.set(1.3, 0.68, 1.0);
      rock.position.set(-0.95, 0.24, 0.72);
      rock.rotation.set(0.2, 0.8, 0.1);
      tree.add(rock);
    }

    tree.scale.setScalar(scale);
    tree.rotation.y = rand() * Math.PI * 2;
    tree.position.set(x, GROUND_Y, z);
    sceneryGroup.add(tree);
  };

  const addPalmTree = (
    x: number,
    z: number,
    scale: number,
    barkMat: THREE.Material,
    frondMat: THREE.Material,
    coconutMat: THREE.Material
  ) => {
    const palm = new THREE.Group();
    let curY = 0.58;
    let curX = 0;
    for (let s = 0; s < 5; s++) {
      const segGeo = trackGeo(
        new THREE.CylinderGeometry(0.28 - s * 0.025, 0.34 - s * 0.025, 1.25, 7)
      );
      const seg = new THREE.Mesh(segGeo, barkMat);
      seg.position.set(curX, curY, 0);
      seg.rotation.z = -0.075 * (s + 1);
      seg.castShadow = true;
      palm.add(seg);
      curX += 0.11 * (s + 1);
      curY += 1.05;
    }

    const coconutGeo = trackGeo(new THREE.SphereGeometry(0.21, 8, 6));
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const nut = new THREE.Mesh(coconutGeo, coconutMat);
      nut.position.set(curX + Math.cos(a) * 0.28, curY - 0.14, Math.sin(a) * 0.28);
      palm.add(nut);
    }

    const frondGeo = trackGeo(new THREE.ConeGeometry(0.42, 2.85, 5));
    frondGeo.scale(1, 1, 0.18);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(frondGeo, frondMat);
      frond.position.set(
        curX + Math.cos(ang) * 1.18,
        curY + 0.12 + (f % 2) * 0.12,
        Math.sin(ang) * 1.18
      );
      frond.rotation.order = 'YXZ';
      frond.rotation.y = -ang + Math.PI / 2;
      frond.rotation.x = 1.12 + (f % 2) * 0.14;
      palm.add(frond);
    }

    // Small ground frond tuft at palm base
    const tuftGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.85, 5));
    for (let t = 0; t < 3; t++) {
      const ta = (t / 3) * Math.PI * 2;
      const tuft = new THREE.Mesh(tuftGeo, frondMat);
      tuft.position.set(Math.cos(ta) * 0.55, 0.3, Math.sin(ta) * 0.55);
      tuft.rotation.z = -Math.cos(ta) * 0.55;
      tuft.rotation.x = Math.sin(ta) * 0.55;
      palm.add(tuft);
    }

    palm.scale.setScalar(scale);
    palm.rotation.y = rand() * Math.PI * 2;
    palm.position.set(x, GROUND_Y, z);
    sceneryGroup.add(palm);
  };

  const addGroundFoliageAndRocks = (
    rockMat: THREE.Material,
    foliageMatA: THREE.Material,
    foliageMatB: THREE.Material,
    count = 16
  ) => {
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.75, 0));
    const shrubGeo = trackGeo(new THREE.IcosahedronGeometry(0.68, 1));
    const grassGeo = trackGeo(new THREE.ConeGeometry(0.26, 0.85, 5));

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + layoutAngleOffset * 0.45;
      const dist = 16.4 + (i % 3) * 1.25;
      const gx = Math.cos(ang) * dist;
      const gz = Math.sin(ang) * dist;
      if (dist > 17.3 && dist < 22.3) continue; // Keep moat lane clear

      const cluster = new THREE.Group();
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.scale.set(1.25, 0.65, 1.0);
      rock.position.y = 0.25;
      rock.rotation.set(0.15, ang, 0.2);
      cluster.add(rock);

      const shrub = new THREE.Mesh(shrubGeo, i % 2 === 0 ? foliageMatA : foliageMatB);
      shrub.scale.set(1.15, 0.72, 1.1);
      shrub.position.set(0.65, 0.36, 0.25);
      cluster.add(shrub);

      for (let g = 0; g < 3; g++) {
        const blade = new THREE.Mesh(grassGeo, foliageMatB);
        blade.position.set(-0.45 + g * 0.35, 0.35, 0.52);
        blade.rotation.z = (g - 1) * 0.26;
        cluster.add(blade);
      }

      cluster.scale.setScalar(0.8 + (i % 3) * 0.22);
      cluster.position.set(gx, GROUND_Y, gz);
      sceneryGroup.add(cluster);
    }
  };

  const addTempleRuin = (
    x: number,
    z: number,
    lookAtZero: boolean,
    stoneMat: THREE.Material,
    mossMat: THREE.Material,
    goldMat: THREE.Material,
    flameMat: THREE.Material,
    scale = 1
  ) => {
    const ruin = new THREE.Group();
    const plinthGeo = trackGeo(new THREE.BoxGeometry(5.2, 0.9, 2.4));
    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 4.4, 8));
    const lintelGeo = trackGeo(new THREE.BoxGeometry(5.6, 0.9, 1.5));
    const crownGeo = trackGeo(new THREE.OctahedronGeometry(0.55, 0));
    const brazierGeo = trackGeo(new THREE.CylinderGeometry(0.4, 0.24, 0.55, 8));
    const flameGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.75, 6));

    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.y = 0.45;
    plinth.receiveShadow = true;

    const pL = new THREE.Mesh(pillarGeo, stoneMat);
    pL.position.set(-1.75, 3.0, 0);
    pL.castShadow = true;

    const pR = new THREE.Mesh(pillarGeo, stoneMat);
    pR.position.set(1.75, 3.0, 0);
    pR.castShadow = true;

    const lintel = new THREE.Mesh(lintelGeo, stoneMat);
    lintel.position.set(0, 5.45, 0);
    lintel.castShadow = true;

    const mossCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.24, 1.6)), mossMat);
    mossCap.position.set(-0.3, 5.98, 0);

    const emblem = new THREE.Mesh(crownGeo, goldMat);
    emblem.position.set(0, 6.45, 0.2);

    // Torch braziers flanking temple entrance
    [-2.8, 2.8].forEach((bx, idx) => {
      const brazier = new THREE.Mesh(brazierGeo, goldMat);
      brazier.position.set(bx, 1.1, 0.9);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(bx, 1.65, 0.9);
      ruin.add(brazier, flame);
      floatingProps.push({
        mesh: flame,
        baseY: 1.65,
        speed: 5.5 + idx,
        phase: idx * 1.3,
        spinY: 1.6,
        spinZ: 0.12,
      });
    });

    ruin.add(plinth, pL, pR, lintel, mossCap, emblem);
    ruin.scale.setScalar(scale);
    ruin.position.set(x, GROUND_Y, z);
    if (lookAtZero) {
      ruin.lookAt(0, GROUND_Y, 0);
    }
    sceneryGroup.add(ruin);
  };

  const addWaterfallCliff = (
    x: number,
    z: number,
    rockMat: THREE.Material,
    mossMat: THREE.Material,
    scale = 1
  ) => {
    const cliff = new THREE.Group();
    const cliffBodyGeo = trackGeo(new THREE.DodecahedronGeometry(4.4, 1));
    const ledgeGeo = trackGeo(new THREE.BoxGeometry(5.2, 1.4, 3.4));

    const rockLeft = new THREE.Mesh(cliffBodyGeo, rockMat);
    rockLeft.scale.set(1.2, 1.85, 0.95);
    rockLeft.position.set(-2.9, 3.4, 0);
    rockLeft.castShadow = true;

    const rockRight = new THREE.Mesh(cliffBodyGeo, rockMat);
    rockRight.scale.set(1.15, 1.75, 0.95);
    rockRight.position.set(2.9, 3.2, 0.2);
    rockRight.castShadow = true;

    const rockBack = new THREE.Mesh(cliffBodyGeo, rockMat);
    rockBack.scale.set(1.6, 2.05, 1.0);
    rockBack.position.set(0, 4.0, -1.6);

    const mossTop = new THREE.Mesh(ledgeGeo, mossMat);
    mossTop.position.set(0, 6.7, -0.4);

    // Animated cascading waterfall plane
    const fallTex = trackTex(createFlowingWaterTexture('waterfall', maxAniso));
    fallTex.repeat.set(1.4, 2.2);
    flowingTextures.push({ texture: fallTex, speedU: 0, speedV: -1.35 });

    const fallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: fallTex,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
      })
    );
    const fallGeo = trackGeo(new THREE.PlaneGeometry(3.2, 7.2));
    const waterfall = new THREE.Mesh(fallGeo, fallMat);
    waterfall.position.set(0, 3.6, 1.15);
    waterfall.rotation.x = -0.14;

    // Foam splash ring at base
    const foamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.5,
        roughness: 0.2,
        transparent: true,
        opacity: 0.82,
      })
    );
    const foamRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.38, 8, 20)), foamMat);
    foamRing.rotation.x = Math.PI / 2;
    foamRing.position.set(0, 0.25, 2.2);

    cliff.add(rockLeft, rockRight, rockBack, mossTop, waterfall, foamRing);
    cliff.scale.setScalar(scale);
    cliff.position.set(x, GROUND_Y, z);
    cliff.lookAt(0, GROUND_Y, 0);
    sceneryGroup.add(cliff);
  };

  const addFlyingBird = (
    orbitRadius: number,
    heightY: number,
    phase: number,
    bodyHex: number,
    wingHex: number,
    speed = 0.22
  ) => {
    const bird = new THREE.Group();
    const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.45 }));
    const wingMat = trackMat(new THREE.MeshStandardMaterial({ color: wingHex, roughness: 0.4 }));
    const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }));

    const body = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.9, 6)), bodyMat);
    body.rotation.x = Math.PI / 2;
    const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.26, 5)), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.z = 0.52;

    const wingGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.06, 0.35));
    const wL = new THREE.Mesh(wingGeo, wingMat);
    wL.position.set(-0.5, 0.06, 0);
    wL.rotation.z = 0.22;
    const wR = new THREE.Mesh(wingGeo, wingMat);
    wR.position.set(0.5, 0.06, 0);
    wR.rotation.z = -0.22;

    bird.add(body, beak, wL, wR);
    bird.position.set(Math.cos(phase) * orbitRadius, heightY, Math.sin(phase) * orbitRadius);
    sceneryGroup.add(bird);

    floatingProps.push({
      mesh: bird,
      baseY: heightY,
      speed: 2.2,
      phase,
      spinY: 0,
      spinZ: 0.18,
      orbitCenter: new THREE.Vector3(0, heightY, 0),
      orbitRadius,
      orbitSpeed: speed,
    });
  };

  // Outer sculpted horizon cliff / hill ring so world is naturally framed
  const buildPerimeterHills = (hillColor: number, hillAccent: number, heightScale = 1) => {
    const hillMatA = trackMat(new THREE.MeshStandardMaterial({ color: hillColor, roughness: 0.88 }));
    const hillMatB = trackMat(new THREE.MeshStandardMaterial({ color: hillAccent, roughness: 0.82 }));
    const hillGeo = trackGeo(new THREE.DodecahedronGeometry(4.8, 1));
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + layoutAngleOffset * 0.25;
      const dist = 36 + (i % 3) * 5.5;
      const mound = new THREE.Mesh(hillGeo, i % 2 === 0 ? hillMatA : hillMatB);
      const sx = 1.6 + (i % 3) * 0.45;
      const sy = (0.7 + (i % 4) * 0.28) * heightScale;
      mound.scale.set(sx, sy, 1.4);
      mound.position.set(Math.cos(ang) * dist, GROUND_Y + sy * 1.1, Math.sin(ang) * dist);
      mound.rotation.y = ang;
      sceneryGroup.add(mound);
    }
  };

  // Animated flowing moat / river / lava stream ring around the arena
  const addFlowingMoat = (
    kind: 'water' | 'lava',
    innerR: number,
    outerR: number,
    emissiveHex: number,
    emissiveIntensity: number
  ) => {
    const tex = trackTex(createFlowingWaterTexture(kind, maxAniso));
    tex.repeat.set(8, 2);
    flowingTextures.push({
      texture: tex,
      speedU: kind === 'lava' ? 0.08 : 0.16,
      speedV: kind === 'lava' ? 0.04 : 0.07,
    });
    const ringGeo = trackGeo(new THREE.RingGeometry(innerR, outerR, 48));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: emissiveHex,
        emissiveIntensity,
        roughness: kind === 'lava' ? 0.35 : 0.18,
        metalness: kind === 'lava' ? 0.1 : 0.35,
      })
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = GROUND_Y + 0.04;
    ringMesh.receiveShadow = true;
    sceneryGroup.add(ringMesh);
  };

  // =========================================================================
  // BIOME-SPECIFIC REALISTIC ADVENTURE ENVIRONMENTS
  // =========================================================================

  if (biome === 'jungle_falls') {
    const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 }));
    const leafDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.78 }));
    const leafBright = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.68 }));
    const vineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.72 }));
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.88 }));
    const mossMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.76 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.78,
      })
    );
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf97316,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );

    buildPerimeterHills(0x1b4332, 0x2d6a4f, 1.05);
    addFlowingMoat('water', 17.5, 22.8, 0x0369a1, 0.22);

    // Waterfall cliff at top-back of arena (angle varies slightly per level)
    const wfAng = -Math.PI / 2 + (((levelNum % 5) - 2) * 0.28);
    addWaterfallCliff(Math.cos(wfAng) * 26, Math.sin(wfAng) * 26, rockMat, mossMat, 1.15);

    // Ancient Jungle Book stone ruins
    const ruinAng = wfAng + Math.PI * 0.42;
    addTempleRuin(
      Math.cos(ruinAng) * 25.5,
      Math.sin(ruinAng) * 25.5,
      true,
      rockMat,
      mossMat,
      goldMat,
      flameMat,
      0.95
    );
    const ruinAng2 = wfAng - Math.PI * 0.45;
    addTempleRuin(
      Math.cos(ruinAng2) * 26,
      Math.sin(ruinAng2) * 26,
      true,
      rockMat,
      mossMat,
      goldMat,
      flameMat,
      0.85
    );

    // Lush Jungle Banyan Canopy Ring + Ground Foliage/Rocks
    addGroundFoliageAndRocks(rockMat, leafDark, leafBright, 18);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + layoutAngleOffset * 0.3;
      if (Math.abs(Math.atan2(Math.sin(ang - wfAng), Math.cos(ang - wfAng))) < 0.3) continue;
      const dist = 24.5 + (i % 3) * 3.8;
      addBanyanTree(
        Math.cos(ang) * dist,
        Math.sin(ang) * dist,
        0.86 + (i % 4) * 0.17,
        i % 2 === 0 ? leafDark : leafBright,
        leafBright,
        barkMat,
        vineMat,
        rockMat,
        true
      );
    }

    // Gliding tropical macaws
    addFlyingBird(18.5, 9.2, 0.4, 0xef4444, 0x38bdf8, 0.24);
    addFlyingBird(21.5, 10.6, 2.8, 0xfacc15, 0x22c55e, -0.2);
  } else if (biome === 'golden_savanna') {
    const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }));
    const acaciaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.75 }));
    const dryLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 }));
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.7 }));
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf97316, emissiveIntensity: 1.3 })
    );

    buildPerimeterHills(0x92400e, 0xb45309, 1.1);
    addFlowingMoat('water', 18.2, 22.0, 0x0284c7, 0.25);
    addGroundFoliageAndRocks(rockMat, acaciaMat, dryLeafMat, 16);

    // Pride-Rock style stepped stone outcrop
    const prideAng = -Math.PI / 2 + (((levelNum % 4) - 1.5) * 0.3);
    addTempleRuin(
      Math.cos(prideAng) * 26.5,
      Math.sin(prideAng) * 26.5,
      true,
      rockMat,
      dryLeafMat,
      goldMat,
      flameMat,
      1.05
    );

    // Organic Multi-Branched Savanna Acacia Trees (tapered trunks, forked limbs, layered canopies)
    const lowerTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.52, 2.9, 8));
    const branchGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.22, 2.4, 6));
    const canopyPuffGeo = trackGeo(new THREE.IcosahedronGeometry(1.75, 1));
    const grassGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.85, 5));
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + layoutAngleOffset * 0.2;
      const dist = 23.5 + (i % 3) * 3.6;
      const acacia = new THREE.Group();
      const s = 0.84 + (i % 3) * 0.2;

      const t = new THREE.Mesh(lowerTrunkGeo, barkMat);
      t.position.y = 1.45;
      t.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
      t.castShadow = true;
      acacia.add(t);

      // Forked Acacia limbs + multi-cluster flat umbrella canopy
      const forks = [
        { ang: 0.3, tilt: 0.68, scale: 1.15 },
        { ang: 2.35, tilt: 0.6, scale: 0.95 },
        { ang: 4.45, tilt: 0.64, scale: 0.9 },
      ];
      forks.forEach((f, idx) => {
        const limb = new THREE.Mesh(branchGeo, barkMat);
        limb.position.set(Math.cos(f.ang) * 0.72, 3.35, Math.sin(f.ang) * 0.72);
        limb.rotation.z = -Math.cos(f.ang) * f.tilt;
        limb.rotation.x = Math.sin(f.ang) * f.tilt;
        limb.castShadow = true;
        acacia.add(limb);

        const puff = new THREE.Mesh(
          canopyPuffGeo,
          idx === 0 || i % 2 === 0 ? acaciaMat : dryLeafMat
        );
        puff.scale.set(1.55 * f.scale, 0.42, 1.35 * f.scale);
        puff.position.set(Math.cos(f.ang) * 1.45, 4.45 + idx * 0.16, Math.sin(f.ang) * 1.45);
        puff.castShadow = true;
        acacia.add(puff);
      });

      const crownCenter = new THREE.Mesh(canopyPuffGeo, acaciaMat);
      crownCenter.scale.set(1.65, 0.48, 1.55);
      crownCenter.position.set(0, 4.95, 0);
      crownCenter.castShadow = true;
      acacia.add(crownCenter);

      for (let g = 0; g < 3; g++) {
        const ga = g * 2.1;
        const tuft = new THREE.Mesh(grassGeo, dryLeafMat);
        tuft.position.set(Math.cos(ga) * 0.7, 0.32, Math.sin(ga) * 0.7);
        tuft.rotation.z = -Math.cos(ga) * 0.45;
        acacia.add(tuft);
      }

      acacia.scale.setScalar(s);
      acacia.rotation.y = rand() * Math.PI * 2;
      acacia.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
      sceneryGroup.add(acacia);
    }

    addFlyingBird(20, 10.5, 1.2, 0x78350f, 0xf59e0b, 0.2);
  } else if (biome === 'twilight_temple') {
    const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.88 }));
    const leafDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.72 }));
    const glowLeaf = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.55,
        roughness: 0.45,
      })
    );
    const vineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.6 }));
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 }));
    const runeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xc026d3,
        emissiveIntensity: 1.1,
        roughness: 0.25,
      })
    );
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.5,
      })
    );

    buildPerimeterHills(0x1e1b4b, 0x064e3b, 1.0);
    addFlowingMoat('water', 17.5, 22.5, 0x14b8a6, 0.4);

    // 3 Glowing Jumanji Mystic Temple Gateways
    for (let t = 0; t < 3; t++) {
      const ang = -Math.PI / 2 + (t - 1) * 1.45 + layoutAngleOffset * 0.2;
      addTempleRuin(
        Math.cos(ang) * 25.5,
        Math.sin(ang) * 25.5,
        true,
        stoneMat,
        leafDark,
        runeMat,
        flameMat,
        0.92
      );
    }

    // Bioluminescent mushrooms & mystic trees
    const mushStemGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 7));
    const mushCapGeo = trackGeo(new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.25;
      const dist = 24 + (i % 3) * 3.5;
      if (i % 2 === 0) {
        addBanyanTree(
          Math.cos(ang) * dist,
          Math.sin(ang) * dist,
          0.9 + (i % 3) * 0.15,
          leafDark,
          glowLeaf,
          barkMat,
          vineMat,
          stoneMat,
          false
        );
      } else {
        const mush = new THREE.Group();
        const stem = new THREE.Mesh(mushStemGeo, stoneMat);
        stem.position.y = 0.7;
        const cap = new THREE.Mesh(mushCapGeo, i % 4 === 1 ? runeMat : glowLeaf);
        cap.position.y = 1.35;
        mush.add(stem, cap);
        mush.scale.setScalar(1.15 + (i % 3) * 0.25);
        mush.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
        sceneryGroup.add(mush);
      }
    }

    addFlyingBird(19, 8.8, 0.7, 0x38bdf8, 0xe879f9, 0.25);
  } else if (biome === 'aztec_canyon') {
    const mesaMatA = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 }));
    const mesaMatB = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }));
    const mesaCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.8 }));
    const cactusMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 }));
    const palmBarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    const frondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.35, metalness: 0.75, roughness: 0.25 })
    );
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf97316, emissiveIntensity: 1.4 })
    );

    buildPerimeterHills(0x7c2d12, 0x9a3412, 1.25);
    addFlowingMoat('water', 17.8, 21.8, 0x0284c7, 0.24);

    // Towering Layered Canyon Mesas + Rock Arches
    const tier1Geo = trackGeo(new THREE.CylinderGeometry(2.6, 3.6, 3.4, 7));
    const tier2Geo = trackGeo(new THREE.CylinderGeometry(1.7, 2.5, 2.8, 7));
    const tier3Geo = trackGeo(new THREE.CylinderGeometry(1.1, 1.6, 1.4, 7));
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + layoutAngleOffset * 0.2;
      const dist = 27 + (i % 2) * 4;
      const mesa = new THREE.Group();
      const b1 = new THREE.Mesh(tier1Geo, mesaMatA);
      b1.position.y = 1.7;
      b1.castShadow = true;
      const b2 = new THREE.Mesh(tier2Geo, mesaMatB);
      b2.position.y = 4.6;
      const b3 = new THREE.Mesh(tier3Geo, mesaCapMat);
      b3.position.y = 6.5;
      mesa.add(b1, b2, b3);
      mesa.scale.setScalar(0.95 + (i % 3) * 0.2);
      mesa.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
      sceneryGroup.add(mesa);
    }

    // Aztec Sun Temple & Desert Oasis Palms + Cacti
    addTempleRuin(0, -25, true, mesaMatB, mesaCapMat, goldMat, flameMat, 1.0);
    const cactusTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 3.4, 8));
    const cactusArmGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 8));
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.32;
      const dist = 23 + (i % 3) * 2.5;
      if (i % 2 === 0) {
        addPalmTree(
          Math.cos(ang) * dist,
          Math.sin(ang) * dist,
          0.95,
          palmBarkMat,
          frondMat,
          mesaMatA
        );
      } else {
        const cactus = new THREE.Group();
        const body = new THREE.Mesh(cactusTrunkGeo, cactusMat);
        body.position.y = 1.7;
        const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
        armL.position.set(-0.62, 2.0, 0);
        armL.rotation.z = 0.55;
        const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
        armR.position.set(0.62, 2.35, 0);
        armR.rotation.z = -0.55;
        cactus.add(body, armL, armR);
        cactus.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
        sceneryGroup.add(cactus);
      }
    }

    addFlyingBird(21, 11.2, 0.9, 0x451a03, 0xb45309, 0.22);
  } else if (biome === 'pirate_lagoon') {
    const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 }));
    const palmBarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    const frondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 }));
    const coconutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 }));
    const hullMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }));
    const sailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.25 })
    );
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
    const mossMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 }));

    // Vast sparkling ocean expanse around the board
    addFlowingMoat('water', 16.0, 62.0, 0x0284c7, 0.28);
    addWaterfallCliff(-22, -23, rockMat, mossMat, 1.05);

    // Tropical coral islands with coconut palms
    const islandGeo = trackGeo(new THREE.CylinderGeometry(3.2, 4.2, 0.9, 12));
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + layoutAngleOffset * 0.25;
      if (Math.cos(ang) < -0.5 && Math.sin(ang) < -0.5) continue;
      const dist = 25 + (i % 2) * 4.5;
      const ix = Math.cos(ang) * dist;
      const iz = Math.sin(ang) * dist;
      const island = new THREE.Mesh(islandGeo, sandMat);
      island.position.set(ix, GROUND_Y + 0.35, iz);
      island.receiveShadow = true;
      sceneryGroup.add(island);
      addPalmTree(ix + 0.6, iz - 0.4, 0.95 + (i % 2) * 0.2, palmBarkMat, frondMat, coconutMat);
    }

    // 3D Pirate / Explorer Galleons sailing smoothly on the lagoon
    const hullGeo = trackGeo(new THREE.CylinderGeometry(1.15, 0.62, 4.6, 8));
    hullGeo.rotateX(Math.PI / 2);
    const cabinGeo = trackGeo(new THREE.BoxGeometry(1.4, 1.1, 1.5));
    const mastGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 4.2, 6));
    const sailGeo = trackGeo(new THREE.BoxGeometry(2.3, 1.8, 0.14));
    const flagGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.9, 4));
    flagGeo.rotateZ(Math.PI / 2);

    for (let s = 0; s < 3; s++) {
      const ang = (s / 3) * Math.PI * 2 + 0.65;
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.45;
      const cabin = new THREE.Mesh(cabinGeo, hullMat);
      cabin.position.set(0, 1.1, -1.2);
      const mast1 = new THREE.Mesh(mastGeo, palmBarkMat);
      mast1.position.set(0, 2.4, 0.4);
      const sail1 = new THREE.Mesh(sailGeo, sailMat);
      sail1.position.set(0, 2.9, 0.45);
      const flag = new THREE.Mesh(flagGeo, goldMat);
      flag.position.set(0.4, 4.5, 0.4);
      ship.add(hull, cabin, mast1, sail1, flag);

      const baseY = GROUND_Y + 0.15;
      ship.position.set(Math.cos(ang) * 32, baseY, Math.sin(ang) * 32);
      ship.lookAt(0, baseY, 0);
      ship.rotateY(Math.PI / 2);
      sceneryGroup.add(ship);

      floatingProps.push({
        mesh: ship,
        baseY,
        speed: 1.3 + s * 0.2,
        phase: s * 1.9,
        spinY: 0,
        spinZ: 0.06,
      });
    }

    addFlyingBird(20, 10.2, 0.3, 0xf8fafc, 0xcbd5e1, 0.26);
    addFlyingBird(23, 11.4, 2.5, 0xf8fafc, 0x94a3b8, -0.22);
  } else if (biome === 'glacier_aurora') {
    const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.65 }));
    const iceMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.32,
        roughness: 0.14,
        metalness: 0.15,
        clearcoat: 0.9,
      })
    );
    const pineBark = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
    const pineLeaf = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 }));

    buildPerimeterHills(0xe0f2fe, 0x7dd3fc, 1.3);
    addFlowingMoat('water', 17.6, 22.8, 0x38bdf8, 0.38);
    addGroundFoliageAndRocks(snowMat, pineLeaf, iceMat, 14);

    // Faceted Crystal Spires & Multi-Tiered Snowy Alpine Pines
    const spireGeo = trackGeo(new THREE.OctahedronGeometry(1.75, 0));
    const pineTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.42, 2.5, 7));
    const pineTierGeo = trackGeo(new THREE.ConeGeometry(1.55, 2.2, 7));
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + layoutAngleOffset * 0.25;
      const dist = 24 + (i % 3) * 3.5;
      if (i % 3 === 0) {
        const crystalCluster = new THREE.Group();
        const c1 = new THREE.Mesh(spireGeo, iceMat);
        c1.scale.set(0.9, 2.8, 0.9);
        c1.position.y = 2.4;
        const c2 = new THREE.Mesh(spireGeo, iceMat);
        c2.scale.set(0.65, 1.8, 0.65);
        c2.position.set(1.1, 1.4, 0.4);
        c2.rotation.z = -0.25;
        crystalCluster.add(c1, c2);
        crystalCluster.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
        sceneryGroup.add(crystalCluster);
      } else {
        const pine = new THREE.Group();
        const t = new THREE.Mesh(pineTrunkGeo, pineBark);
        t.position.y = 1.25;
        t.castShadow = true;
        pine.add(t);
        for (let tier = 0; tier < 4; tier++) {
          const bough = new THREE.Mesh(
            pineTierGeo,
            tier === 3 || tier % 2 === 1 ? snowMat : pineLeaf
          );
          const ts = 1.1 - tier * 0.22;
          bough.scale.set(ts, 0.95 - tier * 0.08, ts);
          bough.position.y = 2.1 + tier * 1.1;
          bough.rotation.y = tier * 0.65;
          bough.castShadow = true;
          pine.add(bough);
        }
        pine.scale.setScalar(0.88 + (i % 3) * 0.18);
        pine.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
        sceneryGroup.add(pine);
      }
    }
  } else if (biome === 'sky_sanctuary') {
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.15 }));
    const emeraldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x047857,
        emissiveIntensity: 0.45,
        roughness: 0.28,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 1.4 })
    );
    const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x573b22, roughness: 0.88 }));
    const sakuraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.6 }));

    addFlowingMoat('water', 17.6, 23.0, 0x38bdf8, 0.42);
    addGroundFoliageAndRocks(stoneMat, emeraldMat, sakuraMat, 14);

    // THE ANCIENT SKY KINGDOM: a monumental floating citadel on the horizon.
    // Keep it as a single authored landmark so every level in this arena
    // shares the same recognisable world silhouette.
    const citadel = new THREE.Group();
    const islandRockGeo = trackGeo(new THREE.DodecahedronGeometry(6.2, 1));
    const islandRock = new THREE.Mesh(islandRockGeo, stoneMat);
    islandRock.scale.set(1.72, 0.78, 1.12);
    islandRock.position.y = -1.25;
    islandRock.castShadow = true;
    islandRock.receiveShadow = true;

    const citadelPlatformGeo = trackGeo(new THREE.BoxGeometry(16.2, 0.9, 8.2));
    const citadelPlatform = new THREE.Mesh(citadelPlatformGeo, stoneMat);
    citadelPlatform.position.y = 2.15;
    citadelPlatform.castShadow = true;
    citadelPlatform.receiveShadow = true;

    const goldStepMat = goldMat;
    const stepGeo = trackGeo(new THREE.BoxGeometry(12.8, 0.42, 1.35));
    const stepA = new THREE.Mesh(stepGeo, goldStepMat);
    stepA.position.set(0, 2.78, 2.0);
    const stepB = new THREE.Mesh(stepGeo, stoneMat);
    stepB.scale.set(0.86, 1, 0.9);
    stepB.position.set(0, 3.16, 1.25);

    const palaceColumns: THREE.Mesh[] = [];
    const columnGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.58, 5.4, 10));
    const capitalGeo = trackGeo(new THREE.CylinderGeometry(0.78, 0.72, 0.42, 10));
    for (const x of [-5.35, -2.7, 2.7, 5.35]) {
      const column = new THREE.Mesh(columnGeo, stoneMat);
      column.position.set(x, 5.45, -0.8);
      column.castShadow = true;
      const capital = new THREE.Mesh(capitalGeo, goldMat);
      capital.position.set(x, 8.18, -0.8);
      palaceColumns.push(column, capital);
    }

    const lintelGeo = trackGeo(new THREE.BoxGeometry(13.2, 0.78, 1.35));
    const lintel = new THREE.Mesh(lintelGeo, goldMat);
    lintel.position.set(0, 8.25, -0.8);
    lintel.castShadow = true;

    const towerGeo = trackGeo(new THREE.BoxGeometry(3.2, 5.6, 3.2));
    const tower = new THREE.Mesh(towerGeo, stoneMat);
    tower.position.set(0, 5.0, -2.55);
    tower.castShadow = true;
    const towerRoofGeo = trackGeo(new THREE.ConeGeometry(2.55, 2.8, 4));
    const towerRoof = new THREE.Mesh(towerRoofGeo, goldMat);
    towerRoof.position.set(0, 9.1, -2.55);
    towerRoof.rotation.y = Math.PI / 4;

    const crownCrystalGeo = trackGeo(new THREE.OctahedronGeometry(1.12, 1));
    const crownCrystalMat = trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      metalness: 0.28,
      transmission: 0.18,
      thickness: 0.8,
    }));
    const crownCrystal = new THREE.Mesh(crownCrystalGeo, crownCrystalMat);
    crownCrystal.position.set(0, 11.2, -2.55);

    const haloGeo = trackGeo(new THREE.TorusGeometry(2.15, 0.1, 10, 48));
    const haloMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.6,
      metalness: 0.5,
      roughness: 0.2,
    }));
    const crownHalo = new THREE.Mesh(haloGeo, haloMat);
    crownHalo.position.set(0, 10.9, -2.55);
    crownHalo.rotation.x = Math.PI / 2;

    citadel.add(
      islandRock,
      citadelPlatform,
      stepA,
      stepB,
      ...palaceColumns,
      lintel,
      tower,
      towerRoof,
      crownCrystal,
      crownHalo
    );
    citadel.position.set(0, 0.1, -36);
    citadel.lookAt(0, 0.1, 0);
    sceneryGroup.add(citadel);
    floatingProps.push({
      mesh: crownCrystal,
      baseY: crownCrystal.position.y,
      speed: 1.25,
      phase: 0.8,
      spinY: 0.65,
      spinZ: 0.12,
    });
    floatingProps.push({
      mesh: crownHalo,
      baseY: crownHalo.position.y,
      speed: 0.9,
      phase: 1.4,
      spinY: -0.35,
      spinZ: 0,
    });

    // Twin celestial waterfalls flowing from the citadel into the clouds.
    const waterfallTexture = trackTex(createFlowingWaterTexture('waterfall', maxAniso));
    waterfallTexture.repeat.set(1.1, 2.6);
    flowingTextures.push({ texture: waterfallTexture, speedU: 0, speedV: -1.5 });
    const waterfallMaterial = trackMat(new THREE.MeshStandardMaterial({
      map: waterfallTexture,
      color: 0xdaf6ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.48,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const waterfallGeo = trackGeo(new THREE.PlaneGeometry(2.7, 10.5));
    for (const x of [-4.15, 4.15]) {
      const fall = new THREE.Mesh(waterfallGeo, waterfallMaterial);
      fall.position.set(x, -2.45, -31.7);
      sceneryGroup.add(fall);
    }

    // Suspended rock shards and blue energy beacons around the royal island.
    const shardGeo = trackGeo(new THREE.DodecahedronGeometry(1.45, 0));
    const shardMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x647f9d,
      emissive: 0x123d70,
      emissiveIntensity: 0.28,
      roughness: 0.72,
      metalness: 0.18,
    }));
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.2;
      const shard = new THREE.Mesh(shardGeo, shardMat);
      shard.scale.set(1.0 + (i % 3) * 0.28, 1.45 + (i % 2) * 0.42, 0.9);
      const baseY = 1.4 + (i % 3) * 1.35;
      shard.position.set(Math.cos(angle) * 30, baseY, -31 + Math.sin(angle) * 5);
      shard.rotation.set(0.35 * (i % 2), angle, 0.2);
      sceneryGroup.add(shard);
      floatingProps.push({
        mesh: shard,
        baseY,
        speed: 0.75 + (i % 3) * 0.16,
        phase: i * 0.9,
        spinY: 0.12,
        spinZ: 0.04,
      });
    }

    // Floating sky terraces with multi-branched blossom trees
    const islandTopGeo = trackGeo(new THREE.CylinderGeometry(3.5, 2.2, 1.2, 8));
    const islandBotGeo = trackGeo(new THREE.ConeGeometry(2.2, 3.2, 8));
    islandBotGeo.rotateX(Math.PI);
    const tTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.36, 2.2, 7));
    const tBranchGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.16, 1.35, 6));
    const tCrownGeo = trackGeo(new THREE.IcosahedronGeometry(1.15, 1));

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + layoutAngleOffset * 0.3;
      if (Math.abs(Math.atan2(Math.sin(ang + Math.PI / 2), Math.cos(ang + Math.PI / 2))) < 0.35) continue;
      const dist = 25 + (i % 2) * 4;
      const terrace = new THREE.Group();
      const top = new THREE.Mesh(islandTopGeo, stoneMat);
      const bot = new THREE.Mesh(islandBotGeo, emeraldMat);
      bot.position.y = -2.2;
      const tTrunk = new THREE.Mesh(tTrunkGeo, barkMat);
      tTrunk.position.y = 1.5;

      const br1 = new THREE.Mesh(tBranchGeo, barkMat);
      br1.position.set(0.45, 2.35, 0.25);
      br1.rotation.z = -0.58;
      const br2 = new THREE.Mesh(tBranchGeo, barkMat);
      br2.position.set(-0.45, 2.45, -0.2);
      br2.rotation.z = 0.54;

      const c1 = new THREE.Mesh(tCrownGeo, sakuraMat);
      c1.scale.set(1.25, 0.8, 1.2);
      c1.position.set(0, 3.25, 0);
      const c2 = new THREE.Mesh(tCrownGeo, emeraldMat);
      c2.scale.set(0.85, 0.7, 0.85);
      c2.position.set(0.95, 2.9, 0.45);
      const c3 = new THREE.Mesh(tCrownGeo, sakuraMat);
      c3.scale.set(0.8, 0.65, 0.8);
      c3.position.set(-0.9, 2.95, -0.35);

      terrace.add(top, bot, tTrunk, br1, br2, c1, c2, c3);
      const baseY = 1.4 + (i % 3) * 1.3;
      terrace.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      sceneryGroup.add(terrace);
      floatingProps.push({
        mesh: terrace,
        baseY,
        speed: 0.9 + (i % 3) * 0.2,
        phase: i * 1.1,
        spinY: 0,
        spinZ: 0,
      });
    }

    addTempleRuin(24, 0, true, stoneMat, emeraldMat, goldMat, flameMat, 0.95);
    addTempleRuin(-24, 0, true, stoneMat, emeraldMat, goldMat, flameMat, 0.95);
  } else {
    // Volcanic Dragon Caldera
    const basaltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.92 }));
    const obsidianMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 }));
    const magmaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.25 })
    );

    buildPerimeterHills(0x292524, 0x450a0a, 1.3);
    addFlowingMoat('lava', 17.5, 22.8, 0xea580c, 0.85);
    addGroundFoliageAndRocks(basaltMat, obsidianMat, magmaMat, 14);

    // Erupting volcano cones with glowing craters & jagged basalt spires
    const volcGeo = trackGeo(new THREE.ConeGeometry(4.5, 7.6, 8, 1, true));
    const craterGeo = trackGeo(new THREE.CylinderGeometry(1.5, 1.2, 0.4, 8));
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + layoutAngleOffset * 0.25;
      const dist = 27.5 + (i % 2) * 4.5;
      const volc = new THREE.Group();
      const cone = new THREE.Mesh(volcGeo, i % 2 === 0 ? basaltMat : obsidianMat);
      cone.position.y = 3.8;
      const glow = new THREE.Mesh(craterGeo, magmaMat);
      glow.position.y = 6.9;
      volc.add(cone, glow);
      volc.scale.setScalar(0.95 + (i % 3) * 0.2);
      volc.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
      sceneryGroup.add(volc);
    }

    addTempleRuin(0, -24.5, true, obsidianMat, basaltMat, goldMat, magmaMat, 1.05);
  }

  // Boss Level Grand Colonnade (Every 20th Level: 20, 40, 60, 80, 100)
  if (isBoss) {
    const pillarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }));
    const bossGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    const bossFlameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xef4444, emissiveIntensity: 1.6 })
    );
    const pGeo = trackGeo(new THREE.BoxGeometry(1.4, 5.4, 1.4));
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.95, 0.16, 8, 14));
    ringGeo.rotateX(Math.PI / 2);
    const fireGeo = trackGeo(new THREE.ConeGeometry(0.45, 1.15, 6));

    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (i * Math.PI) / 2;
      const dist = 21.8;
      const col = new THREE.Group();
      const shaft = new THREE.Mesh(pGeo, pillarMat);
      shaft.position.y = 2.7;
      const crown = new THREE.Mesh(ringGeo, bossGoldMat);
      crown.position.y = 5.5;
      const fire = new THREE.Mesh(fireGeo, bossFlameMat);
      fire.position.y = 6.2;
      col.add(shaft, crown, fire);
      col.position.set(Math.cos(ang) * dist, GROUND_Y, Math.sin(ang) * dist);
      col.lookAt(0, GROUND_Y, 0);
      sceneryGroup.add(col);
      floatingProps.push({
        mesh: fire,
        baseY: 6.2,
        speed: 6.0,
        phase: i * 1.1,
        spinY: 2.0,
        spinZ: 0.15,
      });
    }
  }

  return biome;
}
