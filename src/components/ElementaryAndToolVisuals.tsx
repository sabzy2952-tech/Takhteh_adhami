import React from 'react';
import {
  ElementaryObject,
  MathToolObject,
  StickerObject,
  TextObject,
} from '../types/whiteboard';
import { toPersianDigits } from '../utils/persian';

const CUISENAIRE_COLORS: Record<number, { bg: string; border: string; text: string }> = {
  1: { bg: '#f8fafc', border: '#94a3b8', text: '#0f172a' },
  2: { bg: '#ef4444', border: '#b91c1c', text: '#ffffff' },
  3: { bg: '#86efac', border: '#16a34a', text: '#14532d' },
  4: { bg: '#c084fc', border: '#7e22ce', text: '#ffffff' },
  5: { bg: '#fde047', border: '#ca8a04', text: '#713f12' },
  6: { bg: '#15803d', border: '#14532d', text: '#ffffff' },
  7: { bg: '#1e293b', border: '#0f172a', text: '#ffffff' },
  8: { bg: '#92400e', border: '#78350f', text: '#ffffff' },
  9: { bg: '#2563eb', border: '#1d4ed8', text: '#ffffff' },
  10: { bg: '#f97316', border: '#c2410c', text: '#ffffff' },
};

export const ElementaryVisual: React.FC<{
  obj: ElementaryObject;
  onUpdate: (patch: Partial<ElementaryObject>) => void;
}> = ({ obj, onUpdate }) => {
  const w = Math.max(obj.width, 32);
  const h = Math.max(obj.height, 32);

  if (obj.variant.startsWith('cuisenaire-')) {
    const len = Number(obj.variant.split('-')[1]) || 1;
    const palette = CUISENAIRE_COLORS[len] || CUISENAIRE_COLORS[1];
    return (
      <div
        style={{
          width: w,
          height: h,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          color: palette.text,
        }}
        className="rounded-md border-2 shadow-sm flex items-center justify-between px-1.5 font-bold text-xs relative overflow-hidden"
      >
        <div className="absolute inset-0 flex pointer-events-none">
          {Array.from({ length: len }).map((_, i) => (
            <div
              key={i}
              className="flex-1 border-l last:border-l-0 border-black/15 h-full"
            />
          ))}
        </div>
        <span className="relative z-10 mx-auto tabular-nums drop-shadow-xs">
          {toPersianDigits(len)}
        </span>
      </div>
    );
  }

  if (obj.variant === 'ten-frame') {
    const cells = obj.tenFrameCells ?? Array(10).fill(false);
    const filledCount = cells.filter(Boolean).length;
    return (
      <div
        style={{ width: w, height: h }}
        className="bg-white/95 border-2 border-slate-800 rounded-lg p-1.5 flex flex-col justify-between shadow-sm"
      >
        <div className="grid grid-cols-5 grid-rows-2 gap-1 flex-1">
          {cells.map((filled, idx) => (
            <button
              key={idx}
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                const next = [...cells];
                next[idx] = !next[idx];
                onUpdate({ tenFrameCells: next });
              }}
              className="border border-slate-400 rounded flex items-center justify-center bg-slate-50 hover:bg-slate-100"
            >
              {filled && (
                <span className="w-4/5 h-4/5 rounded-full bg-rose-500 border-2 border-rose-700 shadow-inner" />
              )}
            </button>
          ))}
        </div>
        <div className="text-center text-[11px] font-bold text-slate-700 pt-1 tabular-nums">
          جدول ۱۰تایی: {toPersianDigits(filledCount)}
        </div>
      </div>
    );
  }

  if (obj.variant.startsWith('tally-')) {
    const count = Number(obj.variant.split('-')[1]) || 1;
    const c = obj.color || '#0f172a';
    const bars = Math.min(count, 4);
    return (
      <svg width={w} height={h} viewBox="0 0 80 60">
        {Array.from({ length: bars }).map((_, i) => (
          <line
            key={i}
            x1={16 + i * 14}
            y1={10}
            x2={16 + i * 14}
            y2={50}
            stroke={c}
            strokeWidth={5}
            strokeLinecap="round"
          />
        ))}
        {count === 5 && (
          <line
            x1={8}
            y1={44}
            x2={66}
            y2={14}
            stroke="#e11d48"
            strokeWidth={5}
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  if (obj.variant === 'base10-unit') {
    return (
      <svg width={w} height={h} viewBox="0 0 40 40">
        <rect x={4} y={8} width={26} height={26} fill="#38bdf8" stroke="#0284c7" strokeWidth={2} />
        <polygon points="4,8 12,2 38,2 30,8" fill="#7dd3fc" stroke="#0284c7" strokeWidth={2} />
        <polygon points="30,8 38,2 38,28 30,34" fill="#0ea5e9" stroke="#0284c7" strokeWidth={2} />
      </svg>
    );
  }

  if (obj.variant === 'base10-ten') {
    return (
      <svg width={w} height={h} viewBox="0 0 240 42">
        {Array.from({ length: 10 }).map((_, i) => (
          <rect
            key={i}
            x={8 + i * 22}
            y={8}
            width={22}
            height={26}
            fill="#4ade80"
            stroke="#15803d"
            strokeWidth={1.8}
          />
        ))}
      </svg>
    );
  }

  if (obj.variant === 'base10-hundred') {
    return (
      <svg width={w} height={h} viewBox="0 0 120 120">
        <rect x={6} y={6} width={108} height={108} fill="#fbbf24" stroke="#b45309" strokeWidth={2} />
        {Array.from({ length: 9 }).map((_, i) => (
          <g key={i}>
            <line
              x1={6 + ((i + 1) * 108) / 10}
              y1={6}
              x2={6 + ((i + 1) * 108) / 10}
              y2={114}
              stroke="#b45309"
              strokeWidth={1}
            />
            <line
              x1={6}
              y1={6 + ((i + 1) * 108) / 10}
              x2={114}
              y2={6 + ((i + 1) * 108) / 10}
              stroke="#b45309"
              strokeWidth={1}
            />
          </g>
        ))}
      </svg>
    );
  }

  // Cute crisp vector illustrations for grade 1 & 2 counting objects
  switch (obj.variant) {
    case 'apple':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <path d="M32 16 C22 10, 10 18, 12 34 C14 50, 24 58, 32 54 C40 58, 50 50, 52 34 C54 18, 42 10, 32 16 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2.5" />
          <path d="M32 16 Q34 6 38 4" stroke="#78350f" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M34 12 Q46 6 48 14 Q40 18 34 12 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.8" />
          <ellipse cx="22" cy="26" rx="3.5" ry="6" fill="#fecaca" fillOpacity="0.65" transform="rotate(-15 22 26)" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <ellipse cx="20" cy="24" rx="14" ry="12" fill="#f472b6" stroke="#9d174d" strokeWidth="2" />
          <ellipse cx="44" cy="24" rx="14" ry="12" fill="#f472b6" stroke="#9d174d" strokeWidth="2" />
          <ellipse cx="22" cy="42" rx="10" ry="10" fill="#fb7185" stroke="#9d174d" strokeWidth="2" />
          <ellipse cx="42" cy="42" rx="10" ry="10" fill="#fb7185" stroke="#9d174d" strokeWidth="2" />
          <circle cx="18" cy="22" r="4" fill="#fef08a" />
          <circle cx="46" cy="22" r="4" fill="#fef08a" />
          <rect x="29.5" y="16" width="5" height="32" rx="2.5" fill="#1e293b" />
          <path d="M30 16 Q24 8 20 10 M34 16 Q40 8 44 10" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'pencil':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <g transform="rotate(-35 32 32)">
            <rect x="12" y="25" width="34" height="14" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
            <rect x="6" y="25" width="6" height="14" rx="2" fill="#fb7185" stroke="#854d0e" strokeWidth="2" />
            <polygon points="46,25 58,32 46,39" fill="#fed7aa" stroke="#854d0e" strokeWidth="2" />
            <polygon points="54,29.5 59,32 54,34.5" fill="#1e293b" />
          </g>
        </svg>
      );
    case 'flower':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <line x1="32" y1="32" x2="32" y2="60" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="15"
              rx="7"
              ry="11"
              fill="#a855f7"
              stroke="#6b21a8"
              strokeWidth="1.8"
              transform={`rotate(${deg} 32 28)`}
            />
          ))}
          <circle cx="32" cy="28" r="8" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
        </svg>
      );
    case 'balloon':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <ellipse cx="32" cy="26" rx="18" ry="22" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="2.2" />
          <ellipse cx="25" cy="18" rx="4" ry="7" fill="#bfdbfe" fillOpacity="0.65" transform="rotate(-20 25 18)" />
          <polygon points="29,48 35,48 32,52" fill="#1d4ed8" />
          <path d="M32 52 Q28 57 34 62" stroke="#475569" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'ladybug':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <circle cx="32" cy="16" r="8" fill="#1e293b" />
          <ellipse cx="32" cy="36" rx="18" ry="20" fill="#ef4444" stroke="#1e293b" strokeWidth="2.4" />
          <line x1="32" y1="18" x2="32" y2="56" stroke="#1e293b" strokeWidth="2.4" />
          <circle cx="23" cy="29" r="3.2" fill="#1e293b" />
          <circle cx="41" cy="29" r="3.2" fill="#1e293b" />
          <circle cx="22" cy="42" r="3.5" fill="#1e293b" />
          <circle cx="42" cy="42" r="3.5" fill="#1e293b" />
        </svg>
      );
    case 'heart':
      return (
        <svg width={w} height={h} viewBox="0 0 64 64">
          <path
            d="M32 55 C14 43 8 30 8 21 C8 13 15 8 22 8 C27 8 30 11 32 15 C34 11 37 8 42 8 C49 8 56 13 56 21 C56 30 50 43 32 55 Z"
            fill="#f43f5e"
            stroke="#be123c"
            strokeWidth="2.5"
          />
        </svg>
      );
    default:
      return null;
  }
};

