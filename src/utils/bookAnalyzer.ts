import { DetectedBookGrid, SmartCellFill, SmartGridCell } from '../types/whiteboard';
import { createId } from './persian';

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function isWhiteBg(r: number, g: number, b: number): boolean {
  return r > 228 && g > 228 && b > 228;
}

function isWarmBorderPixel(r: number, g: number, b: number): boolean {
  // Orange / red / brown grid frame & symmetry lines
  return r > 155 && r - b > 55 && g < 185;
}

function isDarkLinePixel(r: number, g: number, b: number): boolean {
  return r < 110 && g < 110 && b < 110;
}

function isLightGridPixel(r: number, g: number, b: number): boolean {
  // Light blue / cyan / gray grid line against white
  if (isWhiteBg(r, g, b)) return false;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum < 228 || (b - r > 14 && r < 225);
}

interface CandidateBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  hasVAxis: boolean;
  hasHAxis: boolean;
}

function groupRuns(indices: number[], maxGap = 3): number[] {
  if (indices.length === 0) return [];
  const centers: number[] = [];
  let start = indices[0];
  let prev = indices[0];
  for (let i = 1; i < indices.length; i++) {
    if (indices[i] - prev <= maxGap) {
      prev = indices[i];
    } else {
      centers.push(Math.round((start + prev) / 2));
      start = indices[i];
      prev = indices[i];
    }
  }
  centers.push(Math.round((start + prev) / 2));
  return centers;
}

function findWarmOrDarkFramedGrids(
  data: Uint8ClampedArray,
  w: number,
  h: number
): CandidateBox[] {
  const boxes: CandidateBox[] = [];

  // Scan horizontal lines with continuous warm/dark pixels
  const rowRuns: Array<{ y: number; xStart: number; xEnd: number }> = [];
  for (let y = 0; y < h; y++) {
    let runStart = -1;
    let bestStart = -1;
    let bestEnd = -1;
    let gap = 0;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const isLine = isWarmBorderPixel(r, g, b) || isDarkLinePixel(r, g, b);
      if (isLine) {
        if (runStart === -1) runStart = x;
        gap = 0;
        if (x - runStart > bestEnd - bestStart) {
          bestStart = runStart;
          bestEnd = x;
        }
      } else {
        gap++;
        if (gap > 4) runStart = -1;
      }
    }
    if (bestEnd - bestStart > w * 0.28) {
      rowRuns.push({ y, xStart: bestStart, xEnd: bestEnd });
    }
  }

  // Cluster horizontal runs into bands with matching x-span
  const hLines: Array<{ y: number; xStart: number; xEnd: number }> = [];
  for (const r of rowRuns) {
    const last = hLines[hLines.length - 1];
    if (
      last &&
      r.y - last.y <= 4 &&
      Math.abs(r.xStart - last.xStart) < 24 &&
      Math.abs(r.xEnd - last.xEnd) < 24
    ) {
      last.y = Math.round((last.y + r.y) / 2);
      last.xStart = Math.min(last.xStart, r.xStart);
      last.xEnd = Math.max(last.xEnd, r.xEnd);
    } else {
      hLines.push({ ...r });
    }
  }

  // Pair top and bottom lines that have strong vertical border columns connecting them
  const usedY = new Set<number>();
  for (let i = 0; i < hLines.length; i++) {
    if (usedY.has(i)) continue;
    const top = hLines[i];
    // Find furthest matching bottom line with similar xStart/xEnd and vertical connectors
    let bestBottomIdx = -1;
    for (let j = hLines.length - 1; j > i; j--) {
      if (usedY.has(j)) continue;
      const bot = hLines[j];
      if (bot.y - top.y < h * 0.12) continue;
      if (Math.abs(bot.xStart - top.xStart) > 22 || Math.abs(bot.xEnd - top.xEnd) > 22) continue;

      const x0 = Math.round((top.xStart + bot.xStart) / 2);
      const x1 = Math.round((top.xEnd + bot.xEnd) / 2);
      // Verify vertical border lines near x0 and x1
      const checkCol = (cx: number) => {
        let hits = 0;
        const span = bot.y - top.y;
        for (let y = top.y; y <= bot.y; y++) {
          let found = false;
          for (let dx = -3; dx <= 3; dx++) {
            const px = Math.max(0, Math.min(w - 1, cx + dx));
            const idx = (y * w + px) * 4;
            if (isWarmBorderPixel(data[idx], data[idx + 1], data[idx + 2]) || isDarkLinePixel(data[idx], data[idx + 1], data[idx + 2])) {
              found = true;
              break;
            }
          }
          if (found) hits++;
        }
        return hits / Math.max(1, span);
      };

      if (checkCol(x0) > 0.72 && checkCol(x1) > 0.72) {
        bestBottomIdx = j;
        break;
      }
    }

    if (bestBottomIdx !== -1) {
      const bot = hLines[bestBottomIdx];
      const x0 = Math.round((top.xStart + bot.xStart) / 2);
      const x1 = Math.round((top.xEnd + bot.xEnd) / 2);
      const y0 = top.y;
      const y1 = bot.y;

      // Mark intermediate lines inside this box as used
      for (let k = i; k <= bestBottomIdx; k++) {
        if (Math.abs(hLines[k].xStart - x0) < 24 && Math.abs(hLines[k].xEnd - x1) < 24) {
          usedY.add(k);
        }
      }

      // Check for center symmetry axes (horizontal & vertical)
      const midX = Math.round((x0 + x1) / 2);
      const midY = Math.round((y0 + y1) / 2);

      let vHits = 0;
      for (let y = y0; y <= y1; y++) {
        for (let dx = -4; dx <= 4; dx++) {
          const idx = (y * w + Math.max(0, Math.min(w - 1, midX + dx))) * 4;
          if (isWarmBorderPixel(data[idx], data[idx + 1], data[idx + 2]) || isDarkLinePixel(data[idx], data[idx + 1], data[idx + 2])) {
            vHits++;
            break;
          }
        }
      }
      let hHits = 0;
      for (let x = x0; x <= x1; x++) {
        for (let dy = -4; dy <= 4; dy++) {
          const idx = (Math.max(0, Math.min(h - 1, midY + dy)) * w + x) * 4;
          if (isWarmBorderPixel(data[idx], data[idx + 1], data[idx + 2]) || isDarkLinePixel(data[idx], data[idx + 1], data[idx + 2])) {
            hHits++;
            break;
          }
        }
      }

      boxes.push({
        x0,
        y0,
        x1,
        y1,
        hasVAxis: vHits / Math.max(1, y1 - y0) > 0.65,
        hasHAxis: hHits / Math.max(1, x1 - x0) > 0.65,
      });
    }
  }

  return boxes;
}

