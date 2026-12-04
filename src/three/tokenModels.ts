import * as THREE from 'three';
import { TokenStyleId } from '../types/game';

export function createGuardianTokenMesh(
  style: TokenStyleId,
  primaryHex: number,
  accentHex: number
): THREE.Group {
  const root = new THREE.Group();
  const crystal = new THREE.MeshPhysicalMaterial({
    color: primaryHex, emissive: primaryHex, emissiveIntensity: 0.16,
    roughness: 0.13, metalness: 0.42, clearcoat: 1, clearcoatRoughness: 0.055,
    iridescence: 0.72, iridescenceIOR: 1.32, iridescenceThicknessRange: [180, 520],
  });
  const bright = new THREE.MeshPhysicalMaterial({
    color: accentHex, emissive: accentHex, emissiveIntensity: 0.22,
    roughness: 0.12, metalness: 0.72, clearcoat: 1, clearcoatRoughness: 0.04,
  });
  const shadow = new THREE.MeshStandardMaterial({ color: 0x10182d, metalness: 0.72, roughness: 0.24 });
  const darkGem = new THREE.MeshPhysicalMaterial({
    color: 0x14223e, emissive: primaryHex, emissiveIntensity: 0.24,
    metalness: 0.55, roughness: 0.17, clearcoat: 1,
  });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number,number,number], r: [number,number,number] = [0,0,0], scale: [number,number,number] = [1,1,1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p); m.rotation.set(...r); m.scale.set(...scale);
    m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
  };
  const shard = (p: [number,number,number], s: [number,number,number], r: [number,number,number] = [0,0,0], mat: THREE.Material = bright) =>
    add(new THREE.TetrahedronGeometry(0.34, 0), mat, p, r, s);
  const gem = (p: [number,number,number], s: [number,number,number], mat: THREE.Material = crystal, detail = 0) =>
    add(new THREE.IcosahedronGeometry(0.38, detail), mat, p, [0.16,0.22,0.08], s);
  const wing = (side: number, y: number, mat: THREE.Material, spread = 1) => {
    const g = new THREE.BufferGeometry();
    const v = new Float32Array([
      side*0.18,y,0, side*0.72,y+0.30*spread,-0.08, side*1.18,y+0.48*spread,-0.12,
      side*0.18,y,0, side*1.18,y+0.48*spread,-0.12, side*0.78,y-0.28*spread,-0.02,
      side*0.78,y-0.28*spread,-0.02, side*1.18,y+0.48*spread,-0.12, side*1.28,y-0.36*spread,-0.08,
    ]);
    g.setAttribute('position', new THREE.BufferAttribute(v,3)); g.computeVertexNormals();
    return add(g,mat,[0,0,0],[0,0,side*0.08],[1,1,1]);
  };

  // A faceted, flattened relic plinth replaces the old round token pedestal.
  add(new THREE.DodecahedronGeometry(0.57,0), bright, [0,0.12,0], [0.08,0.2,0], [1,0.19,1]);
  add(new THREE.DodecahedronGeometry(0.47,0), shadow, [0,0.19,0], [0,0.12,0], [1,0.12,1]);

  switch (style) {
    case 'savanna_lion': {
      gem([0,0.78,0.02],[0.88,1.05,0.68],crystal);
      const mane = new THREE.IcosahedronGeometry(0.55,0);
      for(let i=0;i<12;i++){const a=i*Math.PI/6; add(mane,bright,[Math.cos(a)*0.37,0.83+Math.sin(a)*0.34,0.02],[0,0,-a],[0.66,0.9,0.48]);}
      gem([0,1.13,0.27],[0.62,0.68,0.48],bright);
      gem([0,0.91,0.55],[0.38,0.22,0.26],crystal);
      shard([-0.25,1.43,0.12],[0.42,0.52,0.42],[0,0,0.35]);
      shard([0.25,1.43,0.12],[0.42,0.52,0.42],[0,0,-0.35]);
      break;
    }
    case 'swift_fox': {
      gem([0,0.72,0],[0.72,1.18,0.62],crystal);
      gem([0,1.12,0.28],[0.52,0.58,0.52],bright);
      shard([-0.27,1.55,0.05],[0.42,1.0,0.38],[0,0,0.2],crystal);
      shard([0.27,1.55,0.05],[0.42,1.0,0.38],[0,0,-0.2],crystal);
      shard([0,1.02,0.62],[0.28,0.28,1.1],[Math.PI/2,0,0],bright);
      shard([0,0.48,-0.58],[0.54,1.35,0.58],[0.8,0,0],bright);
      shard([0.08,0.7,-0.96],[0.42,0.72,0.42],[0.6,0.2,0],crystal);
      shard([-0.32,0.68,-0.28],[0.3,0.66,0.3],[0.4,0,0.5],bright);
      break;
    }
    case 'crown_rook': {
      const block = new THREE.BoxGeometry(0.66,0.78,0.66,2,2,2);
      add(block,crystal,[0,0.78,0],[0,Math.PI/4,0],[1,1,1]);
      add(new THREE.BoxGeometry(0.92,0.16,0.92),bright,[0,1.2,0],[0,Math.PI/4,0]);
      for(let i=0;i<4;i++){const a=i*Math.PI/2; add(new THREE.BoxGeometry(0.24,0.34,0.24),bright,[Math.cos(a)*0.34,1.42,Math.sin(a)*0.34],[0,a,0]);}
      gem([0,1.55,0],[0.46,0.58,0.46],bright);
      for(let i=0;i<4;i++){const a=i*Math.PI/2; shard([Math.cos(a)*0.43,0.62,Math.sin(a)*0.43],[0.35,0.55,0.35],[0,a,0],crystal);}
      break;
    }
    case 'sky_dragon': {
      gem([0,0.78,0],[0.7,1.1,0.66],crystal);
      gem([0,1.28,0.28],[0.52,0.48,0.58],bright);
      wing(-1,0.96,bright,1.25); wing(1,0.96,crystal,1.25);
      for(let i=0;i<4;i++) shard([0,1.42-i*0.2,-0.2-i*0.12],[0.34,0.72,0.34],[0.45,0,0],bright);
      shard([-0.2,1.58,0.08],[0.3,0.75,0.3],[0,0,0.35],crystal);
      shard([0.2,1.58,0.08],[0.3,0.75,0.3],[0,0,-0.35],crystal);
      break;
    }
    case 'titan_golem': {
      gem([0,0.82,0],[1.05,1.05,0.84],crystal);
      gem([0,1.35,0.12],[0.72,0.72,0.7],bright);
      gem([-0.55,0.92,0],[0.72,0.82,0.72],bright);
      gem([0.55,0.92,0],[0.72,0.82,0.72],crystal);
      gem([-0.3,0.28,0],[0.42,0.72,0.48],shadow);
      gem([0.3,0.28,0],[0.42,0.72,0.48],shadow);
      for(let i=0;i<5;i++) shard([-0.55+i*0.27,1.62-(i%2)*0.12,-0.08],[0.35,0.65,0.35],[0,0,(i-2)*0.18],bright);
      break;
    }
    case 'solar_phoenix': {
      gem([0,0.82,0],[0.58,1.1,0.56],crystal);
      gem([0,1.38,0.18],[0.42,0.48,0.42],bright);
      wing(-1,0.98,bright,1.42); wing(1,0.98,bright,1.42);
      for(let i=0;i<5;i++){const x=(i-2)*0.19; shard([x,0.35-i*0.03,-0.56],[0.34,1.2,0.32],[0.7,0,0],i%2?crystal:bright);}
      shard([-0.16,1.7,0],[0.26,0.7,0.26],[0,0,0.25],bright);
      shard([0.16,1.7,0],[0.26,0.7,0.26],[0,0,-0.25],crystal);
      break;
    }
    case 'storm_falcon': {
      gem([0,0.84,0.02],[0.56,1.28,0.52],crystal);
      gem([0,1.28,0.28],[0.44,0.55,0.42],bright);
      shard([0,1.08,0.66],[0.22,0.22,0.9],[Math.PI/2,0,0],bright);
      wing(-1,1.0,crystal,0.95); wing(1,1.0,bright,0.95);
      for(let i=0;i<3;i++){shard([-0.18-i*0.04,1.55-i*0.16,-0.08],[0.24,0.72,0.28],[0,0,0.18],bright); shard([0.18+i*0.04,1.55-i*0.16,-0.08],[0.24,0.72,0.28],[0,0,-0.18],crystal);}
      break;
    }
    case 'abyss_hydra': {
      gem([0,0.62,-0.04],[0.94,0.88,0.8],darkGem);
      for(let i=0;i<3;i++){
        const x=(i-1)*0.38;
        gem([x,1.08,0.02],[0.42,0.86,0.42],i===1?bright:crystal);
        gem([x,1.58,0.18],[0.48,0.5,0.46],bright);
        shard([x-0.13,1.88,0.12],[0.22,0.66,0.22],[0,0,0.25],crystal);
        shard([x+0.13,1.88,0.12],[0.22,0.66,0.22],[0,0,-0.25],crystal);
      }
      for(let i=0;i<5;i++) shard([-0.48+i*0.24,0.55,-0.42],[0.22,0.54,0.22],[0.5,0,0],bright);
      break;
    }
    case 'astral_wolf': {
      gem([0,0.76,-0.02],[0.78,1.0,0.6],crystal);
      gem([0,1.25,0.28],[0.58,0.58,0.6],bright);
      shard([-0.28,1.68,0.06],[0.38,0.94,0.36],[0,0,0.32],crystal);
      shard([0.28,1.68,0.06],[0.38,0.94,0.36],[0,0,-0.32],crystal);
      shard([0,1.08,0.7],[0.25,0.24,0.84],[Math.PI/2,0,0],bright);
      for(let i=0;i<7;i++){const a=(i/7)*Math.PI*2; shard([Math.cos(a)*0.46,0.86+Math.sin(a)*0.34,-0.12],[0.24,0.56,0.24],[0,0,-a],i%2?bright:crystal);}
      break;
    }
    case 'chrono_monarch': {
      gem([0,0.83,0],[0.7,1.12,0.66],crystal);
      gem([0,1.38,0.12],[0.58,0.58,0.52],bright);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72,0.055,8,32),bright);
      halo.position.y=1.14; halo.rotation.x=Math.PI/2.7; halo.rotation.z=0.25; halo.castShadow=true; root.add(halo);
      for(let i=0;i<9;i++){const a=i*Math.PI*2/9; shard([Math.cos(a)*0.72,1.17+Math.sin(a)*0.26,Math.sin(a)*0.72],[0.2,0.48,0.2],[0,a,0],i%2?crystal:bright);}
      shard([0,1.9,0],[0.26,0.72,0.26],[0,0,0],bright);
      gem([0,0.5,0.42],[0.28,0.38,0.22],bright);
      break;
    }
  }

  // Small inset glints are shared; the main silhouettes above remain individually sculpted.
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  add(new THREE.OctahedronGeometry(0.055,0),glintMat,[-0.2,0.92,0.53]);
  add(new THREE.OctahedronGeometry(0.04,0),glintMat,[0.24,1.12,0.48]);
  root.scale.setScalar(1.08);
  root.traverse((o)=>{if((o as THREE.Mesh).isMesh){(o as THREE.Mesh).frustumCulled=true;}});
  return root;
}
