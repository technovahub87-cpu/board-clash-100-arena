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
      color: 0x9a825f,
      emissive: 0x120d08,
      emissiveIntensity: 0.006,
      roughness: 0.35,
      metalness: 0.72,
      envMapIntensity: 0.34,
      clearcoat: 0.42,
      clearcoatRoughness: 0.26,
    })
  );

  // Group 1: dark titanium sidewalls give each raised numeral a crisp 3D silhouette.
  const sideAntiqueGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x292127,
      emissive: 0x060407,
      emissiveIntensity: 0.006,
      roughness: 0.37,
      metalness: 0.68,
      envMapIntensity: 0.3,
      clearcoat: 0.26,
      clearcoatRoughness: 0.3,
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
        depth: 0.072,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2,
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
  const outerBezelShape = createHollowRoundedRectShape(2.32, 2.32, 0.19, 1.98, 1.98, 0.11);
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
      color: 0x4b1728,
      emissive: 0x0b0307,
      emissiveIntensity: 0.006,
      roughness: 0.38,
      metalness: 0.62,
      envMapIntensity: 0.18,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
    })
  );

  const antiqueGoldBevelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x21151b,
      emissive: 0x050306,
      emissiveIntensity: 0.004,
      roughness: 0.48,
      metalness: 0.48,
      envMapIntensity: 0.12,
      clearcoat: 0.1,
      clearcoatRoughness: 0.5,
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
      color: 0x06132b,
      emissive: 0x020714,
      emissiveIntensity: 0.05,
      roughness: 0.56,
      metalness: 0.34,
      envMapIntensity: 0.32,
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

  // Mitered champagne-gold corner studs crowning Layer 2
  const studGeo = trackGeo(new THREE.OctahedronGeometry(0.064, 0));
  const studMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x92734b,
      emissive: 0x211509,
      emissiveIntensity: 0.018,
      roughness: 0.28,
      metalness: 0.82,
      envMapIntensity: 0.56,
      clearcoat: 0.46,
      clearcoatRoughness: 0.2,
    })
  );
  const studInst = new THREE.InstancedMesh(studGeo, studMat, tiles.length * 4);
  studInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  studInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  let studIdx = 0;

  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];

    // Layer 2 outer bezel (y span: 0.275 .. 0.387)
    dummy.position.set(tile.x, 0.365, tile.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bezelInst.setMatrixAt(i, dummy.matrix);

    // Layer 3 recessed inner bevel (y span: 0.276 .. 0.352)
    dummy.position.set(tile.x, 0.338, tile.z);
    dummy.updateMatrix();
    innerBevelInst.setMatrixAt(i, dummy.matrix);

    // Corner studs seated cleanly on Layer 2 crest (0.387)
    for (const cx of [-0.985, 0.985]) {
      for (const cz of [-0.985, 0.985]) {
        dummy.position.set(tile.x + cx, 0.398, tile.z + cz);
        dummy.rotation.set(0, Math.PI / 4, 0);
        dummy.scale.set(1, 0.62, 1);
        dummy.updateMatrix();
        studInst.setMatrixAt(studIdx++, dummy.matrix);
      }
    }
  }

  bezelInst.instanceMatrix.needsUpdate = true;
  bezelInst.computeBoundingSphere();
  innerBevelInst.instanceMatrix.needsUpdate = true;
  innerBevelInst.computeBoundingSphere();
  studInst.instanceMatrix.needsUpdate = true;
  studInst.computeBoundingSphere();

  boardGroup.add(bezelInst, innerBevelInst, studInst);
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

  // 6. Mid-Side Royal Crest Medallions with Faceted Sapphire Cabochons & Side Bolsters
  const crestBaseGeo = trackGeo(new THREE.BoxGeometry(2.54, 0.22, 0.92));
  const crestWingGeo = trackGeo(new THREE.BoxGeometry(3.32, 0.14, 0.6));
  const crestBolsterGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.64, 10));
  const bezelRingGeo = trackGeo(new THREE.TorusGeometry(0.35, 0.072, 10, 20));
  bezelRingGeo.rotateX(Math.PI / 2);
  const cabochonGeo = trackGeo(new THREE.OctahedronGeometry(0.31, 1));

  const midSides: Array<{ x: number; z: number; rotY: number; isNorth?: boolean }> = [
    { x: 0, z: -13.88, rotY: 0, isNorth: true },
    { x: 0, z: 13.88, rotY: Math.PI },
    { x: -13.88, z: 0, rotY: Math.PI / 2 },
    { x: 13.88, z: 0, rotY: -Math.PI / 2 },
  ];

  const crownSpireGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.42, 5));
  for (const side of midSides) {
    const crest = new THREE.Group();
    const base = new THREE.Mesh(crestBaseGeo, antiqueGoldMat);
    base.position.y = 0.5;
    base.castShadow = true;

    const wings = new THREE.Mesh(crestWingGeo, royalGoldMat);
    wings.position.y = 0.48;

    for (const bx of [-1.66, 1.66]) {
      const bolster = new THREE.Mesh(crestBolsterGeo, antiqueGoldMat);
      bolster.position.set(bx, 0.51, 0);
      bolster.rotation.x = Math.PI / 2;
      crest.add(bolster);
    }

    const bezel = new THREE.Mesh(bezelRingGeo, royalGoldMat);
    bezel.position.y = 0.63;

    const gem = new THREE.Mesh(cabochonGeo, sapphireGemMat);
    gem.scale.set(1.05, 0.55, 1.05);
    gem.position.y = 0.64;

    crest.add(base, wings, bezel, gem);

    // North Crown Finial above Tile 95-96
    if (side.isNorth) {
      for (const sx of [-0.66, -0.33, 0, 0.33, 0.66]) {
        const spire = new THREE.Mesh(crownSpireGeo, royalGoldMat);
        const hScale = sx === 0 ? 1.32 : Math.abs(sx) < 0.45 ? 0.96 : 0.72;
        spire.scale.set(1, hScale, 1);
        spire.position.set(sx, 0.54, -0.44 - (sx === 0 ? 0.12 : 0.04));
        spire.rotation.x = -Math.PI / 2;
        crest.add(spire);
      }
    }

    crest.position.set(side.x, 0, side.z);
    crest.rotation.y = side.rotY;
    frameGroup.add(crest);
  }

  // 7. Four Sculpted Royal Corner Bastions (gold anchor collar -> sapphire plinth -> fluted tower -> sapphire orb finial)
  const bastionAnchorShape = createRoundedRectShape(1.62, 1.62, 0.24);
  const bastionAnchorGeo = trackGeo(
    new THREE.ExtrudeGeometry(bastionAnchorShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  bastionAnchorGeo.rotateX(Math.PI / 2);

  const bastionPlinthGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.28, 1.36));
  const bastionCollarGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.6, 0.18, 8));
  const bastionShaftGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.44, 0.56, 8));
  const bastionRingGeo = trackGeo(new THREE.TorusGeometry(0.44, 0.055, 8, 16));
  bastionRingGeo.rotateX(Math.PI / 2);
  const bastionCrownGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.4, 0.2, 8));
  const bastionGemGeo = trackGeo(new THREE.OctahedronGeometry(0.29, 1));
  const merlonGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.18, 0.15));

  for (const cx of [-13.78, 13.78]) {
    for (const cz of [-13.78, 13.78]) {
      const bastion = new THREE.Group();

      const anchor = new THREE.Mesh(bastionAnchorGeo, royalGoldMat);
      anchor.position.y = 0.56;
      anchor.castShadow = true;

      const plinth = new THREE.Mesh(bastionPlinthGeo, sapphireMarbleMat);
      plinth.position.y = 0.56;
      plinth.castShadow = true;

      const collar = new THREE.Mesh(bastionCollarGeo, antiqueGoldMat);
      collar.position.y = 0.74;
      collar.castShadow = true;

      const shaft = new THREE.Mesh(bastionShaftGeo, sapphireMarbleMat);
      shaft.position.y = 1.02;
      shaft.castShadow = true;

      const midRing = new THREE.Mesh(bastionRingGeo, royalGoldMat);
      midRing.position.y = 1.02;

      const crown = new THREE.Mesh(bastionCrownGeo, royalGoldMat);
      crown.position.y = 1.32;
      crown.castShadow = true;

      for (let m = 0; m < 4; m++) {
        const ang = (m / 4) * Math.PI * 2 + Math.PI / 4;
        const merlon = new THREE.Mesh(merlonGeo, royalGoldMat);
        merlon.position.set(Math.cos(ang) * 0.4, 1.47, Math.sin(ang) * 0.4);
        merlon.rotation.y = ang;
        bastion.add(merlon);
      }

      const gem = new THREE.Mesh(bastionGemGeo, sapphireGemMat);
      gem.position.y = 1.62;
      gem.rotation.set(0.2, Math.PI / 4, 0.16);

      bastion.add(anchor, plinth, collar, shaft, midRing, crown, gem);
      bastion.position.set(cx, 0, cz);
      frameGroup.add(bastion);
    }
  }

  // Load the four modular architectural GLBs as optional frame ornaments.
  // The procedural frame above remains the guaranteed fallback if a file fails.
  const frameLoader = new GLTFLoader();
  const frameModules = [
    {
      url: '/assets/board/frame/Arch_Gothic_RoundColumn.glb',
      side: 'north',
      x: -6.4,
      z: -13.88,
    },
    {
      url: '/assets/board/frame/Arch_Round_RoundColumn.glb',
      side: 'south',
      x: 6.4,
      z: 13.88,
    },
    {
      url: '/assets/board/frame/Arch_Gothic.glb',
      side: 'east',
      x: 13.88,
      z: -6.4,
    },
    {
      url: '/assets/board/frame/BridgeSection.glb',
      side: 'west',
      x: -13.88,
      z: 6.4,
    },
  ] as const;

  for (const module of frameModules) {
    frameLoader.load(
      module.url,
      (gltf) => {
        // A level change can remove this frame while an asset is downloading.
        if (frameGroup.parent !== boardGroup) {
          gltf.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            materials.forEach((material) => material.dispose());
          });
          return;
        }

        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const horizontalSize = Math.max(size.x, size.z, 0.001);
        const depthSize = Math.max(Math.min(size.x, size.z), 0.001);
        const heightSize = Math.max(size.y, 0.001);

        // Center the source pivot and fit the complete model into a safe frame bay.
        model.position.sub(center);
        const fitScale = Math.min(
          4.6 / horizontalSize,
          1.85 / heightSize,
          1.65 / depthSize
        );
        const longestAxisIsX = size.x >= size.z;
        const runsAcrossBoard = module.side === 'north' || module.side === 'south';
        const rotationY = longestAxisIsX === runsAcrossBoard ? 0 : Math.PI / 2;

        const placedModule = new THREE.Group();
        placedModule.name = `frame-module-${module.side}`;
        placedModule.rotation.y = rotationY;
        placedModule.scale.setScalar(fitScale);
        placedModule.position.set(
          module.x,
          0.42 + (heightSize * fitScale) / 2,
          module.z
        );
        placedModule.add(model);

        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          trackGeo(mesh.geometry);
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          materials.forEach((material) => trackMat(material));
        });

        frameGroup.add(placedModule);
      },
      undefined,
      (error) => {
        console.warn(`Optional board frame asset failed: ${module.url}`, error);
      }
    );
  }

  // Optional event showcase assets: Card Container and Fireball.
  // These are fitted from their actual GLB bounds so source scale/pivot is not assumed.
  const eventLoader = new GLTFLoader();
  const eventModules = [
    {
      url: '/assets/board/cards-events/Card_Container.glb',
      name: 'event-card-container',
      x: -9.2,
      z: -14.18,
      rotationY: 0,
    },
    {
      url: '/assets/board/cards-events/Fireball.glb',
      name: 'event-fireball',
      x: 9.2,
      z: 14.18,
      rotationY: Math.PI,
    },
    {
      url: '/assets/board/cards-events/card-art/Card_Back.glb',
      name: 'event-card-back',
      x: -6.2,
      z: -14.18,
      rotationY: 0,
    },
    {
      url: '/assets/board/cards-events/card-art/Card_Front.glb',
      name: 'event-card-front',
      x: 6.2,
      z: 14.18,
      rotationY: Math.PI,
    },
    {
      url: '/assets/board/cards-events/card-art/Coin.glb',
      name: 'event-card-coin',
      x: 14.18,
      z: -6.2,
      rotationY: -Math.PI / 2,
    },
  ] as const;

  for (const module of eventModules) {
    eventLoader.load(
      module.url,
      (gltf) => {
        if (frameGroup.parent !== boardGroup) {
          gltf.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            materials.forEach((material) => material.dispose());
          });
          return;
        }

        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const sx = Math.max(size.x, 0.001);
        const sy = Math.max(size.y, 0.001);
        const sz = Math.max(size.z, 0.001);

        model.position.sub(center);
        const fitScale = Math.min(2.35 / sx, 2.05 / sy, 1.05 / sz);
        const showcase = new THREE.Group();
        showcase.name = module.name;
        showcase.rotation.y = module.rotationY;
        showcase.position.set(module.x, 0.9, module.z);
        showcase.scale.setScalar(fitScale);
        showcase.add(model);

        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          trackGeo(mesh.geometry);
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          materials.forEach((material) => trackMat(material));
        });

        frameGroup.add(showcase);
      },
      undefined,
      (error) => {
        console.warn(`Optional event asset failed: ${module.url}`, error);
      }
    );
  }

  // Optional special event character/creature assets displayed as compact frame showcases.
  // Gameplay card activation will be wired separately; these GLBs are visual assets only.
  const specialCardLoader = new GLTFLoader();
  const specialCardModules = [
    {
      url: '/assets/board/cards-events/special-cards/Mimic.glb',
      name: 'mimic',
      x: 3.2,
      z: -14.18,
      rotationY: 0,
    },
    {
      url: '/assets/board/cards-events/special-cards/LightningWizard.glb',
      name: 'lightning-wizard',
      x: -3.2,
      z: 14.18,
      rotationY: Math.PI,
    },
    {
      url: '/assets/board/cards-events/special-cards/Executioner.glb',
      name: 'executioner',
      x: 14.18,
      z: 3.2,
      rotationY: -Math.PI / 2,
    },
    {
      url: '/assets/board/cards-events/special-cards/EnchantedMushrooms.glb',
      name: 'enchanted-mushrooms',
      x: -14.18,
      z: -3.2,
      rotationY: Math.PI / 2,
    },
    {
      url: '/assets/board/cards-events/special-cards/King.glb',
      name: 'king',
      x: -9.2,
      z: -14.18,
      rotationY: 0,
    },
    {
      url: '/assets/board/cards-events/special-cards/Monk.glb',
      name: 'monk',
      x: 9.2,
      z: -14.18,
      rotationY: 0,
    },
    {
      url: '/assets/board/cards-events/special-cards/18_WaterDragon.glb',
      name: 'water-dragon',
      x: -9.2,
      z: 14.18,
      rotationY: Math.PI,
    },
    {
      url: '/assets/board/cards-events/special-cards/24_Element_Dark.glb',
      name: 'element-dark',
      x: 9.2,
      z: 14.18,
      rotationY: Math.PI,
    },
  ] as const;

  for (const module of specialCardModules) {
    specialCardLoader.load(
      module.url,
      (gltf) => {
        if (frameGroup.parent !== boardGroup) {
          gltf.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            materials.forEach((material) => material.dispose());
          });
          return;
        }

        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const sx = Math.max(size.x, 0.001);
        const sy = Math.max(size.y, 0.001);
        const sz = Math.max(size.z, 0.001);

        model.position.sub(center);
        const fitScale = Math.min(1.65 / sx, 1.85 / sy, 1.05 / sz);
        const showcase = new THREE.Group();
        showcase.name = `special-card-${module.name}`;
        showcase.rotation.y = module.rotationY;
        showcase.position.set(module.x, 0.92, module.z);
        showcase.scale.setScalar(fitScale);
        showcase.add(model);

        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          trackGeo(mesh.geometry);
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          materials.forEach((material) => trackMat(material));
        });

        frameGroup.add(showcase);
      },
      undefined,
      (error) => {
        console.warn(`Optional special card asset failed: ${module.url}`, error);
      }
    );
  }


  // Optional Medieval Kingdom environment ring. These structures sit OUTSIDE
  // the playable 10x10 board and are fitted from their GLB bounds at runtime.
  const medievalLoader = new GLTFLoader();
  const medievalModules = [
    { url: '/assets/board/scene-decor/medieval-kingdom/Castle_Blue.glb', name: 'medieval-castle-blue', x: 0, z: -19.2, rotY: 0 },
    { url: '/assets/board/scene-decor/medieval-kingdom/Church.glb', name: 'medieval-church', x: 0, z: 19.2, rotY: Math.PI },
    { url: '/assets/board/scene-decor/medieval-kingdom/Market.glb', name: 'medieval-market', x: -19.2, z: 0, rotY: Math.PI / 2 },
    { url: '/assets/board/scene-decor/medieval-kingdom/Bridge_A.glb', name: 'medieval-bridge', x: 19.2, z: 0, rotY: -Math.PI / 2 },
    { url: '/assets/board/scene-decor/medieval-kingdom/Tower_A.glb', name: 'medieval-tower', x: -18.2, z: -18.2, rotY: Math.PI / 4 },
    { url: '/assets/board/scene-decor/medieval-kingdom/Wall_Gate.glb', name: 'medieval-wall-gate', x: 18.2, z: 18.2, rotY: -3 * Math.PI / 4 },
  ] as const;

  for (const module of medievalModules) {
    medievalLoader.load(
      module.url,
      (gltf) => {
        if (frameGroup.parent !== boardGroup) {
          gltf.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry.dispose();
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => material.dispose());
          });
          return;
        }

        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const sx = Math.max(size.x, 0.001);
        const sy = Math.max(size.y, 0.001);
        const sz = Math.max(size.z, 0.001);

        // Center the source pivot, then place its lowest point just above the arena floor.
        model.position.sub(center);
        const fitScale = Math.min(5.2 / sx, 4.8 / sy, 5.2 / sz);
        const scenic = new THREE.Group();
        scenic.name = module.name;
        scenic.rotation.y = module.rotY;
        scenic.scale.setScalar(fitScale);
        scenic.position.set(module.x, 0.42 + (sy * fitScale) / 2, module.z);
        scenic.add(model);

        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          trackGeo(mesh.geometry);
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => trackMat(material));
        });

        frameGroup.add(scenic);
      },
      undefined,
      (error) => {
        console.warn(`Optional medieval scene asset failed: ${module.url}`, error);
      }
    );
  }


  // Curated scenery from the uploaded Nature, Props and Village Details folders.
  // Hexagonal grass is intentionally excluded so the square gameplay board stays unchanged.
  const sceneDecorModules = [
    { url: '/assets/board/scene-decor/nature/tree_A.glb', name: 'decor-tree-a', x: -23, z: -12, rotY: 0, max: 4.2 },
    { url: '/assets/board/scene-decor/nature/tree_B.glb', name: 'decor-tree-b', x: 23, z: -12, rotY: Math.PI / 3, max: 4.2 },
    { url: '/assets/board/scene-decor/nature/tree.glb', name: 'decor-tree-main', x: -23, z: 12, rotY: Math.PI / 2, max: 4.2 },
    { url: '/assets/board/scene-decor/nature/hill_treeA.glb', name: 'decor-hill-tree-a', x: -23, z: 0, rotY: 0, max: 5.0 },
    { url: '/assets/board/scene-decor/nature/hill_treeB.glb', name: 'decor-hill-tree-b', x: 23, z: 0, rotY: Math.PI, max: 5.0 },
    { url: '/assets/board/scene-decor/nature/Mountain_A.glb', name: 'decor-mountain', x: 0, z: -24, rotY: 0, max: 6.0 },
    { url: '/assets/board/scene-decor/nature/Rock_A.glb', name: 'decor-rock-a', x: -16, z: 22, rotY: 0, max: 2.0 },
    { url: '/assets/board/scene-decor/nature/bush_large.glb', name: 'decor-bush', x: 16, z: 22, rotY: Math.PI / 2, max: 2.0 },
    { url: '/assets/board/scene-decor/nature/grass.glb', name: 'decor-grass', x: 0, z: 23, rotY: 0, max: 1.8 },
    { url: '/assets/board/scene-decor/props/building_tarven_blue.glb', name: 'decor-blue-tavern', x: -22, z: -22, rotY: Math.PI / 4, max: 4.8 },
    { url: '/assets/board/scene-decor/props/building_well_blue.glb', name: 'decor-blue-well', x: 22, z: -22, rotY: -Math.PI / 4, max: 2.6 },
    { url: '/assets/board/scene-decor/props/barrel.glb', name: 'decor-barrel', x: -16, z: -20, rotY: 0, max: 1.5 },
    { url: '/assets/board/scene-decor/props/Crate_A_big.glb', name: 'decor-crate', x: 16, z: -20, rotY: Math.PI / 2, max: 1.5 },
    { url: '/assets/board/scene-decor/props/Fence_wood.glb', name: 'decor-wood-fence', x: -22, z: 18, rotY: Math.PI / 2, max: 3.4 },
    { url: '/assets/board/scene-decor/props/Fence_stone.glb', name: 'decor-stone-fence', x: 22, z: 18, rotY: -Math.PI / 2, max: 3.4 },
    { url: '/assets/board/scene-decor/props/flag_blue.glb', name: 'decor-blue-flag', x: 0, z: 24, rotY: 0, max: 2.4 },
    { url: '/assets/board/scene-decor/props/tourch.glb', name: 'decor-torch', x: -16, z: 20, rotY: 0, max: 1.8 },
    { url: '/assets/board/scene-decor/village-details/building_home_A.glb', name: 'decor-home-a', x: -22, z: 22, rotY: Math.PI / 4, max: 4.0 },
    { url: '/assets/board/scene-decor/village-details/building_home_b.glb', name: 'decor-home-b', x: 22, z: 22, rotY: -Math.PI / 4, max: 4.0 },
    { url: '/assets/board/scene-decor/village-details/market_stall_blue.glb', name: 'decor-market-stall-blue', x: -19, z: -8, rotY: Math.PI / 2, max: 3.0 },
    { url: '/assets/board/scene-decor/village-details/market_stall_red.glb', name: 'decor-market-stall-red', x: 19, z: 8, rotY: -Math.PI / 2, max: 3.0 },
    { url: '/assets/board/scene-decor/village-details/bench.glb', name: 'decor-village-bench', x: -18, z: 8, rotY: 0, max: 1.8 },
    { url: '/assets/board/scene-decor/village-details/signpost.glb', name: 'decor-village-signpost', x: 18, z: -8, rotY: Math.PI, max: 2.2 },
  ] as const;

  const sceneDecorLoader = new GLTFLoader();
  for (const module of sceneDecorModules) {
    sceneDecorLoader.load(
      module.url,
      (gltf) => {
        if (frameGroup.parent !== boardGroup) return;
        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
        model.position.sub(center);
        const scale = module.max / maxDimension;
        const scenic = new THREE.Group();
        scenic.name = module.name;
        scenic.rotation.y = module.rotY;
        scenic.scale.setScalar(scale);
        scenic.position.set(module.x, 0.42 + (size.y * scale) / 2, module.z);
        scenic.add(model);
        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          trackGeo(mesh.geometry);
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => trackMat(material));
        });
        frameGroup.add(scenic);
      },
      undefined,
      (error) => console.warn(`Optional scene decor asset failed: ${module.url}`, error)
    );
  }

  boardGroup.add(frameGroup);
}