function estimateGridDimensions(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  box: CandidateBox
): { cols: number; rows: number; xLines: number[]; yLines: number[] } | null {
  const bw = box.x1 - box.x0;
  const bh = box.y1 - box.y0;

  // Build thin-line edge scores along X and Y so solid colored cells don't count as grid lines
  const colScore = new Float32Array(bw + 1);
  const rowScore = new Float32Array(bh + 1);

  for (let lx = 2; lx < bw - 2; lx++) {
    const x = box.x0 + lx;
    let score = 0;
    for (let y = box.y0 + 2; y < box.y1 - 2; y += 2) {
      const idx = (y * w + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      if (isWarmBorderPixel(r, g, b)) {
        score += 1.6;
        continue;
      }
      if (isLightGridPixel(r, g, b)) {
        const lIdx = (y * w + Math.max(0, x - 3)) * 4;
        const rIdx = (y * w + Math.min(w - 1, x + 3)) * 4;
        const lWhite = isWhiteBg(data[lIdx], data[lIdx + 1], data[lIdx + 2]);
        const rWhite = isWhiteBg(data[rIdx], data[rIdx + 1], data[rIdx + 2]);
        if (lWhite || rWhite) {
          score += 1.2;
        } else {
          // Slight brightness dip inside colored cells
          const lumC = r + g + b;
          const lumL = data[lIdx] + data[lIdx + 1] + data[lIdx + 2];
          const lumR = data[rIdx] + data[rIdx + 1] + data[rIdx + 2];
          if (Math.abs(lumC - (lumL + lumR) / 2) > 18) score += 0.5;
        }
      }
    }
    colScore[lx] = score / Math.max(1, bh / 2);
  }

  for (let ly = 2; ly < bh - 2; ly++) {
    const y = box.y0 + ly;
    let score = 0;
    for (let x = box.x0 + 2; x < box.x1 - 2; x += 2) {
      const idx = (y * w + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      if (isWarmBorderPixel(r, g, b)) {
        score += 1.6;
        continue;
      }
      if (isLightGridPixel(r, g, b)) {
        const tIdx = (Math.max(0, y - 3) * w + x) * 4;
        const bIdx = (Math.min(h - 1, y + 3) * w + x) * 4;
        const tWhite = isWhiteBg(data[tIdx], data[tIdx + 1], data[tIdx + 2]);
        const bWhite = isWhiteBg(data[bIdx], data[bIdx + 1], data[bIdx + 2]);
        if (tWhite || bWhite) {
          score += 1.2;
        } else {
          const lumC = r + g + b;
          const lumT = data[tIdx] + data[tIdx + 1] + data[tIdx + 2];
          const lumB = data[bIdx] + data[bIdx + 1] + data[bIdx + 2];
          if (Math.abs(lumC - (lumT + lumB) / 2) > 18) score += 0.5;
        }
      }
    }
    rowScore[ly] = score / Math.max(1, bw / 2);
  }

  const evalCount = (scores: Float32Array, len: number, count: number, mustEven: boolean): number => {
    if (mustEven && count % 2 !== 0) return -1;
    let hitSum = 0;
    let hits = 0;
    const step = len / count;
    if (step < 10) return -1;
    for (let k = 1; k < count; k++) {
      const pos = Math.round(k * step);
      let localMax = 0;
      for (let d = -3; d <= 3; d++) {
        const p = Math.max(0, Math.min(len, pos + d));
        if (scores[p] > localMax) localMax = scores[p];
      }
      hitSum += localMax;
      if (localMax > 0.14) hits++;
    }
    const avg = hitSum / Math.max(1, count - 1);
    const coverage = hits / Math.max(1, count - 1);
    if (coverage < 0.65) return -1;
    return avg * (0.4 + 0.6 * coverage);
  };

  let bestCols = 0;
  let bestRows = 0;
  let bestTotalScore = -1;

  for (let c = 3; c <= 22; c++) {
    const cScore = evalCount(colScore, bw, c, box.hasVAxis);
    if (cScore <= 0.12) continue;
    const cellW = bw / c;
    for (let r = 3; r <= 22; r++) {
      const rScore = evalCount(rowScore, bh, r, box.hasHAxis);
      if (rScore <= 0.12) continue;
      const cellH = bh / r;
      const aspectRatio = Math.min(cellW, cellH) / Math.max(cellW, cellH);
      // Prefer square or near-square textbook grid cells
      if (aspectRatio < 0.72) continue;
      const total = (cScore + rScore) * (0.65 + 0.35 * aspectRatio);
      if (total > bestTotalScore) {
        bestTotalScore = total;
        bestCols = c;
        bestRows = r;
      }
    }
  }

  if (bestTotalScore < 0.22 || bestCols < 3 || bestRows < 3) {
    return null;
  }

  // Build refined normalized xLines & yLines
  const xLines: number[] = [];
  for (let k = 0; k <= bestCols; k++) {
    let lx = Math.round((k * bw) / bestCols);
    if (k > 0 && k < bestCols) {
      let bestLx = lx;
      let maxS = colScore[lx];
      for (let d = -3; d <= 3; d++) {
        const cand = Math.max(1, Math.min(bw - 1, lx + d));
        if (colScore[cand] > maxS) {
          maxS = colScore[cand];
          bestLx = cand;
        }
      }
      lx = bestLx;
    }
    xLines.push((box.x0 + lx) / w);
  }

  const yLines: number[] = [];
  for (let k = 0; k <= bestRows; k++) {
    let ly = Math.round((k * bh) / bestRows);
    if (k > 0 && k < bestRows) {
      let bestLy = ly;
      let maxS = rowScore[ly];
      for (let d = -3; d <= 3; d++) {
        const cand = Math.max(1, Math.min(bh - 1, ly + d));
        if (rowScore[cand] > maxS) {
          maxS = rowScore[cand];
          bestLy = cand;
        }
      }
      ly = bestLy;
    }
    yLines.push((box.y0 + ly) / h);
  }

  return { cols: bestCols, rows: bestRows, xLines, yLines };
}

function sampleCell(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0Norm: number,
  y0Norm: number,
  x1Norm: number,
  y1Norm: number,
  row: number,
  col: number
): SmartGridCell {
  const cx0 = x0Norm * w;
  const cx1 = x1Norm * w;
  const cy0 = y0Norm * h;
  const cy1 = y1Norm * h;
  const cw = cx1 - cx0;
  const ch = cy1 - cy0;

  // Sample strictly inside the cell (18% to 82%) to avoid border lines
  const sx0 = Math.floor(cx0 + cw * 0.18);
  const sx1 = Math.ceil(cx0 + cw * 0.82);
  const sy0 = Math.floor(cy0 + ch * 0.18);
  const sy1 = Math.ceil(cy0 + ch * 0.82);

  let total = 0;
  let colored = 0;
  let sumR = 0, sumG = 0, sumB = 0;

  for (let y = sy0; y <= sy1; y++) {
    for (let x = sx0; x <= sx1; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const idx = (y * w + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      total++;
      if (!isWhiteBg(r, g, b)) {
        colored++;
        sumR += r;
        sumG += g;
        sumB += b;
      }
    }
  }

  const ratio = colored / Math.max(1, total);
  if (ratio < 0.12) {
    return { row, col, fillKind: 'empty', color: null };
  }

  const avgColor = rgbToHex(sumR / colored, sumG / colored, sumB / colored);
  if (ratio >= 0.72) {
    return { row, col, fillKind: 'solid', color: avgColor };
  }

  // Partial fill (triangles, diamonds, corner tiles): compute 4x4 sub-cell colors
  const subColors: (string | null)[][] = [];
  const innerW = Math.max(4, sx1 - sx0);
  const innerH = Math.max(4, sy1 - sy0);
  for (let sr = 0; sr < 4; sr++) {
    const rowArr: (string | null)[] = [];
    for (let sc = 0; sc < 4; sc++) {
      const bx0 = Math.floor(sx0 + (sc * innerW) / 4);
      const bx1 = Math.ceil(sx0 + ((sc + 1) * innerW) / 4);
      const by0 = Math.floor(sy0 + (sr * innerH) / 4);
      const by1 = Math.ceil(sy0 + ((sr + 1) * innerH) / 4);
      let st = 0, scColored = 0, srR = 0, srG = 0, srB = 0;
      for (let y = by0; y <= by1; y++) {
        for (let x = bx0; x <= bx1; x++) {
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const idx = (y * w + x) * 4;
          const r = data[idx], g = data[idx + 1], b = data[idx + 2];
          st++;
          if (!isWhiteBg(r, g, b)) {
            scColored++;
            srR += r;
            srG += g;
            srB += b;
          }
        }
      }
      if (scColored / Math.max(1, st) >= 0.35) {
        rowArr.push(rgbToHex(srR / scColored, srG / scColored, srB / scColored));
      } else {
        rowArr.push(null);
      }
    }
    subColors.push(rowArr);
  }

  return {
    row,
    col,
    fillKind: 'partial',
    color: avgColor,
    subColors,
  };
}

export async function analyzeBookPageImage(imageSrc: string): Promise<DetectedBookGrid[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(60, Math.round(img.width * scale));
        const h = Math.max(60, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve([]);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        const candidateBoxes = findWarmOrDarkFramedGrids(data, w, h);
        const detected: DetectedBookGrid[] = [];

        for (const box of candidateBoxes) {
          // Ignore grids that are just outer borders without interior grid cells
          const dims = estimateGridDimensions(data, w, h, box);
          if (!dims) continue;
          const { cols, rows, xLines, yLines } = dims;
          if (cols < 3 || rows < 3) continue;

          // Verify it's actually a grid with multiple visible interior divisions
          const cells: SmartGridCell[][] = [];
          let coloredCount = 0;
          for (let r = 0; r < rows; r++) {
            const rowCells: SmartGridCell[] = [];
            for (let c = 0; c < cols; c++) {
              const cell = sampleCell(
                data,
                w,
                h,
                xLines[c],
                yLines[r],
                xLines[c + 1],
                yLines[r + 1],
                r,
                c
              );
              if (cell.fillKind !== 'empty') coloredCount++;
              rowCells.push(cell);
            }
            cells.push(rowCells);
          }

          // Skip false boxes with zero cells or giant single-empty areas (like carpet diagram bottom)
          const totalCells = rows * cols;
          if (coloredCount === 0 && !box.hasHAxis && !box.hasVAxis) continue;
          if (totalCells < 4) continue;

          // Also filter out boxes where empty cells aren't separated by grid lines
          if (box.hasVAxis || box.hasHAxis || coloredCount >= 2) {
            detected.push({
              id: createId('grid'),
              x0: xLines[0],
              y0: yLines[0],
              x1: xLines[cols],
              y1: yLines[rows],
              rows,
              cols,
              xLines,
              yLines,
              hasVerticalSymmetry: box.hasVAxis,
              hasHorizontalSymmetry: box.hasHAxis,
              cells,
              coloredCount,
            });
          }
        }

        // Prioritize grids with colored source tiles + symmetry axes
        detected.sort((a, b) => b.coloredCount - a.coloredCount);
        resolve(detected);
      } catch {
        resolve([]);
      }
    };
    img.onerror = () => resolve([]);
    img.src = imageSrc;
  });
}

