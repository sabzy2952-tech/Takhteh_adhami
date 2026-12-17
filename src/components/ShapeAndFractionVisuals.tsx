import React from 'react';
import {
  ArrowObject,
  FractionObject,
  NumberLineObject,
  Shape2DObject,
  Shape3DObject,
} from '../types/whiteboard';
import { toPersianDigits } from '../utils/persian';

export const Shape2DVisual: React.FC<{ obj: Shape2DObject }> = ({ obj }) => {
  const w = Math.max(obj.width, 24);
  const h = Math.max(obj.height, 24);
  const sw = obj.strokeWidth ?? 3;
  const pad = sw + 4;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  const fill = obj.color;
  const fillOpacity = obj.fillOpacity ?? 0.14;

  const symmetryLines = (): React.ReactNode => {
    if (!obj.showSymmetry) return null;
    const cx = w / 2;
    const cy = h / 2;
    const commonProps = {
      stroke: '#e11d48',
      strokeWidth: 2,
      strokeDasharray: '6 4',
    };
    switch (obj.variant) {
      case 'square':
        return (
          <g>
            <line x1={cx} y1={2} x2={cx} y2={h - 2} {...commonProps} />
            <line x1={2} y1={cy} x2={w - 2} y2={cy} {...commonProps} />
            <line x1={4} y1={4} x2={w - 4} y2={h - 4} {...commonProps} />
            <line x1={w - 4} y1={4} x2={4} y2={h - 4} {...commonProps} />
          </g>
        );
      case 'rectangle':
      case 'ellipse':
      case 'rhombus':
      case 'hexagon':
      case 'octagon':
        return (
          <g>
            <line x1={cx} y1={2} x2={cx} y2={h - 2} {...commonProps} />
            <line x1={2} y1={cy} x2={w - 2} y2={cy} {...commonProps} />
          </g>
        );
      case 'circle':
        return (
          <g>
            <line x1={cx} y1={2} x2={cx} y2={h - 2} {...commonProps} />
            <line x1={2} y1={cy} x2={w - 2} y2={cy} {...commonProps} />
            <line
              x1={cx - iw * 0.36}
              y1={cy - ih * 0.36}
              x2={cx + iw * 0.36}
              y2={cy + ih * 0.36}
              {...commonProps}
            />
            <line
              x1={cx + iw * 0.36}
              y1={cy - ih * 0.36}
              x2={cx - iw * 0.36}
              y2={cy + ih * 0.36}
              {...commonProps}
            />
          </g>
        );
      case 'triangle':
      case 'isosceles-triangle':
      case 'trapezoid':
      case 'pentagon':
      case 'star':
        return <line x1={cx} y1={2} x2={cx} y2={h - 2} {...commonProps} />;
      case 'right-triangle':
        return (
          <line x1={pad} y1={h - pad} x2={w - pad} y2={pad} {...commonProps} strokeOpacity={0.5} />
        );
      case 'parallelogram':
        return (
          <g>
            <line x1={cx} y1={2} x2={cx} y2={h - 2} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" />
            <text x={cx} y={h - 6} textAnchor="middle" fontSize="10" fill="#e11d48" fontWeight="700">
              بدون خط تقارن
            </text>
          </g>
        );
      default:
        return <line x1={cx} y1={2} x2={cx} y2={h - 2} {...commonProps} />;
    }
  };

  const renderShape = () => {
    const cx = w / 2;
    const cy = h / 2;
    const regularPolygon = (sides: number, startAngle = -Math.PI / 2) => {
      const pts: string[] = [];
      for (let i = 0; i < sides; i++) {
        const a = startAngle + (i * 2 * Math.PI) / sides;
        const px = cx + (iw / 2) * Math.cos(a);
        const py = cy + (ih / 2) * Math.sin(a);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const starPoints = () => {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rFactor = i % 2 === 0 ? 1 : 0.42;
        const px = cx + (iw / 2) * rFactor * Math.cos(a);
        const py = cy + (ih / 2) * rFactor * Math.sin(a);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const common = {
      stroke: obj.color,
      strokeWidth: sw,
      fill,
      fillOpacity,
      strokeLinejoin: 'round' as const,
    };

    switch (obj.variant) {
      case 'square':
      case 'rectangle':
        return <rect x={pad} y={pad} width={iw} height={ih} rx={3} {...common} />;
      case 'circle':
      case 'ellipse':
        return <ellipse cx={cx} cy={cy} rx={iw / 2} ry={ih / 2} {...common} />;
      case 'triangle':
        return (
          <polygon
            points={`${cx},${pad} ${w - pad},${h - pad} ${pad},${h - pad}`}
            {...common}
          />
        );
      case 'right-triangle':
        return (
          <g>
            <polygon
              points={`${pad},${pad} ${pad},${h - pad} ${w - pad},${h - pad}`}
              {...common}
            />
            <polyline
              points={`${pad},${h - pad - 14} ${pad + 14},${h - pad - 14} ${pad + 14},${h - pad}`}
              fill="none"
              stroke={obj.color}
              strokeWidth={1.8}
            />
          </g>
        );
      case 'isosceles-triangle':
        return (
          <polygon
            points={`${cx},${pad} ${w - pad * 1.4},${h - pad} ${pad * 1.4},${h - pad}`}
            {...common}
          />
        );
      case 'rhombus':
        return (
          <polygon
            points={`${cx},${pad} ${w - pad},${cy} ${cx},${h - pad} ${pad},${cy}`}
            {...common}
          />
        );
      case 'parallelogram':
        return (
          <polygon
            points={`${pad + iw * 0.22},${pad} ${w - pad},${pad} ${w - pad - iw * 0.22},${h - pad} ${pad},${h - pad}`}
            {...common}
          />
        );
      case 'trapezoid':
        return (
          <polygon
            points={`${pad + iw * 0.2},${pad} ${w - pad - iw * 0.2},${pad} ${w - pad},${h - pad} ${pad},${h - pad}`}
            {...common}
          />
        );
      case 'pentagon':
        return <polygon points={regularPolygon(5)} {...common} />;
      case 'hexagon':
        return <polygon points={regularPolygon(6, 0)} {...common} />;
      case 'octagon':
        return <polygon points={regularPolygon(8, Math.PI / 8)} {...common} />;
      case 'star':
        return <polygon points={starPoints()} {...common} />;
    }
  };

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      {renderShape()}
      {symmetryLines()}
    </svg>
  );
};

export const Shape3DVisual: React.FC<{ obj: Shape3DObject }> = ({ obj }) => {
  const w = Math.max(obj.width, 40);
  const h = Math.max(obj.height, 40);
  const c = obj.color;
  const sw = obj.strokeWidth ?? 2.4;

  switch (obj.variant) {
    case 'cube':
    case 'cuboid': {
      const dx = w * 0.22;
      const dy = h * 0.2;
      const fx = 6;
      const fy = dy + 6;
      const fw = w - dx - 12;
      const fh = h - dy - 12;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          {/* Back hidden edges */}
          <line x1={fx + dx} y1={fy - dy} x2={fx + dx} y2={fy - dy + fh} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.55} />
          <line x1={fx + dx} y1={fy - dy + fh} x2={fx + dx + fw} y2={fy - dy + fh} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.55} />
          <line x1={fx} y1={fy + fh} x2={fx + dx} y2={fy - dy + fh} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.55} />
          {/* Top face */}
          <polygon
            points={`${fx},${fy} ${fx + dx},${fy - dy} ${fx + dx + fw},${fy - dy} ${fx + fw},${fy}`}
            fill={c}
            fillOpacity={0.24}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          {/* Right face */}
          <polygon
            points={`${fx + fw},${fy} ${fx + dx + fw},${fy - dy} ${fx + dx + fw},${fy - dy + fh} ${fx + fw},${fy + fh}`}
            fill={c}
            fillOpacity={0.32}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          {/* Front face */}
          <rect
            x={fx}
            y={fy}
            width={fw}
            height={fh}
            fill={c}
            fillOpacity={0.12}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'sphere': {
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) / 2 - 6;
      const gradId = `sph_${obj.id}`;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <defs>
            <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="45%" stopColor={c} stopOpacity="0.28" />
              <stop offset="100%" stopColor={c} stopOpacity="0.62" />
            </radialGradient>
          </defs>
          <circle cx={cx} cy={cy} r={r} fill={`url(#${gradId})`} stroke={c} strokeWidth={sw} />
          <ellipse
            cx={cx}
            cy={cy}
            rx={r}
            ry={r * 0.3}
            fill="none"
            stroke={c}
            strokeWidth={1.6}
            strokeDasharray="5 4"
            strokeOpacity={0.75}
          />
        </svg>
      );
    }

    case 'cylinder': {
      const cx = w / 2;
      const rx = w * 0.38;
      const ry = Math.min(h * 0.14, 24);
      const topY = ry + 8;
      const botY = h - ry - 8;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <path
            d={`M ${cx - rx} ${topY} L ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} L ${cx + rx} ${topY}`}
            fill={c}
            fillOpacity={0.16}
            stroke={c}
            strokeWidth={sw}
          />
          <path
            d={`M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${botY}`}
            fill="none"
            stroke={c}
            strokeWidth={1.6}
            strokeDasharray="4 4"
            strokeOpacity={0.65}
          />
          <ellipse
            cx={cx}
            cy={topY}
            rx={rx}
            ry={ry}
            fill={c}
            fillOpacity={0.28}
            stroke={c}
            strokeWidth={sw}
          />
        </svg>
      );
    }

    case 'cone': {
      const cx = w / 2;
      const rx = w * 0.38;
      const ry = Math.min(h * 0.14, 24);
      const tipY = 8;
      const botY = h - ry - 8;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <path
            d={`M ${cx} ${tipY} L ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} Z`}
            fill={c}
            fillOpacity={0.18}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <path
            d={`M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${botY}`}
            fill="none"
            stroke={c}
            strokeWidth={1.6}
            strokeDasharray="4 4"
            strokeOpacity={0.65}
          />
        </svg>
      );
    }

    case 'pyramid': {
      const tip = { x: w * 0.5, y: 8 };
      const bl = { x: w * 0.12, y: h * 0.82 };
      const br = { x: w * 0.68, y: h * 0.92 };
      const tr = { x: w * 0.88, y: h * 0.68 };
      const tl = { x: w * 0.32, y: h * 0.58 };
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={tl.x} y1={tl.y} x2={bl.x} y2={bl.y} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.6} />
          <line x1={tl.x} y1={tl.y} x2={tr.x} y2={tr.y} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.6} />
          <line x1={tip.x} y1={tip.y} x2={tl.x} y2={tl.y} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.6} />
          <polygon
            points={`${tip.x},${tip.y} ${bl.x},${bl.y} ${br.x},${br.y}`}
            fill={c}
            fillOpacity={0.16}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <polygon
            points={`${tip.x},${tip.y} ${br.x},${br.y} ${tr.x},${tr.y}`}
            fill={c}
            fillOpacity={0.3}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'prism': {
      const f1 = { x: w * 0.28, y: 12 };
      const f2 = { x: 10, y: h - 14 };
      const f3 = { x: w * 0.56, y: h - 14 };
      const dx = w * 0.34;
      const dy = -h * 0.14;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={f2.x} y1={f2.y} x2={f2.x + dx} y2={f2.y + dy} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.55} />
          <line x1={f2.x + dx} y1={f2.y + dy} x2={f1.x + dx} y2={f1.y + dy} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.55} />
          <line x1={f2.x + dx} y1={f2.y + dy} x2={f3.x + dx} y2={f3.y + dy} stroke={c} strokeWidth={1.6} strokeDasharray="4 4" strokeOpacity={0.55} />
          <polygon
            points={`${f1.x},${f1.y} ${f1.x + dx},${f1.y + dy} ${f3.x + dx},${f3.y + dy} ${f3.x},${f3.y}`}
            fill={c}
            fillOpacity={0.28}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <polygon
            points={`${f1.x},${f1.y} ${f2.x},${f2.y} ${f3.x},${f3.y}`}
            fill={c}
            fillOpacity={0.14}
            stroke={c}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'net-cube': {
      // Cross-shaped cube net (4 vertical, 3 horizontal)
      const cell = Math.min((w - 16) / 4, (h - 16) / 3);
      const ox = (w - cell * 4) / 2;
      const oy = (h - cell * 3) / 2;
      const squares = [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [3, 1],
        [1, 2],
      ];
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          {squares.map(([gx, gy], i) => (
            <rect
              key={i}
              x={ox + gx * cell}
              y={oy + gy * cell}
              width={cell}
              height={cell}
              fill={c}
              fillOpacity={i === 2 ? 0.25 : 0.12}
              stroke={c}
              strokeWidth={2}
            />
          ))}
          <text x={w / 2} y={h - 2} textAnchor="middle" fontSize="11" fill={c} fontWeight="700">
            گسترده مکعب
          </text>
        </svg>
      );
    }

    case 'net-pyramid': {
      const s = Math.min(w, h) * 0.3;
      const cx = w / 2;
      const cy = h / 2;
      const half = s / 2;
      const tip = s * 0.88;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <rect
            x={cx - half}
            y={cy - half}
            width={s}
            height={s}
            fill={c}
            fillOpacity={0.28}
            stroke={c}
            strokeWidth={2}
          />
          <polygon points={`${cx - half},${cy - half} ${cx + half},${cy - half} ${cx},${cy - half - tip}`} fill={c} fillOpacity={0.14} stroke={c} strokeWidth={2} />
          <polygon points={`${cx - half},${cy + half} ${cx + half},${cy + half} ${cx},${cy + half + tip}`} fill={c} fillOpacity={0.14} stroke={c} strokeWidth={2} />
          <polygon points={`${cx - half},${cy - half} ${cx - half},${cy + half} ${cx - half - tip},${cy}`} fill={c} fillOpacity={0.14} stroke={c} strokeWidth={2} />
          <polygon points={`${cx + half},${cy - half} ${cx + half},${cy + half} ${cx + half + tip},${cy}`} fill={c} fillOpacity={0.14} stroke={c} strokeWidth={2} />
          <text x={cx} y={h - 2} textAnchor="middle" fontSize="11" fill={c} fontWeight="700">
            گسترده هرم
          </text>
        </svg>
      );
    }

    case 'net-cylinder': {
      const rw = w * 0.72;
      const rh = h * 0.38;
      const r = Math.min(w * 0.16, h * 0.18);
      const rx = (w - rw) / 2;
      const ry = (h - rh) / 2;
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <circle cx={w / 2} cy={ry - r} r={r} fill={c} fillOpacity={0.22} stroke={c} strokeWidth={2} />
          <rect x={rx} y={ry} width={rw} height={rh} fill={c} fillOpacity={0.14} stroke={c} strokeWidth={2} />
          <circle cx={w / 2} cy={ry + rh + r} r={r} fill={c} fillOpacity={0.22} stroke={c} strokeWidth={2} />
          <text x={w / 2} y={h - 2} textAnchor="middle" fontSize="11" fill={c} fontWeight="700">
            گسترده استوانه
          </text>
        </svg>
      );
    }
  }
};

