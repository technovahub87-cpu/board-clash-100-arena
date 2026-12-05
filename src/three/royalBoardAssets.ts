import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TileData } from '../types/game';

function pushRingPoints(
  target: THREE.Path,
  pts: ReadonlyArray<readonly [number, number]>
) {
  if (pts.length === 0) return;
  target.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    target.lineTo(pts[i][0], pts[i][1]);
  }
  target.closePath();
}

export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

export function createHollowRoundedRectShape(
  outerW: number,
  outerH: number,
  outerR: number,
  innerW: number,
  innerH: number,
  innerR: number
): THREE.Shape {
  const shape = createRoundedRectShape(outerW, outerH, outerR);
  const hole = new THREE.Path();
  const hw = innerW / 2;
  const hh = innerH / 2;
  const r = Math.min(innerR, hw * 0.45, hh * 0.45);
  // Clockwise winding for interior hole
  hole.moveTo(-hw + r, -hh);
  hole.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  hole.lineTo(-hw, hh - r);
  hole.quadraticCurveTo(-hw, hh, -hw + r, hh);
  hole.lineTo(hw - r, hh);
  hole.quadraticCurveTo(hw, hh, hw, hh - r);
  hole.lineTo(hw, -hh + r);
  hole.quadraticCurveTo(hw, -hh, hw - r, -hh);
  hole.lineTo(-hw + r, -hh);
  shape.holes.push(hole);
  return shape;
}

