import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TokenSkin } from '../types/game';
import { createGuardianTokenMesh } from '../three/tokenModels';

interface TokenInspectionModalProps {
  skin: TokenSkin;
  unlocked: boolean;
  canAfford: boolean;
  equipped: boolean;
  onClose: () => void;
  onUnlock: () => void;
  onEquip: () => void;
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
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(3.25, 2.15, 4.35);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = false;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xc8e7ff, 0x10132e, 1.45));
    const key = new THREE.DirectionalLight(0xffe8bf, 3.0);
    key.position.set(3.5, 5, 4); scene.add(key);
    const rim = new THREE.PointLight(skin.primaryHex, 22, 12);
    rim.position.set(-3, 1.8, -2); scene.add(rim);
    const fill = new THREE.PointLight(skin.accentHex, 15, 10);
    fill.position.set(2, -0.5, 3); scene.add(fill);

    const model = createGuardianTokenMesh(skin.id, skin.primaryHex, skin.accentHex);
    model.position.y = -0.12;
    scene.add(model);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 3.1;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = 0.42;
    controls.maxPolarAngle = 2.35;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.05;

    let raf = 0;
    let disposed = false;
    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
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
      observer.disconnect();
      controls.dispose();
      scene.remove(model);
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m)=>m.dispose());
        else if (mesh.material) mesh.material.dispose();
      });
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
              <button type="button" onClick={onEquip}>EQUIP GUARDIAN</button>
            ) : (
              <button type="button" onClick={onUnlock} disabled={!canAfford}>
                {canAfford ? 'UNLOCK · ' + skin.cost.toLocaleString() + ' COINS' : 'NEED ' + skin.cost.toLocaleString() + ' COINS'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
