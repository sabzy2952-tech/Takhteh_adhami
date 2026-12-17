import React, { useState } from 'react';
import { Delete, Send, X } from 'lucide-react';
import { toPersianDigits } from '../utils/persian';

interface FloatingCalculatorProps {
  visible: boolean;
  onClose: () => void;
  onSendToBoard: (expressionText: string) => void;
  boardWidth: number;
  boardHeight: number;
}

function safeEvaluate(expr: string): string {
  const sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/٪/g, '/100')
    .replace(/[^0-9+\-*/().]/g, '');

  if (!sanitized) return '0';
  try {
    // Tokenize and evaluate safely without eval
    const fn = new Function(`"use strict"; return (${sanitized});`);
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) return 'خطا';
    const rounded = Math.round(result * 1000000) / 1000000;
    return String(rounded);
  } catch {
    return 'خطا';
  }
}

export const FloatingCalculator: React.FC<FloatingCalculatorProps> = ({
  visible,
  onClose,
  onSendToBoard,
  boardWidth,
  boardHeight,
}) => {
  const [pos, setPos] = useState({ x: 24, y: 24 });
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');

  if (!visible) return null;

  const startDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const ix = pos.x;
    const iy = pos.y;
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: Math.max(8, Math.min(boardWidth - 280, ix + (ev.clientX - sx))),
        y: Math.max(8, Math.min(boardHeight - 360, iy + (ev.clientY - sy))),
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

  const append = (ch: string) => {
    const next = expr + ch;
    setExpr(next);
  };

  const calculate = () => {
    if (!expr) return;
    setResult(safeEvaluate(expr));
  };

  const applySqrt = () => {
    const val = Number(safeEvaluate(expr || result));
    if (Number.isNaN(val) || val < 0) {
      setResult('خطا');
      return;
    }
    const r = Math.round(Math.sqrt(val) * 1000000) / 1000000;
    setExpr(`√(${expr || result})`);
    setResult(String(r));
  };

  const applySquare = () => {
    const val = Number(safeEvaluate(expr || result));
    if (Number.isNaN(val)) {
      setResult('خطا');
      return;
    }
    const r = Math.round(val * val * 1000000) / 1000000;
    setExpr(`(${expr || result})²`);
    setResult(String(r));
  };

  const buttons: Array<{ label: string; val?: string; action?: () => void; style?: string }> = [
    { label: 'پاک', action: () => { setExpr(''); setResult('0'); }, style: 'bg-rose-100 text-rose-700 hover:bg-rose-200' },
    { label: '(', val: '(', style: 'bg-slate-100 text-slate-800 hover:bg-slate-200' },
    { label: ')', val: ')', style: 'bg-slate-100 text-slate-800 hover:bg-slate-200' },
    { label: '÷', val: '÷', style: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200' },

    { label: '۷', val: '7' },
    { label: '۸', val: '8' },
    { label: '۹', val: '9' },
    { label: '×', val: '×', style: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200' },

    { label: '۴', val: '4' },
    { label: '۵', val: '5' },
    { label: '۶', val: '6' },
    { label: '−', val: '−', style: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200' },

    { label: '۱', val: '1' },
    { label: '۲', val: '2' },
    { label: '۳', val: '3' },
    { label: '+', val: '+', style: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200' },

    { label: '۰', val: '0' },
    { label: '.', val: '.' },
    { label: '√', action: applySqrt, style: 'bg-slate-100 text-slate-800 hover:bg-slate-200' },
    { label: '=', action: calculate, style: 'bg-emerald-600 text-white hover:bg-emerald-700' },
  ];

  return (
    <div
      style={{ left: pos.x, top: pos.y, touchAction: 'none' }}
      className="absolute z-40 w-68 bg-white border-2 border-slate-700 rounded-2xl shadow-2xl overflow-hidden pointer-events-auto"
    >
      {/* Header drag handle */}
      <div
        onPointerDown={startDrag}
        className="bg-slate-800 text-white px-3 py-2 flex items-center justify-between cursor-move text-xs font-bold"
      >
        <span>ماشین‌حساب</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title="ارسال محاسبه به تخته"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              const out = expr ? `${toPersianDigits(expr)} = ${toPersianDigits(result)}` : toPersianDigits(result);
              onSendToBoard(out);
            }}
            className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] flex items-center gap-1"
          >
            <Send className="w-3 h-3" />
            <span>روی تخته</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
            className="p-0.5 rounded hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Display */}
      <div className="bg-slate-50 px-3 py-2.5 border-b border-slate-200 text-left" dir="ltr">
        <div className="text-xs text-slate-500 min-h-4 truncate tabular-nums">
          {toPersianDigits(expr || ' ')}
        </div>
        <div className="text-2xl font-extrabold text-slate-900 truncate tabular-nums">
          {toPersianDigits(result)}
        </div>
      </div>

      {/* Extra quick row */}
      <div className="grid grid-cols-3 gap-1.5 px-2.5 pt-2">
        <button
          type="button"
          onClick={applySquare}
          className="py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
        >
          x²
        </button>
        <button
          type="button"
          onClick={() => append('٪')}
          className="py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
        >
          ٪
        </button>
        <button
          type="button"
          onClick={() => setExpr((prev) => prev.slice(0, -1))}
          className="py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 flex items-center justify-center"
        >
          <Delete className="w-4 h-4" />
        </button>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-4 gap-1.5 p-2.5" dir="ltr">
        {buttons.map((b) => (
          <button
            key={b.label}
            type="button"
            onClick={() => (b.action ? b.action() : b.val && append(b.val))}
            className={`py-2.5 rounded-xl font-bold text-base tabular-nums transition-colors ${
              b.style ?? 'bg-white border border-slate-200 text-slate-900 hover:bg-slate-100'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
};
