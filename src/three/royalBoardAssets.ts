import * as THREE from 'three';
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
 * Pillar 1A: Physically raised, beveled 3D champagne-gold numerals (1..100)
 * rendered across ALL 100 tiles using only 10 InstancedMesh draw calls ('0'..'9').
 */
export function buildRaisedGoldNumerals(
  tiles: TileData[],
  boardGroup: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const goldNumeralMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6cf68,
      emissive: 0x6b3e06,
      emissiveIntensity: 0.12,
      roughness: 0.24,
      metalness: 0.86,
      envMapIntensity: 0.72,
    })
  );

  // Also add a subtle dark obsidian-gold backing plate shadow just beneath each digit
  // using a second instanced pass? Not needed—the canvas tile top paints a recessed
  // dark sapphire/obsidian cartouche shadow directly under the center numeral bed,
  // while the real 3D mesh casts & catches directional specular bevel highlights.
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

    // Keep upper rows (70-100) generously scaled for mobile clarity while leaving
    // breathing room on special tiles for the top icon and bottom footer label.
    const scaleXY =
      str.length === 3
        ? isSpecial
          ? 0.56
          : 0.64
        : str.length === 2
        ? isSpecial
          ? 0.68
          : tile.number >= 70
          ? 0.88
          : 0.84
        : isSpecial
        ? 0.76
        : 0.96;
    const scaleDepth = isSpecial ? 0.88 : 1.0;

    let totalAdvance = 0;
    for (let c = 0; c < str.length; c++) {
      totalAdvance += DIGIT_ADVANCE[str[c]] ?? 0.71;
    }

    // Center the multi-digit string around tile.x
    let cursor = -totalAdvance * 0.5;
    // Special tiles have an icon at top (-Z) and badge at bottom (+Z),
    // so place the center digits cleanly inside the middle cartouche zone.
    const zOffset = isSpecial ? 0.04 : 0.02;

    for (let c = 0; c < str.length; c++) {
      const ch = str[c];
      const adv = DIGIT_ADVANCE[ch] ?? 0.71;
      const charCenter = (cursor + adv * 0.5) * scaleXY;
      cursor += adv;

      placements[ch].push({
        x: tile.x + charCenter,
        y: 0.342,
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
        depth: 0.068,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2,
      })
    );
    // Rotate -90° around X so glyph +Y points toward -Z (screen Up)
    // and extrusion depth (+Z) protrudes toward +Y (toward the camera).
    geo.rotateX(-Math.PI / 2);

    const inst = new THREE.InstancedMesh(geo, goldNumeralMat, items.length);
    inst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.frustumCulled = false;

    for (let k = 0; k < items.length; k++) {
      const p = items[k];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      // Note: because geometry was pre-rotated -90° X, local Z is height in board Y,
      // and local Y is depth along board Z. Scale (sx, sz, sy) sets width, height-relief, vertical-height.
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
 * Pillar 1B: Layered royal champagne-gold beveled outer bezels & corner brass studs
 * across ALL 100 tiles (2 InstancedMesh draw calls total).
 */
export function buildLayeredTileBezels(
  tiles: TileData[],
  boardGroup: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const bezelShape = createHollowRoundedRectShape(2.28, 2.28, 0.18, 2.02, 2.02, 0.11);
  const bezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2,
    })
  );
  bezelGeo.rotateX(Math.PI / 2);

  const goldBezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe4be67,
      emissive: 0x5c3a0a,
      emissiveIntensity: 0.1,
      roughness: 0.3,
      metalness: 0.8,
      envMapIntensity: 0.65,
    })
  );

  const bezelInst = new THREE.InstancedMesh(bezelGeo, goldBezelMat, tiles.length);
  bezelInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  bezelInst.receiveShadow = true;
  bezelInst.frustumCulled = false;

  const studGeo = trackGeo(new THREE.OctahedronGeometry(0.068, 0));
  const studMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf3d078,
      emissive: 0x4f320d,
      emissiveIntensity: 0.08,
      roughness: 0.26,
      metalness: 0.84,
      envMapIntensity: 0.7,
    })
  );
  const studInst = new THREE.InstancedMesh(studGeo, studMat, tiles.length * 4);
  studInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  studInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  let studIdx = 0;

  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    dummy.position.set(tile.x, 0.376, tile.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bezelInst.setMatrixAt(i, dummy.matrix);

    for (const cx of [-0.98, 0.98]) {
      for (const cz of [-0.98, 0.98]) {
        dummy.position.set(tile.x + cx, 0.405, tile.z + cz);
        dummy.rotation.set(0, Math.PI / 4, 0);
        dummy.scale.set(1, 0.65, 1);
        dummy.updateMatrix();
        studInst.setMatrixAt(studIdx++, dummy.matrix);
      }
    }
  }

  bezelInst.instanceMatrix.needsUpdate = true;
  bezelInst.computeBoundingSphere();
  studInst.instanceMatrix.needsUpdate = true;
  studInst.computeBoundingSphere();

  boardGroup.add(bezelInst, studInst);
}

/**
 * Pillar 2: Complete Royal Architectural Board Frame
 * Multi-layered sapphire & champagne-gold stepped cornice moldings, instanced dentil frieze,
 * brass corner/rail rivets, faceted sapphire gemstone settings, North royal crest crown,
 * and four sculpted royal corner bastions — strictly outside playable tile bounds (±13.32).
 */
