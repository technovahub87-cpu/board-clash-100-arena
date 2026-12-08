import React from 'react';

type RiddleCardArtProps = { category: 'riddle' | 'gk' | 'filmy' | 'visual' };

const palette = {
  riddle: { a:'#14b8a6', b:'#0f766e', c:'#99f6e4', title:'ANCIENT RIDDLE' },
  gk: { a:'#38bdf8', b:'#1d4ed8', c:'#bae6fd', title:'WORLD KNOWLEDGE' },
  filmy: { a:'#e879f9', b:'#86198f', c:'#f5d0fe', title:'CINEMA & POP CULTURE' },
  visual: { a:'#22d3ee', b:'#0e7490', c:'#cffafe', title:'VISUAL IDENTIFICATION' },
};

export const RiddleCardArt: React.FC<RiddleCardArtProps> = ({category}) => {
  const p=palette[category];
  return (
    <div className="astra-visual-card astra-riddle-art relative h-[clamp(150px,26dvh,220px)] w-full shrink-0 overflow-hidden rounded-2xl border-2 border-amber-300/40 shadow-[0_14px_36px_rgba(0,0,0,.42)]">
      <svg viewBox="0 0 640 230" className="h-full w-full" role="img" aria-label={`${category} riddle illustration`}>
        <defs>
          <linearGradient id="riddleBg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#07152d"/><stop offset=".55" stopColor="#101b3b"/><stop offset="1" stopColor="#25143d"/></linearGradient>
          <linearGradient id="riddleMetal" x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.c}/><stop offset=".5" stopColor={p.a}/><stop offset="1" stopColor={p.b}/></linearGradient>
          <radialGradient id="riddleAura"><stop stopColor={p.a} stopOpacity=".4"/><stop offset="1" stopColor={p.a} stopOpacity="0"/></radialGradient>
          <filter id="riddleGlow"><feGaussianBlur stdDeviation="9"/></filter>
        </defs>
        <rect width="640" height="230" rx="20" fill="url(#riddleBg)"/>
        <ellipse cx="320" cy="118" rx="210" ry="150" fill="url(#riddleAura)"/>
        <rect x="12" y="12" width="616" height="206" rx="16" fill="none" stroke="url(#riddleMetal)" strokeWidth="2" strokeOpacity=".7"/>
        <path d="M28 40h30M28 40v22M612 40h-30M612 40v22M28 190h30M28 190v-22M612 190h-30M612 190v-22" stroke={p.c} strokeWidth="3" strokeLinecap="round"/>
        <text x="34" y="34" fill={p.c} fontSize="12" fontWeight="900" letterSpacing="3">{p.title}</text>
        {category==='riddle' && <>
          <ellipse cx="320" cy="130" rx="112" ry="70" fill={p.a} opacity=".12" filter="url(#riddleGlow)"/>
          <path d="M235 76 Q320 40 405 76 L392 168 Q320 204 248 168 Z" fill="#7c5b2b" stroke={p.c} strokeWidth="4"/>
          <path d="M252 84 Q320 58 388 84 L378 158 Q320 184 262 158 Z" fill="#f3dfb2" stroke="#b78c49" strokeWidth="3"/>
          <path d="M272 105 Q320 88 368 105 M272 126 Q320 109 368 126 M292 146 Q320 136 348 146" stroke="#916b3a" strokeWidth="3" strokeLinecap="round" opacity=".75"/>
          <text x="320" y="137" textAnchor="middle" fill="#4b2e13" fontSize="52" fontWeight="900">?</text>
          <path d="M206 120h-28M462 120h-28" stroke={p.c} strokeWidth="4" strokeLinecap="round"/>
          <text x="320" y="207" textAnchor="middle" fill={p.c} fontSize="12" fontWeight="900" letterSpacing="2">UNLOCK THE HIDDEN ANSWER</text>
        </>}
        {category==='gk' && <>
          <circle cx="320" cy="116" r="68" fill="#0c2948" stroke={p.a} strokeWidth="4"/>
          <ellipse cx="320" cy="116" rx="30" ry="68" fill="none" stroke={p.c} strokeWidth="3"/>
          <path d="M254 116h132M270 80q50 22 100 0M270 152q50-22 100 0" fill="none" stroke={p.c} strokeWidth="3" opacity=".85"/>
          <path d="M300 80l18-15 18 9 17 25-16 12-8 26-20 8-12-22-17-10 7-20z" fill={p.a} opacity=".6" stroke={p.c} strokeWidth="2"/>
          <circle cx="320" cy="116" r="83" fill="none" stroke={p.c} strokeOpacity=".3" strokeDasharray="5 8" strokeWidth="2"/>
          <text x="320" y="207" textAnchor="middle" fill={p.c} fontSize="12" fontWeight="900" letterSpacing="2">EXPLORE THE WORLD OF FACTS</text>
        </>}
        {category==='filmy' && <>
          <rect x="242" y="76" width="156" height="100" rx="12" fill="#25143a" stroke={p.a} strokeWidth="4"/>
          <path d="M242 76l26-24h34l-24 24M302 76l26-24h34l-24 24M362 76l26-24h18l-24 24" fill="#4a1858" stroke={p.c} strokeWidth="3"/>
          <rect x="260" y="94" width="120" height="62" rx="6" fill="#111827" stroke={p.c} strokeWidth="2"/>
          <path d="M274 110h92M274 126h58M274 142h75" stroke={p.c} strokeWidth="4" strokeLinecap="round" opacity=".8"/>
          <circle cx="320" cy="126" r="17" fill={p.a} opacity=".85"/><path d="M315 116l15 10-15 10z" fill="#fff"/>
          <text x="320" y="207" textAnchor="middle" fill={p.c} fontSize="12" fontWeight="900" letterSpacing="2">NAME THE MOVIE · SPOT THE CLUE</text>
        </>}
        {category==='visual' && <>
          <rect x="230" y="58" width="180" height="116" rx="14" fill="#0b263e" stroke={p.a} strokeWidth="3"/>
          <circle cx="320" cy="105" r="33" fill="#164e63" stroke={p.c} strokeWidth="3"/>
          <circle cx="308" cy="101" r="4" fill="#fff"/><circle cx="332" cy="101" r="4" fill="#fff"/>
          <path d="M306 119q14 12 28 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round"/>
          <path d="M260 76l-12-12M380 76l12-12M260 156l-12 12M380 156l12 12" stroke={p.c} strokeWidth="4" strokeLinecap="round"/>
          <text x="320" y="207" textAnchor="middle" fill={p.c} fontSize="12" fontWeight="900" letterSpacing="2">LOOK CLOSELY · IDENTIFY THE SUBJECT</text>
        </>}
      </svg>
    </div>
  );
};