function mirrorSubColors(
  sub: (string | null)[][] | undefined,
  flipH: boolean,
  flipV: boolean
): (string | null)[][] | undefined {
  if (!sub) return undefined;
  const rows = sub.length;
  const cols = sub[0]?.length ?? 0;
  const out: (string | null)[][] = [];
  for (let r = 0; r < rows; r++) {
    const sr = flipV ? rows - 1 - r : r;
    const rowArr: (string | null)[] = [];
    for (let c = 0; scValid(c, cols); c++) {
      const sc = flipH ? cols - 1 - c : c;
      rowArr.push(sub[sr][sc]);
    }
    out.push(rowArr);
  }
  return out;
}

function scValid(c: number, cols: number): boolean {
  return c < cols;
}

export function computeMirroredFill(
  grid: DetectedBookGrid,
  targetRow: number,
  targetCol: number
): SmartCellFill | null {
  const mirrorCol = grid.cols - 1 - targetCol;
  const mirrorRow = grid.rows - 1 - targetRow;

  const candidates: Array<{ r: number; c: number; flipH: boolean; flipV: boolean }> = [];
  if (grid.hasVerticalSymmetry) {
    candidates.push({ r: targetRow, c: mirrorCol, flipH: true, flipV: false });
  }
  if (grid.hasHorizontalSymmetry) {
    candidates.push({ r: mirrorRow, c: targetCol, flipH: false, flipV: true });
  }
  if (grid.hasVerticalSymmetry && grid.hasHorizontalSymmetry) {
    candidates.push({ r: mirrorRow, c: mirrorCol, flipH: true, flipV: true });
  }
  if (!grid.hasVerticalSymmetry && !grid.hasHorizontalSymmetry) {
    candidates.push({ r: targetRow, c: mirrorCol, flipH: true, flipV: false });
  }

  for (const cand of candidates) {
    const src = grid.cells[cand.r]?.[cand.c];
    if (src && src.fillKind !== 'empty' && src.color) {
      return {
        fillKind: src.fillKind,
        color: src.color,
        subColors: mirrorSubColors(src.subColors, cand.flipH, cand.flipV),
      };
    }
  }
  return null;
}

export function getSymmetricTwinKeys(
  grid: DetectedBookGrid,
  page: number,
  row: number,
  col: number
): string[] {
  const keys: string[] = [];
  const mc = grid.cols - 1 - col;
  const mr = grid.rows - 1 - row;
  if (grid.hasVerticalSymmetry) keys.push(`${page}:${grid.id}:${row}:${mc}`);
  if (grid.hasHorizontalSymmetry) keys.push(`${page}:${grid.id}:${mr}:${col}`);
  if (grid.hasVerticalSymmetry && grid.hasHorizontalSymmetry) {
    keys.push(`${page}:${grid.id}:${mr}:${mc}`);
  }
  return keys;
}

// Keep unused groupRuns referenced only if needed; remove lint warning cleanly
export { groupRuns };
