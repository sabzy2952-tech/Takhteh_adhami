import React, { useRef, useState } from 'react';
import { BookLayerState, DetectedBookGrid, SmartCellFill } from '../types/whiteboard';
import { computeMirroredFill, getSymmetricTwinKeys } from '../utils/bookAnalyzer';
import { toPersianDigits } from '../utils/persian';

interface BookPdfLayerProps {
  bookLayer: BookLayerState | null;
  canInteractSmartGrid: boolean;
  onMoveBook: (x: number, y: number) => void;
  onSelectGridCells: (keys: string[], replace?: boolean) => void;
  onFillGridCells: (fills: Record<string, SmartCellFill>) => void;
}

export const BookPdfLayer: React.FC<BookPdfLayerProps> = ({
  bookLayer,
  canInteractSmartGrid,
  onMoveBook,
  onSelectGridCells,
  onFillGridCells,
}) => {
  const [twinHighlightKeys, setTwinHighlightKeys] = useState<Record<string, boolean>>({});
  const isDraggingCellsRef = useRef(false);
  const visitedKeysRef = useRef<Set<string>>(new Set());

  if (!bookLayer || bookLayer.pages.length === 0) return null;

  const currentSrc = bookLayer.pages[bookLayer.currentPage - 1] ?? bookLayer.pages[0];
  const grids: DetectedBookGrid[] =
    bookLayer.detectedGridsByPage?.[bookLayer.currentPage] ?? [];
  const selectedCells = bookLayer.selectedCells ?? {};
  const filledCells = bookLayer.filledCells ?? {};
  const smartActive = Boolean(bookLayer.smartMode && !bookLayer.moveMode && canInteractSmartGrid);

  const handleBookMoveDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!bookLayer.moveMode) return;
    e.stopPropagation();
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const ix = bookLayer.x;
    const iy = bookLayer.y;

    const onMove = (ev: PointerEvent) => {
      onMoveBook(ix + (ev.clientX - sx), iy + (ev.clientY - sy));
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

  const hitCellInGrid = (
    grid: DetectedBookGrid,
    clientX: number,
    clientY: number,
    gridEl: HTMLDivElement
  ): { row: number; col: number } | null => {
    const rect = gridEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return null;

    // Map relX (0..1 within grid) to image-normalized coordinate
    const imgX = grid.x0 + relX * (grid.x1 - grid.x0);
    const imgY = grid.y0 + relY * (grid.y1 - grid.y0);

    let col = -1;
    for (let c = 0; c < grid.cols; c++) {
      if (imgX >= grid.xLines[c] && imgX <= grid.xLines[c + 1]) {
        col = c;
        break;
      }
    }
    let row = -1;
    for (let r = 0; r < grid.rows; r++) {
      if (imgY >= grid.yLines[r] && imgY <= grid.yLines[r + 1]) {
        row = r;
        break;
      }
    }
    if (row === -1 || col === -1) return null;
    return { row, col };
  };

  const processCellTouch = (grid: DetectedBookGrid, row: number, col: number) => {
    const key = `${bookLayer.currentPage}:${grid.id}:${row}:${col}`;
    if (visitedKeysRef.current.has(key)) return;
    visitedKeysRef.current.add(key);

    const cellInfo = grid.cells[row]?.[col];
    // If touching an already-colored source cell on the textbook, highlight its symmetric twins
    if (cellInfo && cellInfo.fillKind !== 'empty') {
      const twins = getSymmetricTwinKeys(grid, bookLayer.currentPage, row, col);
      const nextTwinMap: Record<string, boolean> = { [key]: true };
      for (const tk of twins) nextTwinMap[tk] = true;
      setTwinHighlightKeys(nextTwinMap);
      return;
    }

    onSelectGridCells([key], false);

    if (bookLayer.autoMirrorOnDrag) {
      const mirrored = computeMirroredFill(grid, row, col);
      if (mirrored) {
        onFillGridCells({ [key]: mirrored });
      }
    }
  };

  const handleGridPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    grid: DetectedBookGrid
  ) => {
    if (!smartActive) return;
    e.stopPropagation();
    e.preventDefault();
    const gridEl = e.currentTarget;
    try {
      gridEl.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    isDraggingCellsRef.current = true;
    visitedKeysRef.current = new Set();
    setTwinHighlightKeys({});

    const hit = hitCellInGrid(grid, e.clientX, e.clientY, gridEl);
    if (hit) {
      processCellTouch(grid, hit.row, hit.col);
    }

    const onMove = (ev: PointerEvent) => {
      if (!isDraggingCellsRef.current) return;
      const moveHit = hitCellInGrid(grid, ev.clientX, ev.clientY, gridEl);
      if (moveHit) {
        processCellTouch(grid, moveHit.row, moveHit.col);
      }
    };

    const onUp = () => {
      isDraggingCellsRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      className={`absolute inset-0 overflow-hidden z-10 flex items-center justify-center ${
        bookLayer.moveMode
          ? 'pointer-events-auto cursor-grab active:cursor-grabbing'
          : 'pointer-events-none'
      }`}
    >
      <div
        onPointerDown={handleBookMoveDown}
        style={{
          transform: `translate(${bookLayer.x}px, ${bookLayer.y}px) scale(${bookLayer.scale})`,
          touchAction: 'none',
        }}
        className={`relative origin-center inline-block ${
          bookLayer.moveMode ? 'ring-4 ring-blue-500/70 rounded-lg' : ''
        }`}
      >
        <img
          src={currentSrc}
          alt={bookLayer.name}
          className={`block shadow-lg rounded bg-white select-none pointer-events-none ${
            bookLayer.largeMode ? 'max-w-[92vw] max-h-[86vh]' : 'max-w-[74vw] max-h-[78vh]'
          } object-contain`}
          referrerPolicy="no-referrer"
        />

        {/* Detected Smart Textbook Grids Overlay (100% locked to image coordinates) */}
        {grids.map((grid) => {
          const gw = grid.x1 - grid.x0;
          const gh = grid.y1 - grid.y0;
          return (
            <div
              key={grid.id}
              onPointerDown={(e) => handleGridPointerDown(e, grid)}
              style={{
                left: `${grid.x0 * 100}%`,
                top: `${grid.y0 * 100}%`,
                width: `${gw * 100}%`,
                height: `${gh * 100}%`,
                touchAction: 'none',
              }}
              className={`absolute ${
                smartActive ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
              }`}
            >
              {/* Recognition indicator chip on top-right edge of grid */}
              {smartActive && (
                <div className="absolute -top-6 right-0 bg-indigo-700/95 text-white text-[10px] font-bold px-2 py-0.5 rounded-t-md shadow-sm whitespace-nowrap pointer-events-none tabular-nums">
                  جدول {toPersianDigits(grid.cols)}×{toPersianDigits(grid.rows)}
                  {grid.hasVerticalSymmetry && grid.hasHorizontalSymmetry
                    ? ' · تقارن چهارقسمتی'
                    : grid.hasVerticalSymmetry || grid.hasHorizontalSymmetry
                    ? ' · تقارن دوقسمتی'
                    : ''}
                  {' · '}
                  {toPersianDigits(grid.coloredCount)} خانه رنگی شناسایی شد
                </div>
              )}

              {/* Symmetry Axes Highlight */}
              {smartActive && grid.hasVerticalSymmetry && (
                <div
                  style={{
                    left: `${
                      ((grid.xLines[Math.floor(grid.cols / 2)] - grid.x0) / gw) * 100
                    }%`,
                  }}
                  className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-rose-500/80 shadow-[0_0_6px_rgba(244,63,94,0.65)] pointer-events-none"
                />
              )}
              {smartActive && grid.hasHorizontalSymmetry && (
                <div
                  style={{
                    top: `${
                      ((grid.yLines[Math.floor(grid.rows / 2)] - grid.y0) / gh) * 100
                    }%`,
                  }}
                  className="absolute inset-x-0 h-0.5 -translate-y-1/2 bg-rose-500/80 shadow-[0_0_6px_rgba(244,63,94,0.65)] pointer-events-none"
                />
              )}

              {/* Grid Cells */}
              {grid.cells.map((rowArr, r) =>
                rowArr.map((cell, c) => {
                  const key = `${bookLayer.currentPage}:${grid.id}:${r}:${c}`;
                  const leftPct = ((grid.xLines[c] - grid.x0) / gw) * 100;
                  const topPct = ((grid.yLines[r] - grid.y0) / gh) * 100;
                  const widthPct = ((grid.xLines[c + 1] - grid.xLines[c]) / gw) * 100;
                  const heightPct = ((grid.yLines[r + 1] - grid.yLines[r]) / gh) * 100;

                  const isSelected = Boolean(selectedCells[key]);
                  const isTwinHint = Boolean(twinHighlightKeys[key]);
                  const fill = filledCells[key];

                  return (
                    <div
                      key={key}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        width: `${widthPct}%`,
                        height: `${heightPct}%`,
                      }}
                      className="absolute pointer-events-none"
                    >
                      {/* Filled cell rendering (mirrored or user-painted) */}
                      {fill && fill.fillKind === 'solid' && (
                        <div
                          style={{ backgroundColor: fill.color }}
                          className="absolute inset-[1px] opacity-85 rounded-[2px] shadow-2xs"
                        />
                      )}
                      {fill && fill.fillKind === 'partial' && fill.subColors && (
                        <div className="absolute inset-[1px] grid grid-cols-4 grid-rows-4">
                          {fill.subColors.map((sRow, sr) =>
                            sRow.map((sCol, sc) => (
                              <div
                                key={`${sr}_${sc}`}
                                style={{
                                  backgroundColor: sCol ?? 'transparent',
                                  opacity: sCol ? 0.88 : 0,
                                }}
                              />
                            ))
                          )}
                        </div>
                      )}

                      {/* Recognized colored source cell subtle marker when smartMode is active */}
                      {smartActive && cell.fillKind !== 'empty' && !fill && (
                        <div
                          style={{ borderColor: cell.color ?? '#0284c7' }}
                          className="absolute inset-[1px] border border-dashed opacity-75"
                        />
                      )}

                      {/* Selected square cell state */}
                      {isSelected && (
                        <div className="absolute inset-0 bg-sky-500/25 border-2 border-blue-600 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.85)] rounded-[2px] flex items-start justify-end p-0.5">
                          <span className="w-1.5 h-1.5 rounded-xs bg-blue-600" />
                        </div>
                      )}

                      {/* Twin symmetry highlight when tapping a colored source cell */}
                      {isTwinHint && !isSelected && (
                        <div className="absolute inset-0 bg-amber-400/30 border-2 border-amber-500 rounded-[2px] animate-pulse" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
