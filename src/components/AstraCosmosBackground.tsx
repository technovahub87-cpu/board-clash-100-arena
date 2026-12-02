import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Shared Astra Roll cosmic scene for the main menu. */
export const AstraCosmosBackground: React.FC<{ variant?: 'background' | 'emblem' | 'starfield' }> = ({ variant = 'background' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    const scene = new THREE.Scene();
    if (variant === 'starfield') scene.background = new THREE.Color(0x03091d);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, variant === 'emblem' ? 5.2 : 8.8);
    scene.add(new THREE.AmbientLight(0x9bbdff, 1.55));
    if (variant !== 'starfield') { const gold = new THREE.PointLight(0xffd47b, 78, 25); gold.position.set(3, 4, 5); scene.add(gold); }
    const cyan = new THREE.PointLight(0x27cfff, variant === 'starfield' ? 105 : 58, 22); cyan.position.set(-4, -2, 3); scene.add(cyan);
    if (variant !== 'starfield') { const violet = new THREE.PointLight(0x875cff, 45, 20); violet.position.set(2, -4, -2); scene.add(violet); }

    const hero = new THREE.Group(); scene.add(hero);
    if (variant === 'emblem') hero.scale.setScalar(0.68);
    if (variant !== 'starfield') {
      const die = new THREE.Mesh(
        new RoundedBoxGeometry(2.05, 2.05, 2.05, 7, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xffd36b, metalness: 0.48, roughness: 0.22, emissive: 0x6a3100, emissiveIntensity: 0.25 })
      );
      hero.add(die);
    }
    const pipMaterial = new THREE.MeshStandardMaterial({ color: 0x14234b, metalness: 0.2, roughness: 0.3 });
    const pips: [number,number,number][] = [[-.45,.45,1.04],[.45,-.45,1.04],[0,0,1.04],[-1.04,.45,.45],[-1.04,0,0],[-1.04,-.45,-.45],[1.04,.45,.45],[1.04,-.45,-.45],[.45,1.04,.45],[-.45,1.04,-.45],[.45,-1.04,.45],[-.45,-1.04,-.45]];
    if (variant !== 'starfield') pips.forEach(([x,y,z]) => { const pip = new THREE.Mesh(new THREE.SphereGeometry(.095,14,10), pipMaterial); pip.position.set(x,y,z); hero.add(pip); });
    let orbitA: THREE.Mesh | null = null;
    let orbitB: THREE.Mesh | null = null;
    if (variant !== 'starfield') {
      orbitA = new THREE.Mesh(new THREE.TorusGeometry(2.0,.022,10,112), new THREE.MeshBasicMaterial({color:0x56dfff,transparent:true,opacity:.72}));
      orbitA.rotation.set(1.12,.32,0); hero.add(orbitA);
      orbitB = new THREE.Mesh(new THREE.TorusGeometry(2.35,.014,8,112), new THREE.MeshBasicMaterial({color:0xffcf70,transparent:true,opacity:.6}));
      orbitB.rotation.set(.48,-.65,0); hero.add(orbitB);
    }

    const count = variant === 'emblem' ? 0 : variant === 'starfield' ? 720 : 230;
    const positions = new Float32Array(count*3);
    for(let i=0;i<count;i++){ positions[i*3]=(Math.random()-.5)*(variant === 'starfield' ? 30 : 17); positions[i*3+1]=(Math.random()-.5)*(variant === 'starfield' ? 22 : 13); positions[i*3+2]=(Math.random()-.5)*8-2; }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const stars = new THREE.Points(starGeometry,new THREE.PointsMaterial({color:variant === 'starfield' ? 0xe4f3ff : 0xb8dcff,size:variant === 'starfield' ? .042 : .025,transparent:true,opacity:variant === 'starfield' ? .95 : .82,sizeAttenuation:true}));
    scene.add(stars);

    const resize = () => {
      const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight);
      renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas); resize();
    let frame=0, raf=0;
    const animate=()=>{ raf=requestAnimationFrame(animate); frame+=.009; if (variant !== 'starfield') { hero.rotation.y=Math.sin(frame*.7)*.2+frame*.13; hero.rotation.x=Math.sin(frame*.55)*.1; if (orbitA) orbitA.rotation.z=frame*.25; if (orbitB) orbitB.rotation.z=-frame*.18; hero.position.y=Math.sin(frame*1.3)*.1; } stars.rotation.y=frame*.01; if (variant === 'starfield') (stars.material as THREE.PointsMaterial).opacity=.78+Math.sin(frame*1.7)*.16; renderer.render(scene,camera); };
    animate();
    return ()=>{ cancelAnimationFrame(raf); observer.disconnect(); scene.traverse(o=>{ if(o instanceof THREE.Mesh || o instanceof THREE.Points){ o.geometry.dispose(); const mat=o.material; if(Array.isArray(mat))mat.forEach(x=>x.dispose()); else mat.dispose(); }}); renderer.dispose(); };
  }, []);

  return <canvas ref={canvasRef} className={variant === 'emblem' ? 'astra-brand-dice-canvas' : variant === 'starfield' ? 'astra-starfield-canvas' : 'astra-menu-three-canvas'} aria-hidden="true" />;
};