export const FractionVisual: React.FC<{ obj: FractionObject }> = ({ obj }) => {
  const w = Math.max(obj.width, 60);
  const h = Math.max(obj.height, 60);
  const den = Math.max(1, Math.min(24, obj.denominator));
  const num = Math.max(0, Math.min(den, obj.numerator));
  const c = obj.color;

  if (obj.shape === 'bar') {
    const barW = w - 16;
    const barH = Math.max(28, h - 38);
    const cellW = barW / den;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {Array.from({ length: den }).map((_, i) => (
          <rect
            key={i}
            x={8 + i * cellW}
            y={8}
            width={cellW}
            height={barH}
            fill={i < num ? c : '#ffffff'}
            fillOpacity={i < num ? 0.42 : 0.9}
            stroke={c}
            strokeWidth={2}
          />
        ))}
        {obj.showSymmetry && (
          <>
            <line x1={w / 2} y1={2} x2={w / 2} y2={barH + 14} stroke="#e11d48" strokeWidth={2} strokeDasharray="5 4" />
            <line x1={2} y1={8 + barH / 2} x2={w - 2} y2={8 + barH / 2} stroke="#e11d48" strokeWidth={2} strokeDasharray="5 4" />
          </>
        )}
        <text
          x={w / 2}
          y={h - 6}
          textAnchor="middle"
          fontSize="16"
          fontWeight="800"
          fill="#0f172a"
        >
          {toPersianDigits(num)} / {toPersianDigits(den)}
        </text>
      </svg>
    );
  }

  // Circular fraction
  const labelSpace = 26;
  const availH = h - labelSpace;
  const r = Math.max(16, Math.min(w - 14, availH - 10) / 2);
  const cx = w / 2;
  const cy = availH / 2 + 2;

  const slices = Array.from({ length: den }).map((_, i) => {
    if (den === 1) {
      return (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={r}
          fill={i < num ? c : '#ffffff'}
          fillOpacity={i < num ? 0.42 : 0.9}
          stroke={c}
          strokeWidth={2.2}
        />
      );
    }
    const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / den;
    const a2 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / den;
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2);
    const y2 = cy + r * Math.sin(a2);
    const largeArc = 2 * Math.PI / den > Math.PI ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    return (
      <path
        key={i}
        d={d}
        fill={i < num ? c : '#ffffff'}
        fillOpacity={i < num ? 0.42 : 0.9}
        stroke={c}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    );
  });

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {slices}
      {obj.showSymmetry && (
        <g>
          <line x1={cx} y1={cy - r - 6} x2={cx} y2={cy + r + 6} stroke="#e11d48" strokeWidth={2} strokeDasharray="5 4" />
          <line x1={cx - r - 6} y1={cy} x2={cx + r + 6} y2={cy} stroke="#e11d48" strokeWidth={2} strokeDasharray="5 4" />
        </g>
      )}
      <text
        x={cx}
        y={h - 5}
        textAnchor="middle"
        fontSize="16"
        fontWeight="800"
        fill="#0f172a"
      >
        {toPersianDigits(num)} / {toPersianDigits(den)}
      </text>
    </svg>
  );
};

