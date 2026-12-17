import React from 'react';
import { BackgroundType } from '../types/whiteboard';

interface CanvasBackgroundProps {
  background: BackgroundType;
  customBgUrl?: string;
}

export const CanvasBackground: React.FC<CanvasBackgroundProps> = ({
  background,
  customBgUrl,
}) => {
  const baseBgClass = (() => {
    switch (background) {
      case 'greenboard':
        return 'bg-[#17422f]';
      case 'navyboard':
        return 'bg-[#14233c]';
      case 'cream':
        return 'bg-[#fbf6ea]';
      default:
        return 'bg-white';
    }
  })();

  return (
    <div
      className={`absolute inset-0 pointer-events-none select-none overflow-hidden ${baseBgClass}`}
      aria-hidden="true"
    >
      {background === 'custom-image' && customBgUrl && (
        <img
          src={customBgUrl}
          alt="پس‌زمینه انتخابی"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      )}

      {background === 'grid-small' && (
        <svg className="w-full h-full">
          <defs>
            <pattern id="bg-grid-small" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-grid-small)" />
        </svg>
      )}

      {background === 'grid-large' && (
        <svg className="w-full h-full">
          <defs>
            <pattern id="bg-grid-large" width="44" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M 44 0 L 0 0 0 44"
                fill="none"
                stroke="#94a3b8"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-grid-large)" />
        </svg>
      )}

      {background === 'dots' && (
        <svg className="w-full h-full">
          <defs>
            <pattern id="bg-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1.4" fill="#94a3b8" fillOpacity="0.65" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-dots)" />
        </svg>
      )}

      {background === 'isometric' && (
        <svg className="w-full h-full">
          <defs>
            <pattern
              id="bg-iso"
              width="40"
              height="69.282"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 0 0 L 40 23.094 L 40 69.282 M 40 0 L 0 23.094 L 0 69.282 M 0 46.188 L 40 23.094 M 40 46.188 L 0 23.094 M 20 0 L 20 69.282"
                fill="none"
                stroke="#94a3b8"
                strokeOpacity="0.35"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-iso)" />
        </svg>
      )}

      {background === 'lined' && (
        <svg className="w-full h-full">
          <defs>
            <pattern id="bg-lined" width="100" height="36" patternUnits="userSpaceOnUse">
              <line x1="0" y1="35" x2="100" y2="35" stroke="#93c5fd" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-lined)" />
          <line x1="92%" y1="0" x2="92%" y2="100%" stroke="#fca5a5" strokeWidth="1.5" />
        </svg>
      )}

      {background === 'two-line' && (
        <svg className="w-full h-full">
          <defs>
            <pattern id="bg-twoline" width="100" height="58" patternUnits="userSpaceOnUse">
              <line x1="0" y1="16" x2="100" y2="16" stroke="#93c5fd" strokeWidth="1" />
              <line
                x1="0"
                y1="28"
                x2="100"
                y2="28"
                stroke="#cbd5e1"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
              <line x1="0" y1="40" x2="100" y2="40" stroke="#60a5fa" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-twoline)" />
        </svg>
      )}

      {background === 'xy-coords' && (
        <svg className="w-full h-full">
          <defs>
            <pattern id="bg-xy-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bg-xy-grid)" />
          <line x1="50%" y1="16" x2="50%" y2="98%" stroke="#334155" strokeWidth="2" />
          <line x1="2%" y1="50%" x2="98%" y2="50%" stroke="#334155" strokeWidth="2" />
          {/* Axis arrowheads */}
          <polygon points="50%,10 49.4%,24 50.6%,24" fill="#334155" />
          <text x="51.2%" y="26" fontSize="14" fontWeight="700" fill="#1e293b">
            y
          </text>
          <text x="97%" y="48.5%" fontSize="14" fontWeight="700" fill="#1e293b">
            x
          </text>
          <text x="50.8%" y="52.5%" fontSize="12" fontWeight="600" fill="#475569">
            O
          </text>
        </svg>
      )}

      {(background === 'greenboard' || background === 'navyboard') && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 25%, rgba(255,255,255,0.12) 0%, transparent 55%), radial-gradient(circle at 75% 75%, rgba(255,255,255,0.08) 0%, transparent 50%)',
          }}
        />
      )}
    </div>
  );
};
