import React from 'react';
import {
  ArrowDownUp,
  GripHorizontal,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { CurtainState, SpotlightState, TimerState } from '../types/whiteboard';
import { formatTimePersian, toPersianDigits } from '../utils/persian';

interface FocusToolsProps {
  spotlight: SpotlightState;
  onUpdateSpotlight: (patch: Partial<SpotlightState>) => void;
  curtain: CurtainState;
  onUpdateCurtain: (patch: Partial<CurtainState>) => void;
  timer: TimerState;
  onUpdateTimer: (patch: Partial<TimerState>) => void;
  boardWidth: number;
  boardHeight: number;
}

export const FocusTools: React.FC<FocusToolsProps> = ({
  spotlight,
  onUpdateSpotlight,
  curtain,
  onUpdateCurtain,
  timer,
  onUpdateTimer,
  boardWidth,
  boardHeight,
}) => {
  const startDrag = (
    e: React.PointerEvent,
    onDelta: (dx: number, dy: number) => void
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const onMove = (ev: PointerEvent) => {
      onDelta(ev.clientX - sx, ev.clientY - sy);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <>
      {/* Spotlight Overlay */}
      {spotlight.active && (
        <div className="absolute inset-0 z-30 pointer-events-none">
          <svg className="w-full h-full">
            <defs>
              <mask id="spotlight-cutout">
                <rect width="100%" height="100%" fill="white" />
                <circle
                  cx={spotlight.x}
                  cy={spotlight.y}
                  r={spotlight.radius}
                  fill="black"
                />
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="rgba(15, 23, 42, 0.72)"
              mask="url(#spotlight-cutout)"
            />
          </svg>

          {/* Interactive ring for moving/resizing spotlight */}
          <div
            onPointerDown={(e) => {
              const initX = spotlight.x;
              const initY = spotlight.y;
              startDrag(e, (dx, dy) => {
                onUpdateSpotlight({
                  x: Math.max(40, Math.min(boardWidth - 40, initX + dx)),
                  y: Math.max(40, Math.min(boardHeight - 40, initY + dy)),
                });
              });
            }}
            style={{
              left: spotlight.x - spotlight.radius,
              top: spotlight.y - spotlight.radius,
              width: spotlight.radius * 2,
              height: spotlight.radius * 2,
              touchAction: 'none',
            }}
            className="absolute rounded-full border-4 border-amber-400/90 shadow-[0_0_24px_rgba(251,191,36,0.5)] cursor-move pointer-events-auto"
          >
            {/* Resize handle */}
            <button
              type="button"
              title="تغییر اندازه نورافکن"
              onPointerDown={(e) => {
                const initR = spotlight.radius;
                startDrag(e, (dx, dy) => {
                  const delta = Math.abs(dx) > Math.abs(dy) ? -dx : dy;
                  onUpdateSpotlight({
                    radius: Math.max(55, Math.min(420, initR + delta)),
                  });
                });
              }}
              className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-bold shadow-md cursor-ns-resize flex items-center gap-1"
            >
              ⤢ اندازه
            </button>
            {/* Close button */}
            <button
              type="button"
              title="بستن نورافکن"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onUpdateSpotlight({ active: false })}
              className="absolute -top-3 right-1/2 translate-x-1/2 w-7 h-7 rounded-full bg-rose-600 text-white shadow-md flex items-center justify-center hover:bg-rose-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Draggable Screen Curtain (Top or Bottom) */}
      {curtain.active && (
        <div
          style={{
            height: `${curtain.coveragePercent}%`,
            top: curtain.mode === 'top' ? 0 : undefined,
            bottom: curtain.mode === 'bottom' ? 0 : undefined,
          }}
          className="absolute inset-x-0 z-30 bg-slate-800/95 backdrop-blur-sm border-amber-400 flex flex-col justify-between shadow-2xl pointer-events-auto"
        >
          {curtain.mode === 'bottom' && (
            <div
              onPointerDown={(e) => {
                const initCov = curtain.coveragePercent;
                startDrag(e, (_dx, dy) => {
                  const dPct = (-dy / Math.max(boardHeight, 200)) * 100;
                  onUpdateCurtain({
                    coveragePercent: Math.max(8, Math.min(96, initCov + dPct)),
                  });
                });
              }}
              style={{ touchAction: 'none' }}
              className="h-9 bg-slate-900 border-b-2 border-amber-400 cursor-ns-resize flex items-center justify-center gap-4 text-white text-xs font-bold"
            >
              <GripHorizontal className="w-5 h-5 text-amber-400" />
              <span>پرده را بالا و پایین بکشید</span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onUpdateCurtain({ mode: 'top' })}
                className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 flex items-center gap-1"
              >
                <ArrowDownUp className="w-3.5 h-3.5" />
                <span>انتقال به بالا</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onUpdateCurtain({ active: false })}
                className="p-1 rounded bg-rose-600 hover:bg-rose-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center text-slate-400 text-sm font-semibold pointer-events-none">
            پردهٔ پوشش تخته
          </div>

          {curtain.mode === 'top' && (
            <div
              onPointerDown={(e) => {
                const initCov = curtain.coveragePercent;
                startDrag(e, (_dx, dy) => {
                  const dPct = (dy / Math.max(boardHeight, 200)) * 100;
                  onUpdateCurtain({
                    coveragePercent: Math.max(8, Math.min(96, initCov + dPct)),
                  });
                });
              }}
              style={{ touchAction: 'none' }}
              className="h-9 bg-slate-900 border-t-2 border-amber-400 cursor-ns-resize flex items-center justify-center gap-4 text-white text-xs font-bold"
            >
              <GripHorizontal className="w-5 h-5 text-amber-400" />
              <span>پرده را بالا و پایین بکشید</span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onUpdateCurtain({ mode: 'bottom' })}
                className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 flex items-center gap-1"
              >
                <ArrowDownUp className="w-3.5 h-3.5" />
                <span>انتقال به پایین</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onUpdateCurtain({ active: false })}
                className="p-1 rounded bg-rose-600 hover:bg-rose-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Draggable Classroom Timer */}
      {timer.visible && (
        <div
          style={{ left: timer.x, top: timer.y, touchAction: 'none' }}
          className="absolute z-40 w-64 bg-white border-2 border-indigo-500 rounded-2xl shadow-xl overflow-hidden pointer-events-auto"
        >
          <div
            onPointerDown={(e) => {
              const ix = timer.x;
              const iy = timer.y;
              startDrag(e, (dx, dy) => {
                onUpdateTimer({
                  x: Math.max(8, Math.min(boardWidth - 264, ix + dx)),
                  y: Math.max(8, Math.min(boardHeight - 170, iy + dy)),
                });
              });
            }}
            className="bg-indigo-600 text-white px-3 py-2 flex items-center justify-between cursor-move text-xs font-bold"
          >
            <span>زمان‌سنج کلاسی</span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onUpdateTimer({ visible: false, running: false })}
              className="p-0.5 rounded hover:bg-indigo-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex flex-col items-center gap-2.5">
            <div
              className={`text-4xl font-extrabold tabular-nums tracking-wider ${
                timer.remainingSeconds <= 10 && timer.remainingSeconds > 0
                  ? 'text-rose-600'
                  : timer.remainingSeconds === 0
                  ? 'text-emerald-600'
                  : 'text-slate-900'
              }`}
            >
              {formatTimePersian(timer.remainingSeconds)}
            </div>

            <div className="flex items-center gap-1.5">
              {[60, 180, 300, 600].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() =>
                    onUpdateTimer({
                      totalSeconds: sec,
                      remainingSeconds: sec,
                      running: false,
                    })
                  }
                  className="px-2 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-bold tabular-nums"
                >
                  {toPersianDigits(sec / 60)}د
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={() =>
                  onUpdateTimer({
                    running: !timer.running,
                    remainingSeconds:
                      timer.remainingSeconds === 0 ? timer.totalSeconds : timer.remainingSeconds,
                  })
                }
                className={`flex-1 py-1.5 rounded-lg text-white text-xs font-bold flex items-center justify-center gap-1.5 ${
                  timer.running ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {timer.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timer.running ? 'توقف' : 'شروع'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateTimer({
                    running: false,
                    remainingSeconds: timer.totalSeconds,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ریست</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