export const ArrowVisual: React.FC<{ obj: ArrowObject }> = ({ obj }) => {
  const w = Math.max(obj.width, 32);
  const h = Math.max(obj.height, 32);
  const c = obj.color;
  const sw = obj.strokeWidth ?? 4;
  const cy = h / 2;
  const cx = w / 2;

  switch (obj.variant) {
    case 'right':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={8} y1={cy} x2={w - 18} y2={cy} stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <polygon points={`${w - 4},${cy} ${w - 22},${cy - 11} ${w - 22},${cy + 11}`} fill={c} />
        </svg>
      );
    case 'left':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={18} y1={cy} x2={w - 8} y2={cy} stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <polygon points={`4,${cy} 22,${cy - 11} 22,${cy + 11}`} fill={c} />
        </svg>
      );
    case 'up':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={cx} y1={18} x2={cx} y2={h - 8} stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <polygon points={`${cx},4 ${cx - 11},22 ${cx + 11},22`} fill={c} />
        </svg>
      );
    case 'down':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={cx} y1={8} x2={cx} y2={h - 18} stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <polygon points={`${cx},${h - 4} ${cx - 11},${h - 22} ${cx + 11},${h - 22}`} fill={c} />
        </svg>
      );
    case 'double':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line x1={18} y1={cy} x2={w - 18} y2={cy} stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <polygon points={`4,${cy} 22,${cy - 10} 22,${cy + 10}`} fill={c} />
          <polygon points={`${w - 4},${cy} ${w - 22},${cy - 10} ${w - 22},${cy + 10}`} fill={c} />
        </svg>
      );
    case 'curved':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <path
            d={`M 10 ${h - 12} Q ${cx} 6 ${w - 18} ${h - 18}`}
            fill="none"
            stroke={c}
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <polygon points={`${w - 6},${h - 10} ${w - 24},${h - 10} ${w - 16},${h - 26}`} fill={c} />
        </svg>
      );
    case 'dashed':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <line
            x1={8}
            y1={cy}
            x2={w - 20}
            y2={cy}
            stroke={c}
            strokeWidth={sw}
            strokeDasharray="10 7"
            strokeLinecap="round"
          />
          <polygon points={`${w - 4},${cy} ${w - 22},${cy - 11} ${w - 22},${cy + 11}`} fill={c} />
        </svg>
      );
    case 'solid-block':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <polygon
            points={`6,${cy - h * 0.16} ${w * 0.68},${cy - h * 0.16} ${w * 0.68},6 ${w - 6},${cy} ${w * 0.68},${h - 6} ${w * 0.68},${cy + h * 0.16} 6,${cy + h * 0.16}`}
            fill={c}
            fillOpacity={0.85}
            stroke={c}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'angled':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <polyline
            points={`10,${h - 12} 10,16 ${w - 18},16`}
            fill="none"
            stroke={c}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points={`${w - 4},16 ${w - 22},6 ${w - 22},26`} fill={c} />
        </svg>
      );
    case 'cursor-arrow':
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <polygon
            points={`10,8 ${w - 10},${h * 0.45} ${w * 0.52},${h * 0.58} ${w * 0.36},${h - 8}`}
            fill={c}
            stroke="#ffffff"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const NumberLineVisual: React.FC<{ obj: NumberLineObject }> = ({ obj }) => {
  const w = Math.max(obj.width, 160);
  const h = Math.max(obj.height, 70);
  const c = obj.color || '#0f172a';

  if (obj.variant === 'coord-axes') {
    const cx = w / 2;
    const cy = h / 2;
    const step = 28;
    const countX = Math.floor((w / 2 - 22) / step);
    const countY = Math.floor((h / 2 - 22) / step);
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <line x1={12} y1={cy} x2={w - 12} y2={cy} stroke={c} strokeWidth={2.4} />
        <line x1={cx} y1={12} x2={cx} y2={h - 12} stroke={c} strokeWidth={2.4} />
        <polygon points={`${w - 4},${cy} ${w - 16},${cy - 6} ${w - 16},${cy + 6}`} fill={c} />
        <polygon points={`4,${cy} 16,${cy - 6} 16,${cy + 6}`} fill={c} />
        <polygon points={`${cx},4 ${cx - 6},16 ${cx + 6},16`} fill={c} />
        <polygon points={`${cx},${h - 4} ${cx - 6},${h - 16} ${cx + 6},${h - 16}`} fill={c} />
        {Array.from({ length: countX }).map((_, idx) => {
          const i = idx + 1;
          return (
            <g key={`x_${i}`}>
              <line x1={cx + i * step} y1={cy - 4} x2={cx + i * step} y2={cy + 4} stroke={c} strokeWidth={1.6} />
              <text x={cx + i * step} y={cy + 16} textAnchor="middle" fontSize="11" fill={c} fontWeight="600">
                {toPersianDigits(i)}
              </text>
              <line x1={cx - i * step} y1={cy - 4} x2={cx - i * step} y2={cy + 4} stroke={c} strokeWidth={1.6} />
              <text x={cx - i * step} y={cy + 16} textAnchor="middle" fontSize="11" fill={c} fontWeight="600">
                {toPersianDigits(-i)}
              </text>
            </g>
          );
        })}
        {Array.from({ length: countY }).map((_, idx) => {
          const i = idx + 1;
          return (
            <g key={`y_${i}`}>
              <line x1={cx - 4} y1={cy - i * step} x2={cx + 4} y2={cy - i * step} stroke={c} strokeWidth={1.6} />
              <text x={cx - 12} y={cy - i * step + 4} textAnchor="end" fontSize="11" fill={c} fontWeight="600">
                {toPersianDigits(i)}
              </text>
              <line x1={cx - 4} y1={cy + i * step} x2={cx + 4} y2={cy + i * step} stroke={c} strokeWidth={1.6} />
              <text x={cx - 12} y={cy + i * step + 4} textAnchor="end" fontSize="11" fill={c} fontWeight="600">
                {toPersianDigits(-i)}
              </text>
            </g>
          );
        })}
        <text x={cx - 10} y={cy + 14} textAnchor="end" fontSize="11" fill={c} fontWeight="700">
          ۰
        </text>
      </svg>
    );
  }

  const min = obj.minVal;
  const max = Math.max(min + 1, obj.maxVal);
  const count = max - min;
  const padX = 24;
  const lineW = w - padX * 2;
  const step = lineW / count;
  const lineY = obj.variant === 'addition-arc' ? h * 0.66 : h * 0.52;

  const xOf = (val: number) => padX + (val - min) * step;

  const aStart = obj.arcStart ?? min;
  const j1 = obj.arcJump1 ?? 3;
  const j2 = obj.arcJump2 ?? 2;
  const aMid = aStart + j1;
  const aEnd = aMid + j2;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Main axis */}
      <line x1={10} y1={lineY} x2={w - 10} y2={lineY} stroke={c} strokeWidth={2.8} />
      <polygon points={`${w - 4},${lineY} ${w - 16},${lineY - 6} ${w - 16},${lineY + 6}`} fill={c} />
      <polygon points={`4,${lineY} 16,${lineY - 6} 16,${lineY + 6}`} fill={c} />

      {/* Addition arcs */}
      {obj.variant === 'addition-arc' && (
        <g>
          <path
            d={`M ${xOf(aStart)} ${lineY} Q ${(xOf(aStart) + xOf(aMid)) / 2} ${lineY - 46} ${xOf(aMid)} ${lineY - 2}`}
            fill="none"
            stroke="#2563eb"
            strokeWidth={2.6}
          />
          <text
            x={(xOf(aStart) + xOf(aMid)) / 2}
            y={lineY - 28}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#2563eb"
          >
            +{toPersianDigits(j1)}
          </text>
          <path
            d={`M ${xOf(aMid)} ${lineY} Q ${(xOf(aMid) + xOf(aEnd)) / 2} ${lineY - 46} ${xOf(aEnd)} ${lineY - 2}`}
            fill="none"
            stroke="#059669"
            strokeWidth={2.6}
          />
          <text
            x={(xOf(aMid) + xOf(aEnd)) / 2}
            y={lineY - 28}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#059669"
          >
            +{toPersianDigits(j2)}
          </text>
          <circle cx={xOf(aEnd)} cy={lineY} r={5} fill="#059669" />
        </g>
      )}

      {/* Ticks and numbers */}
      {Array.from({ length: count + 1 }).map((_, idx) => {
        const val = min + idx;
        const x = xOf(val);
        const isZero = val === 0;
        return (
          <g key={val}>
            <line
              x1={x}
              y1={lineY - (isZero ? 11 : 7)}
              x2={x}
              y2={lineY + (isZero ? 11 : 7)}
              stroke={isZero ? '#e11d48' : c}
              strokeWidth={isZero ? 2.6 : 1.8}
            />
            {obj.variant !== 'empty' && (
              <text
                x={x}
                y={lineY + 23}
                textAnchor="middle"
                fontSize={count > 16 ? '11' : '13'}
                fontWeight={isZero ? '800' : '600'}
                fill={isZero ? '#e11d48' : c}
              >
                {toPersianDigits(val)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
