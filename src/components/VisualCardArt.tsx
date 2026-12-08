import React, { useState } from 'react';
import tajMahalPhoto from '../assets/images/visual_taj_mahal_1796115395149.jpg';
import eiffelTowerPhoto from '../assets/images/visual_eiffel_tower_1796115395034.jpg';
import pyramidsPhoto from '../assets/images/visual_pyramids_giza_1796115395700.jpg';
import bengalTigerPhoto from '../assets/images/visual_bengal_tiger_1796115396160.jpg';
import peacockPhoto from '../assets/images/visual_indian_peacock_1796115397084.jpg';
import jungleExplorerPhoto from '../assets/images/visual_jungle_explorer_1796115397370.jpg';

export type VisualCardId =
  | 'taj_mahal'
  | 'eiffel_tower'
  | 'pyramids_giza'
  | 'bengal_tiger'
  | 'indian_peacock'
  | 'jungle_explorer'
  | 'colosseum'
  | 'statue_liberty'
  | 'great_wall'
  | 'snowy_owl'
  | 'lion_rex'
  | 'banana_guardian';

const LOCAL_PHOTO_MAP: Partial<Record<VisualCardId, { src: string; alt: string }>> = {
  taj_mahal: { src: tajMahalPhoto, alt: 'White marble dome monument with reflecting pool at sunrise' },
  eiffel_tower: { src: eiffelTowerPhoto, alt: 'Tall lattice iron tower above riverside city park' },
  pyramids_giza: { src: pyramidsPhoto, alt: 'Three golden stone pyramids in desert sands' },
  bengal_tiger: { src: bengalTigerPhoto, alt: 'Orange and black striped big cat beside jungle foliage' },
  indian_peacock: { src: peacockPhoto, alt: 'Colorful iridescent blue bird with fanned tail feathers' },
  jungle_explorer: { src: jungleExplorerPhoto, alt: 'Stylized 3D jungle explorer mascot holding a glowing golden compass' },
};