export const MathToolVisual: React.FC<{
  obj: MathToolObject;
  onUpdate: (patch: Partial<MathToolObject>) => void;
}> = ({ obj, onUpdate }) => {
  const w = Math.max(obj.width, 80);
  const h = Math.max(obj.height, 44);

  if (obj.variant === 'ruler') {
    // 15cm semi-transparent ruler
    const cmCount = 15;
    const padX = 16;
    const innerW = w - padX * 2;
    const cmStep = innerW / cmCount;
    return (
      <div
        style={{ width: w, height: h }}
        className="rounded-lg border-2 border-amber-600/80 bg-amber-100/65 backdrop-blur-[1px] shadow-md select-none overflow-hidden"
      >
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          {Array.from({ length: cmCount * 10 + 1 }).map((_, mm) => {
            const x = padX + (mm / 10) * cmStep;
            const isCm = mm % 10 === 0;
            const isHalf = mm % 5 === 0 && !isCm;
            const tickH = isCm ? h * 0.42 : isHalf ? h * 0.28 : h * 0.16;
            return (
              <g key={mm}>
                <line
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={tickH}
                  stroke="#78350f"
                  strokeWidth={isCm ? 1.8 : 1}
                />
                {isCm && (
                  <text
                    x={x}
                    y={h * 0.68}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#78350f"
                  >
                    {toPersianDigits(mm / 10)}
                  </text>
                )}
              </g>
            );
          })}
          <text x={w / 2} y={h - 5} textAnchor="middle" fontSize="10" fontWeight="600" fill="#92400e">
            خط‌کش ۱۵ سانتی‌متری
          </text>
        </svg>
      </div>
    );
  }

  if (obj.variant === 'protractor') {
    const cx = w / 2;
    const cy = h - 14;
    const r = Math.min(w / 2 - 12, h - 22);
    return (
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="overflow-visible drop-shadow-md"
      >
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`}
          fill="#e0f2fe"
          fillOpacity={0.62}
          stroke="#0284c7"
          strokeWidth={2.2}
        />
        <circle cx={cx} cy={cy} r={4} fill="#0284c7" />
        <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="#0284c7" strokeWidth={1.6} />
        {Array.from({ length: 181 }).map((_, deg) => {
          if (deg % 2 !== 0) return null;
          const rad = (deg * Math.PI) / 180;
          const isTen = deg % 10 === 0;
          const isFive = deg % 5 === 0;
          const len = isTen ? 14 : isFive ? 9 : 5;
          const x1 = cx - r * Math.cos(rad);
          const y1 = cy - r * Math.sin(rad);
          const x2 = cx - (r - len) * Math.cos(rad);
          const y2 = cy - (r - len) * Math.sin(rad);
          const tx = cx - (r - 24) * Math.cos(rad);
          const ty = cy - (r - 24) * Math.sin(rad);
          return (
            <g key={deg}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#0369a1"
                strokeWidth={isTen ? 1.6 : 0.8}
              />
              {isTen && deg % 20 === 0 && r > 75 && (
                <text
                  x={tx}
                  y={ty + 3}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#0c4a6e"
                >
                  {toPersianDigits(deg)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  if (obj.variant === 'place-value') {
    const hundreds = obj.hundreds ?? 2;
    const tens = obj.tens ?? 4;
    const ones = obj.ones ?? 6;
    const cols: Array<{ key: 'hundreds' | 'tens' | 'ones'; label: string; val: number; bg: string }> = [
      { key: 'hundreds', label: 'صدگان', val: hundreds, bg: 'bg-amber-50 border-amber-300 text-amber-900' },
      { key: 'tens', label: 'دهگان', val: tens, bg: 'bg-emerald-50 border-emerald-300 text-emerald-900' },
      { key: 'ones', label: 'یکان', val: ones, bg: 'bg-sky-50 border-sky-300 text-sky-900' },
    ];
    const total = hundreds * 100 + tens * 10 + ones;
    return (
      <div
        style={{ width: w, height: h }}
        className="bg-white/95 border-2 border-slate-700 rounded-xl shadow-md p-2 flex flex-col justify-between"
      >
        <div className="text-center text-xs font-extrabold text-slate-800 border-b border-slate-200 pb-1">
          جدول ارزش مکانی ({toPersianDigits(total)})
        </div>
        <div className="grid grid-cols-3 gap-1.5 flex-1 py-1.5">
          {cols.map((col) => (
            <div
              key={col.key}
              className={`border rounded-lg flex flex-col items-center justify-between p-1 ${col.bg}`}
            >
              <span className="text-[11px] font-bold">{col.label}</span>
              <span className="text-2xl font-extrabold tabular-nums">{toPersianDigits(col.val)}</span>
              <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdate({ [col.key]: (col.val + 1) % 10 });
                  }}
                  className="w-6 h-5 rounded bg-white/90 border border-slate-300 text-xs font-bold hover:bg-white"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdate({ [col.key]: (col.val + 9) % 10 });
                  }}
                  className="w-6 h-5 rounded bg-white/90 border border-slate-300 text-xs font-bold hover:bg-white"
                >
                  -
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (obj.variant === 'clock') {
    const hours = obj.hours ?? 3;
    const minutes = obj.minutes ?? 15;
    const size = Math.min(w, h - 38);
    const cx = w / 2;
    const cy = size / 2 + 4;
    const r = Math.max(36, size / 2 - 8);
    const minAngle = ((minutes * 6 - 90) * Math.PI) / 180;
    const hrAngle = ((((hours % 12) + minutes / 60) * 30 - 90) * Math.PI) / 180;

    return (
      <div
        style={{ width: w, height: h }}
        className="bg-white/95 border-2 border-slate-700 rounded-2xl shadow-md flex flex-col items-center justify-between p-1.5"
      >
        <svg width={w - 12} height={size} viewBox={`0 0 ${w} ${size + 8}`}>
          <circle cx={cx} cy={cy} r={r} fill="#f8fafc" stroke="#1e293b" strokeWidth={3} />
          {Array.from({ length: 60 }).map((_, m) => {
            const a = ((m * 6 - 90) * Math.PI) / 180;
            const isHr = m % 5 === 0;
            return (
              <line
                key={m}
                x1={cx + (r - 2) * Math.cos(a)}
                y1={cy + (r - 2) * Math.sin(a)}
                x2={cx + (r - (isHr ? 9 : 4)) * Math.cos(a)}
                y2={cy + (r - (isHr ? 9 : 4)) * Math.sin(a)}
                stroke={isHr ? '#0f172a' : '#94a3b8'}
                strokeWidth={isHr ? 2 : 1}
              />
            );
          })}
          {Array.from({ length: 12 }).map((_, idx) => {
            const num = idx + 1;
            const a = ((num * 30 - 90) * Math.PI) / 180;
            return (
              <text
                key={num}
                x={cx + (r - 19) * Math.cos(a)}
                y={cy + (r - 19) * Math.sin(a) + 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="#0f172a"
              >
                {toPersianDigits(num)}
              </text>
            );
          })}
          {/* Hour hand */}
          <line
            x1={cx}
            y1={cy}
            x2={cx + r * 0.52 * Math.cos(hrAngle)}
            y2={cy + r * 0.52 * Math.sin(hrAngle)}
            stroke="#0f172a"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          {/* Minute hand */}
          <line
            x1={cx}
            y1={cy}
            x2={cx + r * 0.78 * Math.cos(minAngle)}
            y2={cy + r * 0.78 * Math.sin(minAngle)}
            stroke="#e11d48"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r={4.5} fill="#e11d48" />
        </svg>

        <div
          className="flex items-center justify-center gap-1.5 text-xs font-bold tabular-nums w-full pb-0.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate({ hours: hours === 12 ? 1 : hours + 1 });
            }}
            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[11px]"
          >
            +ساعت
          </button>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-xs">
            {toPersianDigits(String(hours).padStart(2, '0'))}:
            {toPersianDigits(String(minutes).padStart(2, '0'))}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate({ minutes: (minutes + 5) % 60 });
            }}
            className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-[11px]"
          >
            +۵دقیقه
          </button>
        </div>
      </div>
    );
  }

  // Formula block
  return (
    <div
      style={{ width: w, height: h, color: obj.color || '#0f172a' }}
      className="bg-white/95 border-2 border-indigo-200 rounded-xl shadow-sm px-3 py-2 flex items-center justify-center text-center"
    >
      <span dir="ltr" className="math-serif text-xl sm:text-2xl font-bold tracking-wide select-none">
        {obj.formulaText || 'a² + b² = c²'}
      </span>
    </div>
  );
};

export const StickerVisual: React.FC<{ obj: StickerObject }> = ({ obj }) => {
  const w = Math.max(obj.width, 44);
  const h = Math.max(obj.height, 44);

  if (obj.variant === 'custom-image' && obj.imageUrl) {
    return (
      <img
        src={obj.imageUrl}
        alt="استیکر"
        style={{ width: w, height: h }}
        className="object-contain pointer-events-none select-none"
        referrerPolicy="no-referrer"
      />
    );
  }

  switch (obj.variant) {
    case 'pointing-finger':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="85%" height="85%" viewBox="0 0 64 64" className="anim-point">
            <path
              d="M28 8C31 8 33.5 10.5 33.5 13.5V29C35 28 37 27.6 38.8 28.2C40.7 28.8 42.1 30.2 42.6 32C44.2 31.3 46.1 31.5 47.6 32.6C49.1 33.7 50 35.4 50 37.3V45C50 53.3 43.3 60 35 60H31C23.5 60 17.2 54.8 15.5 47.5L12.2 35.5C11.4 32.6 13.2 29.6 16.1 29C18.5 28.5 20.8 29.7 21.8 31.9L22.5 33.5V13.5C22.5 10.5 25 8 28 8Z"
              fill="#fde047"
              stroke="#1e293b"
              strokeWidth="2.8"
            />
          </svg>
        </div>
      );

    case 'waving-hand':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="85%" height="85%" viewBox="0 0 64 64" className="anim-wave">
            <path
              d="M22 30V14C22 11.8 23.8 10 26 10C28.2 10 30 11.8 30 14V26V10C30 7.8 31.8 6 34 6C36.2 6 38 7.8 38 10V27V12C38 9.8 39.8 8 42 8C44.2 8 46 9.8 46 12V30L49 26C50.6 24.4 53.2 24.4 54.8 26C56.4 27.6 56.4 30.2 54.8 31.8L44 46C40.5 51 35.2 54 29 54C19.6 54 14 47.2 14 38V22C14 19.8 15.8 18 18 18C20.2 18 22 19.8 22 22V30Z"
              fill="#fbbf24"
              stroke="#1e293b"
              strokeWidth="2.6"
            />
          </svg>
        </div>
      );

    case 'bouncing-arrow':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="85%" height="85%" viewBox="0 0 64 64" className="anim-bounce">
            <path
              d="M32 54L12 32H24V10H40V32H52L32 54Z"
              fill="#ef4444"
              stroke="#991b1b"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case 'focus-circle':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="92%" height="92%" viewBox="0 0 80 80" className="anim-pulse-ring">
            <circle cx="40" cy="40" r="32" fill="none" stroke="#ef4444" strokeWidth="5" strokeDasharray="10 6" />
            <circle cx="40" cy="40" r="22" fill="none" stroke="#f59e0b" strokeWidth="3" />
          </svg>
        </div>
      );

    case 'star':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="88%" height="88%" viewBox="0 0 64 64" className="anim-twinkle">
            <polygon
              points="32,6 39.5,22.5 57.5,24.8 44,37.2 47.6,55 32,46 16.4,55 20,37.2 6.5,24.8 24.5,22.5"
              fill="#facc15"
              stroke="#ca8a04"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case 'check-praise':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="88%" height="88%" viewBox="0 0 64 64" className="anim-bounce">
            <circle cx="32" cy="32" r="26" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
            <polyline
              points="19,33 28,42 46,23"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case 'idea-bulb':
      return (
        <div style={{ width: w, height: h }} className="flex items-center justify-center">
          <svg width="85%" height="85%" viewBox="0 0 64 64" className="anim-glow">
            <path
              d="M32 10C22 10 15 17.5 15 26.5C15 32.5 18.5 37.5 23 40.5V46H41V40.5C45.5 37.5 49 32.5 49 26.5C49 17.5 42 10 32 10Z"
              fill="#fde047"
              stroke="#a16207"
              strokeWidth="2.6"
            />
            <rect x="24" y="48" width="16" height="6" rx="2" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
            <path d="M27 28L32 22L37 28" stroke="#ca8a04" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'afarin-badge':
      return (
        <div
          style={{ width: w, height: h }}
          className="flex items-center justify-center anim-twinkle"
        >
          <div className="w-full h-full rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 border-4 border-amber-300 shadow-lg flex items-center justify-center text-white font-extrabold text-lg">
            آفرین!
          </div>
        </div>
      );

    default:
      return null;
  }
};

export const TextVisual: React.FC<{
  obj: TextObject;
  isEditing: boolean;
  onFinishEdit: (nextText: string) => void;
}> = ({ obj, isEditing, onFinishEdit }) => {
  if (isEditing) {
    return (
      <textarea
        autoFocus
        defaultValue={obj.text}
        onPointerDown={(e) => e.stopPropagation()}
        onBlur={(e) => onFinishEdit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            onFinishEdit((e.target as HTMLTextAreaElement).value);
          }
        }}
        style={{
          width: obj.width,
          height: obj.height,
          color: obj.color,
          fontSize: obj.fontSize,
        }}
        className="w-full h-full bg-white/90 border-2 border-blue-500 rounded-lg p-2 resize-none outline-none font-bold leading-snug"
      />
    );
  }
  return (
    <div
      style={{
        width: obj.width,
        height: obj.height,
        color: obj.color,
        fontSize: obj.fontSize,
      }}
      className="w-full h-full p-1.5 font-bold leading-snug whitespace-pre-wrap break-words"
    >
      {obj.text || 'متن خود را بنویسید...'}
    </div>
  );
};