function createDigitShape(digit: string): THREE.Shape {
  const shape = new THREE.Shape();

  switch (digit) {
    case '0': {
      pushRingPoints(shape, [
        [-0.15, -0.5],
        [0.15, -0.5],
        [0.31, -0.34],
        [0.31, 0.34],
        [0.15, 0.5],
        [-0.15, 0.5],
        [-0.31, 0.34],
        [-0.31, -0.34],
      ]);
      const hole = new THREE.Path();
      pushRingPoints(hole, [
        [-0.07, -0.32],
        [-0.14, -0.25],
        [-0.14, 0.25],
        [-0.07, 0.32],
        [0.07, 0.32],
        [0.14, 0.25],
        [0.14, -0.25],
        [0.07, -0.32],
      ]);
      shape.holes.push(hole);
      break;
    }
    case '1': {
      pushRingPoints(shape, [
        [-0.22, -0.5],
        [0.22, -0.5],
        [0.22, -0.33],
        [0.09, -0.33],
        [0.09, 0.5],
        [-0.06, 0.5],
        [-0.23, 0.31],
        [-0.14, 0.19],
        [-0.08, 0.26],
        [-0.08, -0.33],
        [-0.22, -0.33],
      ]);
      break;
    }
    case '2': {
      pushRingPoints(shape, [
        [-0.31, -0.5],
        [0.31, -0.5],
        [0.31, -0.33],
        [-0.07, -0.33],
        [0.31, 0.06],
        [0.31, 0.35],
        [0.16, 0.5],
        [-0.17, 0.5],
        [-0.31, 0.36],
        [-0.31, 0.21],
        [-0.14, 0.21],
        [-0.14, 0.33],
        [0.13, 0.33],
        [0.13, 0.12],
        [-0.31, -0.32],
      ]);
      break;
    }
    case '3': {
      pushRingPoints(shape, [
        [-0.3, -0.36],
        [-0.16, -0.5],
        [0.16, -0.5],
        [0.31, -0.35],
        [0.31, -0.09],
        [0.2, 0.0],
        [0.31, 0.09],
        [0.31, 0.35],
        [0.16, 0.5],
        [-0.16, 0.5],
        [-0.3, 0.36],
        [-0.3, 0.22],
        [-0.13, 0.22],
        [-0.13, 0.33],
        [0.13, 0.33],
        [0.13, 0.085],
        [-0.08, 0.085],
        [-0.08, -0.085],
        [0.13, -0.085],
        [0.13, -0.33],
        [-0.13, -0.33],
        [-0.13, -0.22],
        [-0.3, -0.22],
      ]);
      break;
    }
    case '4': {
      pushRingPoints(shape, [
        [0.06, -0.5],
        [0.24, -0.5],
        [0.24, -0.31],
        [0.33, -0.31],
        [0.33, -0.14],
        [0.24, -0.14],
        [0.24, 0.5],
        [0.05, 0.5],
        [-0.32, -0.14],
        [-0.32, -0.31],
        [0.06, -0.31],
      ]);
      const hole = new THREE.Path();
      pushRingPoints(hole, [
        [0.07, -0.14],
        [-0.12, -0.14],
        [0.07, 0.19],
      ]);
      shape.holes.push(hole);
      break;
    }
    case '5': {
      pushRingPoints(shape, [
        [-0.3, -0.36],
        [-0.16, -0.5],
        [0.16, -0.5],
        [0.31, -0.35],
        [0.31, 0.0],
        [0.16, 0.14],
        [-0.13, 0.14],
        [-0.13, 0.33],
        [0.28, 0.33],
        [0.28, 0.5],
        [-0.3, 0.5],
        [-0.3, -0.02],
        [0.13, -0.02],
        [0.13, -0.33],
        [-0.13, -0.33],
        [-0.13, -0.22],
        [-0.3, -0.22],
      ]);
      break;
    }
    case '6': {
      pushRingPoints(shape, [
        [-0.31, -0.35],
        [-0.16, -0.5],
        [0.16, -0.5],
        [0.31, -0.35],
        [0.31, 0.01],
        [0.16, 0.14],
        [-0.14, 0.14],
        [-0.14, 0.33],
        [0.24, 0.33],
        [0.24, 0.5],
        [-0.16, 0.5],
        [-0.31, 0.35],
      ]);
      const hole = new THREE.Path();
      pushRingPoints(hole, [
        [-0.14, -0.33],
        [-0.14, -0.03],
        [0.14, -0.03],
        [0.14, -0.33],
      ]);
      shape.holes.push(hole);
      break;
    }
    case '7': {
      pushRingPoints(shape, [
        [-0.18, -0.5],
        [0.01, -0.5],
        [0.3, 0.33],
        [0.3, 0.5],
        [-0.3, 0.5],
        [-0.3, 0.33],
        [0.11, 0.33],
      ]);
      break;
    }
    case '8': {
      pushRingPoints(shape, [
        [-0.16, -0.5],
        [0.16, -0.5],
        [0.31, -0.35],
        [0.31, -0.09],
        [0.21, 0.0],
        [0.31, 0.09],
        [0.31, 0.35],
        [0.16, 0.5],
        [-0.16, 0.5],
        [-0.31, 0.35],
        [-0.31, 0.09],
        [-0.21, 0.0],
        [-0.31, -0.09],
        [-0.31, -0.35],
      ]);
      const topHole = new THREE.Path();
      pushRingPoints(topHole, [
        [-0.13, 0.085],
        [-0.13, 0.33],
        [0.13, 0.33],
        [0.13, 0.085],
      ]);
      const botHole = new THREE.Path();
      pushRingPoints(botHole, [
        [-0.13, -0.33],
        [-0.13, -0.085],
        [0.13, -0.085],
        [0.13, -0.33],
      ]);
      shape.holes.push(topHole, botHole);
      break;
    }
    case '9':
    default: {
      pushRingPoints(shape, [
        [-0.24, -0.5],
        [0.16, -0.5],
        [0.31, -0.35],
        [0.31, 0.35],
        [0.16, 0.5],
        [-0.16, 0.5],
        [-0.31, 0.35],
        [-0.31, -0.01],
        [-0.16, -0.14],
        [0.14, -0.14],
        [0.14, -0.33],
        [-0.24, -0.33],
      ]);
      const hole = new THREE.Path();
      pushRingPoints(hole, [
        [-0.14, 0.03],
        [-0.14, 0.33],
        [0.14, 0.33],
        [0.14, 0.03],
      ]);
      shape.holes.push(hole);
      break;
    }
  }

  return shape;
}

