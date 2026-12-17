import React, { useEffect, useRef } from 'react';
import { Point, Stroke } from '../types/whiteboard';

interface InkCanvasProps {
  strokes: Stroke[];
  activeStroke: Stroke | null;
  width: number;
  height: number;
}

function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const pts = stroke.points;
  if (pts.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.mode === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = Math.max(stroke.width * 3.4, 14);
  } else {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
  }

  if (stroke.mode === 'dashed') {
    ctx.setLineDash([Math.max(stroke.width * 2.5, 10), Math.max(stroke.width * 1.8, 8)]);
  } else {
    ctx.setLineDash([]);
  }

  ctx.beginPath();
  if (pts.length === 1) {
    ctx.arc(pts[0].x, pts[0].y, Math.max(stroke.width / 2, 1), 0, Math.PI * 2);
    ctx.fillStyle = stroke.color;
    ctx.fill();
    ctx.restore();
    return;
  }

  if (stroke.mode === 'line' || stroke.mode === 'dashed') {
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Smooth freehand quadratic curve interpolation
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  ctx.stroke();
  ctx.restore();
}

export function hitTestStroke(stroke: Stroke, point: Point, eraserRadius = 18): boolean {
  const pts = stroke.points;
  if (pts.length === 0) return false;
  const threshold = eraserRadius + stroke.width * 0.6;

  if (stroke.mode === 'line' || stroke.mode === 'dashed') {
    const a = pts[0];
    const b = pts[pts.length - 1];
    return distToSegment(point, a, b) <= threshold;
  }

  for (let i = 0; i < pts.length; i++) {
    if (Math.hypot(pts[i].x - point.x, pts[i].y - point.y) <= threshold) {
      return true;
    }
    if (i > 0 && distToSegment(point, pts[i - 1], pts[i]) <= threshold) {
      return true;
    }
  }
  return false;
}

function distToSegment(p: Point, v: Point, w: Point): number {
  const l2 = (w.x - v.x) ** 2 + (w.y - v.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}

export const InkCanvas: React.FC<InkCanvasProps> = ({
  strokes,
  activeStroke,
  width,
  height,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (const s of strokes) {
      drawStrokeOnCtx(ctx, s);
    }
    if (activeStroke) {
      drawStrokeOnCtx(ctx, activeStroke);
    }
    ctx.restore();
  }, [strokes, activeStroke, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="absolute inset-0 pointer-events-none"
    />
  );
};
