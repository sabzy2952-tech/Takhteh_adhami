import React from 'react';
import { ToolType } from '../types/whiteboard';

export interface LaserPoint {
  x: number;
  y: number;
  ts: number;
}

interface LaserAndPointerLayerProps {
  tool: ToolType;
  laserTrail: LaserPoint[];
  pointerPos: { x: number; y: number } | null;
}

export const LaserAndPointerLayer: React.FC<LaserAndPointerLayerProps> = ({
  tool,
  laserTrail,
  pointerPos,
}) => {
  const now = Date.now();

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
      {/* Fading Laser Trail */}
      {laserTrail.length > 1 && (
        <svg className="w-full h-full">
          {laserTrail.map((pt, idx) => {
            if (idx === 0) return null;
            const prev = laserTrail[idx - 1];
            const age = now - pt.ts;
            const opacity = Math.max(0, 1 - age / 1100);
            if (opacity <= 0.02) return null;
            const ratio = idx / laserTrail.length;
            return (
              <g key={`${pt.ts}_${idx}`}>
                <line
                  x1={prev.x}
                  y1={prev.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#ef4444"
                  strokeOpacity={opacity * 0.35}
                  strokeWidth={12 * ratio + 4}
                  strokeLinecap="round"
                />
                <line
                  x1={prev.x}
                  y1={prev.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#fef08a"
                  strokeOpacity={opacity}
                  strokeWidth={4 * ratio + 2}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {laserTrail.length > 0 && (
            <circle
              cx={laserTrail[laserTrail.length - 1].x}
              cy={laserTrail[laserTrail.length - 1].y}
              r="7"
              fill="#ef4444"
              stroke="#ffffff"
              strokeWidth="2"
            />
          )}
        </svg>
      )}

      {/* Animated Finger Pointer */}
      {tool === 'finger-pointer' && pointerPos && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/4"
          style={{ left: pointerPos.x, top: pointerPos.y }}
        >
          <div className="anim-point drop-shadow-lg">
            <svg width="46" height="54" viewBox="0 0 46 54" fill="none">
              <circle cx="22" cy="10" r="9" fill="#ef4444" fillOpacity="0.22" />
              <path
                d="M21 6C23.2 6 25 7.8 25 10V23.5C26 22.8 27.3 22.5 28.5 22.8C30 23.1 31.1 24.2 31.5 25.5C32.7 25 34.1 25.1 35.2 25.9C36.4 26.7 37 28 37 29.5V36.5C37 43.4 31.4 49 24.5 49H22.5C16.8 49 12.1 45.1 10.7 39.6L8.2 30.8C7.6 28.7 8.9 26.6 11 26.1C12.8 25.7 14.6 26.6 15.4 28.2L17 31.5V10C17 7.8 18.8 6 21 6Z"
                fill="#fde047"
                stroke="#1e293b"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Animated Mouse Arrow Pointer */}
      {tool === 'mouse-pointer' && pointerPos && (
        <div
          className="absolute"
          style={{ left: pointerPos.x - 4, top: pointerPos.y - 4 }}
        >
          <div className="anim-bounce drop-shadow-lg">
            <svg width="40" height="44" viewBox="0 0 40 44" fill="none">
              <circle cx="8" cy="8" r="7" fill="#3b82f6" fillOpacity="0.25" />
              <path
                d="M7 5L31 20L19.5 23.5L14.5 35L7 5Z"
                fill="#2563eb"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
