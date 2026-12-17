import React, { useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Box,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  FilePlus2,
  Hand,
  Highlighter,
  ImagePlus,
  Minus,
  MousePointer,
  MousePointerClick,
  Palette,
  Pause,
  PenTool,
  PieChart,
  Play,
  Plus,
  Redo2,
  Ruler,
  Shapes,
  Sparkles,
  SquareDashed,
  Sticker,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Move,
} from 'lucide-react';
import {
  ArrowVariant,
  BackgroundType,
  BookLayerState,
  CategoryId,
  CurtainState,
  ElementaryVariant,
  NumberLineVariant,
  Shape2DVariant,
  Shape3DVariant,
  SpotlightState,
  StickerVariant,
  TimerState,
  ToolType,
} from '../types/whiteboard';
import { toPersianDigits } from '../utils/persian';
import { RecordingStatus } from '../hooks/useBoardRecorder';

interface TopToolbarProps {
  tool: ToolType;
  onSelectTool: (t: ToolType) => void;
  color: string;
  onChangeColor: (c: string) => void;
  strokeWidth: number;
  onChangeStrokeWidth: (w: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearBoard: () => void;

  // Pages
  pageIndex: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  onAddPage: () => void;
  onDeletePage: () => void;

  // Category drawer
  activeCategory: CategoryId;
  onToggleCategory: (cat: CategoryId) => void;

  // Add objects callbacks
  onAddShape2D: (variant: Shape2DVariant) => void;
  onAddShape3D: (variant: Shape3DVariant) => void;
  onAddFraction: (shape: 'circle' | 'bar', num: number, den: number, symmetry: boolean) => void;
  onAddArrow: (variant: ArrowVariant) => void;
  onAddNumberLine: (variant: NumberLineVariant) => void;
  onAddElementary: (variant: ElementaryVariant) => void;
  onAddMathTool: (variant: 'ruler' | 'protractor' | 'place-value' | 'clock' | 'formula', formulaText?: string) => void;
  onAddSticker: (variant: StickerVariant, customUrl?: string) => void;

  // Focus & classroom tools
  spotlight: SpotlightState;
  onUpdateSpotlight: (patch: Partial<SpotlightState>) => void;
  curtain: CurtainState;
  onUpdateCurtain: (patch: Partial<CurtainState>) => void;
  timer: TimerState;
  onUpdateTimer: (patch: Partial<TimerState>) => void;

  // Background
  background: BackgroundType;
  onChangeBackground: (bg: BackgroundType, customUrl?: string) => void;

  // Book & PDF
  bookLayer: BookLayerState | null;
  isPdfLoading: boolean;
  onUploadBookOrPdf: (file: File) => void;
  onLoadSampleBookPage: () => void;
  onUpdateBook: (patch: Partial<BookLayerState>) => void;
  onToggleSmartBookMode: () => void;
  onFillSelectedSymmetry: () => void;
  onFillSelectedColor: () => void;
  onClearSelectedCells: () => void;
  onRemoveBook: () => void;

  // Calculator & Recorder
  calcVisible: boolean;
  onToggleCalc: () => void;
  recSupported: boolean;
  recStatus: RecordingStatus;
  recSeconds: number;
  onStartRec: () => void;
  onPauseResumeRec: () => void;
  onStopRec: () => void;
}

const COLOR_SWATCHES = [
  { hex: '#0f172a', name: 'مشکی' },
  { hex: '#2563eb', name: 'آبی' },
  { hex: '#dc2626', name: 'قرمز' },
  { hex: '#16a34a', name: 'سبز' },
  { hex: '#ea580c', name: 'نارنجی' },
  { hex: '#9333ea', name: 'بنفش' },
  { hex: '#facc15', name: 'زرد' },
  { hex: '#ffffff', name: 'سفید' },
];

const CATEGORIES: Array<{
  id: Exclude<CategoryId, null>;
  label: string;
  icon: React.ReactNode;
  badgeClass: string;
}> = [
  { id: 'shapes2d', label: 'اشکال هندسی', icon: <Shapes className="w-4 h-4" />, badgeClass: 'bg-sky-100 text-sky-800 border-sky-300' },
  { id: 'shapes3d', label: 'سه‌بعدی و گسترده', icon: <Box className="w-4 h-4" />, badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
  { id: 'fractions', label: 'کسرها', icon: <PieChart className="w-4 h-4" />, badgeClass: 'bg-rose-100 text-rose-800 border-rose-300' },
  { id: 'arrows', label: 'فلش‌ها', icon: <ArrowLeftRight className="w-4 h-4" />, badgeClass: 'bg-amber-100 text-amber-800 border-amber-300' },
  { id: 'numberlines', label: 'محورها', icon: <Ruler className="w-4 h-4" />, badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { id: 'elementary', label: 'پایه اول و دوم', icon: <Sparkles className="w-4 h-4" />, badgeClass: 'bg-pink-100 text-pink-800 border-pink-300' },
  { id: 'mathtools', label: 'ابزار و فرمول', icon: <Calculator className="w-4 h-4" />, badgeClass: 'bg-violet-100 text-violet-800 border-violet-300' },
  { id: 'stickers', label: 'استیکر و گیف', icon: <Sticker className="w-4 h-4" />, badgeClass: 'bg-orange-100 text-orange-800 border-orange-300' },
  { id: 'focus', label: 'تمرکز و زمان', icon: <Clock className="w-4 h-4" />, badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
  { id: 'backgrounds', label: 'پس‌زمینه', icon: <Palette className="w-4 h-4" />, badgeClass: 'bg-teal-100 text-teal-800 border-teal-300' },
  { id: 'bookpdf', label: 'کتاب و PDF', icon: <BookOpen className="w-4 h-4" />, badgeClass: 'bg-lime-100 text-lime-800 border-lime-300' },
];

const SHAPES_2D: Array<{ variant: Shape2DVariant; label: string }> = [
  { variant: 'square', label: 'مربع' },
  { variant: 'rectangle', label: 'مستطیل' },
  { variant: 'triangle', label: 'مثلث' },
  { variant: 'right-triangle', label: 'مثلث قائم‌الزاویه' },
  { variant: 'isosceles-triangle', label: 'متساوی‌الساقین' },
  { variant: 'circle', label: 'دایره' },
  { variant: 'ellipse', label: 'بیضی' },
  { variant: 'rhombus', label: 'لوزی' },
  { variant: 'parallelogram', label: 'متوازی‌الاضلاع' },
  { variant: 'trapezoid', label: 'ذوزنقه' },
  { variant: 'pentagon', label: 'پنج‌ضلعی' },
  { variant: 'hexagon', label: 'شش‌ضلعی' },
  { variant: 'octagon', label: 'هشت‌ضلعی' },
  { variant: 'star', label: 'ستاره' },
];

const SHAPES_3D: Array<{ variant: Shape3DVariant; label: string }> = [
  { variant: 'cube', label: 'مکعب' },
  { variant: 'cuboid', label: 'مکعب‌مستطیل' },
  { variant: 'sphere', label: 'کره' },
  { variant: 'cylinder', label: 'استوانه' },
  { variant: 'cone', label: 'مخروط' },
  { variant: 'pyramid', label: 'هرم' },
  { variant: 'prism', label: 'منشور' },
  { variant: 'net-cube', label: 'گسترده مکعب' },
  { variant: 'net-pyramid', label: 'گسترده هرم' },
  { variant: 'net-cylinder', label: 'گسترده استوانه' },
];

const ARROWS_LIST: Array<{ variant: ArrowVariant; label: string }> = [
  { variant: 'right', label: 'فلش راست' },
  { variant: 'left', label: 'فلش چپ' },
  { variant: 'up', label: 'فلش بالا' },
  { variant: 'down', label: 'فلش پایین' },
  { variant: 'double', label: 'دوطرفه' },
  { variant: 'curved', label: 'خمیده' },
  { variant: 'dashed', label: 'نقطه‌چین' },
  { variant: 'solid-block', label: 'توپر' },
  { variant: 'angled', label: 'زاویه‌دار' },
  { variant: 'cursor-arrow', label: 'فلش موس' },
];

const NUMBER_LINES: Array<{ variant: NumberLineVariant; label: string }> = [
  { variant: '0-10', label: 'محور ۰ تا ۱۰' },
  { variant: '0-20', label: 'محور ۰ تا ۲۰' },
  { variant: 'neg-pos', label: 'منفی و مثبت' },
  { variant: 'empty', label: 'محور خالی' },
  { variant: 'addition-arc', label: 'محور با کمان جمع' },
  { variant: 'coord-axes', label: 'دستگاه مختصات' },
];

const ELEMENTARY_ITEMS: Array<{ variant: ElementaryVariant; label: string; emoji: string }> = [
  { variant: 'butterfly', label: 'پروانه', emoji: '🦋' },
  { variant: 'apple', label: 'سیب', emoji: '🍎' },
  { variant: 'pencil', label: 'مداد', emoji: '✏️' },
  { variant: 'flower', label: 'گل', emoji: '🌸' },
  { variant: 'balloon', label: 'بادکنک', emoji: '🎈' },
  { variant: 'ladybug', label: 'کفشدوزک', emoji: '🐞' },
  { variant: 'heart', label: 'قلب', emoji: '❤️' },
  { variant: 'tally-1', label: 'چوب‌خط ۱', emoji: '|' },
  { variant: 'tally-2', label: 'چوب‌خط ۲', emoji: '||' },
  { variant: 'tally-3', label: 'چوب‌خط ۳', emoji: '|||' },
  { variant: 'tally-4', label: 'چوب‌خط ۴', emoji: '||||' },
  { variant: 'tally-5', label: 'چوب‌خط ۵', emoji: '卌' },
  { variant: 'base10-unit', label: 'مکعب یکی', emoji: '🟦' },
  { variant: 'base10-ten', label: 'میله ده‌تایی', emoji: '🟩' },
  { variant: 'base10-hundred', label: 'صفحه صدتایی', emoji: '🟨' },
  { variant: 'ten-frame', label: 'جدول ۱۰تایی', emoji: '⊞' },
  { variant: 'cuisenaire-1', label: 'کویزنر ۱', emoji: '۱' },
  { variant: 'cuisenaire-2', label: 'کویزنر ۲', emoji: '۲' },
  { variant: 'cuisenaire-3', label: 'کویزنر ۳', emoji: '۳' },
  { variant: 'cuisenaire-4', label: 'کویزنر ۴', emoji: '۴' },
  { variant: 'cuisenaire-5', label: 'کویزنر ۵', emoji: '۵' },
  { variant: 'cuisenaire-6', label: 'کویزنر ۶', emoji: '۶' },
  { variant: 'cuisenaire-7', label: 'کویزنر ۷', emoji: '۷' },
  { variant: 'cuisenaire-8', label: 'کویزنر ۸', emoji: '۸' },
  { variant: 'cuisenaire-9', label: 'کویزنر ۹', emoji: '۹' },
  { variant: 'cuisenaire-10', label: 'کویزنر ۱۰', emoji: '۱۰' },
];

const STICKERS_LIST: Array<{ variant: StickerVariant; label: string; symbol: string }> = [
  { variant: 'pointing-finger', label: 'انگشت اشاره', symbol: '👆' },
  { variant: 'waving-hand', label: 'دست تکان‌خور', symbol: '👋' },
  { variant: 'bouncing-arrow', label: 'فلش جهنده', symbol: '⬇️' },
  { variant: 'focus-circle', label: 'دایره تمرکز', symbol: '⭕' },
  { variant: 'star', label: 'ستاره تشویق', symbol: '⭐' },
  { variant: 'check-praise', label: 'تیک تشویق', symbol: '✅' },
  { variant: 'idea-bulb', label: 'لامپ ایده', symbol: '💡' },
  { variant: 'afarin-badge', label: 'نشان آفرین', symbol: '🏆' },
];

const BACKGROUNDS_LIST: Array<{ id: BackgroundType; label: string; preview: string }> = [
  { id: 'white', label: 'سفید ساده', preview: 'bg-white border-slate-300' },
  { id: 'grid-small', label: 'شطرنجی ریز', preview: 'bg-slate-50 border-slate-300' },
  { id: 'grid-large', label: 'شطرنجی درشت', preview: 'bg-slate-100 border-slate-300' },
  { id: 'dots', label: 'نقطه‌چین', preview: 'bg-white border-slate-300' },
  { id: 'isometric', label: 'شبکه ایزومتریک', preview: 'bg-sky-50 border-sky-300' },
  { id: 'lined', label: 'خط‌دار', preview: 'bg-blue-50 border-blue-300' },
  { id: 'two-line', label: 'دوخطی مشق', preview: 'bg-indigo-50 border-indigo-300' },
  { id: 'xy-coords', label: 'مختصات X-Y', preview: 'bg-slate-50 border-slate-400' },
  { id: 'greenboard', label: 'تخته سبز', preview: 'bg-[#17422f] text-white border-emerald-700' },
  { id: 'navyboard', label: 'تخته سرمه‌ای', preview: 'bg-[#14233c] text-white border-blue-900' },
  { id: 'cream', label: 'کاغذ کرم', preview: 'bg-[#fbf6ea] border-amber-300' },
];

const FORMULA_SYMBOLS = [
  '+', '−', '×', '÷', '=', '≠', '≈', '<', '>', '≤', '≥',
  '√', '²', '³', 'π', '°', '∠', '△', '⊥', '∥', '٪', '∞', '∑', '½', '¾', '⅔',
];

export const TopToolbar: React.FC<TopToolbarProps> = (props) => {
  const {
    tool,
    onSelectTool,
    color,
    onChangeColor,
    strokeWidth,
    onChangeStrokeWidth,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onClearBoard,
    pageIndex,
    totalPages,
    onPrevPage,
    onNextPage,
    onAddPage,
    onDeletePage,
    activeCategory,
    onToggleCategory,
  } = props;

  const [fracNum, setFracNum] = useState(1);
  const [fracDen, setFracDen] = useState(4);
  const [fracSymmetry, setFracSymmetry] = useState(false);
  const [formulaInput, setFormulaInput] = useState('a² + b² = c²');

  const stickerFileRef = useRef<HTMLInputElement | null>(null);
  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const bookFileRef = useRef<HTMLInputElement | null>(null);

  const drawingTools: Array<{ id: ToolType; label: string; icon: React.ReactNode }> = [
    { id: 'select', label: 'انتخاب و جابجایی', icon: <MousePointer className="w-4 h-4" /> },
    { id: 'pen', label: 'قلم آزاد', icon: <PenTool className="w-4 h-4" /> },
    { id: 'smart-pen', label: 'قلم هوشمند', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'line', label: 'خط صاف', icon: <Minus className="w-4 h-4" /> },
    { id: 'dashed', label: 'خط‌چین', icon: <SquareDashed className="w-4 h-4" /> },
    { id: 'highlighter', label: 'هایلایت', icon: <Highlighter className="w-4 h-4" /> },
    { id: 'eraser', label: 'پاک‌کن نوشته‌ها', icon: <Eraser className="w-4 h-4" /> },
    { id: 'laser', label: 'لیزر محوشونده', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'finger-pointer', label: 'اشاره‌گر انگشت', icon: <Hand className="w-4 h-4" /> },
    { id: 'mouse-pointer', label: 'فلش موس متحرک', icon: <MousePointerClick className="w-4 h-4" /> },
    { id: 'text', label: 'افزودن متن', icon: <Type className="w-4 h-4" /> },
  ];

  const renderCategoryDrawer = () => {
    if (!activeCategory) return null;

    return (
      <div className="bg-slate-50 border-b border-indigo-200 px-3 py-2.5 shadow-inner">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
            <span>{CATEGORIES.find((c) => c.id === activeCategory)?.label}</span>
          </div>
          <button
            type="button"
            onClick={() => onToggleCategory(null)}
            className="px-2 py-1 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>بستن</span>
          </button>
        </div>

        <div className="toolbar-scroll overflow-x-auto pb-1">
          {activeCategory === 'shapes2d' && (
            <div className="flex items-center gap-1.5 min-w-max">
              {SHAPES_2D.map((item) => (
                <button
                  key={item.variant}
                  type="button"
                  onClick={() => props.onAddShape2D(item.variant)}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-400 text-xs font-bold text-slate-800 transition-colors whitespace-nowrap shrink-0 shadow-2xs"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {activeCategory === 'shapes3d' && (
            <div className="flex items-center gap-1.5 min-w-max">
              {SHAPES_3D.map((item) => (
                <button
                  key={item.variant}
                  type="button"
                  onClick={() => props.onAddShape3D(item.variant)}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-400 text-xs font-bold text-slate-800 transition-colors whitespace-nowrap shrink-0 shadow-2xs"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {activeCategory === 'fractions' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold tabular-nums">
                <span className="text-slate-600">صورت:</span>
                <button
                  type="button"
                  onClick={() => setFracNum((n) => Math.max(0, n - 1))}
                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200"
                >
                  -
                </button>
                <span className="w-5 text-center">{toPersianDigits(fracNum)}</span>
                <button
                  type="button"
                  onClick={() => setFracNum((n) => Math.min(fracDen, n + 1))}
                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200"
                >
                  +
                </button>

                <span className="text-slate-600 mr-2">مخرج:</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.max(1, fracDen - 1);
                    setFracDen(next);
                    setFracNum((n) => Math.min(n, next));
                  }}
                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200"
                >
                  -
                </button>
                <span className="w-5 text-center">{toPersianDigits(fracDen)}</span>
                <button
                  type="button"
                  onClick={() => setFracDen((d) => Math.min(20, d + 1))}
                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFracSymmetry((s) => !s)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  fracSymmetry
                    ? 'bg-rose-600 text-white border-rose-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50'
                }`}
              >
                خط تقارن: {fracSymmetry ? 'روشن' : 'خاموش'}
              </button>

              <button
                type="button"
                onClick={() => props.onAddFraction('circle', fracNum, fracDen, fracSymmetry)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
              >
                افزودن کسر دایره‌ای ({toPersianDigits(fracNum)}/{toPersianDigits(fracDen)})
              </button>

              <button
                type="button"
                onClick={() => props.onAddFraction('bar', fracNum, fracDen, fracSymmetry)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs"
              >
                افزودن کسر نواری ({toPersianDigits(fracNum)}/{toPersianDigits(fracDen)})
              </button>
            </div>
          )}

          {activeCategory === 'arrows' && (
            <div className="flex items-center gap-1.5 min-w-max">
              {ARROWS_LIST.map((item) => (
                <button
                  key={item.variant}
                  type="button"
                  onClick={() => props.onAddArrow(item.variant)}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-400 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {activeCategory === 'numberlines' && (
            <div className="flex items-center gap-2 min-w-max">
              {NUMBER_LINES.map((item) => (
                <button
                  key={item.variant}
                  type="button"
                  onClick={() => props.onAddNumberLine(item.variant)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0"
                >
                  {item.label}
                </button>
              ))}
              <span className="text-xs text-slate-500 px-2">
                نکته: با کشیدن دستگیرهٔ گوشهٔ محور، به آن عدد اضافه یا کم می‌شود.
              </span>
            </div>
          )}

          {activeCategory === 'elementary' && (
            <div className="flex items-center gap-1.5 min-w-max">
              {ELEMENTARY_ITEMS.map((item) => (
                <button
                  key={item.variant}
                  type="button"
                  onClick={() => props.onAddElementary(item.variant)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-pink-50 border border-slate-200 hover:border-pink-400 text-xs font-bold text-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span className="text-base leading-none">{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {activeCategory === 'mathtools' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => props.onAddMathTool('ruler')}
                className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-bold"
              >
                خط‌کش ۱۵ سانتی‌متری
              </button>
              <button
                type="button"
                onClick={() => props.onAddMathTool('protractor')}
                className="px-3 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 border border-sky-300 text-sky-900 text-xs font-bold"
              >
                نقاله ۱۸۰ درجه
              </button>
              <button
                type="button"
                onClick={() => props.onAddMathTool('place-value')}
                className="px-3 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 text-xs font-bold"
              >
                جدول ارزش مکانی
              </button>
              <button
                type="button"
                onClick={() => props.onAddMathTool('clock')}
                className="px-3 py-2 rounded-xl bg-violet-100 hover:bg-violet-200 border border-violet-300 text-violet-900 text-xs font-bold"
              >
                ساعت آموزشی عقربه‌ای
              </button>

              <div className="flex items-center gap-1.5 bg-white border border-indigo-200 rounded-xl p-1">
                <input
                  type="text"
                  dir="ltr"
                  value={formulaInput}
                  onChange={(e) => setFormulaInput(e.target.value)}
                  placeholder="a² + b² = c²"
                  className="w-40 px-2 py-1 text-sm font-bold text-slate-900 bg-slate-50 rounded-lg border border-slate-200 outline-none focus:border-indigo-500 math-serif"
                />
                <div className="flex items-center gap-0.5 max-w-md overflow-x-auto toolbar-scroll">
                  {FORMULA_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => setFormulaInput((prev) => prev + sym)}
                      className="px-1.5 py-1 rounded bg-slate-100 hover:bg-indigo-100 text-xs font-bold text-slate-800 shrink-0"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => props.onAddMathTool('formula', formulaInput)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0"
                >
                  افزودن فرمول
                </button>
              </div>
            </div>
          )}

          {activeCategory === 'stickers' && (
            <div className="flex items-center gap-2 min-w-max">
              {STICKERS_LIST.map((st) => (
                <button
                  key={st.variant}
                  type="button"
                  onClick={() => props.onAddSticker(st.variant)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-orange-50 border border-slate-200 hover:border-orange-400 text-xs font-bold text-slate-800 flex items-center gap-1.5 shrink-0"
                >
                  <span className="text-base">{st.symbol}</span>
                  <span>{st.label}</span>
                </button>
              ))}
              <input
                ref={stickerFileRef}
                type="file"
                accept="image/*,.gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      props.onAddSticker('custom-image', reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => stickerFileRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>آپلود گیف یا تصویر دلخواه</span>
              </button>
            </div>
          )}

          {activeCategory === 'focus' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  props.onUpdateSpotlight({ active: !props.spotlight.active })
                }
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  props.spotlight.active
                    ? 'bg-amber-500 text-white border-amber-600'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-amber-50'
                }`}
              >
                نورافکن تمرکز ({props.spotlight.active ? 'فعال' : 'خاموش'})
              </button>

              <button
                type="button"
                onClick={() =>
                  props.onUpdateCurtain({
                    active: !props.curtain.active,
                    mode: 'top',
                    coveragePercent: 42,
                  })
                }
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  props.curtain.active && props.curtain.mode === 'top'
                    ? 'bg-slate-800 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                پرده پوشش از بالا
              </button>

              <button
                type="button"
                onClick={() =>
                  props.onUpdateCurtain({
                    active: !props.curtain.active,
                    mode: 'bottom',
                    coveragePercent: 42,
                  })
                }
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  props.curtain.active && props.curtain.mode === 'bottom'
                    ? 'bg-slate-800 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                پرده پوشش از پایین
              </button>

              <button
                type="button"
                onClick={() => props.onUpdateTimer({ visible: !props.timer.visible })}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  props.timer.visible
                    ? 'bg-indigo-600 text-white border-indigo-700'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                زمان‌سنج کلاسی ({props.timer.visible ? 'باز' : 'بسته'})
              </button>
            </div>
          )}

          {activeCategory === 'backgrounds' && (
            <div className="flex items-center gap-2 min-w-max">
              {BACKGROUNDS_LIST.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => props.onChangeBackground(bg.id)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all shrink-0 ${
                    bg.preview
                  } ${
                    props.background === bg.id
                      ? 'ring-2 ring-teal-600 ring-offset-1'
                      : 'hover:opacity-90'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
              <input
                ref={bgFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      props.onChangeBackground('custom-image', reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => bgFileRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>تصویر پس‌زمینه از گالری</span>
              </button>
            </div>
          )}

          {activeCategory === 'bookpdf' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={bookFileRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) props.onUploadBookOrPdf(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={props.isPdfLoading}
                onClick={() => bookFileRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {props.isPdfLoading ? 'در حال بارگذاری PDF...' : 'انتخاب تصویر کتاب یا فایل PDF'}
                </span>
              </button>

              <button
                type="button"
                onClick={props.onLoadSampleBookPage}
                className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>نمونه صفحه کتاب (تقارن)</span>
              </button>

              {props.bookLayer && (
                <>
                  {props.bookLayer.totalPages > 1 && (
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-1 text-xs font-bold tabular-nums">
                      <button
                        type="button"
                        disabled={props.bookLayer.currentPage <= 1}
                        onClick={() =>
                          props.onUpdateBook({
                            currentPage: Math.max(1, props.bookLayer!.currentPage - 1),
                          })
                        }
                        className="p-1 rounded hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <span>
                        صفحه {toPersianDigits(props.bookLayer.currentPage)} از{' '}
                        {toPersianDigits(props.bookLayer.totalPages)}
                      </span>
                      <button
                        type="button"
                        disabled={props.bookLayer.currentPage >= props.bookLayer.totalPages}
                        onClick={() =>
                          props.onUpdateBook({
                            currentPage: Math.min(
                              props.bookLayer!.totalPages,
                              props.bookLayer!.currentPage + 1
                            ),
                          })
                        }
                        className="p-1 rounded hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      props.onUpdateBook({
                        scale: Math.min(2.8, Number((props.bookLayer!.scale + 0.15).toFixed(2))),
                      })
                    }
                    className="px-2.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <ZoomIn className="w-4 h-4" />
                    <span>بزرگ‌نمایی</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      props.onUpdateBook({
                        scale: Math.max(0.4, Number((props.bookLayer!.scale - 0.15).toFixed(2))),
                      })
                    }
                    className="px-2.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <ZoomOut className="w-4 h-4" />
                    <span>کوچک‌نمایی</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      props.onUpdateBook({ moveMode: !props.bookLayer!.moveMode })
                    }
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                      props.bookLayer.moveMode
                        ? 'bg-blue-600 text-white border-blue-700'
                        : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Move className="w-4 h-4" />
                    <span>جابجایی صفحه کتاب</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      props.onUpdateBook({
                        largeMode: !props.bookLayer!.largeMode,
                        x: 0,
                        y: 0,
                        scale: props.bookLayer!.largeMode ? 1 : 1.15,
                      })
                    }
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                      props.bookLayer.largeMode
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Maximize2 className="w-4 h-4" />
                    <span>حالت بزرگ و خوانا</span>
                  </button>

                  {/* Smart Book Grid Recognition & Symmetry Selection */}
                  <button
                    type="button"
                    onClick={props.onToggleSmartBookMode}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                      props.bookLayer.smartMode
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                        : 'bg-white text-indigo-800 border-indigo-300 hover:bg-indigo-50'
                    }`}
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>
                      {props.bookLayer.isAnalyzing
                        ? 'در حال شناسایی جدول...'
                        : 'تشخیص هوشمند جدول و تقارن'}
                    </span>
                  </button>

                  {props.bookLayer.smartMode && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          props.onUpdateBook({
                            autoMirrorOnDrag: !props.bookLayer!.autoMirrorOnDrag,
                          })
                        }
                        className={`px-2.5 py-2 rounded-xl border text-xs font-bold ${
                          props.bookLayer.autoMirrorOnDrag
                            ? 'bg-sky-600 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        تکمیل خودکار قرینه: {props.bookLayer.autoMirrorOnDrag ? 'روشن' : 'خاموش'}
                      </button>

                      <button
                        type="button"
                        onClick={props.onFillSelectedSymmetry}
                        className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                      >
                        رنگ‌آمیزی قرینه خانه‌های انتخاب‌شده
                      </button>

                      <button
                        type="button"
                        onClick={props.onFillSelectedColor}
                        className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                      >
                        رنگ‌آمیزی با رنگ قلم
                      </button>

                      <button
                        type="button"
                        onClick={props.onClearSelectedCells}
                        className="px-2.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold"
                      >
                        پاک کردن خانه‌ها
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={props.onRemoveBook}
                    className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>حذف کتاب</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <header className="shrink-0 w-full z-40 shadow-md bg-white select-none">
      {/* Row 1: Vibrant Primary Top Bar */}
      <div className="bg-gradient-to-l from-indigo-700 via-blue-700 to-teal-600 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Brand + Drawing Tools */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 pl-2 border-l border-white/25">
            <span className="text-lg font-extrabold tracking-tight whitespace-nowrap">
              تخته‌یار
            </span>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {drawingTools.map((t) => {
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  onClick={() => onSelectTool(t.id)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-indigo-800 shadow-sm'
                      : 'bg-white/12 hover:bg-white/22 text-white'
                  }`}
                >
                  {t.icon}
                  <span className="hidden xl:inline">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Color Swatches + Thickness + History + Pages + Calc + Record */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Colors */}
          <div className="flex items-center gap-1 bg-white/12 px-2 py-1 rounded-lg">
            {COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.hex}
                type="button"
                title={sw.name}
                onClick={() => onChangeColor(sw.hex)}
                style={{ backgroundColor: sw.hex }}
                className={`w-5 h-5 rounded-full border-2 transition-transform ${
                  color.toLowerCase() === sw.hex
                    ? 'border-amber-300 scale-115 shadow'
                    : 'border-white/70 hover:scale-105'
                }`}
              />
            ))}
            <label title="رنگ دلخواه" className="cursor-pointer flex items-center">
              <input
                type="color"
                value={color}
                onChange={(e) => onChangeColor(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>

          {/* Stroke Width */}
          <div className="flex items-center gap-1 bg-white/12 px-2 py-1 rounded-lg">
            {[2, 4, 7, 11].map((w) => (
              <button
                key={w}
                type="button"
                title={`ضخامت ${toPersianDigits(w)}`}
                onClick={() => onChangeStrokeWidth(w)}
                className={`w-6 h-6 rounded flex items-center justify-center ${
                  strokeWidth === w ? 'bg-white text-indigo-800' : 'hover:bg-white/20 text-white'
                }`}
              >
                <span
                  className="rounded-full bg-current"
                  style={{ width: Math.min(w + 3, 14), height: Math.min(w + 3, 14) }}
                />
              </button>
            ))}
          </div>

          {/* Undo / Redo / Clear */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="برگشت"
              disabled={!canUndo}
              onClick={onUndo}
              className="p-1.5 rounded-lg bg-white/12 hover:bg-white/25 disabled:opacity-40 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="تکرار"
              disabled={!canRedo}
              onClick={onRedo}
              className="p-1.5 rounded-lg bg-white/12 hover:bg-white/25 disabled:opacity-40 transition-colors"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="پاک کردن تخته"
              onClick={onClearBoard}
              className="px-2 py-1.5 rounded-lg bg-rose-500/85 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">پاک کردن</span>
            </button>
          </div>

          {/* Multi-page Switcher */}
          <div className="flex items-center gap-1 bg-white/12 px-1.5 py-1 rounded-lg text-xs font-bold tabular-nums">
            <button
              type="button"
              title="صفحه قبل"
              disabled={pageIndex <= 0}
              onClick={onPrevPage}
              className="p-0.5 rounded hover:bg-white/20 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="px-1">
              صفحه {toPersianDigits(pageIndex + 1)}/{toPersianDigits(totalPages)}
            </span>
            <button
              type="button"
              title="صفحه بعد"
              disabled={pageIndex >= totalPages - 1}
              onClick={onNextPage}
              className="p-0.5 rounded hover:bg-white/20 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="صفحه جدید"
              onClick={onAddPage}
              className="p-1 rounded bg-emerald-500/80 hover:bg-emerald-500 text-white"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
            </button>
            {totalPages > 1 && (
              <button
                type="button"
                title="حذف این صفحه"
                onClick={onDeletePage}
                className="p-1 rounded bg-rose-500/70 hover:bg-rose-600 text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Calculator & Recorder */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="ماشین‌حساب"
              onClick={props.onToggleCalc}
              className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                props.calcVisible
                  ? 'bg-amber-400 text-slate-900'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span className="hidden md:inline">ماشین‌حساب</span>
            </button>

            {props.recSupported && (
              <>
                {props.recStatus === 'idle' ? (
                  <button
                    type="button"
                    title="ضبط ویدئو و صدای تدریس"
                    onClick={props.onStartRec}
                    className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Video className="w-4 h-4" />
                    <span className="hidden md:inline">ضبط تدریس</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1 bg-rose-600 px-2 py-1 rounded-lg text-xs font-bold tabular-nums">
                    <span>{toPersianDigits(props.recSeconds)}ث</span>
                    <button
                      type="button"
                      onClick={props.onPauseResumeRec}
                      className="p-1 rounded bg-white/20 hover:bg-white/30"
                      title={props.recStatus === 'recording' ? 'مکث' : 'ادامه'}
                    >
                      {props.recStatus === 'recording' ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={props.onStopRec}
                      className="px-1.5 py-0.5 rounded bg-white text-rose-700 hover:bg-slate-100"
                    >
                      ذخیره
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Active Category Drawer (OPENS ABOVE Category Strip, NEVER over whiteboard!) */}
      {renderCategoryDrawer()}

      {/* Row 3: Colorful Category Tabs Strip */}
      <div className="bg-slate-100 border-b border-slate-300 px-3 py-1.5 toolbar-scroll overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {CATEGORIES.map((cat) => {
            const isOpen = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onToggleCategory(isOpen ? null : cat.id)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                  isOpen
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : `${cat.badgeClass} hover:brightness-95`
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
