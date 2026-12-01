import React, { useCallback, useEffect, useRef } from 'react';
import { MysteryChestPowerUp, TokenSkin } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

export interface MiniGameBonusEarned {
  extraCoins: number;
  extraPowerUp?: MysteryChestPowerUp;
  label?: string;
}

interface SharedCanvasProps {
  active: boolean;
  timeLeft: number;
  skin: TokenSkin;
  onScoreDelta: (
    delta: number,
    comboCount: number,
    feedback: string,
    burstKind: 'coin' | 'fever' | 'vault' | 'hit',
    bonus?: MiniGameBonusEarned,
    extraTimeSec?: number
  ) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function setupHiDpiCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 500;
  const h = canvas.clientHeight || 270;
  const tw = Math.round(w * dpr);
  const th = Math.round(h * dpr);
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
  return { dpr, w, h };
}

/* ============================================================================
   1. TEMPLE RUNNER — Behind-the-back 3-Lane Jungle Track (Boulders, Pits, Logs)
============================================================================ */
interface TempleObstacle {
  id: number;
  lane: number;
  z: number; // 0.04 horizon -> 1.08 past camera
  speed: number;
  kind: 'coin' | 'gem' | 'boulder' | 'pit' | 'tree';
}

export const TempleRunnerCanvas: React.FC<
  SharedCanvasProps & {
    laneSignalRef: React.MutableRefObject<{ lane: number; jumpTrigger: number }>;
  }
