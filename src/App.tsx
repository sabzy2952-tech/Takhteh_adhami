import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowVariant,
  BackgroundType,
  BoardObject,
  BoardPage,
  BookLayerState,
  CategoryId,
  CurtainState,
  ElementaryVariant,
  NumberLineVariant,
  Point,
  Shape2DVariant,
  Shape3DVariant,
  SmartCellFill,
  SpotlightState,
  StickerVariant,
  Stroke,
  TimerState,
  ToolType,
} from './types/whiteboard';
import { createId, toPersianDigits } from './utils/persian';
import { recognizeSmartStroke } from './utils/smartShape';
import { renderPdfToImages } from './utils/pdfLoader';
import { analyzeBookPageImage, computeMirroredFill } from './utils/bookAnalyzer';
import { CanvasBackground } from './components/CanvasBackground';
import { hitTestStroke, InkCanvas } from './components/InkCanvas';
import { BoardObjectLayer } from './components/BoardObjectLayer';
import { BookPdfLayer } from './components/BookPdfLayer';
import { LaserAndPointerLayer, LaserPoint } from './components/LaserAndPointerLayer';
import { FocusTools } from './components/FocusTools';
import { FloatingCalculator } from './components/FloatingCalculator';
import { TopToolbar } from './components/TopToolbar';
import { useBoardRecorder } from './hooks/useBoardRecorder';

function createEmptyPage(index: number): BoardPage {
  return {
    id: createId('page'),
    title: `صفحه ${toPersianDigits(index)}`,
    strokes: [],
    objects: [],
    background: 'white',
    bookLayer: null,
    undoStack: [],
    redoStack: [],
  };
}

function playTimerChime() {
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.18, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.46);
    });
  } catch {
    // Audio playback blocked or unavailable
  }
}

