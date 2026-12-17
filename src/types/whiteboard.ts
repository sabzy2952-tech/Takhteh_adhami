export type ToolType =
  | 'select'
  | 'pen'
  | 'smart-pen'
  | 'line'
  | 'dashed'
  | 'highlighter'
  | 'eraser'
  | 'laser'
  | 'finger-pointer'
  | 'mouse-pointer'
  | 'text';

export type CategoryId =
  | 'shapes2d'
  | 'shapes3d'
  | 'fractions'
  | 'arrows'
  | 'numberlines'
  | 'elementary'
  | 'mathtools'
  | 'stickers'
  | 'focus'
  | 'backgrounds'
  | 'bookpdf'
  | null;

export type Shape2DVariant =
  | 'square'
  | 'rectangle'
  | 'triangle'
  | 'right-triangle'
  | 'isosceles-triangle'
  | 'circle'
  | 'ellipse'
  | 'rhombus'
  | 'parallelogram'
  | 'trapezoid'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'star';

export type Shape3DVariant =
  | 'cube'
  | 'cuboid'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'pyramid'
  | 'prism'
  | 'net-cube'
  | 'net-pyramid'
  | 'net-cylinder';

export type ArrowVariant =
  | 'right'
  | 'left'
  | 'up'
  | 'down'
  | 'double'
  | 'curved'
  | 'dashed'
  | 'solid-block'
  | 'angled'
  | 'cursor-arrow';

export type NumberLineVariant =
  | '0-10'
  | '0-20'
  | 'neg-pos'
  | 'empty'
  | 'addition-arc'
  | 'coord-axes';

export type ElementaryVariant =
  | 'butterfly'
  | 'apple'
  | 'pencil'
  | 'flower'
  | 'balloon'
  | 'ladybug'
  | 'heart'
  | 'tally-1'
  | 'tally-2'
  | 'tally-3'
  | 'tally-4'
  | 'tally-5'
  | 'base10-unit'
  | 'base10-ten'
  | 'base10-hundred'
  | 'cuisenaire-1'
  | 'cuisenaire-2'
  | 'cuisenaire-3'
  | 'cuisenaire-4'
  | 'cuisenaire-5'
  | 'cuisenaire-6'
  | 'cuisenaire-7'
  | 'cuisenaire-8'
  | 'cuisenaire-9'
  | 'cuisenaire-10'
  | 'ten-frame';

export type MathToolVariant =
  | 'ruler'
  | 'protractor'
  | 'place-value'
  | 'clock'
  | 'formula';

export type StickerVariant =
  | 'pointing-finger'
  | 'waving-hand'
  | 'bouncing-arrow'
  | 'focus-circle'
  | 'star'
  | 'check-praise'
  | 'idea-bulb'
  | 'afarin-badge'
  | 'custom-image';

export type BackgroundType =
  | 'white'
  | 'grid-small'
  | 'grid-large'
  | 'dots'
  | 'isometric'
  | 'lined'
  | 'two-line'
  | 'xy-coords'
  | 'greenboard'
  | 'navyboard'
  | 'cream'
  | 'custom-image';

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  points: Point[];
  color: string;
  width: number;
  mode: 'pen' | 'line' | 'dashed' | 'highlighter';
}

export interface BaseBoardObject {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  strokeWidth?: number;
  rotation?: number;
}

export interface Shape2DObject extends BaseBoardObject {
  kind: 'shape2d';
  variant: Shape2DVariant;
  showSymmetry?: boolean;
  fillOpacity?: number;
}

export interface Shape3DObject extends BaseBoardObject {
  kind: 'shape3d';
  variant: Shape3DVariant;
}

export interface FractionObject extends BaseBoardObject {
  kind: 'fraction';
  shape: 'circle' | 'bar';
  numerator: number;
  denominator: number;
  showSymmetry?: boolean;
}

export interface ArrowObject extends BaseBoardObject {
  kind: 'arrow';
  variant: ArrowVariant;
}

export interface NumberLineObject extends BaseBoardObject {
  kind: 'numberline';
  variant: NumberLineVariant;
  minVal: number;
  maxVal: number;
  arcStart?: number;
  arcJump1?: number;
  arcJump2?: number;
}

export interface ElementaryObject extends BaseBoardObject {
  kind: 'elementary';
  variant: ElementaryVariant;
  tenFrameCells?: boolean[];
}

export interface MathToolObject extends BaseBoardObject {
  kind: 'mathtool';
  variant: MathToolVariant;
  // Clock
  hours?: number;
  minutes?: number;
  showDigital?: boolean;
  // Place value
  hundreds?: number;
  tens?: number;
  ones?: number;
  // Formula
  formulaText?: string;
}

export interface StickerObject extends BaseBoardObject {
  kind: 'sticker';
  variant: StickerVariant;
  imageUrl?: string;
}

export interface TextObject extends BaseBoardObject {
  kind: 'text';
  text: string;
  fontSize: number;
}

export type BoardObject =
  | Shape2DObject
  | Shape3DObject
  | FractionObject
  | ArrowObject
  | NumberLineObject
  | ElementaryObject
  | MathToolObject
  | StickerObject
  | TextObject;

export interface SmartGridCell {
  row: number;
  col: number;
  fillKind: 'empty' | 'solid' | 'partial';
  color: string | null;
  // 4x4 sub-cell color samples for preserving partial/diagonal symmetry patterns
  subColors?: (string | null)[][];
}

export interface DetectedBookGrid {
  id: string;
  // Normalized coordinates (0..1) relative to book page image
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  rows: number;
  cols: number;
  xLines: number[]; // normalized 0..1 relative to image width (length cols + 1)
  yLines: number[]; // normalized 0..1 relative to image height (length rows + 1)
  hasVerticalSymmetry: boolean;
  hasHorizontalSymmetry: boolean;
  cells: SmartGridCell[][]; // [row][col]
  coloredCount: number;
}

export interface SmartCellFill {
  fillKind: 'solid' | 'partial';
  color: string;
  subColors?: (string | null)[][];
}

export interface BookLayerState {
  type: 'image' | 'pdf';
  name: string;
  pages: string[]; // data URLs or image URLs for each rendered page
  currentPage: number; // 1-indexed
  totalPages: number;
  x: number;
  y: number;
  scale: number;
  largeMode: boolean;
  moveMode: boolean;
  smartMode?: boolean;
  autoMirrorOnDrag?: boolean;
  isAnalyzing?: boolean;
  detectedGridsByPage?: Record<number, DetectedBookGrid[]>;
  selectedCells?: Record<string, boolean>; // key: `${page}:${gridId}:${row}:${col}`
  filledCells?: Record<string, SmartCellFill>; // key: `${page}:${gridId}:${row}:${col}`
}

export interface PageSnapshot {
  strokes: Stroke[];
  objects: BoardObject[];
}

export interface BoardPage {
  id: string;
  title: string;
  strokes: Stroke[];
  objects: BoardObject[];
  background: BackgroundType;
  customBgUrl?: string;
  bookLayer: BookLayerState | null;
  undoStack: PageSnapshot[];
  redoStack: PageSnapshot[];
}

export interface SpotlightState {
  active: boolean;
  x: number;
  y: number;
  radius: number;
}

export interface CurtainState {
  active: boolean;
  mode: 'top' | 'bottom';
  coveragePercent: number; // 0 to 100
}

export interface TimerState {
  visible: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  x: number;
  y: number;
}
