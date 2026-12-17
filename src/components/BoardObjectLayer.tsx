import React, { useRef, useState } from 'react';
import { Copy, RotateCw, SplitSquareVertical, Trash2 } from 'lucide-react';
import { BoardObject, FractionObject, NumberLineObject } from '../types/whiteboard';
import { toPersianDigits } from '../utils/persian';
import {
  ArrowVisual,
  FractionVisual,
  NumberLineVisual,
  Shape2DVisual,
  Shape3DVisual,
} from './ShapeAndFractionVisuals';
import {
  ElementaryVisual,
  MathToolVisual,
  StickerVisual,
  TextVisual,
} from './ElementaryAndToolVisuals';

interface BoardObjectLayerProps {
  objects: BoardObject[];
  selectedId: string | null;
  interactive: boolean; // true when in 'select' or 'text' mode (or clicking objects directly)
  onSelect: (id: string | null) => void;
  onUpdateObject: (id: string, patch: Partial<BoardObject>, recordHistory?: boolean) => void;
  onDeleteObject: (id: string) => void;
  onDuplicateObject: (id: string) => void;
  onCommitHistory: () => void;
}

interface PointerTrack {
  id: number;
  x: number;
  y: number;
}

export const BoardObjectLayer: React.FC<BoardObjectLayerProps> = ({
  objects,
  selectedId,
  interactive,
  onSelect,
  onUpdateObject,
  onDeleteObject,
  onDuplicateObject,
  onCommitHistory,
}) => {
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const pointersMapRef = useRef<Map<string, Map<number, PointerTrack>>>(new Map());

  const renderInner = (obj: BoardObject) => {
    switch (obj.kind) {
      case 'shape2d':
        return <Shape2DVisual obj={obj} />;
      case 'shape3d':
        return <Shape3DVisual obj={obj} />;
      case 'fraction':
        return <FractionVisual obj={obj} />;
      case 'arrow':
        return <ArrowVisual obj={obj} />;
      case 'numberline':
        return <NumberLineVisual obj={obj} />;
      case 'elementary':
        return (
          <ElementaryVisual
            obj={obj}
            onUpdate={(patch) => {
              onCommitHistory();
              onUpdateObject(obj.id, patch);
            }}
          />
        );
      case 'mathtool':
        return (
          <MathToolVisual
            obj={obj}
            onUpdate={(patch) => {
              onCommitHistory();
              onUpdateObject(obj.id, patch);
            }}
          />
        );
      case 'sticker':
        return <StickerVisual obj={obj} />;
      case 'text':
        return (
          <TextVisual
            obj={obj}
            isEditing={editingTextId === obj.id}
            onFinishEdit={(nextText) => {
              setEditingTextId(null);
              onCommitHistory();
              onUpdateObject(obj.id, { text: nextText });
            }}
          />
        );
    }
  };

  const handleObjectPointerDown = (e: React.PointerEvent<HTMLDivElement>, obj: BoardObject) => {
    if (!interactive) return;
    e.stopPropagation();
    onSelect(obj.id);

    const el = e.currentTarget;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }

    let objPointers = pointersMapRef.current.get(obj.id);
    if (!objPointers) {
      objPointers = new Map();
      pointersMapRef.current.set(obj.id, objPointers);
    }
    objPointers.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY });

    const startState = {
      x: obj.x,
      y: obj.y,
      width: obj.width,
      height: obj.height,
      minVal: obj.kind === 'numberline' ? obj.minVal : 0,
      maxVal: obj.kind === 'numberline' ? obj.maxVal : 10,
      p1: { x: e.clientX, y: e.clientY },
      pinchDist: 0,
      pinchCenter: { x: e.clientX, y: e.clientY },
      historyCommitted: false,
    };

    if (objPointers.size === 2) {
      const pts = Array.from(objPointers.values());
      startState.pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      startState.pinchCenter = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
      };
    }

    const onMove = (ev: PointerEvent) => {
      const map = pointersMapRef.current.get(obj.id);
      if (!map || !map.has(ev.pointerId)) return;
      map.set(ev.pointerId, { id: ev.pointerId, x: ev.clientX, y: ev.clientY });

      if (!startState.historyCommitted) {
        onCommitHistory();
        startState.historyCommitted = true;
      }

      if (map.size >= 2) {
        const pts = Array.from(map.values());
        const currDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        const currCenter = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2,
        };
        if (startState.pinchDist === 0) {
          startState.pinchDist = currDist;
          startState.pinchCenter = currCenter;
          return;
        }
        const scale = Math.max(0.35, Math.min(4, currDist / startState.pinchDist));
        const newW = Math.max(40, startState.width * scale);
        const newH = Math.max(32, startState.height * scale);
        const dxCenter = currCenter.x - startState.pinchCenter.x;
        const dyCenter = currCenter.y - startState.pinchCenter.y;
        const newX = startState.x + (startState.width - newW) / 2 + dxCenter;
        const newY = startState.y + (startState.height - newH) / 2 + dyCenter;
        onUpdateObject(obj.id, { x: newX, y: newY, width: newW, height: newH });
      } else {
        const dx = ev.clientX - startState.p1.x;
        const dy = ev.clientY - startState.p1.y;
        onUpdateObject(obj.id, {
          x: startState.x + dx,
          y: startState.y + dy,
        });
      }
    };

    const onUp = (ev: PointerEvent) => {
      const map = pointersMapRef.current.get(obj.id);
      if (map) {
        map.delete(ev.pointerId);
        if (map.size === 0) {
          pointersMapRef.current.delete(obj.id);
        }
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleCornerResizeDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    obj: BoardObject,
    corner: 'br' | 'bl'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    onCommitHistory();

    const startX = e.clientX;
    const startY = e.clientY;
    const initX = obj.x;
    const initY = obj.y;
    const initW = obj.width;
    const initH = obj.height;
    const initMaxVal = obj.kind === 'numberline' ? obj.maxVal : 10;
    const initMinVal = obj.kind === 'numberline' ? obj.minVal : 0;
    const initDen = obj.kind === 'fraction' ? obj.denominator : 4;
    const initNum = obj.kind === 'fraction' ? obj.numerator : 1;

    const tickWidth =
      obj.kind === 'numberline'
        ? Math.max(18, (initW - 48) / Math.max(1, initMaxVal - initMinVal))
        : 36;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (obj.kind === 'fraction') {
        // Symmetric scaling from center for fraction + smooth division option on corner 'bl'
        if (corner === 'bl') {
          // Corner handle: symmetric scaling around center AND smooth divisions feel
          const delta = (-dx + dy) / 2;
          const aspect = initW / Math.max(initH, 1);
          const nextW = Math.max(76, initW + delta * 1.4);
          const nextH =
            obj.shape === 'circle'
              ? nextW
              : Math.max(64, nextW / Math.max(aspect, 0.5));
          const nextX = initX - (nextW - initW) / 2;
          const nextY = initY - (nextH - initH) / 2;
          onUpdateObject(obj.id, {
            x: nextX,
            y: nextY,
            width: nextW,
            height: nextH,
          });
        } else {
          // Bottom-right division handle: smoothly changes divisions symmetrically
          const denDelta = Math.round(dx / 24);
          const nextDen = Math.max(1, Math.min(16, initDen + denDelta));
          const nextNum = Math.min(initNum, nextDen);
          onUpdateObject(obj.id, {
            denominator: nextDen,
            numerator: nextNum,
          } as Partial<FractionObject>);
        }
        return;
      }

      if (obj.kind === 'numberline') {
        const rawW = corner === 'br' ? initW + dx : initW - dx;
        const nextW = Math.max(160, rawW);
        const nextH = Math.max(72, initH + dy);
        const nextX = corner === 'br' ? initX : initX + (initW - nextW);

        if (obj.variant !== 'coord-axes') {
          const desiredCount = Math.max(2, Math.min(40, Math.round((nextW - 48) / tickWidth)));
          const nextMax = initMinVal + desiredCount;
          onUpdateObject(obj.id, {
            x: nextX,
            width: nextW,
            height: nextH,
            maxVal: nextMax,
          } as Partial<NumberLineObject>);
        } else {
          onUpdateObject(obj.id, {
            x: nextX,
            width: nextW,
            height: nextH,
          });
        }
        return;
      }

      // General smooth resize
      const nextW = Math.max(36, corner === 'br' ? initW + dx : initW - dx);
      const nextH = Math.max(32, initH + dy);
      const nextX = corner === 'br' ? initX : initX + (initW - nextW);
      onUpdateObject(obj.id, {
        x: nextX,
        y: initY,
        width: nextW,
        height: nextH,
      });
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

  const handleRotateDown = (e: React.PointerEvent<HTMLButtonElement>, obj: BoardObject) => {
    e.stopPropagation();
    e.preventDefault();
    onCommitHistory();
    const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const initRot = obj.rotation ?? 0;

    const onMove = (ev: PointerEvent) => {
      const currAngle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      const deg = initRot + ((currAngle - startAngle) * 180) / Math.PI;
      onUpdateObject(obj.id, { rotation: Math.round(deg) });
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
    <div className="absolute inset-0 overflow-hidden z-20 pointer-events-none">
      {objects.map((obj) => {
        const isSelected = selectedId === obj.id && interactive;
        const rot = obj.rotation ?? 0;
        return (
          <div
            key={obj.id}
            onPointerDown={(e) => handleObjectPointerDown(e, obj)}
            onDoubleClick={(e) => {
              if (obj.kind === 'text' && interactive) {
                e.stopPropagation();
                setEditingTextId(obj.id);
              }
            }}
            style={{
              left: obj.x,
              top: obj.y,
              width: obj.width,
              height: obj.height,
              transform: rot ? `rotate(${rot}deg)` : undefined,
              touchAction: 'none',
            }}
            className={`absolute select-none ${
              interactive ? 'cursor-move pointer-events-auto' : 'pointer-events-none'
            } ${
              isSelected
                ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-transparent rounded-md'
                : ''
            }`}
          >
            {renderInner(obj)}

            {isSelected && (
              <>
                {/* Floating compact action bar above selected object */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute -top-11 right-0 flex items-center gap-1 bg-slate-900/95 text-white px-2 py-1 rounded-lg shadow-lg text-xs whitespace-nowrap z-30"
                >
                  {(obj.kind === 'shape2d' || obj.kind === 'fraction') && (
                    <button
                      type="button"
                      title="خط تقارن"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCommitHistory();
                        onUpdateObject(obj.id, { showSymmetry: !obj.showSymmetry });
                      }}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors ${
                        obj.showSymmetry ? 'bg-rose-600 text-white' : 'hover:bg-slate-700'
                      }`}
                    >
                      <SplitSquareVertical className="w-3.5 h-3.5" />
                      <span>تقارن</span>
                    </button>
                  )}

                  {obj.kind === 'fraction' && (
                    <div className="flex items-center gap-1 border-r border-slate-700 pr-1.5 mr-0.5 tabular-nums">
                      <span className="text-slate-300">صورت:</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            numerator: Math.max(0, obj.numerator - 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600 font-bold"
                      >
                        -
                      </button>
                      <span>{toPersianDigits(obj.numerator)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            numerator: Math.min(obj.denominator, obj.numerator + 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600 font-bold"
                      >
                        +
                      </button>

                      <span className="text-slate-300 mr-1">مخرج:</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          const nextDen = Math.max(1, obj.denominator - 1);
                          onUpdateObject(obj.id, {
                            denominator: nextDen,
                            numerator: Math.min(obj.numerator, nextDen),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600 font-bold"
                      >
                        -
                      </button>
                      <span>{toPersianDigits(obj.denominator)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            denominator: Math.min(24, obj.denominator + 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600 font-bold"
                      >
                        +
                      </button>
                    </div>
                  )}

                  {obj.kind === 'numberline' && obj.variant === 'addition-arc' && (
                    <div className="flex items-center gap-1 border-r border-slate-700 pr-1.5 tabular-nums">
                      <span className="text-sky-300">کمان۱:</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            arcJump1: Math.max(1, (obj.arcJump1 ?? 3) - 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            arcJump1: Math.min(8, (obj.arcJump1 ?? 3) + 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600"
                      >
                        +
                      </button>
                      <span className="text-emerald-300 mr-1">کمان۲:</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            arcJump2: Math.max(1, (obj.arcJump2 ?? 2) - 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onCommitHistory();
                          onUpdateObject(obj.id, {
                            arcJump2: Math.min(8, (obj.arcJump2 ?? 2) + 1),
                          });
                        }}
                        className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600"
                      >
                        +
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    title="تکثیر"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateObject(obj.id);
                    }}
                    className="p-1 rounded hover:bg-slate-700"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="حذف"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteObject(obj.id);
                    }}
                    className="p-1 rounded hover:bg-rose-600 text-rose-300 hover:text-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Corner Resize Handle (Bottom-Left) */}
                <button
                  type="button"
                  title={
                    obj.kind === 'fraction'
                      ? 'تغییر اندازه متقارن'
                      : obj.kind === 'numberline'
                      ? 'کشیدن برای کم/زیاد کردن اعداد محور'
                      : 'تغییر اندازه'
                  }
                  onPointerDown={(e) => handleCornerResizeDown(e, obj, 'bl')}
                  className="absolute -bottom-2.5 -left-2.5 w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nesw-resize flex items-center justify-center text-white text-[10px] font-bold hover:scale-110 transition-transform"
                >
                  ⤢
                </button>

                {/* Bottom-Right Handle: Division count for fraction, or right resize for numberline */}
                {(obj.kind === 'fraction' || obj.kind === 'numberline') && (
                  <button
                    type="button"
                    title={
                      obj.kind === 'fraction'
                        ? 'کشیدن برای تغییر تعداد تقسیمات کسر'
                        : 'کشیدن برای اضافه یا کم کردن عدد به محور'
                    }
                    onPointerDown={(e) => handleCornerResizeDown(e, obj, 'br')}
                    className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-full bg-emerald-600 border-2 border-white shadow-md cursor-ew-resize flex items-center justify-center text-white text-[10px] font-bold hover:scale-110 transition-transform"
                  >
                    ↔
                  </button>
                )}

                {/* Rotate handle for Ruler, Protractor, Arrows, 2D shapes */}
                {(obj.kind === 'mathtool' || obj.kind === 'arrow' || obj.kind === 'shape2d') && (
                  <button
                    type="button"
                    title="چرخش"
                    onPointerDown={(e) => handleRotateDown(e, obj)}
                    className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-amber-500 border-2 border-white shadow-md cursor-grab flex items-center justify-center text-white hover:scale-110 transition-transform"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
