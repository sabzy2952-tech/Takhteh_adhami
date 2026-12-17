import { Point, Shape2DVariant } from '../types/whiteboard';

export type SmartRecognitionResult =
  | { type: 'line'; start: Point; end: Point }
  | {
      type: 'shape2d';
      variant: Shape2DVariant;
      x: number;
      y: number;
      width: number;
      height: number;
    }
  | null;

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToLineDist(p: Point, a: Point, b: Point): number {
  const len = dist(a, b);
  if (len === 0) return dist(p, a);
  return Math.abs((b.y - a.y) * p.x - (b.x - a.x) * p.y + b.x * a.y - b.y * a.x) / len;
}

function resamplePoints(points: Point[], n = 48): Point[] {
  if (points.length < 2) return points;
  let totalLen = 0;
  for (let i = 1; i < points.length; i++) {
    totalLen += dist(points[i - 1], points[i]);
  }
  if (totalLen < 5) return points;
  const step = totalLen / (n - 1);
  const out: Point[] = [points[0]];
  let accum = 0;
  let prev = points[0];
  for (let i = 1; i < points.length; i++) {
    let curr = points[i];
    let d = dist(prev, curr);
    while (accum + d >= step) {
      const t = (step - accum) / d;
      const nx = prev.x + t * (curr.x - prev.x);
      const ny = prev.y + t * (curr.y - prev.y);
      const np = { x: nx, y: ny };
      out.push(np);
      prev = np;
      d = dist(prev, curr);
      accum = 0;
    }
    accum += d;
    prev = curr;
  }
  if (out.length < n) out.push(points[points.length - 1]);
  return out;
}

function rdpSimplify(points: Point[], epsilon: number): Point[] {
  if (points.length < 3) return points;
  let dmax = 0;
  let index = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i++) {
    const d = pointToLineDist(points[i], points[0], points[end]);
    if (d > dmax) {
      index = i;
      dmax = d;
    }
  }
  if (dmax > epsilon) {
    const rec1 = rdpSimplify(points.slice(0, index + 1), epsilon);
    const rec2 = rdpSimplify(points.slice(index), epsilon);
    return [...rec1.slice(0, -1), ...rec2];
  }
  return [points[0], points[end]];
}

export function recognizeSmartStroke(rawPoints: Point[]): SmartRecognitionResult {
  if (rawPoints.length < 4) return null;

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  let pathLen = 0;
  for (let i = 0; i < rawPoints.length; i++) {
    const p = rawPoints[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (i > 0) pathLen += dist(rawPoints[i - 1], p);
  }

  const width = maxX - minX;
  const height = maxY - minY;
  const diag = Math.hypot(width, height);
  if (diag < 18 || pathLen < 20) return null;

  const first = rawPoints[0];
  const last = rawPoints[rawPoints.length - 1];
  const endDist = dist(first, last);

  // 1. Straight line test
  const straightRatio = endDist / pathLen;
  let maxLineDev = 0;
  for (const p of rawPoints) {
    const d = pointToLineDist(p, first, last);
    if (d > maxLineDev) maxLineDev = d;
  }
  if (straightRatio > 0.88 && maxLineDev < Math.max(14, endDist * 0.085)) {
    return { type: 'line', start: first, end: last };
  }

  // Must be reasonably closed for 2D shapes
  const isClosed = endDist < Math.max(42, diag * 0.35);
  if (!isClosed) return null;

  const cx = minX + width / 2;
  const cy = minY + height / 2;
  const rx = Math.max(width / 2, 1);
  const ry = Math.max(height / 2, 1);
  const aspect = width / Math.max(height, 1);

  // 2. Circle / Ellipse test: normalized radial error to ellipse equation (x-cx)^2/rx^2 + (y-cy)^2/ry^2 = 1
  const resampled = resamplePoints(rawPoints, 40);
  let ellipseErrSum = 0;
  for (const p of resampled) {
    const nx = (p.x - cx) / rx;
    const ny = (p.y - cy) / ry;
    const r = Math.hypot(nx, ny);
    ellipseErrSum += Math.abs(r - 1);
  }
  const avgEllipseErr = ellipseErrSum / resampled.length;

  // 3. Polygon simplification for Triangle / Square / Rectangle
  const closedPts = [...rawPoints, rawPoints[0]];
  const simplified = rdpSimplify(closedPts, Math.max(12, diag * 0.07));
  // Remove closing duplicate if close to start
  const corners =
    simplified.length > 1 && dist(simplified[0], simplified[simplified.length - 1]) < diag * 0.15
      ? simplified.slice(0, -1)
      : simplified;

  // Check corner sharpness vs smooth ellipse
  if (avgEllipseErr < 0.135 && corners.length >= 5) {
    if (aspect >= 0.78 && aspect <= 1.28) {
      const size = Math.max(width, height);
      return {
        type: 'shape2d',
        variant: 'circle',
        x: cx - size / 2,
        y: cy - size / 2,
        width: size,
        height: size,
      };
    }
    return {
      type: 'shape2d',
      variant: 'ellipse',
      x: minX,
      y: minY,
      width: Math.max(width, 30),
      height: Math.max(height, 30),
    };
  }

  // Triangle detection (3 corners)
  if (corners.length === 3) {
    return {
      type: 'shape2d',
      variant: 'triangle',
      x: minX,
      y: minY,
      width: Math.max(width, 36),
      height: Math.max(height, 36),
    };
  }

  // Square / Rectangle detection (4 corners)
  if (corners.length === 4) {
    if (aspect >= 0.8 && aspect <= 1.25) {
      const size = (width + height) / 2;
      return {
        type: 'shape2d',
        variant: 'square',
        x: cx - size / 2,
        y: cy - size / 2,
        width: Math.max(size, 36),
        height: Math.max(size, 36),
      };
    }
    return {
      type: 'shape2d',
      variant: 'rectangle',
      x: minX,
      y: minY,
      width: Math.max(width, 40),
      height: Math.max(height, 30),
    };
  }

  // Fallback: if ellipse error is low even with 4 simplified corners (e.g. fast circle), prefer circle/ellipse
  if (avgEllipseErr < 0.16) {
    if (aspect >= 0.8 && aspect <= 1.25) {
      const size = (width + height) / 2;
      return {
        type: 'shape2d',
        variant: 'circle',
        x: cx - size / 2,
        y: cy - size / 2,
        width: size,
        height: size,
      };
    }
    return {
      type: 'shape2d',
      variant: 'ellipse',
      x: minX,
      y: minY,
      width: Math.max(width, 30),
      height: Math.max(height, 30),
    };
  }

  // If 5 corners with tight bounding fill, try square/rectangle; else if 3-ish try triangle
  if (corners.length === 5 && dist(corners[0], corners[4]) < diag * 0.2) {
    if (aspect >= 0.8 && aspect <= 1.25) {
      const size = (width + height) / 2;
      return {
        type: 'shape2d',
        variant: 'square',
        x: cx - size / 2,
        y: cy - size / 2,
        width: size,
        height: size,
      };
    }
    return {
      type: 'shape2d',
      variant: 'rectangle',
      x: minX,
      y: minY,
      width: Math.max(width, 40),
      height: Math.max(height, 30),
    };
  }

  return null;
}