> = ({ active, skin, laneSignalRef, onScoreDelta }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const cbRef = useRef(onScoreDelta);
  cbRef.current = onScoreDelta;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let spawnAcc = 0.15;
    let dustAcc = 0;
    let scrollPhase = 0;
    let smoothLane = laneSignalRef.current.lane;
    let lastJumpTrig = laneSignalRef.current.jumpTrigger;
    let jumpPos = 0;
    let jumpVel = 0;
    let shake = 0;
    let hitFlash = 0;
    let combo = 0;
    let nextId = 1;
    let elapsedTotal = 0;

    const entities: TempleObstacle[] = [];
    const particles: Particle[] = [];
    const popups: FloatPopup[] = [];

    const spawnBurst = (
      x: number,
      y: number,
      color: string,
      count: number,
      grav = 260
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 2.5 + Math.random() * 3.5,
          color,
          alpha: 1,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          gravity: grav,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const tSec = now / 1000;
      const { dpr, w, h } = setupHiDpiCanvas(canvas);

      const targetLane = laneSignalRef.current.lane;
      if (laneSignalRef.current.jumpTrigger !== lastJumpTrig) {
        lastJumpTrig = laneSignalRef.current.jumpTrigger;
        if (jumpPos <= 0.02) {
          jumpVel = 3.2;
          soundEngine.playTempleJump();
          spawnBurst(w * 0.5, h * 0.85, '#fde68a', 7, 120);
        }
      }

      if (active) {
        elapsedTotal += dt;
        // Jump physics
        if (jumpPos > 0 || jumpVel > 0) {
          jumpPos += jumpVel * dt;
          jumpVel -= 9.5 * dt;
          if (jumpPos <= 0) {
            jumpPos = 0;
            jumpVel = 0;
            spawnBurst(
              w * 0.5 + (smoothLane - 1) * 90,
              h * 0.86,
              '#d6b37c',
              6,
              90
            );
          }
        }

        const fastMode = elapsedTotal > 7.5;
        scrollPhase = (scrollPhase + dt * (fastMode ? 4.8 : 3.5)) % 1;
        spawnAcc += dt;
        const spawnEvery = fastMode ? 0.34 : 0.41;

        if (spawnAcc >= spawnEvery) {
          spawnAcc = 0;
          const lane = Math.floor(Math.random() * 3);
          const r = Math.random();
          const kind: TempleObstacle['kind'] =
            r < 0.16
              ? 'boulder'
              : r < 0.28
              ? 'pit'
              : r < 0.4
              ? 'tree'
              : r < 0.56
              ? 'gem'
              : 'coin';
          entities.push({
            id: nextId++,
            lane,
            z: 0.04,
            speed: (fastMode ? 0.84 : 0.68) + (kind === 'boulder' ? 0.14 : 0),
            kind,
          });
        }
      }

      shake = Math.max(0, shake - dt * 28);
      hitFlash = Math.max(0, hitFlash - dt);

      const prevLane = smoothLane;
      smoothLane += (targetLane - smoothLane) * Math.min(1, dt * 18);
      const lean = Math.max(-0.3, Math.min(0.3, (targetLane - prevLane) * 0.25));

      const horizonY = h * 0.26;
      const trackTopW = w * 0.22;
      const trackBotW = w * 0.84;
      const cx = w * 0.5;

      const projectZ = (z: number) => {
        const p = Math.pow(Math.max(0.01, z), 1.48);
        const y = horizonY + p * (h - horizonY - 12);
        const halfW = (trackTopW + p * (trackBotW - trackTopW)) * 0.5;
        return { y, halfW, scale: 0.32 + p * 0.9 };
      };

      // Running dust trail
      if (active && jumpPos < 0.05) {
        dustAcc += dt;
        if (dustAcc >= 0.09) {
          dustAcc = 0;
          const pP = projectZ(0.88);
          const px = cx - pP.halfW + ((smoothLane + 0.5) / 3) * pP.halfW * 2;
          particles.push({
            x: px + (Math.random() - 0.5) * 14,
            y: pP.y + 4,
            vx: (Math.random() - 0.5) * 26,
            vy: 14 + Math.random() * 20,
            size: 3 + Math.random() * 3,
            color: '#e7cba0',
            alpha: 0.75,
            life: 0,
            maxLife: 0.32,
            gravity: 20,
          });
        }
      }

      // Collision detection
      if (active) {
        for (let i = entities.length - 1; i >= 0; i--) {
          const ent = entities[i];
          ent.z += ent.speed * dt;
          if (ent.z >= 0.81 && ent.z <= 0.95 && ent.lane === targetLane) {
            const pHit = projectZ(ent.z);
            const hitX = cx - pHit.halfW + ((ent.lane + 0.5) / 3) * pHit.halfW * 2;
            const hitY = pHit.y - 16;

            if (ent.kind === 'boulder' || ent.kind === 'pit' || ent.kind === 'tree') {
              const jumpedClear =
                (ent.kind === 'pit' || ent.kind === 'tree') && jumpPos > 0.28;
              if (jumpedClear) {
                // Clean jump bonus!
                if (ent.z > 0.9) {
                  entities.splice(i, 1);
                  combo += 1;
                  cbRef.current(1, combo, 'Clean Jump! +1', 'coin');
                  popups.push({
                    x: hitX,
                    y: hitY - 24,
                    text: 'JUMP! +1',
                    color: '#34d399',
                    age: 0,
                  });
                  soundEngine.playStar();
                }
                continue;
              }

              entities.splice(i, 1);
              combo = 0;
              shake = 9;
              hitFlash = 0.45;
              const hitLabel =
                ent.kind === 'boulder'
                  ? 'Boulder Crush! -1'
                  : ent.kind === 'pit'
                  ? 'Spike Pit! -1'
                  : 'Fallen Tree! -1';
              cbRef.current(-1, 0, hitLabel, 'hit');
              spawnBurst(hitX, hitY, '#fb7185', 14);
              popups.push({ x: hitX, y: hitY, text: '-1', color: '#fda4af', age: 0 });
              soundEngine.playBoulderSmash();
              continue;
            } else {
              entities.splice(i, 1);
              combo += 1;
              const base = ent.kind === 'gem' ? 2 : 1;
              const bonus = combo > 0 && combo % 3 === 0 ? 1 : 0;
              const pts = base + bonus;
              cbRef.current(
                pts,
                combo,
                bonus > 0 ? `${combo}x TEMPLE STREAK! +${pts}` : `+${pts} Gold!`,
                bonus > 0 ? 'fever' : 'coin'
              );
              spawnBurst(hitX, hitY, ent.kind === 'gem' ? '#22d3ee' : '#fde047', 10);
              popups.push({
                x: hitX,
                y: hitY,
                text: bonus > 0 ? `+${pts} x${combo}` : `+${pts}`,
                color: '#fde047',
                age: 0,
              });
              if (bonus > 0) soundEngine.playComboChime(combo);
              else soundEngine.playStar();
              continue;
            }
          }
          if (ent.z > 1.08) entities.splice(i, 1);
        }
      }

      // Draw frame
      ctx.save();
      ctx.scale(dpr, dpr);
      if (shake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * shake,
          (Math.random() - 0.5) * shake
        );
      }

      // Sky & Jungle Backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.6, '#7dd3fc');
      sky.addColorStop(1, '#fef08a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY + 12);

      const ground = ctx.createLinearGradient(0, horizonY, 0, h);
      ground.addColorStop(0, '#eab308');
      ground.addColorStop(0.3, '#b45309');
      ground.addColorStop(1, '#451a03');
      ctx.fillStyle = ground;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Temple canopy hills
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 6);
      ctx.quadraticCurveTo(w * 0.2, horizonY - 24, w * 0.4, horizonY);
      ctx.quadraticCurveTo(w * 0.72, horizonY - 26, w, horizonY + 6);
      ctx.lineTo(w, horizonY + 14);
      ctx.lineTo(0, horizonY + 14);
      ctx.closePath();
      ctx.fill();

      // Track frame & colorful tiles
      const topP = projectZ(0);
      const botP = projectZ(1.06);
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(cx - topP.halfW - 8, topP.y);
      ctx.lineTo(cx + topP.halfW + 8, topP.y);
      ctx.lineTo(cx + botP.halfW + 18, botP.y + 10);
      ctx.lineTo(cx - botP.halfW - 18, botP.y + 10);
      ctx.closePath();
      ctx.fill();

      const tileColors = ['#10b981', '#2563eb', '#eab308', '#f5d08a'];
      const rows = 8;
      for (let r = 0; r < rows; r++) {
        const z0 = Math.max(0, (r - 1 + scrollPhase) / (rows - 1));
        const z1 = Math.min(1.05, (r + scrollPhase) / (rows - 1));
        if (z1 <= 0) continue;
        const p0 = projectZ(z0);
        const p1 = projectZ(z1);
        for (let l = 0; l < 3; l++) {
          const x0L = cx - p0.halfW + (l / 3) * p0.halfW * 2;
          const x0R = cx - p0.halfW + ((l + 1) / 3) * p0.halfW * 2;
          const x1L = cx - p1.halfW + (l / 3) * p1.halfW * 2;
          const x1R = cx - p1.halfW + ((l + 1) / 3) * p1.halfW * 2;
          ctx.fillStyle = tileColors[(r + l) % tileColors.length];
          ctx.beginPath();
          ctx.moveTo(x0L, p0.y);
          ctx.lineTo(x0R, p0.y);
          ctx.lineTo(x1R, p1.y);
          ctx.lineTo(x1L, p1.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Active lane sheen & dividers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(cx - topP.halfW + (targetLane / 3) * topP.halfW * 2, topP.y);
      ctx.lineTo(cx - topP.halfW + ((targetLane + 1) / 3) * topP.halfW * 2, topP.y);
      ctx.lineTo(cx - botP.halfW + ((targetLane + 1) / 3) * botP.halfW * 2, botP.y);
      ctx.lineTo(cx - botP.halfW + (targetLane / 3) * botP.halfW * 2, botP.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.lineWidth = 1.5;
      for (const l of [1, 2]) {
        ctx.beginPath();
        ctx.moveTo(cx - topP.halfW + (l / 3) * topP.halfW * 2, topP.y);
        ctx.lineTo(cx - botP.halfW + (l / 3) * botP.halfW * 2, botP.y);
        ctx.stroke();
      }

      // Draw Obstacles & Collectibles sorted back-to-front
      const sorted = [...entities].sort((a, b) => a.z - b.z);
      for (const ent of sorted) {
        const p = projectZ(ent.z);
        const ex = cx - p.halfW + ((ent.lane + 0.5) / 3) * p.halfW * 2;
        const ey = p.y;
        const s = p.scale;

        ctx.save();
        ctx.translate(ex, ey);
        if (ent.kind === 'coin') {
          const spinX = 0.42 + 0.58 * Math.abs(Math.cos(tSec * 7 + ent.id));
          ctx.translate(0, -14 * s + Math.sin(tSec * 6 + ent.id) * 3 * s);
          ctx.scale(spinX, 1);
          ctx.fillStyle = '#fbbf24';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.2 * s;
          ctx.beginPath();
          ctx.arc(0, 0, 12.5 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (ent.kind === 'gem') {
          ctx.translate(0, -15 * s);
          ctx.fillStyle = '#06b6d4';
          ctx.strokeStyle = '#ecfeff';
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.moveTo(0, -15 * s);
          ctx.lineTo(12 * s, 0);
          ctx.lineTo(0, 14 * s);
          ctx.lineTo(-12 * s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (ent.kind === 'boulder') {
          // Rolling temple stone boulder
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          ctx.beginPath();
          ctx.ellipse(0, 3 * s, 21 * s, 7 * s, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.translate(0, -17 * s);
          ctx.rotate(tSec * 7 + ent.id);
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.arc(0, 0, 18 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(-5 * s, -4 * s, 6 * s, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.kind === 'pit') {
          // Spike pit
          drawRoundedRect(ctx, -20 * s, -6 * s, 40 * s, 13 * s, 4 * s);
          ctx.fillStyle = '#1e1b4b';
          ctx.fill();
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2 * s;
          ctx.stroke();
          for (const sx of [-11, 0, 11]) {
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.moveTo((sx - 4) * s, 2 * s);
            ctx.lineTo(sx * s, -14 * s);
            ctx.lineTo((sx + 4) * s, 2 * s);
            ctx.closePath();
            ctx.fill();
          }
        } else if (ent.kind === 'tree') {
          // Fallen jungle log
          drawRoundedRect(ctx, -22 * s, -16 * s, 44 * s, 15 * s, 6 * s);
          ctx.fillStyle = '#78350f';
          ctx.fill();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2 * s;
          ctx.stroke();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(-10 * s, -15 * s, 5 * s, 0, Math.PI * 2);
          ctx.arc(10 * s, -14 * s, 4.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Expressive Sculpted Runner Avatar with Jump Shadow
      {
        const pP = projectZ(0.88);
        const px = cx - pP.halfW + ((smoothLane + 0.5) / 3) * pP.halfW * 2;
        const py = pP.y;
        const s = pP.scale * 1.05;
        const jumpLiftPx = jumpPos * 125;
        const shadowScale = Math.max(0.45, 1 - jumpPos * 0.7);
        const stride = jumpPos > 0.05 ? 0 : Math.abs(Math.sin(tSec * 14)) * 4;

        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        ctx.beginPath();
        ctx.ellipse(0, 6 * s, 18 * s * shadowScale, 6.5 * s * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(0, -jumpLiftPx - stride);
        ctx.rotate(lean + (hitFlash > 0 ? Math.sin(tSec * 45) * 0.28 : 0));

        // Base pedestal
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14 * s, 5.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hero crystal cloak
        ctx.fillStyle = hitFlash > 0 ? '#f43f5e' : skin.badgeColor || '#22d3ee';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-11 * s, -2 * s);
        ctx.quadraticCurveTo(-13 * s, -20 * s, 0, -28 * s);
        ctx.quadraticCurveTo(13 * s, -20 * s, 11 * s, -2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Head & Gold Crown
        ctx.beginPath();
        ctx.arc(0, -29 * s, 9.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-6 * s, -37 * s);
        ctx.lineTo(-7 * s, -44 * s);
        ctx.lineTo(-2 * s, -40 * s);
        ctx.lineTo(0, -46 * s);
        ctx.lineTo(2 * s, -40 * s);
        ctx.lineTo(7 * s, -44 * s);
        ctx.lineTo(6 * s, -37 * s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Update & draw particles + popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.age += dt;
        if (pp.age >= 0.8) {
          popups.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - pp.age / 0.8);
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.strokeText(pp.text, pp.x, pp.y - pp.age * 36);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y - pp.age * 36);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, laneSignalRef, skin]);

  return (
    <canvas
      ref={canvasRef}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const rel = (e.clientX - rect.left) / Math.max(1, rect.width);
        laneSignalRef.current.lane = Math.max(0, Math.min(2, Math.floor(rel * 3)));
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const s = touchStartRef.current;
        const t = e.changedTouches[0];
        touchStartRef.current = null;
        if (!s || !t) return;
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        if (dy < -24 && Math.abs(dy) >= Math.abs(dx)) {
          laneSignalRef.current.jumpTrigger += 1;
        } else if (dx > 20) {
          laneSignalRef.current.lane = Math.min(2, laneSignalRef.current.lane + 1);
        } else if (dx < -20) {
          laneSignalRef.current.lane = Math.max(0, laneSignalRef.current.lane - 1);
        }
      }}
      className="h-56 sm:h-64 w-full rounded-xl border-2 border-amber-400/50 cursor-pointer touch-none block"
    />
  );
};

/* ============================================================================
   2. DICE PLINKO JACKPOT — Real-Time Physics Pegs + 5 Reward Slots + Fireworks
============================================================================ */
interface PlinkoBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  val: number;
}

const PLINKO_SLOTS: Array<{
  label: string;
  color: string;
  pts: number;
  extraCoins: number;
  powerUp?: MysteryChestPowerUp;
  freezeSec?: number;
  isJackpot?: boolean;
}> = [
  { label: '+50 Coins', color: '#f59e0b', pts: 2, extraCoins: 50 },
  { label: 'Turbo Boost', color: '#10b981', pts: 2, extraCoins: 15, powerUp: 'turbo' },
  { label: '+200 JACKPOT!', color: '#facc15', pts: 4, extraCoins: 200, isJackpot: true },
  { label: 'Shield', color: '#06b6d4', pts: 2, extraCoins: 15, powerUp: 'shield' },
  { label: 'Freeze', color: '#60a5fa', pts: 2, extraCoins: 15, powerUp: 'freeze', freezeSec: 2 },
];

export const DicePlinkoCanvas: React.FC<
  SharedCanvasProps & {
    dropTriggerRef: React.MutableRefObject<number>;
  }
> = ({ active, dropTriggerRef, onScoreDelta }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const aimXNormRef = useRef(0.5);
  const cbRef = useRef(onScoreDelta);
  cbRef.current = onScoreDelta;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let lastDropTrig = dropTriggerRef.current;
    let dropCooldown = 0;
    let turboTimer = 0;
    let nextId = 1;
    let shake = 0;

    const balls: PlinkoBall[] = [];
    const particles: Particle[] = [];
    const popups: FloatPopup[] = [];
    const slotBounce = [0, 0, 0, 0, 0];
    const pegFlash = new Map<string, number>();

    const spawnFireworks = (fx: number, fy: number) => {
      const colors = ['#facc15', '#22d3ee', '#fb7185', '#34d399', '#ffffff'];
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 80 + Math.random() * 190;
        particles.push({
          x: fx,
          y: fy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          size: 3 + Math.random() * 3.5,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.35,
          gravity: 240,
        });
      }
    };

    const spawnDie = (w: number) => {
      if (!active || dropCooldown > 0) return;
      dropCooldown = turboTimer > 0 ? 0.2 : 0.36;
      const x = Math.max(36, Math.min(w - 36, aimXNormRef.current * w));
      balls.push({
        id: nextId++,
        x,
        y: 26,
        vx: (Math.random() - 0.5) * 42,
        vy: 30,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 9,
        val: 1 + Math.floor(Math.random() * 6),
      });
      soundEngine.playDiceRoll();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const { dpr, w, h } = setupHiDpiCanvas(canvas);

      dropCooldown = Math.max(0, dropCooldown - dt);
      turboTimer = Math.max(0, turboTimer - dt);
      shake = Math.max(0, shake - dt * 26);

      if (dropTriggerRef.current !== lastDropTrig) {
        lastDropTrig = dropTriggerRef.current;
        spawnDie(w);
      }

      // Build peg grid coordinates dynamically from canvas width/height
      const rows = 5;
      const topY = 58;
      const slotH = 44;
      const bottomY = h - slotH - 8;
      const rowGap = (bottomY - topY - 12) / rows;
      const pegs: Array<{ x: number; y: number; row: number; key: string }> = [];

      for (let r = 0; r < rows; r++) {
        const cols = r % 2 === 0 ? 7 : 6;
        const marginX = r % 2 === 0 ? 52 : 76;
        const span = Math.max(120, w - marginX * 2);
        for (let c = 0; c < cols; c++) {
          const px = marginX + (c / Math.max(1, cols - 1)) * span;
          const py = topY + r * rowGap;
          pegs.push({ x: px, y: py, row: r, key: `${r}-${c}` });
        }
      }

      // Step dice physics
      const ballR = 12;
      const pegR = 5.5;
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.vy += 580 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.spin * dt;

        // Side walls
        if (b.x < ballR + 12) {
          b.x = ballR + 12;
          b.vx = Math.abs(b.vx) * 0.78 + 14;
        } else if (b.x > w - ballR - 12) {
          b.x = w - ballR - 12;
          b.vx = -Math.abs(b.vx) * 0.78 - 14;
        }

        // Peg collisions
        for (const peg of pegs) {
          const dx = b.x - peg.x;
          const dy = b.y - peg.y;
          const minDist = ballR + pegR;
          const distSq = dx * dx + dy * dy;
          if (distSq < minDist * minDist && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = peg.x + nx * (minDist + 0.5);
            b.y = peg.y + ny * (minDist + 0.5);
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 2 * dot * nx) * 0.72 + (Math.random() - 0.5) * 24;
            b.vy = (b.vy - 2 * dot * ny) * 0.68;
            b.spin = (Math.random() - 0.5) * 14;
            b.val = 1 + ((b.val + peg.row) % 6);
            pegFlash.set(peg.key, 0.25);
            soundEngine.playPlinkoPeg(peg.row);
          }
        }

        // Landed in bottom slot!
        if (b.y >= h - slotH + 4) {
          const slotIdx = Math.max(0, Math.min(4, Math.floor((b.x / w) * 5)));
          const slot = PLINKO_SLOTS[slotIdx];
          slotBounce[slotIdx] = 1;
          balls.splice(i, 1);

          if (slot.powerUp === 'turbo') turboTimer = 4;

          if (slot.isJackpot) {
            shake = 10;
            spawnFireworks(b.x, h - slotH - 12);
            soundEngine.playJackpotFireworks();
          } else {
            soundEngine.playComboChime(slotIdx + 2);
            for (let p = 0; p < 12; p++) {
              const ang = Math.random() * Math.PI * 2;
              particles.push({
                x: b.x,
                y: h - slotH,
                vx: Math.cos(ang) * 90,
                vy: -40 - Math.random() * 90,
                size: 3,
                color: slot.color,
                alpha: 1,
                life: 0,
                maxLife: 0.45,
                gravity: 220,
              });
            }
          }

          popups.push({
            x: Math.max(55, Math.min(w - 55, b.x)),
            y: h - slotH - 16,
            text: `${slot.label}!`,
            color: slot.color,
            age: 0,
          });

          cbRef.current(
            slot.pts,
            slot.isJackpot ? 4 : 1,
            `${slot.label} (+${slot.pts} pts)!`,
            slot.isJackpot ? 'fever' : 'coin',
            {
              extraCoins: slot.extraCoins,
              extraPowerUp: slot.powerUp,
              label: slot.label,
            },
            slot.freezeSec
          );
        }
      }

      // Draw
      ctx.save();
      ctx.scale(dpr, dpr);
      if (shake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * shake,
          (Math.random() - 0.5) * shake
        );
      }

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#1e1b4b');
      bg.addColorStop(1, '#081024');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Top dropper rail & glowing aim gate
      const dropX = Math.max(36, Math.min(w - 36, aimXNormRef.current * w));
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, 24);
      ctx.lineTo(w - 24, 24);
      ctx.stroke();

      // Dropper capsule
      drawRoundedRect(ctx, dropX - 18, 10, 36, 22, 8);
      ctx.fillStyle = turboTimer > 0 ? '#10b981' : '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pegs
      for (const peg of pegs) {
        const flash = pegFlash.get(peg.key) ?? 0;
        if (flash > 0) pegFlash.set(peg.key, Math.max(0, flash - dt));
        ctx.fillStyle = flash > 0 ? '#fef08a' : peg.row % 2 === 0 ? '#38bdf8' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, flash > 0 ? pegR + 2 : pegR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5 Bouncing Bottom Slots
      const slotW = w / 5;
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        slotBounce[sIdx] = Math.max(0, slotBounce[sIdx] - dt * 4.5);
        const bounceOffset = Math.sin(slotBounce[sIdx] * Math.PI) * 7;
        const sl = PLINKO_SLOTS[sIdx];
        const sx = sIdx * slotW + 3;
        const sy = h - slotH + bounceOffset;

        drawRoundedRect(ctx, sx, sy, slotW - 6, slotH - 4, 8);
        ctx.fillStyle = sl.isJackpot ? '#b45309' : '#0f172a';
        ctx.fill();
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = sl.isJackpot ? 2.5 : 1.8;
        ctx.stroke();

        ctx.fillStyle = sl.isJackpot ? '#fef08a' : sl.color;
        ctx.font = sl.isJackpot ? '900 10px sans-serif' : '800 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sl.label, sx + (slotW - 6) / 2, sy + (slotH - 4) / 2);
      }

      // Tumbling Dice
      for (const b of balls) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        drawRoundedRect(ctx, -11, -11, 22, 22, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = b.val === 6 ? '#dc2626' : '#0f172a';
        ctx.font = '900 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.val), 0, 1);
        ctx.restore();
      }

      // Fireworks / particles & popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.age += dt;
        if (pp.age >= 0.9) {
          popups.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - pp.age / 0.9);
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#090d1a';
        ctx.lineWidth = 4;
        ctx.strokeText(pp.text, pp.x, pp.y - pp.age * 34);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y - pp.age * 34);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, dropTriggerRef]);

  const updateAimFromClientX = useCallback((clientX: number, el: HTMLCanvasElement) => {
    const rect = el.getBoundingClientRect();
    aimXNormRef.current = Math.max(
      0.08,
      Math.min(0.92, (clientX - rect.left) / Math.max(1, rect.width))
    );
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={(e) => updateAimFromClientX(e.clientX, e.currentTarget)}
      onClick={(e) => {
        updateAimFromClientX(e.clientX, e.currentTarget);
        dropTriggerRef.current += 1;
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) updateAimFromClientX(t.clientX, e.currentTarget);
        dropTriggerRef.current += 1;
      }}
      className="h-60 sm:h-64 w-full rounded-xl border-2 border-cyan-400/50 cursor-pointer touch-none block"
    />
  );
};

/* ============================================================================
   3. FRUIT SLASHER: BANANA RUSH — High-Speed Swipe Slicing + Golden Juice
============================================================================ */
interface FlyingFruit {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  radius: number;
  kind: 'banana' | 'pineapple' | 'diamond' | 'bomb';
  sliced: boolean;
}

interface SlicedHalf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  color: string;
  age: number;
}

export const FruitSlasherCanvas: React.FC<SharedCanvasProps> = ({
  active,
  onScoreDelta,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cbRef = useRef(onScoreDelta);
  cbRef.current = onScoreDelta;

  const isDraggingRef = useRef(false);
  const trailRef = useRef<Array<{ x: number; y: number; age: number }>>([]);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let spawnAcc = 0.25;
    let nextId = 1;
    let shake = 0;
    let redFlash = 0;
    let combo = 0;
    let comboResetTimer = 0;

    const fruits: FlyingFruit[] = [];
    const halves: SlicedHalf[] = [];
    const particles: Particle[] = [];
    const popups: FloatPopup[] = [];

    const sliceAt = (px: number, py: number) => {
      if (!active) return;
      for (const f of fruits) {
        if (f.sliced) continue;
        const dx = f.x - px;
        const dy = f.y - py;
        if (dx * dx + dy * dy <= (f.radius + 14) * (f.radius + 14)) {
          f.sliced = true;

          if (f.kind === 'bomb') {
            combo = 0;
            shake = 12;
            redFlash = 0.35;
            soundEngine.playBombExplosion();
            for (let p = 0; p < 22; p++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 60 + Math.random() * 170;
              particles.push({
                x: f.x,
                y: f.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 3.5 + Math.random() * 3.5,
                color: p % 2 === 0 ? '#f43f5e' : '#fb923c',
                alpha: 1,
                life: 0,
                maxLife: 0.55,
                gravity: 160,
              });
            }
            popups.push({ x: f.x, y: f.y, text: 'BOMB! -2', color: '#fda4af', age: 0 });
            cbRef.current(-2, 0, 'Spike Bomb Hit! -2', 'hit');
            continue;
          }

          combo += 1;
          comboResetTimer = 0.7;
          const base = f.kind === 'diamond' ? 3 : f.kind === 'pineapple' ? 2 : 1;
          const comboBonus = combo >= 3 ? 1 : 0;
          const pts = base + comboBonus;
          const splashColor =
            f.kind === 'diamond'
              ? '#22d3ee'
              : f.kind === 'pineapple'
              ? '#f59e0b'
              : '#fde047';

          // Two halves split apart
          halves.push(
            {
              x: f.x - 6,
              y: f.y,
              vx: f.vx - 70,
              vy: f.vy - 40,
              rot: f.rot,
              spin: -6,
              color: splashColor,
              age: 0,
            },
            {
              x: f.x + 6,
              y: f.y,
              vx: f.vx + 70,
              vy: f.vy - 40,
              rot: f.rot,
              spin: 6,
              color: splashColor,
              age: 0,
            }
          );

          // Explosive juice particles
          for (let p = 0; p < 14; p++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 50 + Math.random() * 150;
            particles.push({
              x: f.x,
              y: f.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 2.5 + Math.random() * 3.5,
              color: splashColor,
              alpha: 1,
              life: 0,
              maxLife: 0.45,
              gravity: 240,
            });
          }

          soundEngine.playFruitSlice(combo);
          popups.push({
            x: f.x,
            y: f.y,
            text: combo >= 3 ? `+${pts} ${combo}x!` : `+${pts}`,
            color: splashColor,
            age: 0,
          });
          cbRef.current(
            pts,
            combo,
            combo >= 3
              ? `JUICY ${combo}x COMBO! +${pts}`
              : f.kind === 'diamond'
              ? 'Diamond Slice! +3'
              : f.kind === 'pineapple'
              ? 'Pineapple Slice! +2'
              : 'Banana Slice! +1',
            combo >= 3 ? 'fever' : 'coin'
          );
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const { dpr, w, h } = setupHiDpiCanvas(canvas);

      shake = Math.max(0, shake - dt * 30);
      redFlash = Math.max(0, redFlash - dt);
      if (comboResetTimer > 0) {
        comboResetTimer -= dt;
        if (comboResetTimer <= 0) combo = 0;
      }

      if (active) {
        spawnAcc += dt;
        if (spawnAcc >= 0.44) {
          spawnAcc = 0;
          const burst = Math.random() < 0.35 ? 2 : 1;
          for (let b = 0; b < burst; b++) {
            const r = Math.random();
            const kind: FlyingFruit['kind'] =
              r < 0.18
                ? 'bomb'
                : r < 0.32
                ? 'diamond'
                : r < 0.56
                ? 'pineapple'
                : 'banana';
            const sx = 52 + Math.random() * Math.max(80, w - 104);
            fruits.push({
              id: nextId++,
              x: sx,
              y: h + 18,
              vx: (w * 0.5 - sx) * (0.45 + Math.random() * 0.5),
              vy: -(330 + Math.random() * 110),
              rot: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 5,
              radius: kind === 'pineapple' ? 22 : kind === 'bomb' ? 19 : 20,
              kind,
              sliced: false,
            });
          }
        }
      }

      // Check active swipe point
      if (isDraggingRef.current && pointerPosRef.current) {
        sliceAt(pointerPosRef.current.x, pointerPosRef.current.y);
      }

      // Step fruits
      for (let i = fruits.length - 1; i >= 0; i--) {
        const f = fruits[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 430 * dt;
        f.rot += f.spin * dt;
        if (f.sliced || f.y > h + 45) fruits.splice(i, 1);
      }

      // Step sliced halves & trail
      for (let i = halves.length - 1; i >= 0; i--) {
        const hf = halves[i];
        hf.age += dt;
        hf.x += hf.vx * dt;
        hf.y += hf.vy * dt;
        hf.vy += 460 * dt;
        hf.rot += hf.spin * dt;
        if (hf.age > 0.7 || hf.y > h + 40) halves.splice(i, 1);
      }

      for (let i = trailRef.current.length - 1; i >= 0; i--) {
        trailRef.current[i].age += dt;
        if (trailRef.current[i].age > 0.18) trailRef.current.splice(i, 1);
      }

      // Draw
      ctx.save();
      ctx.scale(dpr, dpr);
      if (shake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * shake,
          (Math.random() - 0.5) * shake
        );
      }

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#064e3b');
      bg.addColorStop(0.6, '#0f172a');
      bg.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle bamboo arena frame
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.2)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      // Helper watermark prompt at top
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWIPE / DRAG ACROSS FRUITS TO SLICE · AVOID RED BOMBS!', w / 2, 22);

      // Sliced halves
      for (const hf of halves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - hf.age / 0.7);
        ctx.translate(hf.x, hf.y);
        ctx.rotate(hf.rot);
        ctx.fillStyle = hf.color;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Active flying fruits & bombs
      for (const f of fruits) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);

        if (f.kind === 'banana') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-18, 6);
          ctx.quadraticCurveTo(2, 18, 18, -12);
          ctx.quadraticCurveTo(7, 2, -18, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (f.kind === 'pineapple') {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 4, 15, 19, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.moveTo(-8, -14);
          ctx.lineTo(0, -27);
          ctx.lineTo(8, -14);
          ctx.closePath();
          ctx.fill();
        } else if (f.kind === 'diamond') {
          ctx.fillStyle = '#22d3ee';
          ctx.strokeStyle = '#ecfeff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(15, 0);
          ctx.lineTo(0, 18);
          ctx.lineTo(-15, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Red Spike Bomb
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#fecdd3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let sp = 0; sp < 6; sp++) {
            const ang = (sp / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang - 0.22) * 15, Math.sin(ang - 0.22) * 15);
            ctx.lineTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
            ctx.lineTo(Math.cos(ang + 0.22) * 15, Math.sin(ang + 0.22) * 15);
            ctx.closePath();
            ctx.fillStyle = '#fda4af';
            ctx.fill();
          }
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', 0, 1);
        }
        ctx.restore();
      }

      // Katana slash trail
      if (trailRef.current.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let t = 1; t < trailRef.current.length; t++) {
          const p0 = trailRef.current[t - 1];
          const p1 = trailRef.current[t];
          const life = 1 - p1.age / 0.18;
          ctx.strokeStyle = `rgba(34, 211, 238, ${life})`;
          ctx.lineWidth = Math.max(2, life * 10);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(254, 249, 195, ${life})`;
          ctx.lineWidth = Math.max(1, life * 4);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particles & popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.age += dt;
        if (pp.age >= 0.85) {
          popups.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - pp.age / 0.85);
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#090d1a';
        ctx.lineWidth = 4;
        ctx.strokeText(pp.text, pp.x, pp.y - pp.age * 32);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y - pp.age * 32);
      }
      ctx.globalAlpha = 1;

      if (redFlash > 0) {
        ctx.fillStyle = `rgba(244, 63, 94, ${redFlash * 0.7})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const toLocal = (clientX: number, clientY: number, el: HTMLCanvasElement) => {
    const rect = el.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        isDraggingRef.current = true;
        const pt = toLocal(e.clientX, e.clientY, e.currentTarget);
        pointerPosRef.current = pt;
        trailRef.current.push({ ...pt, age: 0 });
      }}
      onPointerMove={(e) => {
        if (!isDraggingRef.current) return;
        const pt = toLocal(e.clientX, e.clientY, e.currentTarget);
        pointerPosRef.current = pt;
        trailRef.current.push({ ...pt, age: 0 });
      }}
      onPointerUp={() => {
        isDraggingRef.current = false;
        pointerPosRef.current = null;
      }}
      onPointerLeave={() => {
        isDraggingRef.current = false;
        pointerPosRef.current = null;
      }}
      className="h-64 sm:h-72 w-full rounded-xl border-2 border-yellow-400/50 cursor-crosshair touch-none block"
    />
  );
};

/* ============================================================================
   4. BOSS VAULT CANNON — Aiming Arcade Cannon vs Rolling Vaults & Lion Rex
============================================================================ */
interface CannonTarget {
  id: number;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  radius: number;
  kind: 'vault' | 'chest' | 'lion';
}

interface CannonBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export const BossCannonCanvas: React.FC<SharedCanvasProps> = ({
  active,
  onScoreDelta,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cbRef = useRef(onScoreDelta);
  cbRef.current = onScoreDelta;

  const aimPosRef = useRef<{ x: number; y: number }>({ x: 250, y: 90 });
  const fireTriggerRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let spawnAcc = 0.2;
    let nextId = 1;
    let lastFire = fireTriggerRef.current;
    let recoil = 0;
    let shake = 0;
    let combo = 0;

    const targets: CannonTarget[] = [];
    const balls: CannonBall[] = [];
    const particles: Particle[] = [];
    const popups: FloatPopup[] = [];

    const fireAtAim = (w: number, h: number) => {
      if (!active) return;
      const cx = w * 0.5;
      const cy = h - 24;
      const dx = aimPosRef.current.x - cx;
      const dy = Math.min(-25, aimPosRef.current.y - cy);
      const len = Math.max(1, Math.hypot(dx, dy));
      const speed = 640;
      balls.push({
        x: cx + (dx / len) * 26,
        y: cy + (dy / len) * 26,
        vx: (dx / len) * speed,
        vy: (dy / len) * speed,
      });
      recoil = 1;
      soundEngine.playCannonFire();
      for (let i = 0; i < 6; i++) {
        particles.push({
          x: cx + (dx / len) * 28,
          y: cy + (dy / len) * 28,
          vx: (dx / len) * 140 + (Math.random() - 0.5) * 60,
          vy: (dy / len) * 140 + (Math.random() - 0.5) * 60,
          size: 3,
          color: '#fde047',
          alpha: 1,
          life: 0,
          maxLife: 0.22,
          gravity: 0,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const tSec = now / 1000;
      const { dpr, w, h } = setupHiDpiCanvas(canvas);

      recoil = Math.max(0, recoil - dt * 6);
      shake = Math.max(0, shake - dt * 28);

      if (fireTriggerRef.current !== lastFire) {
        lastFire = fireTriggerRef.current;
        fireAtAim(w, h);
      }

      if (active) {
        spawnAcc += dt;
        if (spawnAcc >= 0.62 && targets.length < 7) {
          spawnAcc = 0;
          const fromLeft = Math.random() < 0.5;
          const laneRow = Math.floor(Math.random() * 3);
          const baseY = 52 + laneRow * 48;
          const r = Math.random();
          const kind: CannonTarget['kind'] =
            r < 0.3 ? 'lion' : r < 0.54 ? 'chest' : 'vault';
          const spd = (110 + Math.random() * 75) * (fromLeft ? 1 : -1);
          targets.push({
            id: nextId++,
            x: fromLeft ? -26 : w + 26,
            y: baseY,
            baseY,
            vx: spd,
            phase: Math.random() * Math.PI * 2,
            radius: kind === 'chest' ? 21 : 20,
            kind,
          });
        }
      }

      // Move targets
      for (let i = targets.length - 1; i >= 0; i--) {
        const tg = targets[i];
        tg.x += tg.vx * dt;
        if (tg.kind === 'chest') {
          tg.y = tg.baseY - Math.abs(Math.sin(tSec * 4.2 + tg.phase)) * 22;
        } else {
          tg.y = tg.baseY + Math.sin(tSec * 3 + tg.phase) * 5;
        }
        if (tg.x < -45 || tg.x > w + 45) targets.splice(i, 1);
      }

      // Move cannonballs & check collisions
      for (let bIdx = balls.length - 1; bIdx >= 0; bIdx--) {
        const b = balls[bIdx];
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        let hit = false;
        for (let tIdx = targets.length - 1; tIdx >= 0; tIdx--) {
          const tg = targets[tIdx];
          const dx = b.x - tg.x;
          const dy = b.y - tg.y;
          if (dx * dx + dy * dy <= (tg.radius + 9) * (tg.radius + 9)) {
            hit = true;
            targets.splice(tIdx, 1);

            if (tg.kind === 'lion') {
              combo = 0;
              shake = 11;
              soundEngine.playLionBite();
              for (let p = 0; p < 16; p++) {
                const ang = Math.random() * Math.PI * 2;
                particles.push({
                  x: tg.x,
                  y: tg.y,
                  vx: Math.cos(ang) * 140,
                  vy: Math.sin(ang) * 140,
                  size: 3.5,
                  color: '#f43f5e',
                  alpha: 1,
                  life: 0,
                  maxLife: 0.45,
                  gravity: 160,
                });
              }
              popups.push({ x: tg.x, y: tg.y, text: 'LION! -2', color: '#fda4af', age: 0 });
              cbRef.current(-2, 0, 'Hit Lion Rex! -2', 'hit');
            } else {
              combo += 1;
              shake = tg.kind === 'chest' ? 7 : 5;
              const pts = tg.kind === 'chest' ? 2 : 1;
              soundEngine.playVaultBlast();
              // Flying coins & chest shrapnel!
              for (let p = 0; p < 18; p++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 60 + Math.random() * 170;
                particles.push({
                  x: tg.x,
                  y: tg.y,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd - 45,
                  size: p % 3 === 0 ? 4.5 : 3,
                  color: p % 2 === 0 ? '#fde047' : tg.kind === 'chest' ? '#22d3ee' : '#fb923c',
                  alpha: 1,
                  life: 0,
                  maxLife: 0.55,
                  gravity: 240,
                });
              }
              popups.push({
                x: tg.x,
                y: tg.y,
                text: tg.kind === 'chest' ? 'MEGA +2!' : `BLAST +${pts}`,
                color: '#fde047',
                age: 0,
              });
              cbRef.current(
                pts,
                combo,
                tg.kind === 'chest'
                  ? `Bouncing Chest Blasted! +${pts}`
                  : `Vault Blasted! +${pts}`,
                'vault'
              );
            }
            break;
          }
        }

        if (hit || b.x < -20 || b.x > w + 20 || b.y < -20) {
          balls.splice(bIdx, 1);
        }
      }

      // Draw Arena
      ctx.save();
      ctx.scale(dpr, dpr);
      if (shake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * shake,
          (Math.random() - 0.5) * shake
        );
      }

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#431407');
      bg.addColorStop(0.55, '#0f172a');
      bg.addColorStop(1, '#090d1a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Aiming guide line
      const cx = w * 0.5;
      const cy = h - 24;
      const angle = Math.atan2(Math.min(-25, aimPosRef.current.y - cy), aimPosRef.current.x - cx);
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 230, cy + Math.sin(angle) * 230);
      ctx.stroke();
      ctx.restore();

      // Targets
      for (const tg of targets) {
        ctx.save();
        ctx.translate(tg.x, tg.y);

        if (tg.kind === 'lion') {
          // Lion Rex Target (DO NOT SHOOT)
          ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, 25, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#9a3412';
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 1, 12.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(-4.5, -1, 1.8, 0, Math.PI * 2);
          ctx.arc(4.5, -1, 1.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fef2f2';
          ctx.font = '900 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('NO!', 0, 27);
        } else {
          // Rolling Vault or Bouncing Crown Chest
          ctx.rotate(tg.kind === 'vault' ? Math.sin(tSec * 8 + tg.id) * 0.22 : 0);
          drawRoundedRect(ctx, -19, -15, 38, 30, 6);
          ctx.fillStyle = tg.kind === 'chest' ? '#0284c7' : '#b45309';
          ctx.fill();
          ctx.strokeStyle = tg.kind === 'chest' ? '#67e8f9' : '#fde047';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.fillStyle = '#fde047';
          ctx.fillRect(-19, -4, 38, 6);
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(-4, -6, 8, 10);
        }

        ctx.restore();
      }

      // Cannonballs
      for (const b of balls) {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Swiveling Arcade Cannon
      ctx.save();
      ctx.translate(cx, cy);
      ctx.save();
      ctx.rotate(angle);
      const kick = recoil * 7;
      drawRoundedRect(ctx, -12 - kick, -11, 38, 22, 6);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(20 - kick, -12, 8, 24);
      ctx.restore();

      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 6, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Particles & Popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.age += dt;
        if (pp.age >= 0.8) {
          popups.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - pp.age / 0.8);
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#090d1a';
        ctx.lineWidth = 4;
        ctx.strokeText(pp.text, pp.x, pp.y - pp.age * 32);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y - pp.age * 32);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const updateAim = (clientX: number, clientY: number, el: HTMLCanvasElement) => {
    const rect = el.getBoundingClientRect();
    aimPosRef.current = {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => updateAim(e.clientX, e.clientY, e.currentTarget)}
      onPointerDown={(e) => {
        updateAim(e.clientX, e.clientY, e.currentTarget);
        fireTriggerRef.current += 1;
      }}
      className="h-64 sm:h-72 w-full rounded-xl border-2 border-orange-400/50 cursor-crosshair touch-none block"
    />
  );
};
