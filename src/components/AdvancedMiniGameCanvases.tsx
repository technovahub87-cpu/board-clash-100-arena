import React, { useEffect, useRef } from 'react';
import { TokenSkin } from '../types/game';
import { MiniGameBonusEarned } from './ArcadeMiniGameCanvases';

interface AdvancedCanvasProps {
  active: boolean;
  timeLeft: number;
  skin: TokenSkin;
  onScoreDelta: (delta: number, comboCount: number, feedback: string, burstKind: 'coin' | 'fever' | 'vault' | 'hit', bonus?: MiniGameBonusEarned, extraTimeSec?: number) => void;
}

function prepare(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 520;
  const h = canvas.clientHeight || 260;
  const width = Math.round(w * dpr), height = Math.round(h * dpr);
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
function rounded(ctx: CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
}
function coin(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,glow:string){
  ctx.save();ctx.shadowColor=glow;ctx.shadowBlur=16;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#fbbf24';ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fff1a8';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(x,y,r*.63,0,Math.PI*2);ctx.strokeStyle='#b45309';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#78350f';ctx.font='900 '+(r*1.05)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('A',x,y+1);ctx.restore();
}

/* Ladder Sprint: alternate-foot climbing with an animated guardian marker. */
export const LadderSprintCanvas: React.FC<AdvancedCanvasProps> = ({active,skin,onScoreDelta}) => {
  const ref=useRef<HTMLCanvasElement|null>(null), cb=useRef(onScoreDelta), step=useRef(0), side=useRef(0), last=useRef(0);
  cb.current=onScoreDelta;
  useEffect(()=>{const canvas=ref.current;if(!canvas)return;let raf=0,alive=true;const draw=(now:number)=>{if(!alive)return;const p=prepare(canvas);if(!p)return;const {ctx,w,h}=p;const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#071a3b');g.addColorStop(1,'#0c3b46');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let i=0;i<44;i++){const x=(i*83)%w,y=(i*47)%h;ctx.fillStyle='rgba(186,230,253,.55)';ctx.fillRect(x,y,2,2);}
    const cx=w/2, top=34,bottom=h-22, ladderH=bottom-top;ctx.shadowColor='#22d3ee';ctx.shadowBlur=18;ctx.strokeStyle='#67e8f9';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cx-54,top);ctx.lineTo(cx-54,bottom);ctx.moveTo(cx+54,top);ctx.lineTo(cx+54,bottom);ctx.stroke();ctx.shadowBlur=0;
    for(let i=0;i<9;i++){const y=top+i*ladderH/8;ctx.strokeStyle=i%2?'#cbd5e1':'#fbbf24';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(cx-52,y);ctx.lineTo(cx+52,y);ctx.stroke();}
    const climb=Math.min(1,step.current/12), py=bottom-climb*ladderH;ctx.save();ctx.shadowColor=skin.badgeColor;ctx.shadowBlur=22;ctx.fillStyle=skin.badgeColor;ctx.beginPath();ctx.arc(cx,py-17,13,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#101827';ctx.beginPath();ctx.arc(cx-4,py-19,2,0,Math.PI*2);ctx.arc(cx+4,py-19,2,0,Math.PI*2);ctx.fill();ctx.strokeStyle=skin.badgeColor;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(cx,py-4);ctx.lineTo(cx,py+14);ctx.moveTo(cx,py+2);ctx.lineTo(cx-13,py+10);ctx.moveTo(cx,py+2);ctx.lineTo(cx+13,py+10);ctx.stroke();ctx.restore();
    coin(ctx,cx,top-4,12,'#fbbf24');rounded(ctx,16,14,132,28,9,'rgba(2,6,23,.62)','rgba(103,232,249,.45)');ctx.fillStyle='#cffafe';ctx.font='900 11px sans-serif';ctx.textAlign='left';ctx.fillText('ALTERNATE FEET',27,32);ctx.fillStyle='#fde68a';ctx.textAlign='right';ctx.fillText('STEP '+step.current+'/12',w-18,32);
    ctx.fillStyle='rgba(255,255,255,.7)';ctx.font='700 11px sans-serif';ctx.textAlign='center';ctx.fillText('TAP LEFT · RIGHT · LEFT · RIGHT',cx,h-8);raf=requestAnimationFrame(draw);};if(active){step.current=0;side.current=0;raf=requestAnimationFrame(draw);}return()=>{alive=false;cancelAnimationFrame(raf);};},[active,skin]);
  const tap=(x:number,el:HTMLCanvasElement)=>{const rect=el.getBoundingClientRect(),left=x<rect.left+rect.width/2?0:1;if(left!==side.current){cb.current(-1,0,'Alternate left and right feet!','hit');return;}side.current=1-side.current;step.current++;cb.current(1,Math.min(5,step.current),'Perfect step! Keep climbing!','coin');};
  return <canvas ref={ref} onPointerDown={e=>tap(e.clientX,e.currentTarget)} className="h-60 sm:h-64 w-full rounded-xl border-2 border-cyan-400/50 cursor-pointer touch-none block" />;
};

/* Warp Portal: identify and activate the live cyan portal before it shifts. */
export const WarpPortalCanvas: React.FC<AdvancedCanvasProps> = ({active,skin,onScoreDelta}) => {
  const ref=useRef<HTMLCanvasElement|null>(null),cb=useRef(onScoreDelta),target=useRef(1),pulse=useRef(0),last=useRef(0);cb.current=onScoreDelta;
  useEffect(()=>{const canvas=ref.current;if(!canvas)return;let raf=0,alive=true;const draw=(now:number)=>{if(!alive)return;const p=prepare(canvas);if(!p)return;const {ctx,w,h}=p;pulse.current=now/420;const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#081b45');bg.addColorStop(.55,'#17124c');bg.addColorStop(1,'#06172c');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){const x=w*(.22+i*.28),y=h*.52,live=i===target.current,r=38+Math.sin(pulse.current+i)*4;ctx.save();ctx.translate(x,y);ctx.shadowColor=live?'#22d3ee':'#8b5cf6';ctx.shadowBlur=live?28:12;ctx.strokeStyle=live?'#67e8f9':'#8b5cf6';ctx.lineWidth=live?7:4;for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(0,0,r-k*9,r*.72-k*6,pulse.current*.16+k*.18,0,Math.PI*2);ctx.stroke();}ctx.shadowBlur=0;ctx.fillStyle=live?'rgba(34,211,238,.24)':'rgba(139,92,246,.13)';ctx.beginPath();ctx.ellipse(0,0,r*.62,r*.43,0,0,Math.PI*2);ctx.fill();if(live){ctx.fillStyle='#cffafe';ctx.font='900 12px sans-serif';ctx.textAlign='center';ctx.fillText('TARGET',0,5);}ctx.restore();}
    rounded(ctx,16,14,145,28,9,'rgba(2,6,23,.65)','rgba(34,211,238,.5)');ctx.fillStyle='#a5f3fc';ctx.font='900 11px sans-serif';ctx.textAlign='left';ctx.fillText('WARP SEQUENCE',27,32);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='800 12px sans-serif';ctx.fillText('TAP THE GLOWING CYAN GATE',w/2,h-14);raf=requestAnimationFrame(draw);};if(active){target.current=1;raf=requestAnimationFrame(draw);}return()=>{alive=false;cancelAnimationFrame(raf);};},[active,skin]);
  const tap=(x:number,el:HTMLCanvasElement)=>{const rect=el.getBoundingClientRect(),slot=Math.max(0,Math.min(2,Math.floor(((x-rect.left)/rect.width)*3)));if(slot===target.current){target.current=Math.floor(Math.random()*3);cb.current(1,2,'Portal synchronized! Warp charge +1','vault');}else cb.current(-1,0,'Wrong gate! Follow the cyan signal.','hit');};
  return <canvas ref={ref} onPointerDown={e=>tap(e.clientX,e.currentTarget)} className="h-60 sm:h-64 w-full rounded-xl border-2 border-blue-400/55 cursor-pointer touch-none block" />;
};

/* Coin Rush: collect falling relic coins and gems; the canvas handles hit testing. */
export const CoinRushCanvas: React.FC<AdvancedCanvasProps> = ({active,skin,onScoreDelta}) => {
  const ref=useRef<HTMLCanvasElement|null>(null),cb=useRef(onScoreDelta),items=useRef<Array<{x:number;y:number;r:number;v:number;kind:number}>>([]),lastSpawn=useRef(0),lastTime=useRef(0),combo=useRef(0);cb.current=onScoreDelta;
  useEffect(()=>{const canvas=ref.current;if(!canvas)return;let raf=0,alive=true;const draw=(now:number)=>{if(!alive)return;const p=prepare(canvas);if(!p)return;const {ctx,w,h}=p;const dt=Math.min(.04,(now-lastTime.current)/1000||.016);lastTime.current=now;const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#241344');bg.addColorStop(.55,'#10264a');bg.addColorStop(1,'#092b37');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    if(now-lastSpawn.current>630){items.current.push({x:24+Math.random()*(w-48),y:-20,r:Math.random()>.83?15:12,v:85+Math.random()*80,kind:Math.random()>.86?1:0});lastSpawn.current=now;}
    items.current=items.current.filter(it=>it.y<h+30);items.current.forEach(it=>{it.y+=it.v*dt;if(it.kind===1){ctx.save();ctx.shadowColor='#67e8f9';ctx.shadowBlur=20;ctx.fillStyle='#67e8f9';ctx.beginPath();ctx.moveTo(it.x,it.y-it.r);ctx.lineTo(it.x+it.r*.75,it.y);ctx.lineTo(it.x,it.y+it.r);ctx.lineTo(it.x-it.r*.75,it.y);ctx.closePath();ctx.fill();ctx.restore();}else coin(ctx,it.x,it.y,it.r,'#fbbf24');});
    rounded(ctx,16,14,120,28,9,'rgba(2,6,23,.62)','rgba(251,191,36,.48)');ctx.fillStyle='#fde68a';ctx.font='900 11px sans-serif';ctx.textAlign='left';ctx.fillText('TREASURE RAIN',27,32);ctx.fillStyle='rgba(255,255,255,.75)';ctx.textAlign='center';ctx.font='800 12px sans-serif';ctx.fillText('TAP COINS · DIAMONDS ARE WORTH MORE',w/2,h-12);raf=requestAnimationFrame(draw);};if(active){items.current=[];lastSpawn.current=0;lastTime.current=performance.now();combo.current=0;raf=requestAnimationFrame(draw);}return()=>{alive=false;cancelAnimationFrame(raf);};},[active,skin]);
  const tap=(x:number,y:number,el:HTMLCanvasElement)=>{const rect=el.getBoundingClientRect(),px=(x-rect.left)*el.clientWidth/rect.width,py=(y-rect.top)*el.clientHeight/rect.height;let hit=-1;for(let i=items.current.length-1;i>=0;i--){const it=items.current[i];if(Math.hypot(it.x-px,it.y-py)<it.r+18){hit=i;break;}}if(hit>=0){const item=items.current.splice(hit,1)[0];combo.current++;cb.current(item.kind?3:1,Math.min(8,combo.current),item.kind?'Diamond collected! +3':'Coin collected! +1','coin');}else{combo.current=0;cb.current(-1,0,'Missed the treasure!','hit');}};
  return <canvas ref={ref} onPointerDown={e=>tap(e.clientX,e.clientY,e.currentTarget)} className="h-60 sm:h-64 w-full rounded-xl border-2 border-amber-400/55 cursor-crosshair touch-none block" />;
};

/* Danger Run: three-lane volcanic sprint; switch lanes to avoid falling hazards. */
export const DangerRunCanvas: React.FC<AdvancedCanvasProps> = ({active,skin,onScoreDelta}) => {
  const ref=useRef<HTMLCanvasElement|null>(null),cb=useRef(onScoreDelta),lane=useRef(1),hazards=useRef<Array<{lane:number;y:number;speed:number;hit:boolean}>>([]),spawn=useRef(0),last=useRef(0),survive=useRef(0);cb.current=onScoreDelta;
  useEffect(()=>{const canvas=ref.current;if(!canvas)return;let raf=0,alive=true;const draw=(now:number)=>{if(!alive)return;const p=prepare(canvas);if(!p)return;const {ctx,w,h}=p;const dt=Math.min(.04,(now-last.current)/1000||.016);last.current=now;survive.current+=dt;const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#35101b');bg.addColorStop(.6,'#581b24');bg.addColorStop(1,'#100d22');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const roadW=Math.min(w*.72,440),left=(w-roadW)/2,lw=roadW/3;for(let i=0;i<3;i++){rounded(ctx,left+i*lw+4,12,lw-8,h-24,12,i%2?'rgba(20,20,35,.68)':'rgba(42,16,26,.72)','rgba(251,113,133,.28)');}
    for(let i=0;i<12;i++){const y=(i*39+(now*.16)%39);ctx.fillStyle='rgba(251,146,60,.3)';ctx.fillRect(left+8,y,roadW-16,2);}
    if(now-spawn.current>780){hazards.current.push({lane:Math.floor(Math.random()*3),y:-30,speed:145+Math.random()*70,hit:false});spawn.current=now;}
    hazards.current=hazards.current.filter(hz=>hz.y<h+40);hazards.current.forEach(hz=>{hz.y+=hz.speed*dt;const x=left+lw*(hz.lane+.5);ctx.save();ctx.shadowColor='#fb7185';ctx.shadowBlur=14;ctx.fillStyle='#7f1d1d';ctx.strokeStyle='#fca5a5';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,hz.y-16);ctx.lineTo(x+18,hz.y+12);ctx.lineTo(x-18,hz.y+12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();if(!hz.hit&&hz.lane===lane.current&&Math.abs(hz.y-(h-55))<18){hz.hit=true;cb.current(-1,0,'Hazard hit! Switch lanes sooner.','hit');}});
    const px=left+lw*(lane.current+.5),py=h-58;ctx.save();ctx.shadowColor=skin.badgeColor;ctx.shadowBlur=18;ctx.fillStyle=skin.badgeColor;ctx.beginPath();ctx.arc(px,py,15,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#111827';ctx.beginPath();ctx.arc(px-5,py-2,2,0,Math.PI*2);ctx.arc(px+5,py-2,2,0,Math.PI*2);ctx.fill();ctx.restore();
    rounded(ctx,16,14,115,28,9,'rgba(2,6,23,.62)','rgba(251,113,133,.5)');ctx.fillStyle='#fecdd3';ctx.font='900 11px sans-serif';ctx.textAlign='left';ctx.fillText('DANGER RUN',27,32);ctx.fillStyle='rgba(255,255,255,.75)';ctx.textAlign='center';ctx.font='800 12px sans-serif';ctx.fillText('TAP LEFT / RIGHT TO DODGE',w/2,h-12);
    if(survive.current>1.25){survive.current=0;cb.current(1,1,'Clean dodge! Keep moving.','fever');}
    raf=requestAnimationFrame(draw);};if(active){lane.current=1;hazards.current=[];spawn.current=0;last.current=performance.now();survive.current=0;raf=requestAnimationFrame(draw);}return()=>{alive=false;cancelAnimationFrame(raf);};},[active,skin]);
  const tap=(x:number,el:HTMLCanvasElement)=>{const rect=el.getBoundingClientRect(),fraction=(x-rect.left)/rect.width;lane.current=Math.max(0,Math.min(2,Math.floor(fraction*3)));};
  return <canvas ref={ref} onPointerDown={e=>tap(e.clientX,e.currentTarget)} className="h-60 sm:h-64 w-full rounded-xl border-2 border-rose-400/55 cursor-pointer touch-none block" />;
};