export default function App() {
  const [pages, setPages] = useState<BoardPage[]>(() => [createEmptyPage(1)]);
  const [pageIndex, setPageIndex] = useState(0);
  const currentPage = pages[pageIndex] ?? pages[0];

  const [tool, setTool] = useState<ToolType>('pen');
  const [color, setColor] = useState('#0f172a');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [activeCategory, setActiveCategory] = useState<CategoryId>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Active drawing stroke
  const [activeStroke, setActiveStroke] = useState<Stroke | null>(null);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const isErasingRef = useRef(false);
  const eraserHistoryCommittedRef = useRef(false);

  // Laser & animated pointers
  const [laserTrail, setLaserTrail] = useState<LaserPoint[]>([]);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const isLaserDownRef = useRef(false);

  // Classroom focus tools
  const [spotlight, setSpotlight] = useState<SpotlightState>({
    active: false,
    x: 420,
    y: 280,
    radius: 140,
  });
  const [curtain, setCurtain] = useState<CurtainState>({
    active: false,
    mode: 'top',
    coveragePercent: 42,
  });
  const [timer, setTimer] = useState<TimerState>({
    visible: false,
    totalSeconds: 180,
    remainingSeconds: 180,
    running: false,
    x: 32,
    y: 32,
  });

  // Floating calculator & PDF loading
  const [calcVisible, setCalcVisible] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Board dimensions
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [boardSize, setBoardSize] = useState({ width: 1200, height: 700 });

  const recorder = useBoardRecorder();

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setBoardSize({ width: rect.width, height: rect.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Timer tick
  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.running) return prev;
        if (prev.remainingSeconds <= 1) {
          playTimerChime();
          return { ...prev, remainingSeconds: 0, running: false };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running]);

  // Laser trail decay loop
  useEffect(() => {
    if (laserTrail.length === 0) return;
    const id = window.setInterval(() => {
      const cutoff = Date.now() - 1100;
      setLaserTrail((prev) => prev.filter((p) => p.ts > cutoff));
    }, 45);
    return () => window.clearInterval(id);
  }, [laserTrail.length]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  useEffect(() => {
    if (recorder.errorMsg) {
      showToast(recorder.errorMsg);
      recorder.clearError();
    }
  }, [recorder.errorMsg, recorder, showToast]);

  const updateCurrentPage = useCallback(
    (updater: (page: BoardPage) => BoardPage) => {
      setPages((prev) =>
        prev.map((p, idx) => (idx === pageIndex ? updater(p) : p))
      );
    },
    [pageIndex]
  );

  const commitHistory = useCallback(() => {
    updateCurrentPage((page) => ({
      ...page,
      undoStack: [
        ...page.undoStack.slice(-39),
        { strokes: page.strokes, objects: page.objects },
      ],
      redoStack: [],
    }));
  }, [updateCurrentPage]);

  const handleUndo = () => {
    updateCurrentPage((page) => {
      if (page.undoStack.length === 0) return page;
      const last = page.undoStack[page.undoStack.length - 1];
      return {
        ...page,
        strokes: last.strokes,
        objects: last.objects,
        undoStack: page.undoStack.slice(0, -1),
        redoStack: [...page.redoStack, { strokes: page.strokes, objects: page.objects }],
      };
    });
    setSelectedId(null);
  };

  const handleRedo = () => {
    updateCurrentPage((page) => {
      if (page.redoStack.length === 0) return page;
      const next = page.redoStack[page.redoStack.length - 1];
      return {
        ...page,
        strokes: next.strokes,
        objects: next.objects,
        redoStack: page.redoStack.slice(0, -1),
        undoStack: [...page.undoStack, { strokes: page.strokes, objects: page.objects }],
      };
    });
    setSelectedId(null);
  };

  const handleClearBoard = () => {
    commitHistory();
    updateCurrentPage((page) => ({
      ...page,
      strokes: [],
      objects: [],
    }));
    setSelectedId(null);
  };

  const spawnObject = useCallback(
    (obj: BoardObject) => {
      commitHistory();
      updateCurrentPage((page) => ({
        ...page,
        objects: [...page.objects, obj],
      }));
      setSelectedId(obj.id);
      setTool('select');
    },
    [commitHistory, updateCurrentPage]
  );

  const centerPos = (w: number, h: number) => ({
    x: Math.max(24, Math.round(boardSize.width / 2 - w / 2 + (Math.random() * 40 - 20))),
    y: Math.max(24, Math.round(boardSize.height / 2 - h / 2 + (Math.random() * 40 - 20))),
  });

  // Add item handlers
  const handleAddShape2D = (variant: Shape2DVariant) => {
    const w = variant === 'rectangle' || variant === 'parallelogram' || variant === 'trapezoid' ? 160 : 120;
    const h = 120;
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('s2d'),
      kind: 'shape2d',
      variant,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color: color === '#ffffff' ? '#2563eb' : color,
      strokeWidth: 3,
      showSymmetry: false,
    });
  };

  const handleAddShape3D = (variant: Shape3DVariant) => {
    const isNet = variant.startsWith('net-');
    const w = isNet ? 190 : variant === 'cuboid' ? 165 : 135;
    const h = isNet ? 150 : 135;
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('s3d'),
      kind: 'shape3d',
      variant,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color: color === '#ffffff' ? '#4f46e5' : color,
      strokeWidth: 2.5,
    });
  };

  const handleAddFraction = (
    shape: 'circle' | 'bar',
    numerator: number,
    denominator: number,
    showSymmetry: boolean
  ) => {
    const w = shape === 'bar' ? 240 : 150;
    const h = shape === 'bar' ? 100 : 170;
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('frac'),
      kind: 'fraction',
      shape,
      numerator,
      denominator,
      showSymmetry,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color: color === '#ffffff' ? '#e11d48' : color,
    });
  };

  const handleAddArrow = (variant: ArrowVariant) => {
    const isVert = variant === 'up' || variant === 'down';
    const w = isVert ? 64 : variant === 'cursor-arrow' ? 76 : 160;
    const h = isVert ? 150 : variant === 'angled' || variant === 'curved' ? 100 : 64;
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('arr'),
      kind: 'arrow',
      variant,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color: color === '#ffffff' ? '#ea580c' : color,
      strokeWidth: 4,
    });
  };

  const handleAddNumberLine = (variant: NumberLineVariant) => {
    const isCoord = variant === 'coord-axes';
    const w = isCoord ? 320 : variant === '0-20' ? 560 : 420;
    const h = isCoord ? 320 : variant === 'addition-arc' ? 125 : 88;
    const pos = centerPos(w, h);
    const minVal = variant === 'neg-pos' ? -5 : 0;
    const maxVal = variant === '0-20' ? 20 : variant === 'neg-pos' ? 5 : 10;
    spawnObject({
      id: createId('nl'),
      kind: 'numberline',
      variant,
      minVal,
      maxVal,
      arcStart: 1,
      arcJump1: 3,
      arcJump2: 2,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color: color === '#ffffff' ? '#0f172a' : color,
    });
  };

  const handleAddElementary = (variant: ElementaryVariant) => {
    let w = 72;
    let h = 72;
    if (variant === 'ten-frame') {
      w = 240;
      h = 120;
    } else if (variant === 'base10-ten') {
      w = 220;
      h = 40;
    } else if (variant === 'base10-hundred') {
      w = 130;
      h = 130;
    } else if (variant.startsWith('cuisenaire-')) {
      const len = Number(variant.split('-')[1]) || 1;
      w = len * 28;
      h = 34;
    } else if (variant.startsWith('tally-')) {
      w = 88;
      h = 64;
    }
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('elem'),
      kind: 'elementary',
      variant,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color,
      tenFrameCells: variant === 'ten-frame' ? Array(10).fill(false) : undefined,
    });
  };

  const handleAddMathTool = (
    variant: 'ruler' | 'protractor' | 'place-value' | 'clock' | 'formula',
    formulaText?: string
  ) => {
    let w = 220;
    let h = 160;
    if (variant === 'ruler') {
      w = 460;
      h = 74;
    } else if (variant === 'protractor') {
      w = 320;
      h = 175;
    } else if (variant === 'place-value') {
      w = 270;
      h = 155;
    } else if (variant === 'clock') {
      w = 210;
      h = 240;
    } else if (variant === 'formula') {
      w = Math.max(180, (formulaText?.length ?? 10) * 18);
      h = 64;
    }
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('tool'),
      kind: 'mathtool',
      variant,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color: color === '#ffffff' ? '#0f172a' : color,
      hours: 3,
      minutes: 15,
      hundreds: 2,
      tens: 4,
      ones: 6,
      formulaText,
    });
  };

  const handleAddSticker = (variant: StickerVariant, customUrl?: string) => {
    const w = variant === 'afarin-badge' ? 110 : 88;
    const h = variant === 'afarin-badge' ? 110 : 88;
    const pos = centerPos(w, h);
    spawnObject({
      id: createId('stk'),
      kind: 'sticker',
      variant,
      imageUrl: customUrl,
      x: pos.x,
      y: pos.y,
      width: w,
      height: h,
      color,
    });
  };

  const runBookPageAnalysis = useCallback(
    async (targetPageIndex: number, bookPageNum: number, imgSrc: string) => {
      setPages((prev) =>
        prev.map((p, idx) =>
          idx === targetPageIndex && p.bookLayer
            ? { ...p, bookLayer: { ...p.bookLayer, isAnalyzing: true } }
            : p
        )
      );

      const grids = await analyzeBookPageImage(imgSrc);

      setPages((prev) =>
        prev.map((p, idx) => {
          if (idx !== targetPageIndex || !p.bookLayer) return p;
          const prevMap = p.bookLayer.detectedGridsByPage ?? {};
          return {
            ...p,
            bookLayer: {
              ...p.bookLayer,
              isAnalyzing: false,
              smartMode: grids.length > 0 ? true : p.bookLayer.smartMode,
              detectedGridsByPage: {
                ...prevMap,
                [bookPageNum]: grids,
              },
            },
          };
        })
      );

      if (grids.length > 0) {
        setTool('select');
        const g = grids[0];
        showToast(
          `جدول ${toPersianDigits(g.cols)}×${toPersianDigits(g.rows)} با ${toPersianDigits(
            g.coloredCount
          )} خانه رنگی شناسایی شد. دست یا موس را روی خانه‌ها بکشید!`
        );
      }
    },
    [showToast]
  );

  const handleLoadSampleBookPage = () => {
    const sampleUrl = './assets/aistudio/Screenshot_____-__-__-__-__-__-____cn.wps.moffice_eng-edit_a135857b.jpg';
    const targetIdx = pageIndex;
    updateCurrentPage((page) => ({
      ...page,
      bookLayer: {
        type: 'image',
        name: 'تمرین تقارن — صفحه ۵۱',
        pages: [sampleUrl],
        currentPage: 1,
        totalPages: 1,
        x: 0,
        y: 0,
        scale: 1,
        largeMode: false,
        moveMode: false,
        smartMode: true,
        autoMirrorOnDrag: false,
        isAnalyzing: true,
        detectedGridsByPage: {},
        selectedCells: {},
        filledCells: {},
      },
    }));
    setTool('select');
    runBookPageAnalysis(targetIdx, 1, sampleUrl);
  };

  const handleUploadBookOrPdf = async (file: File) => {
    const targetIdx = pageIndex;
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setIsPdfLoading(true);
      try {
        const renderedPages = await renderPdfToImages(file);
        if (renderedPages.length === 0) {
          showToast('صفحه‌ای در فایل PDF یافت نشد.');
          return;
        }
        updateCurrentPage((page) => ({
          ...page,
          bookLayer: {
            type: 'pdf',
            name: file.name,
            pages: renderedPages,
            currentPage: 1,
            totalPages: renderedPages.length,
            x: 0,
            y: 0,
            scale: 1,
            largeMode: false,
            moveMode: false,
            smartMode: false,
            autoMirrorOnDrag: false,
            isAnalyzing: true,
            detectedGridsByPage: {},
            selectedCells: {},
            filledCells: {},
          },
        }));
        setTool('pen');
        runBookPageAnalysis(targetIdx, 1, renderedPages[0]);
      } catch {
        showToast('خطا در خواندن فایل PDF. لطفاً فایل دیگری امتحان کنید.');
      } finally {
        setIsPdfLoading(false);
      }
      return;
    }

    // Image book page
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const imgUrl = reader.result;
      updateCurrentPage((page) => ({
        ...page,
        bookLayer: {
          type: 'image',
          name: file.name,
          pages: [imgUrl],
          currentPage: 1,
          totalPages: 1,
          x: 0,
          y: 0,
          scale: 1,
          largeMode: false,
          moveMode: false,
          smartMode: false,
          autoMirrorOnDrag: false,
          isAnalyzing: true,
          detectedGridsByPage: {},
          selectedCells: {},
          filledCells: {},
        },
      }));
      setTool('pen');
      runBookPageAnalysis(targetIdx, 1, imgUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleToggleSmartBookMode = () => {
    const bl = currentPage.bookLayer;
    if (!bl) return;
    const nextSmart = !bl.smartMode;
    updateCurrentPage((page) =>
      page.bookLayer
        ? {
            ...page,
            bookLayer: {
              ...page.bookLayer,
              smartMode: nextSmart,
              moveMode: nextSmart ? false : page.bookLayer.moveMode,
            },
          }
        : page
    );
    if (nextSmart) {
      setTool('select');
      const existing = bl.detectedGridsByPage?.[bl.currentPage];
      if (!existing) {
        const src = bl.pages[bl.currentPage - 1];
        if (src) runBookPageAnalysis(pageIndex, bl.currentPage, src);
      } else if (existing.length === 0) {
        showToast('جدول شطرنجی در این صفحه شناسایی نشد.');
      }
    }
  };

  const handleFillSelectedSymmetry = () => {
    const bl = currentPage.bookLayer;
    if (!bl) return;
    const grids = bl.detectedGridsByPage?.[bl.currentPage] ?? [];
    const selectedKeys = Object.keys(bl.selectedCells ?? {}).filter(
      (k) => bl.selectedCells?.[k]
    );
    if (selectedKeys.length === 0) {
      showToast('ابتدا انگشت یا موس را روی خانه‌های جدول بکشید تا انتخاب شوند.');
      return;
    }

    const nextFills: Record<string, SmartCellFill> = { ...(bl.filledCells ?? {}) };
    let filledCount = 0;
    for (const key of selectedKeys) {
      const [pStr, gridId, rStr, cStr] = key.split(':');
      if (Number(pStr) !== bl.currentPage) continue;
      const grid = grids.find((g) => g.id === gridId);
      if (!grid) continue;
      const mirrored = computeMirroredFill(grid, Number(rStr), Number(cStr));
      if (mirrored) {
        nextFills[key] = mirrored;
        filledCount++;
      } else {
        nextFills[key] = {
          fillKind: 'solid',
          color: color === '#ffffff' ? '#0284c7' : color,
        };
      }
    }
    updateCurrentPage((page) =>
      page.bookLayer
        ? { ...page, bookLayer: { ...page.bookLayer, filledCells: nextFills } }
        : page
    );
    if (filledCount === 0) {
      showToast('خانه‌های انتخاب‌شده با رنگ فعلی پر شدند.');
    }
  };

  const handleFillSelectedColor = () => {
    const bl = currentPage.bookLayer;
    if (!bl) return;
    const selectedKeys = Object.keys(bl.selectedCells ?? {}).filter(
      (k) => bl.selectedCells?.[k]
    );
    if (selectedKeys.length === 0) {
      showToast('ابتدا خانه‌های جدول را انتخاب کنید.');
      return;
    }
    const nextFills: Record<string, SmartCellFill> = { ...(bl.filledCells ?? {}) };
    const chosen = color === '#ffffff' ? '#0284c7' : color;
    for (const key of selectedKeys) {
      nextFills[key] = { fillKind: 'solid', color: chosen };
    }
    updateCurrentPage((page) =>
      page.bookLayer
        ? { ...page, bookLayer: { ...page.bookLayer, filledCells: nextFills } }
        : page
    );
  };

  const handleClearSelectedCells = () => {
    updateCurrentPage((page) =>
      page.bookLayer
        ? {
            ...page,
            bookLayer: {
              ...page.bookLayer,
              selectedCells: {},
              filledCells: {},
            },
          }
        : page
    );
  };

  const getLocalPoint = (e: React.PointerEvent<HTMLDivElement>): Point => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: e.clientX, y: e.clientY };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const eraseAtPoint = (pt: Point) => {
    updateCurrentPage((page) => {
      const remaining = page.strokes.filter((s) => !hitTestStroke(s, pt, Math.max(16, strokeWidth * 2.5)));
      if (remaining.length === page.strokes.length) return page;
      if (!eraserHistoryCommittedRef.current) {
        eraserHistoryCommittedRef.current = true;
        return {
          ...page,
          undoStack: [
            ...page.undoStack.slice(-39),
            { strokes: page.strokes, objects: page.objects },
          ],
          redoStack: [],
          strokes: remaining,
        };
      }
      return { ...page, strokes: remaining };
    });
  };

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getLocalPoint(e);

    if (tool === 'select') {
      setSelectedId(null);
      return;
    }

    if (tool === 'text') {
      const pos = { x: Math.max(16, pt.x - 90), y: Math.max(16, pt.y - 24) };
      spawnObject({
        id: createId('txt'),
        kind: 'text',
        text: 'متن خود را بنویسید',
        fontSize: 22,
        x: pos.x,
        y: pos.y,
        width: 210,
        height: 64,
        color,
      });
      return;
    }

    if (tool === 'laser') {
      isLaserDownRef.current = true;
      setLaserTrail((prev) => [...prev, { x: pt.x, y: pt.y, ts: Date.now() }]);
      return;
    }

    if (tool === 'finger-pointer' || tool === 'mouse-pointer') {
      setPointerPos(pt);
      return;
    }

    if (tool === 'eraser') {
      isErasingRef.current = true;
      eraserHistoryCommittedRef.current = false;
      eraseAtPoint(pt);
      return;
    }

    // Drawing tools: pen, smart-pen, line, dashed, highlighter
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const mode: Stroke['mode'] =
      tool === 'line'
        ? 'line'
        : tool === 'dashed'
        ? 'dashed'
        : tool === 'highlighter'
        ? 'highlighter'
        : 'pen';

    const newStroke: Stroke = {
      id: createId('stk'),
      points: [pt],
      color,
      width: strokeWidth,
      mode,
    };
    activeStrokeRef.current = newStroke;
    setActiveStroke(newStroke);
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getLocalPoint(e);

    if (tool === 'finger-pointer' || tool === 'mouse-pointer') {
      setPointerPos(pt);
      return;
    }

    if (tool === 'laser' && isLaserDownRef.current) {
      setLaserTrail((prev) => [...prev, { x: pt.x, y: pt.y, ts: Date.now() }]);
      return;
    }

    if (tool === 'eraser' && isErasingRef.current) {
      eraseAtPoint(pt);
      return;
    }

    const curr = activeStrokeRef.current;
    if (!curr) return;

    const updated: Stroke =
      curr.mode === 'line' || curr.mode === 'dashed'
        ? { ...curr, points: [curr.points[0], pt] }
        : { ...curr, points: [...curr.points, pt] };

    activeStrokeRef.current = updated;
    setActiveStroke(updated);
  };

  const finishStroke = () => {
    isLaserDownRef.current = false;
    isErasingRef.current = false;
    eraserHistoryCommittedRef.current = false;

    const curr = activeStrokeRef.current;
    if (!curr) return;
    activeStrokeRef.current = null;
    setActiveStroke(null);

    if (tool === 'smart-pen') {
      const recognized = recognizeSmartStroke(curr.points);
      if (recognized?.type === 'line') {
        commitHistory();
        const cleanLine: Stroke = {
          ...curr,
          mode: 'line',
          points: [recognized.start, recognized.end],
        };
        updateCurrentPage((page) => ({
          ...page,
          strokes: [...page.strokes, cleanLine],
        }));
        return;
      }
      if (recognized?.type === 'shape2d') {
        commitHistory();
        const shapeObj: BoardObject = {
          id: createId('smart'),
          kind: 'shape2d',
          variant: recognized.variant,
          x: recognized.x,
          y: recognized.y,
          width: recognized.width,
          height: recognized.height,
          color: curr.color,
          strokeWidth: curr.width,
          showSymmetry: false,
        };
        updateCurrentPage((page) => ({
          ...page,
          objects: [...page.objects, shapeObj],
        }));
        return;
      }
    }

    commitHistory();
    updateCurrentPage((page) => ({
      ...page,
      strokes: [...page.strokes, curr],
    }));
  };

  const cursorClass = (() => {
    switch (tool) {
      case 'select':
        return 'cursor-default';
      case 'eraser':
        return 'cursor-cell';
      case 'text':
        return 'cursor-text';
      case 'finger-pointer':
      case 'mouse-pointer':
        return 'cursor-none';
      default:
        return 'cursor-crosshair';
    }
  })();

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100">
      <TopToolbar
        tool={tool}
        onSelectTool={(t) => {
          setTool(t);
          if (t !== 'select') setSelectedId(null);
          if (t !== 'finger-pointer' && t !== 'mouse-pointer') setPointerPos(null);
        }}
        color={color}
        onChangeColor={(c) => {
          setColor(c);
          if (selectedId) {
            commitHistory();
            updateCurrentPage((page) => ({
              ...page,
              objects: page.objects.map((o) =>
                o.id === selectedId ? { ...o, color: c } : o
              ),
            }));
          }
        }}
        strokeWidth={strokeWidth}
        onChangeStrokeWidth={setStrokeWidth}
        canUndo={currentPage.undoStack.length > 0}
        canRedo={currentPage.redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearBoard={handleClearBoard}
        pageIndex={pageIndex}
        totalPages={pages.length}
        onPrevPage={() => {
          setSelectedId(null);
          setPageIndex((i) => Math.max(0, i - 1));
        }}
        onNextPage={() => {
          setSelectedId(null);
          setPageIndex((i) => Math.min(pages.length - 1, i + 1));
        }}
        onAddPage={() => {
          setSelectedId(null);
          setPages((prev) => [...prev, createEmptyPage(prev.length + 1)]);
          setPageIndex(pages.length);
        }}
        onDeletePage={() => {
          if (pages.length <= 1) return;
          setSelectedId(null);
          setPages((prev) => prev.filter((_, idx) => idx !== pageIndex));
          setPageIndex((i) => Math.max(0, i - 1));
        }}
        activeCategory={activeCategory}
        onToggleCategory={setActiveCategory}
        onAddShape2D={handleAddShape2D}
        onAddShape3D={handleAddShape3D}
        onAddFraction={handleAddFraction}
        onAddArrow={handleAddArrow}
        onAddNumberLine={handleAddNumberLine}
        onAddElementary={handleAddElementary}
        onAddMathTool={handleAddMathTool}
        onAddSticker={handleAddSticker}
        spotlight={spotlight}
        onUpdateSpotlight={(patch) => setSpotlight((prev) => ({ ...prev, ...patch }))}
        curtain={curtain}
        onUpdateCurtain={(patch) => setCurtain((prev) => ({ ...prev, ...patch }))}
        timer={timer}
        onUpdateTimer={(patch) => setTimer((prev) => ({ ...prev, ...patch }))}
        background={currentPage.background}
        onChangeBackground={(bg, customUrl) => {
          if ((bg === 'greenboard' || bg === 'navyboard') && color === '#0f172a') {
            setColor('#ffffff');
          } else if (bg !== 'greenboard' && bg !== 'navyboard' && color === '#ffffff') {
            setColor('#0f172a');
          }
          updateCurrentPage((page) => ({
            ...page,
            background: bg,
            customBgUrl: customUrl ?? page.customBgUrl,
          }));
        }}
        bookLayer={currentPage.bookLayer}
        isPdfLoading={isPdfLoading}
        onUploadBookOrPdf={handleUploadBookOrPdf}
        onLoadSampleBookPage={handleLoadSampleBookPage}
        onUpdateBook={(patch) => {
          const bl = currentPage.bookLayer;
          updateCurrentPage((page) =>
            page.bookLayer
              ? { ...page, bookLayer: { ...page.bookLayer, ...patch } }
              : page
          );
          if (
            bl &&
            patch.currentPage &&
            patch.currentPage !== bl.currentPage &&
            !bl.detectedGridsByPage?.[patch.currentPage]
          ) {
            const nextSrc = bl.pages[patch.currentPage - 1];
            if (nextSrc) runBookPageAnalysis(pageIndex, patch.currentPage, nextSrc);
          }
        }}
        onToggleSmartBookMode={handleToggleSmartBookMode}
        onFillSelectedSymmetry={handleFillSelectedSymmetry}
        onFillSelectedColor={handleFillSelectedColor}
        onClearSelectedCells={handleClearSelectedCells}
        onRemoveBook={() => {
          updateCurrentPage((page) => ({ ...page, bookLayer: null }));
        }}
        calcVisible={calcVisible}
        onToggleCalc={() => setCalcVisible((v) => !v)}
        recSupported={recorder.isSupported}
        recStatus={recorder.status}
        recSeconds={recorder.elapsedSeconds}
        onStartRec={recorder.startRecording}
        onPauseResumeRec={recorder.pauseOrResume}
        onStopRec={recorder.stopAndSave}
      />

      {/* Main Free, Clean, Spacious Whiteboard */}
      <main
        ref={boardRef}
        onPointerDown={handleBoardPointerDown}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onPointerLeave={() => {
          if (tool === 'finger-pointer' || tool === 'mouse-pointer') {
            setPointerPos(null);
          }
        }}
        style={{ touchAction: 'none' }}
        className={`relative flex-1 min-h-0 w-full overflow-hidden ${cursorClass}`}
      >
        {/* Layer 0: Background */}
        <CanvasBackground
          background={currentPage.background}
          customBgUrl={currentPage.customBgUrl}
        />

        {/* Layer 1: Book / PDF Page (immune to eraser!) */}
        <BookPdfLayer
          bookLayer={currentPage.bookLayer}
          canInteractSmartGrid={tool === 'select'}
          onMoveBook={(x, y) => {
            updateCurrentPage((page) =>
              page.bookLayer
                ? { ...page, bookLayer: { ...page.bookLayer, x, y } }
                : page
            );
          }}
          onSelectGridCells={(keys, replace) => {
            updateCurrentPage((page) => {
              if (!page.bookLayer) return page;
              const nextSel = replace ? {} : { ...(page.bookLayer.selectedCells ?? {}) };
              for (const k of keys) nextSel[k] = true;
              return {
                ...page,
                bookLayer: { ...page.bookLayer, selectedCells: nextSel },
              };
            });
          }}
          onFillGridCells={(fills) => {
            updateCurrentPage((page) => {
              if (!page.bookLayer) return page;
              return {
                ...page,
                bookLayer: {
                  ...page.bookLayer,
                  filledCells: { ...(page.bookLayer.filledCells ?? {}), ...fills },
                },
              };
            });
          }}
        />

        {/* Layer 2: Draggable & Resizable Math Objects */}
        <BoardObjectLayer
          objects={currentPage.objects}
          selectedId={selectedId}
          interactive={tool === 'select'}
          onSelect={setSelectedId}
          onCommitHistory={commitHistory}
          onUpdateObject={(id, patch) => {
            updateCurrentPage((page) => ({
              ...page,
              objects: page.objects.map((o) =>
                o.id === id ? ({ ...o, ...patch } as BoardObject) : o
              ),
            }));
          }}
          onDeleteObject={(id) => {
            commitHistory();
            updateCurrentPage((page) => ({
              ...page,
              objects: page.objects.filter((o) => o.id !== id),
            }));
            setSelectedId(null);
          }}
          onDuplicateObject={(id) => {
            const found = currentPage.objects.find((o) => o.id === id);
            if (!found) return;
            const copy = {
              ...found,
              id: createId('copy'),
              x: found.x + 24,
              y: found.y + 24,
            } as BoardObject;
            spawnObject(copy);
          }}
        />

        {/* Layer 3: Ink Strokes Canvas (drawn on top of book/objects so teachers can annotate over anything!) */}
        <div className="absolute inset-0 z-[25] pointer-events-none">
          <InkCanvas
            strokes={currentPage.strokes}
            activeStroke={activeStroke}
            width={boardSize.width}
            height={boardSize.height}
          />
        </div>

        {/* Layer 4: Focus Tools (Spotlight, Curtain, Classroom Timer) */}
        <FocusTools
          spotlight={spotlight}
          onUpdateSpotlight={(patch) => setSpotlight((prev) => ({ ...prev, ...patch }))}
          curtain={curtain}
          onUpdateCurtain={(patch) => setCurtain((prev) => ({ ...prev, ...patch }))}
          timer={timer}
          onUpdateTimer={(patch) => setTimer((prev) => ({ ...prev, ...patch }))}
          boardWidth={boardSize.width}
          boardHeight={boardSize.height}
        />

        {/* Layer 5: Floating Calculator */}
        <FloatingCalculator
          visible={calcVisible}
          onClose={() => setCalcVisible(false)}
          onSendToBoard={(expressionText) => {
            const pos = centerPos(240, 64);
            spawnObject({
              id: createId('calc'),
              kind: 'mathtool',
              variant: 'formula',
              formulaText: expressionText,
              x: pos.x,
              y: pos.y,
              width: Math.max(200, expressionText.length * 16),
              height: 64,
              color: '#0f172a',
            });
          }}
          boardWidth={boardSize.width}
          boardHeight={boardSize.height}
        />

        {/* Layer 6: Laser & Animated Pointers */}
        <LaserAndPointerLayer
          tool={tool}
          laserTrail={laserTrail}
          pointerPos={pointerPos}
        />

        {/* Transient non-blocking error toast if PDF/recorder fails */}
        {toastMsg && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2 rounded-xl shadow-lg text-xs font-bold">
            {toastMsg}
          </div>
        )}
      </main>
    </div>
  );
}
