import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

interface SplashScreenProps { visible: boolean; onSkip: () => void; }

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!visible || !canvasRef.current) return;
    const canvas = canvasRef.current;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 8.5);

    scene.add(new THREE.AmbientLight(0x9bbdff, 1.8));
    const key = new THREE.PointLight(0xffd47b, 95, 24); key.position.set(3, 4, 5); scene.add(key);
    const cyan = new THREE.PointLight(0x27cfff, 70, 20); cyan.position.set(-4, -2, 3); scene.add(cyan);
    const violet = new THREE.PointLight(0x875cff, 55, 20); violet.position.set(2, -4, -2); scene.add(violet);

    const hero = new THREE.Group(); scene.add(hero);
    const dieMaterial = new THREE.MeshStandardMaterial({ color: 0xffd36b, metalness: 0.48, roughness: 0.22, emissive: 0x6a3100, emissiveIntensity: 0.28 });
    const die = new THREE.Mesh(new RoundedBoxGeometry(2.15, 2.15, 2.15, 7, 0.22), dieMaterial);
    hero.add(die);
    const pipMaterial = new THREE.MeshStandardMaterial({ color: 0x14234b, metalness: 0.25, roughness: 0.3 });
    const pipPositions: [number,number,number][] = [[-.48,.48,1.09],[.48,-.48,1.09],[0,0,1.09],[-1.09,.48,.48],[-1.09,0,0],[-1.09,-.48,-.48],[1.09,.48,.48],[1.09,-.48,-.48],[.48,1.09,.48],[-.48,1.09,-.48],[.48,-1.09,.48],[-.48,-1.09,-.48]];
    pipPositions.forEach(([x,y,z]) => { const pip = new THREE.Mesh(new THREE.SphereGeometry(.105,16,12), pipMaterial); pip.position.set(x,y,z); hero.add(pip); });
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x56dfff, transparent: true, opacity: .78 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05,.025,12,120), ringMaterial); ring.rotation.x = 1.12; ring.rotation.y = .32; hero.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.42,.012,8,120), new THREE.MeshBasicMaterial({color:0xffcf70,transparent:true,opacity:.65})); ring2.rotation.x = .48; ring2.rotation.y = -.65; hero.add(ring2);

    const starGeometry = new THREE.BufferGeometry();
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i=0;i<starCount;i++){ starPositions[i*3]=(Math.random()-.5)*15; starPositions[i*3+1]=(Math.random()-.5)*19; starPositions[i*3+2]=(Math.random()-.5)*8-2; }
    starGeometry.setAttribute('position',new THREE.BufferAttribute(starPositions,3));
    const stars = new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xb8dcff,size:.025,transparent:true,opacity:.8}));
    scene.add(stars);

    const resize = () => { const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight); renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); };
    window.addEventListener('resize',resize); resize();
    let frame=0; let raf=0;
    const animate=()=>{ raf=requestAnimationFrame(animate); frame+=.01; hero.rotation.y=Math.sin(frame*.7)*.22+frame*.16; hero.rotation.x=Math.sin(frame*.55)*.12; ring.rotation.z=frame*.28; ring2.rotation.z=-frame*.2; hero.position.y=Math.sin(frame*1.4)*.12; stars.rotation.y=frame*.012; renderer.render(scene,camera); };
    animate();
    return ()=>{ cancelAnimationFrame(raf); window.removeEventListener('resize',resize); scene.traverse(o=>{ if(o instanceof THREE.Mesh || o instanceof THREE.Points){ o.geometry.dispose(); const m=o.material; if(Array.isArray(m))m.forEach(x=>x.dispose()); else m.dispose(); }}); renderer.dispose(); };
  }, [visible]);

  if (!visible) return null;
  return (
    <main className="astra-splash-screen astra-portrait-splash astra-three-splash" aria-label="Astra Roll splash screen">
      <div className="astra-splash-nebula" aria-hidden="true"/>
      <canvas ref={canvasRef} className="astra-three-canvas" aria-hidden="true"/>
      <div className="astra-three-brand">
        <span className="astra-three-eyebrow">A LEGENDARY BOARD ADVENTURE</span>
        <h1><span>ASTRA</span><strong>ROLL</strong></h1>
        <div className="astra-three-tagline">ROLL <i>✦</i> MOVE <i>✦</i> CONQUER</div>
      </div>
      <div className="astra-splash-bottom">
        <div className="astra-three-promise">A UNIVERSE OF CHALLENGE AWAITS</div>
        <button type="button" className="astra-splash-start" onClick={onSkip}>
          ENTER THE ARENA <span aria-hidden="true">✦</span>
        </button>
        <div className="astra-splash-version">POWERED BY ADVENTURE <i>•</i> SEASON ONE</div>
      </div>
    </main>
  );
};