function FallbackOrSvgArt({ id }: { id: VisualCardId }) {
  switch (id) {
    case 'colosseum':
      return (
        <svg viewBox="0 0 320 150" className="h-full w-full" aria-label="Ancient arched stone amphitheater">
          <defs>
            <linearGradient id="skyCol" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#skyCol)" />
          <ellipse cx="160" cy="128" rx="132" ry="20" fill="#78350f" />
          <path d="M44 122 L48 56 Q160 40 272 56 L276 122 Z" fill="#d6b48a" stroke="#7c5a34" strokeWidth="2" />
          <path d="M52 56 Q160 42 268 56 L264 38 Q160 28 118 36 L114 50 Z" fill="#e7cca5" stroke="#7c5a34" strokeWidth="1.5" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i} transform={`translate(${66 + i * 28}, 0)`}>
              <path d="M0 118 L0 94 A7 7 0 0 1 14 94 L14 118 Z" fill="#451a03" />
              <path d="M0 82 L0 64 A7 7 0 0 1 14 64 L14 82 Z" fill="#451a03" />
            </g>
          ))}
        </svg>
      );

    case 'statue_liberty':
      return (
        <svg viewBox="0 0 320 150" className="h-full w-full" aria-label="Copper-green harbor monument holding a golden torch">
          <defs>
            <linearGradient id="skyLib" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#skyLib)" />
          <rect y="122" width="320" height="28" fill="#0369a1" />
          <rect x="132" y="106" width="56" height="32" rx="3" fill="#94a3b8" />
          <path d="M144 106 L152 56 L168 56 L176 106 Z" fill="#34d399" stroke="#065f46" strokeWidth="1.5" />
          <circle cx="160" cy="48" r="9" fill="#34d399" />
          <path d="M148 43 L160 32 L172 43 M151 39 L154 31 M169 39 L166 31 M160 39 L160 28" stroke="#6ee7b7" strokeWidth="2" fill="none" />
          <path d="M167 60 L194 34" stroke="#34d399" strokeWidth="6" strokeLinecap="round" />
          <circle cx="196" cy="28" r="8" fill="#fbbf24" />
          <circle cx="196" cy="24" r="4.5" fill="#fef08a" />
        </svg>
      );

    case 'great_wall':
      return (
        <svg viewBox="0 0 320 150" className="h-full w-full" aria-label="Stone fortress wall winding across misty green mountains">
          <defs>
            <linearGradient id="skyWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#skyWall)" />
          <path d="M0 150 L75 56 L150 112 L235 42 L320 115 L320 150 Z" fill="#15803d" />
          <path d="M0 150 L48 92 L126 130 L218 78 L320 140 L320 150 Z" fill="#166534" />
          <path d="M22 146 Q95 95 162 104 T270 62" fill="none" stroke="#d6d3d1" strokeWidth="16" />
          <path d="M22 146 Q95 95 162 104 T270 62" fill="none" stroke="#78716c" strokeWidth="16" strokeDasharray="6 6" opacity="0.45" />
          <rect x="242" y="38" width="32" height="34" rx="2" fill="#e7e5e4" stroke="#57534e" strokeWidth="2" />
          <path d="M242 38 L242 31 L249 31 L249 38 L255 38 L255 31 L262 31 L262 38 L267 38 L267 31 L274 31 L274 38" fill="#e7e5e4" stroke="#57534e" strokeWidth="1.5" />
        </svg>
      );

    case 'snowy_owl':
      return (
        <svg viewBox="0 0 320 150" className="h-full w-full" aria-label="White owl with golden eyes perched on a pine branch">
          <defs>
            <linearGradient id="skyOwl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#skyOwl)" />
          <circle cx="268" cy="34" r="18" fill="#fef9c3" opacity="0.9" />
          <path d="M40 128 Q160 116 280 126" stroke="#78350f" strokeWidth="9" strokeLinecap="round" fill="none" />
          <ellipse cx="160" cy="86" rx="34" ry="42" fill="#f8fafc" />
          <circle cx="160" cy="48" r="25" fill="#ffffff" />
          <circle cx="149" cy="46" r="8" fill="#fde047" />
          <circle cx="171" cy="46" r="8" fill="#fde047" />
          <circle cx="149" cy="46" r="4" fill="#0f172a" />
          <circle cx="171" cy="46" r="4" fill="#0f172a" />
          <polygon points="156,54 164,54 160,62" fill="#f59e0b" />
          <path d="M142 84 Q148 89 154 84 M166 84 Q172 89 178 84 M150 98 Q156 103 162 98" stroke="#cbd5e1" strokeWidth="2.5" fill="none" />
        </svg>
      );

    case 'lion_rex':
      return (
        <svg viewBox="0 0 320 150" className="h-full w-full" aria-label="Crowned golden lion boss character">
          <defs>
            <linearGradient id="skyLion" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#451a03" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#skyLion)" />
          <circle cx="160" cy="82" r="52" fill="#92400e" stroke="#f59e0b" strokeWidth="4" strokeDasharray="10 6" />
          <circle cx="160" cy="82" r="34" fill="#fbbf24" />
          <circle cx="132" cy="56" r="9" fill="#fbbf24" />
          <circle cx="188" cy="56" r="9" fill="#fbbf24" />
          <polygon points="136,44 144,20 156,36 160,16 164,36 176,20 184,44" fill="#fde047" stroke="#b45309" strokeWidth="2" />
          <circle cx="147" cy="76" r="5" fill="#1e293b" />
          <circle cx="173" cy="76" r="5" fill="#1e293b" />
          <polygon points="153,87 167,87 160,95" fill="#7c2d12" />
          <path d="M146 102 Q160 112 174 102" stroke="#7c2d12" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'banana_guardian':
    default:
      return (
        <svg viewBox="0 0 320 150" className="h-full w-full" aria-label="Golden curved banana fruit and sparkling coins">
          <defs>
            <linearGradient id="skyBan" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#065f46" />
              <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#skyBan)" />
          <circle cx="88" cy="48" r="14" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <circle cx="236" cy="52" r="14" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <path d="M98 106 Q160 132 224 62 Q212 38 198 44 Q166 96 104 90 Z" fill="#fde047" stroke="#ca8a04" strokeWidth="3" />
          <rect x="210" y="34" width="12" height="14" rx="2" fill="#78350f" transform="rotate(24 216 41)" />
          <circle cx="152" cy="42" r="6" fill="#fef08a" />
          <circle cx="204" cy="112" r="5" fill="#fef08a" />
        </svg>
      );
  }
}

export const VisualCardArt: React.FC<{ visualId: VisualCardId }> = ({ visualId }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = LOCAL_PHOTO_MAP[visualId];

  return (
    <div className="astra-visual-card relative h-[clamp(168px,30dvh,250px)] w-full shrink-0 overflow-hidden rounded-2xl border-2 border-amber-300/45 bg-[radial-gradient(ellipse_at_50%_20%,rgba(56,189,248,.18),transparent_60%),linear-gradient(145deg,#172554,#071326_62%,#25153d)] shadow-[0_14px_36px_rgba(0,0,0,.42),inset_0_1px_rgba(255,255,255,.16)]">
      {photo && !imgFailed ? (
        <img
          src={photo.src}
          alt={photo.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="relative z-10 h-full w-full object-contain object-center p-1.5 drop-shadow-[0_10px_18px_rgba(0,0,0,.48)]"
        />
      ) : (
        <FallbackOrSvgArt id={visualId} />
      )}
    </div>
  );
};