const DIGIT_ADVANCE: Record<string, number> = {
  '0': 0.72,
  '1': 0.54,
  '2': 0.71,
  '3': 0.71,
  '4': 0.73,
  '5': 0.71,
  '6': 0.71,
  '7': 0.69,
  '8': 0.72,
  '9': 0.71,
};

/**
 * Layer 6: Physically raised, beveled 3D champagne-gold numerals (1..100)
 * rendered across ALL 100 tiles using 10 InstancedMesh draw calls ('0'..'9')
 * with dual front/side metallic gold materials for crisp depth & silhouette separation.
 */
export function buildRaisedGoldNumerals(
  tiles: TileData[],
  boardGroup: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  // Group 0: polished platinum/chrome numeral faces; gold is reserved for frame accents.
  const frontChampagneGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffdf91,
      emissive: 0x76501a,
      emissiveIntensity: 0.16,
      roughness: 0.14,
      metalness: 0.78,
      envMapIntensity: 1.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );

  // Group 1: dark titanium sidewalls give each raised numeral a crisp 3D silhouette.
  const sideAntiqueGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x70451f,
      emissive: 0x1a0c03,
      emissiveIntensity: 0.025,
      roughness: 0.24,
      metalness: 0.78,
      envMapIntensity: 0.68,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })
  );

  const numeralMaterials = [frontChampagneGoldMat, sideAntiqueGoldMat];

  const digitList = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
  const placements: Record<
    string,
    Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }>
  > = {
    '0': [],
    '1': [],
    '2': [],
    '3': [],
    '4': [],
    '5': [],
    '6': [],
    '7': [],
    '8': [],
    '9': [],
  };

  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const str = String(tile.number);
    const isSpecial = tile.type !== 'normal';

    // Balanced scaling: generous legibility across 1-100 while leaving clean
    // clearance on special tiles for top icons and bottom status banners.
    const scaleXY =
      str.length === 3
        ? isSpecial
          ? 0.58
          : 0.64
        : str.length === 2
        ? isSpecial
          ? 0.66
          : tile.number >= 70
          ? 0.86
          : 0.82
        : isSpecial
        ? 0.72
        : 0.94;
    const scaleDepth = isSpecial ? 0.92 : 1.0;

    let totalAdvance = 0;
    for (let c = 0; c < str.length; c++) {
      totalAdvance += DIGIT_ADVANCE[str[c]] ?? 0.71;
    }

    let cursor = -totalAdvance * 0.5;
    const zOffset = isSpecial ? 0.04 : 0.02;

    for (let c = 0; c < str.length; c++) {
      const ch = str[c];
      const adv = DIGIT_ADVANCE[ch] ?? 0.71;
      const charCenter = (cursor + adv * 0.5) * scaleXY;
      cursor += adv;

      placements[ch].push({
        x: tile.x + charCenter,
        // Bottom bevel (-0.018) sits flush on Layer 4 enamel (0.308);
        // top face (+0.090) rises cleanly to 0.416 above Layer 2 rim (0.387).
        y: 0.326,
        z: tile.z + zOffset,
        sx: scaleXY,
        sy: scaleXY,
        sz: scaleDepth,
      });
    }
  }

  const dummy = new THREE.Object3D();
  for (const d of digitList) {
    const items = placements[d];
    if (items.length === 0) continue;

    const shape = createDigitShape(d);
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.092,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.02,
        bevelSegments: 3,
      })
    );
    // Rotate -90° around X so glyph +Y points toward -Z (screen Up)
    // and extrusion depth (+Z) protrudes toward +Y (toward the camera).
    geo.rotateX(-Math.PI / 2);

    const inst = new THREE.InstancedMesh(geo, numeralMaterials, items.length);
    inst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.frustumCulled = false;

    for (let k = 0; k < items.length; k++) {
      const p = items[k];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.sx, p.sz, p.sy);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    boardGroup.add(inst);
  }
}

