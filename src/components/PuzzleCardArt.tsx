import React from 'react';

type PuzzleCardArtProps = { category: string };

const THEMES: Record<string, { a: string; b: string; c: string; label: string }> = {
  'Speed Math': { a: '#38bdf8', b: '#6366f1', c: '#fbbf24', label: 'MIND FORGE' },
  'Pattern Lock': { a: '#a78bfa', b: '#2563eb', c: '#67e8f9', label: 'ANCIENT SEQUENCE' },
  'Symbol Match': { a: '#34d399', b: '#0f766e', c: '#fbbf24', label: 'RUNE MATCH' },
  'Power Multiply': { a: '#f59e0b', b: '#b45309', c: '#fde68a', label: 'POWER SEAL' },
  'Jump Radar': { a: '#22d3ee', b: '#1d4ed8', c: '#a5f3fc', label: 'TILE RADAR' },
  'Odd One Out': { a: '#fb7185', b: '#7c3aed', c: '#fcd34d', label: 'ODD RELIC' },
};

export const PuzzleCardArt: React.FC<PuzzleCardArtProps> = ({ category }) => {
  const theme = THEMES[category] ?? THEMES['Speed Math'];
  const common = (
    <>
      <defs>
        <linearGradient id="puzzleCardBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#172554" />
          <stop offset="55%" stopColor="#0b1733" />
          <stop offset="100%" stopColor="#21143c" />
        </linearGradient>
        <linearGradient id="puzzleMetal" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={theme.c} />
          <stop offset="50%" stopColor={theme.a} />
          <stop offset="100%" stopColor={theme.b} />
        </linearGradient>
        <radialGradient id="puzzleGlow">
          <stop offset="0%" stopColor={theme.a} stopOpacity=".38" />
          <stop offset="100%" stopColor={theme.a} stopOpacity="0" />
        </radialGradient>
        <filter id="puzzleShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <rect width="640" height="230" rx="20" fill="url(#puzzleCardBg)" />
      <ellipse cx="320" cy="112" rx="260" ry="150" fill="url(#puzzleGlow)" />
      <path d="M18 48 H622 M18 182 H622" stroke={theme.a} strokeOpacity=".25" strokeWidth="1" />
      {Array.from({ length: 26 }, (_, i) => (
        <circle key={i} cx={28 + (i * 97) % 584} cy={18 + (i * 53) % 194} r={i % 4 === 0 ? 2 : 1} fill="#fff" opacity={i % 3 === 0 ? '.6' : '.22'} />
      ))}
      <rect x="12" y="12" width="616" height="206" rx="16" fill="none" stroke="url(#puzzleMetal)" strokeOpacity=".58" strokeWidth="2" />
      <path d="M28 35 h30 M28 35 v22 M612 35 h-30 M612 35 v22 M28 195 h30 M28 195 v-22 M612 195 h-30 M612 195 v-22" stroke={theme.c} strokeWidth="3" strokeLinecap="round" />
    </>
  );

  return (
    <div className="astra-visual-card astra-puzzle-art relative h-[clamp(150px,26dvh,220px)] w-full shrink-0 overflow-hidden rounded-2xl border-2 border-amber-300/40 shadow-[0_14px_36px_rgba(0,0,0,.42)]">
      <svg viewBox="0 0 640 230" role="img" aria-label={`${category} puzzle illustration`} className="h-full w-full">
        {common}
        <text x="34" y="34" fill={theme.c} fontSize="12" fontWeight="900" letterSpacing="3">{theme.label}</text>
        {category === 'Speed Math' && (
          <>
            <circle cx="320" cy="122" r="72" fill={theme.a} opacity=".12" filter="url(#puzzleShadow)" />
            {[['+',205,112],['×',320,92],['−',435,112]].map(([symbol,x,y],i) => (
              <g key={i}>
                <rect x={Number(x)-39} y={Number(y)-36} width="78" height="72" rx="15" fill="#101f42" stroke={theme.a} strokeWidth="2.5" />
                <text x={x} y={Number(y)+14} textAnchor="middle" fill={theme.c} fontSize="46" fontWeight="900">{symbol}</text>
              </g>
            ))}
            <path d="M260 174 H380" stroke={theme.a} strokeWidth="3" strokeLinecap="round" />
            <text x="320" y="202" textAnchor="middle" fill="#e0f2fe" fontSize="13" fontWeight="800" letterSpacing="2">CRACK THE EQUATION</text>
          </>
        )}
        {category === 'Pattern Lock' && (
          <>
            <path d="M230 70 L320 48 L410 70 L410 150 L320 180 L230 150 Z" fill="#101f42" stroke={theme.a} strokeWidth="3" />
            {[[260,92,'2'],[320,78,'5'],[380,92,'8'],[260,142,'11'],[320,128,'?'],[380,142,'17']].map(([x,y,t],i)=>(
              <g key={i}><circle cx={x} cy={y} r="22" fill="#172554" stroke={i===4?theme.c:theme.a} strokeWidth={i===4?4:2}/><text x={x} y={Number(y)+7} textAnchor="middle" fill={i===4?theme.c:'#fff'} fontSize="20" fontWeight="900">{t}</text></g>
            ))}
            <path d="M260 92 L320 78 L380 92 L380 142 L320 128" fill="none" stroke={theme.c} strokeWidth="3" strokeDasharray="5 6" />
            <text x="320" y="202" textAnchor="middle" fill="#e0e7ff" fontSize="13" fontWeight="800" letterSpacing="2">UNLOCK THE NEXT SYMBOL</text>
          </>
        )}
        {category === 'Symbol Match' && (
          <>
            {['◆','✦','◆','✦','◆','?'].map((v,i)=>(
              <g key={i} transform={`translate(${125+i*78},112)`}>
                <rect x="-28" y="-32" width="56" height="64" rx="12" fill="#102b38" stroke={i===5?theme.c:theme.a} strokeWidth={i===5?4:2}/>
                <text y="11" textAnchor="middle" fill={i===5?theme.c:'#d1fae5'} fontSize="31" fontWeight="900">{v}</text>
              </g>
            ))}
            <text x="320" y="202" textAnchor="middle" fill="#d1fae5" fontSize="13" fontWeight="800" letterSpacing="2">READ THE RUNE SEQUENCE</text>
          </>
        )}
        {category === 'Power Multiply' && (
          <>
            <path d="M250 60 L390 60 L410 88 L410 164 L390 184 L250 184 L230 164 L230 88 Z" fill="#291b16" stroke={theme.c} strokeWidth="3"/>
            <path d="M268 78 H372 V164 H268 Z" fill="#111827" stroke={theme.a} strokeWidth="2"/>
            <text x="320" y="135" textAnchor="middle" fill={theme.c} fontSize="58" fontWeight="900">×</text>
            <circle cx="250" cy="120" r="7" fill={theme.c}/><circle cx="390" cy="120" r="7" fill={theme.c}/>
            <path d="M320 48 V60 M320 184 V196" stroke={theme.c} strokeWidth="4" strokeLinecap="round"/>
            <text x="320" y="215" textAnchor="middle" fill="#ffedd5" fontSize="12" fontWeight="800" letterSpacing="2">BREAK THE MULTIPLIER SEAL</text>
          </>
        )}
        {category === 'Jump Radar' && (
          <>
            {[32,58,84].map((r,i)=><circle key={r} cx="320" cy="120" r={r} fill="none" stroke={theme.a} strokeOpacity={.55-i*.12} strokeWidth="2" />)}
            <path d="M320 120 L390 66" stroke={theme.c} strokeWidth="4" strokeLinecap="round"/>
            <circle cx="320" cy="120" r="7" fill={theme.c}/>
            {[['START',250,166],['TARGET',410,64]].map(([t,x,y],i)=><g key={i}><circle cx={x} cy={y} r="12" fill={theme.b} stroke={theme.c} strokeWidth="3"/><text x={x} y={Number(y)+28} textAnchor="middle" fill="#cffafe" fontSize="11" fontWeight="900">{t}</text></g>)}
            <text x="320" y="202" textAnchor="middle" fill="#cffafe" fontSize="13" fontWeight="800" letterSpacing="2">CALCULATE THE TILE DISTANCE</text>
          </>
        )}
        {category === 'Odd One Out' && (
          <>
            {['♞','♞','♞','♜'].map((v,i)=>(
              <g key={i} transform={`translate(${218+i*68},116)`}>
                <circle r="31" fill="#231b3c" stroke={i===3?theme.c:theme.a} strokeWidth={i===3?4:2}/>
                <text y="12" textAnchor="middle" fill={i===3?theme.c:'#e9d5ff'} fontSize="38" fontWeight="900">{v}</text>
                {i===3&&<circle r="42" fill="none" stroke={theme.c} strokeWidth="2" strokeDasharray="4 6"/>}
              </g>
            ))}
            <text x="320" y="202" textAnchor="middle" fill="#fce7f3" fontSize="13" fontWeight="800" letterSpacing="2">FIND THE DIFFERENT RELIC</text>
          </>
        )}
      </svg>
    </div>
  );
};
