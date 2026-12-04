import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TokenSkin, TokenStyleId } from '../types/game';

// Add each future GLB here. Public files are served from the /assets URL.
// The first uploaded asset currently lives at public/assets/african-lion.glb.
const TOKEN_ASSET_PATHS: Partial<Record<TokenStyleId, string>> = {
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

interface TokenInspectionModalProps {
  skin: TokenSkin;
  unlocked: boolean;
  canAfford: boolean;
  equipped: boolean;
  onClose: () => void;
  onUnlock: () => void;
  onEquip: () => void;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => {
      if (!material) return;
      Object.values(material).forEach((value) => {
        const texture = value as THREE.Texture;
        if (texture?.isTexture) texture.dispose();
      });
      material.dispose();
    });
  });
}

function prepareImportedModel(source: THREE.Object3D): THREE.Group {
  const modelRoot = new THREE.Group();
  const bounds = new THREE.Box3().setFromObject(source);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const height = Math.max(size.y, 0.001);
  // Keep a consistent inspection size with enough headroom for full 360° rotation.
  const scale = THREE.MathUtils.clamp(2.5 / height, 0.001, 100);

  // Center the asset on the inspection plinth and place its feet at ground level.
  source.position.x -= center.x;
  source.position.y -= bounds.min.y;
  source.position.z -= center.z;

  source.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    const originals = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgraded = originals.map((original) => {
      const material = original.clone() as THREE.MeshStandardMaterial;
      if ('metalness' in material) material.metalness = Math.max(material.metalness ?? 0, 0.28);
      if ('roughness' in material) material.roughness = THREE.MathUtils.clamp(material.roughness ?? 0.35, 0.16, 0.42);
      if ('clearcoat' in material) {
        (material as THREE.MeshPhysicalMaterial).clearcoat = Math.max((material as THREE.MeshPhysicalMaterial).clearcoat, 0.72);
        (material as THREE.MeshPhysicalMaterial).clearcoatRoughness = 0.12;
      }
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap']) {
        const texture = (material as unknown as Record<string, unknown>)[key] as THREE.Texture | null;
        if (texture?.isTexture) {
          if (key === 'map' || key === 'emissiveMap') texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = Math.min(4, texture.anisotropy || 1);
        }
      }
      material.needsUpdate = true;
      return material;
    });
    mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
  });

  modelRoot.add(source);
  modelRoot.scale.setScalar(scale);
  // The source has already been shifted so its lowest point is Y=0.
  // Seat the paws just onto the top of the circular plinth (top surface = -0.085).
  modelRoot.position.y = -0.078;
  return modelRoot;
}

export const TokenInspectionModal: React.FC<TokenInspectionModalProps> = ({
  skin, unlocked, canAfford, equipped, onClose, onUnlock, onEquip,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07152f);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(3.25, 2.2, 4.65);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xc8e7ff, 0x10132e, 1.35));
    const key = new THREE.DirectionalLight(0xffe8bf, 3.1);
    key.position.set(3.5, 5, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 15;
    key.shadow.bias = -0.0003;
    scene.add(key);

    const rim = new THREE.PointLight(skin.primaryHex, 18, 12);
    rim.position.set(-3, 1.8, -2);
    scene.add(rim);
    const fill = new THREE.PointLight(skin.accentHex, 12, 10);
    fill.position.set(2, -0.5, 3);
    scene.add(fill);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 48),
      new THREE.MeshStandardMaterial({
        color: 0x14294a,
        metalness: 0.72,
        roughness: 0.3,
        transparent: true,
        opacity: 0.78,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.085;
    floor.receiveShadow = true;
    scene.add(floor);

    // Never show the legacy sculpted avatar while the imported GLB is loading.
    const loadingLabel = document.createElement('div');
    loadingLabel.textContent = 'LOADING ' + skin.name.toUpperCase() + '…';
    Object.assign(loadingLabel.style, {
      position: 'absolute', inset: '0', display: 'grid', placeItems: 'center',
      color: '#b9d9ff', fontSize: '12px', fontWeight: '700', letterSpacing: '0.16em',
      textAlign: 'center', pointerEvents: 'none', zIndex: '2',
    });
    mount.style.position = 'relative';
    mount.appendChild(loadingLabel);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.82, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 4.35;
    controls.maxDistance = 7.6;
    controls.minPolarAngle = 0.42;
    controls.maxPolarAngle = 2.35;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    let importedModel: THREE.Group | null = null;
    let raf = 0;
    let disposed = false;

    const assetPath = TOKEN_ASSET_PATHS[skin.id];
    if (assetPath) {
      const loader = new GLTFLoader();
      loader.loadAsync(assetPath).then((gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        importedModel = prepareImportedModel(gltf.scene);
        scene.add(importedModel);
        loadingLabel.remove();
        controls.target.set(0, 0.78, 0);
        controls.update();
      }).catch((error) => {
        loadingLabel.textContent = skin.name.toUpperCase() + ' COULD NOT LOAD';
        console.warn('Token GLB could not be loaded:', assetPath, error);
      });
    }

    let resizeObserver: ResizeObserver | null = null;
    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(mount);
    }
    resize();

    const render = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    render();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      controls.dispose();
      loadingLabel.remove();
      if (importedModel) {
        scene.remove(importedModel);
        disposeObject3D(importedModel);
      }
      scene.remove(floor);
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [skin.id, skin.primaryHex, skin.accentHex]);

  return (
    <div className="token-inspect-backdrop" role="dialog" aria-modal="true" aria-label={skin.name + ' 360 degree inspection'}>
      <div className="token-inspect-panel">
        <div className="token-inspect-heading">
          <div>
            <span className="token-inspect-kicker">ASTRA RELIC ARCHIVE · 360° VIEW</span>
            <h3>{skin.name}</h3>
            <p>{skin.subtitle}</p>
          </div>
          <button type="button" className="token-inspect-close" onClick={onClose} aria-label="Close inspection">×</button>
        </div>
        <div className="token-inspect-stage">
          <div className="token-inspect-canvas" ref={mountRef} />
          <div className="token-inspect-hint">DRAG TO ROTATE · AUTO SPIN</div>
        </div>
        <div className="token-inspect-details">
          <div className="token-inspect-power">
            <span>SIGNATURE POWER</span>
            <strong>{skin.powerName}</strong>
            <p>{skin.powerDescription}</p>
          </div>
          <div className="token-inspect-actions">
            {equipped ? (
              <span className="token-inspect-equipped">✓ EQUIPPED</span>
            ) : unlocked ? (
              <button type="button" onClick={onEquip} style={{ background: 'linear-gradient(120deg,#f7c85b,#ffe6a1)', color: '#241607' }}>EQUIP GUARDIAN</button>
            ) : (
              <button
                type="button"
                onClick={onUnlock}
                disabled={!canAfford}
                style={canAfford
                  ? { background: 'linear-gradient(120deg,#f7c85b,#ffe6a1)', color: '#241607', opacity: 1 }
                  : { background: '#263a5d', color: '#f8fafc', opacity: 1, border: '1px solid #6d83a8' }}
              >
                {canAfford ? 'UNLOCK · ' + skin.cost.toLocaleString() + ' COINS' : 'NEED ' + skin.cost.toLocaleString() + ' COINS'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