/**
 * Layers 2 & 3: Stepped metallic outer bezel & recessed midnight-sapphire inner bevel
 * across ALL 100 tiles (3 InstancedMesh draw calls total: outer gold rim, inner bevel, corner studs).
 */
export function buildLayeredTileBezels(
  tiles: TileData[],
  boardGroup: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  // Layer 2: Raised polished-platinum outer rim; champagne gold remains a fine accent.
  const outerBezelShape = createHollowRoundedRectShape(2.34, 2.34, 0.2, 1.94, 1.94, 0.1);
  const outerBezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(outerBezelShape, {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    })
  );
  outerBezelGeo.rotateX(Math.PI / 2);

  const champagneGoldTopMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x8a2947,
      emissive: 0x260713,
      emissiveIntensity: 0.035,
      roughness: 0.24,
      metalness: 0.78,
      envMapIntensity: 0.72,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })
  );

  const antiqueGoldBevelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x384c70,
      emissive: 0x101d38,
      emissiveIntensity: 0.075,
      roughness: 0.3,
      metalness: 0.62,
      envMapIntensity: 0.62,
      clearcoat: 0.76,
      clearcoatRoughness: 0.18,
    })
  );

  const bezelInst = new THREE.InstancedMesh(
    outerBezelGeo,
    [champagneGoldTopMat, antiqueGoldBevelMat],
    tiles.length
  );
  bezelInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  bezelInst.castShadow = true;
  bezelInst.receiveShadow = true;
  bezelInst.frustumCulled = false;

  // Layer 3: Dark recessed midnight-sapphire inner bevel stepping down onto the enamel face
  const innerBevelShape = createHollowRoundedRectShape(2.02, 2.02, 0.12, 1.84, 1.84, 0.08);
  const innerBevelGeo = trackGeo(
    new THREE.ExtrudeGeometry(innerBevelShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    })
  );
  innerBevelGeo.rotateX(Math.PI / 2);

  const recessedSapphireBevelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x102c56,
      emissive: 0x08204a,
      emissiveIntensity: 0.12,
      roughness: 0.28,
      metalness: 0.48,
      envMapIntensity: 0.72,
    })
  );

  const innerBevelInst = new THREE.InstancedMesh(
    innerBevelGeo,
    recessedSapphireBevelMat,
    tiles.length
  );
  innerBevelInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  innerBevelInst.receiveShadow = true;
  innerBevelInst.frustumCulled = false;

  boardGroup.add(bezelInst, innerBevelInst);
}

/**
 * Royal Gold & Sapphire Board Frame
 * Multi-layered sapphire & champagne-gold stepped cornice moldings, recessed channel fillets,
 * instanced dentil frieze, brass rivets, quarter-span bezel-set sapphire gemstones,
 * mid-side royal crest medallions with North crown finial, and four corner bastion towers —
 * strictly outside playable tile bounds (±13.32).
 */