export function buildRoyalBoardFrame(
  boardGroup: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const frameGroup = new THREE.Group();

  const royalGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3b859,
      emissive: 0x5c3908,
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 0.72,
    })
  );

  const antiqueGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb78428,
      emissive: 0x422605,
      emissiveIntensity: 0.12,
      roughness: 0.36,
      metalness: 0.78,
      envMapIntensity: 0.62,
    })
  );

  const sapphireMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d2754,
      emissive: 0x05132e,
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.56,
      envMapIntensity: 0.62,
    })
  );

  const deepChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x07142b,
      roughness: 0.52,
      metalness: 0.42,
      envMapIntensity: 0.45,
    })
  );

  const sapphireGemMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x26b4ff,
      emissive: 0x07569e,
      emissiveIntensity: 0.46,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.9,
    })
  );

  // 1. Deep backing chassis ring (spans inner 26.64 [±13.32] to outer 28.78 [±14.39])
  const chassisShape = createHollowRoundedRectShape(28.78, 28.78, 0.86, 26.64, 26.64, 0.36);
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

  // 2. Main inlaid Royal Sapphire fascia band (inner 26.74 to outer 28.54)
  const fasciaShape = createHollowRoundedRectShape(28.54, 28.54, 0.74, 26.74, 26.74, 0.34);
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
  const outerMoldingShape = createHollowRoundedRectShape(28.88, 28.88, 0.88, 28.18, 28.18, 0.64);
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
  const outerMoldingMesh = new THREE.Mesh(outerMoldingGeo, royalGoldMat);
  outerMoldingMesh.position.y = 0.54;
  outerMoldingMesh.castShadow = true;
  frameGroup.add(outerMoldingMesh);

  // 5. Instanced architectural dentil frieze blocks & brass rivets along the recessed sapphire channel
  const dentilGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.1, 0.22));
  const dentilInst = new THREE.InstancedMesh(dentilGeo, antiqueGoldMat, 128);
  dentilInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  dentilInst.frustumCulled = false;

  const rivetGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 0.08, 8));
  const rivetInst = new THREE.InstancedMesh(rivetGeo, royalGoldMat, 128);
  rivetInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  rivetInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  let dIdx = 0;
  let rIdx = 0;

  for (let side = 0; side < 4; side++) {
    for (let k = -15; k <= 15; k++) {
      // Leave center notch open for mid-side royal crest pediments
      if (Math.abs(k) <= 1) continue;
      const offset = k * 0.81;
      if (side === 0) {
        dummy.position.set(offset, 0.45, -13.84);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 1) {
        dummy.position.set(offset, 0.45, 13.84);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 2) {
        dummy.position.set(-13.84, 0.45, offset);
        dummy.rotation.set(0, Math.PI / 2, 0);
      } else {
        dummy.position.set(13.84, 0.45, offset);
        dummy.rotation.set(0, Math.PI / 2, 0);
      }
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(dIdx++, dummy.matrix);

      // Tiny flanking brass rivet on alternate slots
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

  // 6. Mid-Side Royal Crest Medallions with Faceted Sapphire Cabochons
  const crestBaseGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.2, 0.88));
  const crestWingGeo = trackGeo(new THREE.BoxGeometry(3.25, 0.13, 0.58));
  const bezelRingGeo = trackGeo(new THREE.TorusGeometry(0.34, 0.07, 10, 20));
  bezelRingGeo.rotateX(Math.PI / 2);
  const cabochonGeo = trackGeo(new THREE.OctahedronGeometry(0.3, 1));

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

    const bezel = new THREE.Mesh(bezelRingGeo, royalGoldMat);
    bezel.position.y = 0.62;

    const gem = new THREE.Mesh(cabochonGeo, sapphireGemMat);
    gem.scale.set(1.05, 0.55, 1.05);
    gem.position.y = 0.63;

    crest.add(base, wings, bezel, gem);

    // North Crown Finial above Tile 95-96
    if (side.isNorth) {
      for (const sx of [-0.66, -0.33, 0, 0.33, 0.66]) {
        const spire = new THREE.Mesh(crownSpireGeo, royalGoldMat);
        const hScale = sx === 0 ? 1.3 : Math.abs(sx) < 0.45 ? 0.96 : 0.7;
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

  // 7. Four Sculpted Royal Corner Bastions (stepped plinth -> fluted tower -> sapphire orb finial)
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

      const plinth = new THREE.Mesh(bastionPlinthGeo, sapphireMarbleMat);
      plinth.position.y = 0.46;
      plinth.castShadow = true;

      const collar = new THREE.Mesh(bastionCollarGeo, antiqueGoldMat);
      collar.position.y = 0.65;
      collar.castShadow = true;

      const shaft = new THREE.Mesh(bastionShaftGeo, sapphireMarbleMat);
      shaft.position.y = 0.94;
      shaft.castShadow = true;

      const midRing = new THREE.Mesh(bastionRingGeo, royalGoldMat);
      midRing.position.y = 0.94;

      const crown = new THREE.Mesh(bastionCrownGeo, royalGoldMat);
      crown.position.y = 1.24;
      crown.castShadow = true;

      for (let m = 0; m < 4; m++) {
        const ang = (m / 4) * Math.PI * 2 + Math.PI / 4;
        const merlon = new THREE.Mesh(merlonGeo, royalGoldMat);
        merlon.position.set(Math.cos(ang) * 0.4, 1.39, Math.sin(ang) * 0.4);
        merlon.rotation.y = ang;
        bastion.add(merlon);
      }

      const gem = new THREE.Mesh(bastionGemGeo, sapphireGemMat);
      gem.position.y = 1.54;
      gem.rotation.set(0.2, Math.PI / 4, 0.16);

      bastion.add(plinth, collar, shaft, midRing, crown, gem);
      bastion.position.set(cx, 0, cz);
      frameGroup.add(bastion);
    }
  }

  boardGroup.add(frameGroup);
}