export function buildRoyalBoardFrame(
  boardGroup: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const frameGroup = new THREE.Group();

  // Unified physical foundation beneath the complete 10x10 board.
  // Existing playable tiles, coordinates, numbers and movement remain untouched.
  const platformChassisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x101b2d,
      emissive: 0x050a14,
      emissiveIntensity: 0.025,
      roughness: 0.3,
      metalness: 0.82,
      envMapIntensity: 0.72,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    })
  );
  const platformShape = createRoundedRectShape(30.2, 30.2, 1.05);
  const platformGeo = trackGeo(
    new THREE.ExtrudeGeometry(platformShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.075,
      bevelSegments: 3,
    })
  );
  platformGeo.rotateX(Math.PI / 2);
  const platformBase = new THREE.Mesh(platformGeo, platformChassisMat);
  platformBase.name = 'astra-unified-board-platform';
  platformBase.position.y = 0.02;
  platformBase.castShadow = true;
  platformBase.receiveShadow = true;
  frameGroup.add(platformBase);

  // Fine champagne-metal reveal around the lower edge of the platform.
  const platformTrimShape = createHollowRoundedRectShape(
    30.12, 30.12, 1.02,
    29.72, 29.72, 0.82
  );
  const platformTrimGeo = trackGeo(
    new THREE.ExtrudeGeometry(platformTrimShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    })
  );
  platformTrimGeo.rotateX(Math.PI / 2);
  const platformTrimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb88a43,
      emissive: 0x241506,
      emissiveIntensity: 0.025,
      roughness: 0.24,
      metalness: 0.94,
      envMapIntensity: 0.78,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
    })
  );
  const platformTrim = new THREE.Mesh(platformTrimGeo, platformTrimMat);
  platformTrim.name = 'astra-platform-champagne-trim';
  platformTrim.position.y = -0.055;
  platformTrim.castShadow = true;
  frameGroup.add(platformTrim);

  // Restrained champagne-gold hardware: thin rails, clasps and crest details only.
  const royalGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6aa52,
      emissive: 0x392407,
      emissiveIntensity: 0.035,
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 0.92,
      clearcoat: 0.58,
      clearcoatRoughness: 0.14,
    })
  );

  // Platinum/titanium is the secondary frame metal, replacing the former all-gold look.
  const antiqueGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x81715f,
      emissive: 0x18100a,
      emissiveIntensity: 0.012,
      roughness: 0.29,
      metalness: 0.78,
      envMapIntensity: 0.5,
      clearcoat: 0.42,
      clearcoatRoughness: 0.2,
    })
  );

  // Main frame fascia: deep metallic maroon with a glossy protective clearcoat.
  const sapphireMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x65172f,
      emissive: 0x1b050d,
      emissiveIntensity: 0.018,
      roughness: 0.24,
      metalness: 0.82,
      envMapIntensity: 0.68,
      clearcoat: 0.94,
      clearcoatRoughness: 0.12,
    })
  );

  // Deep gunmetal chassis anchors the maroon fascia and bright metal trim.
  const deepChassisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x111c2b,
      roughness: 0.3,
      metalness: 0.78,
      envMapIntensity: 0.72,
      clearcoat: 0.42,
      clearcoatRoughness: 0.2,
    })
  );

  const sapphireGemMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x26b4ff,
      emissive: 0x07569e,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.82,
    })
  );

  // 1. Deep backing chassis ring (spans inner 26.64 [±13.32] to outer 28.86 [±14.43])
  const chassisShape = createHollowRoundedRectShape(28.86, 28.86, 0.88, 26.64, 26.64, 0.36);
  const chassisGeo = trackGeo(
    new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.055,
      bevelSegments: 2,
    })
  );
  chassisGeo.rotateX(Math.PI / 2);
  const chassisMesh = new THREE.Mesh(chassisGeo, deepChassisMat);
  chassisMesh.position.y = 0.28;
  chassisMesh.receiveShadow = true;
  chassisMesh.castShadow = true;
  frameGroup.add(chassisMesh);

  // 2. Main inlaid Royal Sapphire fascia band (inner 26.74 to outer 28.56)
  const fasciaShape = createHollowRoundedRectShape(28.56, 28.56, 0.74, 26.74, 26.74, 0.34);
  const fasciaGeo = trackGeo(
    new THREE.ExtrudeGeometry(fasciaShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
  );
  fasciaGeo.rotateX(Math.PI / 2);
  const fasciaMesh = new THREE.Mesh(fasciaGeo, sapphireMarbleMat);
  fasciaMesh.position.y = 0.42;
  fasciaMesh.receiveShadow = true;
  frameGroup.add(fasciaMesh);

  // 3. Inner beveled gold collar separating playable tiles from the royal frame
  const innerMoldingShape = createHollowRoundedRectShape(27.16, 27.16, 0.44, 26.64, 26.64, 0.32);
  const innerMoldingGeo = trackGeo(
    new THREE.ExtrudeGeometry(innerMoldingShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
  );
  innerMoldingGeo.rotateX(Math.PI / 2);
  const innerMoldingMesh = new THREE.Mesh(innerMoldingGeo, royalGoldMat);
  innerMoldingMesh.position.y = 0.48;
  innerMoldingMesh.castShadow = true;
  frameGroup.add(innerMoldingMesh);

  // 4. Outer stepped gold cornice rail
  const outerMoldingShape = createHollowRoundedRectShape(28.92, 28.92, 0.9, 28.2, 28.2, 0.64);
  const outerMoldingGeo = trackGeo(
    new THREE.ExtrudeGeometry(outerMoldingShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    })
  );
  outerMoldingGeo.rotateX(Math.PI / 2);
  const outerMoldingMesh = new THREE.Mesh(outerMoldingGeo, antiqueGoldMat);
  outerMoldingMesh.position.y = 0.54;
  outerMoldingMesh.castShadow = true;
  frameGroup.add(outerMoldingMesh);

  // 4B. Twin delicate gold fillet trim rails framing the recessed sapphire dentil channel
  const innerFilletShape = createHollowRoundedRectShape(27.4, 27.4, 0.48, 27.24, 27.24, 0.44);
  const innerFilletGeo = trackGeo(
    new THREE.ExtrudeGeometry(innerFilletShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    })
  );
  innerFilletGeo.rotateX(Math.PI / 2);
  const innerFilletMesh = new THREE.Mesh(innerFilletGeo, royalGoldMat);
  innerFilletMesh.position.y = 0.475;
  frameGroup.add(innerFilletMesh);

  const outerFilletShape = createHollowRoundedRectShape(28.1, 28.1, 0.62, 27.94, 27.94, 0.58);
  const outerFilletGeo = trackGeo(
    new THREE.ExtrudeGeometry(outerFilletShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    })
  );
  outerFilletGeo.rotateX(Math.PI / 2);
  const outerFilletMesh = new THREE.Mesh(outerFilletGeo, royalGoldMat);
  outerFilletMesh.position.y = 0.475;
  frameGroup.add(outerFilletMesh);

  // 5. Instanced architectural dentil frieze blocks & brass rivets along the recessed sapphire channel
  const dentilGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.1, 0.2));
  const dentilInst = new THREE.InstancedMesh(dentilGeo, antiqueGoldMat, 128);
  dentilInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  dentilInst.frustumCulled = false;

  const rivetGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.072, 0.08, 8));
  const rivetInst = new THREE.InstancedMesh(rivetGeo, royalGoldMat, 128);
  rivetInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  rivetInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  let dIdx = 0;
  let rIdx = 0;

  for (let side = 0; side < 4; side++) {
    for (let k = -15; k <= 15; k++) {
      // Leave center notch open for mid-side crest pediments and quarter-span gemstone clasps
      if (Math.abs(k) <= 1 || Math.abs(k) === 8) continue;
      const offset = k * 0.81;
      if (side === 0) {
        dummy.position.set(offset, 0.46, -13.84);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 1) {
        dummy.position.set(offset, 0.46, 13.84);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 2) {
        dummy.position.set(-13.84, 0.46, offset);
        dummy.rotation.set(0, Math.PI / 2, 0);
      } else {
        dummy.position.set(13.84, 0.46, offset);
        dummy.rotation.set(0, Math.PI / 2, 0);
      }
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(dIdx++, dummy.matrix);

      if (Math.abs(k) % 2 === 1) {
        dummy.position.y = 0.54;
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        rivetInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
  }
  dentilInst.count = dIdx;
  rivetInst.count = rIdx;
  dentilInst.instanceMatrix.needsUpdate = true;
  dentilInst.computeBoundingSphere();
  rivetInst.instanceMatrix.needsUpdate = true;
  rivetInst.computeBoundingSphere();
  frameGroup.add(dentilInst, rivetInst);

  // 5B. Eight Quarter-Span Bezel-Set Sapphire Gemstone Clasps along the 4 perimeter rails
  const claspBezelGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.13, 8));
  const claspBezelInst = new THREE.InstancedMesh(claspBezelGeo, royalGoldMat, 8);
  claspBezelInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  claspBezelInst.frustumCulled = false;

  const claspGemGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 1));
  const claspGemInst = new THREE.InstancedMesh(claspGemGeo, sapphireGemMat, 8);
  claspGemInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  claspGemInst.frustumCulled = false;

  const claspPositions: Array<[number, number]> = [
    [-6.48, -13.84],
    [6.48, -13.84],
    [-6.48, 13.84],
    [6.48, 13.84],
    [-13.84, -6.48],
    [-13.84, 6.48],
    [13.84, -6.48],
    [13.84, 6.48],
  ];
  for (let i = 0; i < claspPositions.length; i++) {
    const [gx, gz] = claspPositions[i];
    dummy.position.set(gx, 0.52, gz);
    dummy.rotation.set(0, Math.PI / 8, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    claspBezelInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(gx, 0.59, gz);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.scale.set(1, 0.55, 1);
    dummy.updateMatrix();
    claspGemInst.setMatrixAt(i, dummy.matrix);
  }
  claspBezelInst.instanceMatrix.needsUpdate = true;
  claspBezelInst.computeBoundingSphere();
  claspGemInst.instanceMatrix.needsUpdate = true;
  claspGemInst.computeBoundingSphere();
  frameGroup.add(claspBezelInst, claspGemInst);

  // Four integrated corner bastions give the board a deliberate architectural silhouette.
  // They sit outside the playable aperture and are kept low enough for mobile framing.
  const bastionBaseMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x17243a, roughness: 0.24, metalness: 0.78,
    clearcoat: 0.82, clearcoatRoughness: 0.12, envMapIntensity: 0.78,
  }));
  const bastionGoldMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xe2bd70, emissive: 0x4b2b08, emissiveIntensity: 0.12,
    roughness: 0.18, metalness: 0.9, clearcoat: 1.0, envMapIntensity: 1.0,
  }));
  const bastionGemMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x58c8ff, emissive: 0x087cc4, emissiveIntensity: 0.72,
    roughness: 0.1, metalness: 0.22, clearcoat: 1.0,
  }));
  const bastionFootGeo = trackGeo(new THREE.BoxGeometry(1.42, 0.34, 1.42));
  const bastionShaftGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.55, 1.05, 8, 1));
  const bastionCapGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.48, 0.22, 8, 1));
  const bastionGemGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 1));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tower = new THREE.Group();
      tower.position.set(sx * 14.05, 0.42, sz * 14.05);
      const foot = new THREE.Mesh(bastionFootGeo, bastionBaseMat);
      foot.position.y = 0.08;
      foot.castShadow = true; foot.receiveShadow = true;
      const shaft = new THREE.Mesh(bastionShaftGeo, bastionBaseMat);
      shaft.position.y = 0.72;
      shaft.castShadow = true; shaft.receiveShadow = true;
      const cap = new THREE.Mesh(bastionCapGeo, bastionGoldMat);
      cap.position.y = 1.34;
      cap.castShadow = true;
      const gem = new THREE.Mesh(bastionGemGeo, bastionGemMat);
      gem.position.y = 1.58;
      gem.rotation.y = Math.PI / 4;
      tower.add(foot, shaft, cap, gem);
      frameGroup.add(tower);
    }
  }

  // Gameplay frame stays intentionally clean: no loose GLB showcases, card props,
  // creatures, or scenery are attached to the four perimeter rails. Those assets
  // belong in level-specific arena staging or the event-card presentation, never
  // as floating ornaments that collide with the board silhouette.

  boardGroup.add(frameGroup);
}
