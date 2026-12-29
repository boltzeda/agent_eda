import React, { useRef, useEffect, useState, useCallback, type JSX } from 'react';
import type {
  PCBData,
  VisibilityState,
  Footprint,
  ActiveTool,
  ThemeMode,
  MeasurementPoint,
  MeasurementResult
} from './types';
import { SpatialIndex2D } from './spatialIndex';
import { findSnapTarget, calculateMeasurement } from './measurementUtils';
import { MeasurementOverlayHUD } from './MeasurementOverlayHUD';
import { classifyCopperLayer, classifySilkscreenLayer, tessellateArc, transformLocalPoint } from './pcbGeometry';

export interface Viewer2DProps {
  pcbData: PCBData;
  visibility: VisibilityState;
  spatialIndex: SpatialIndex2D;
  theme?: ThemeMode;
  hoveredNet: number | null;
  selectedNet: number | null;
  selectedComponent: Footprint | null;
  activeTool: ActiveTool;
  onHoverNet: (netId: number | null, netName?: string | null) => void;
  onSelectNet: (netId: number | null, netName?: string | null) => void;
  onSelectComponent: (fp: Footprint | null) => void;
  onMeasureComplete?: (result: MeasurementResult | null) => void;
}

const KICAD_PALETTES = {
  dark: {
    bg: '#14171E',
    grid: 'rgba(255, 255, 255, 0.07)',
    gridMajor: 'rgba(255, 255, 255, 0.16)',
    boardFill: 'rgba(18, 30, 24, 0.96)',
    edgeCuts: '#FACC15',
    topCopper: 'rgba(217, 48, 37, 0.88)',
    bottomCopper: 'rgba(37, 99, 235, 0.88)',
    innerCopper: 'rgba(168, 85, 247, 0.85)',
    padSMDTop: '#EF4444',
    padSMDBot: '#3B82F6',
    padTHRing: '#E11D48',
    drill: '#000000',
    viaOuter: '#94A3B8',
    viaDrill: '#000000',
    silkscreen: '#FFFFFF',
    courtyard: '#C084FC',
    fab: '#38BDF8',
    refText: '#FACC15',
    valText: '#94A3B8',
    ratsnest: '#22C55E',
    highlight: '#00F0FF',
    selectedHighlight: '#FACC15',
    ruler: '#F43F5E',
    rulerText: '#FFFFFF',
    crosshair: 'rgba(255, 255, 255, 0.25)'
  },
  light: {
    bg: '#F8FAFC',
    grid: 'rgba(148, 163, 184, 0.22)',
    gridMajor: 'rgba(100, 116, 139, 0.38)',
    boardFill: 'rgba(22, 101, 52, 0.90)',
    edgeCuts: '#CA8A04',
    topCopper: 'rgba(220, 38, 38, 0.90)',
    bottomCopper: 'rgba(37, 99, 235, 0.90)',
    innerCopper: 'rgba(147, 51, 234, 0.85)',
    padSMDTop: '#DC2626',
    padSMDBot: '#2563EB',
    padTHRing: '#DC2626',
    drill: '#0F172A',
    viaOuter: '#64748B',
    viaDrill: '#0F172A',
    silkscreen: '#FFFFFF',
    courtyard: '#9333EA',
    fab: '#0284C7',
    refText: '#B45309',
    valText: '#475569',
    ratsnest: '#16A34A',
    highlight: '#00D8E6',
    selectedHighlight: '#EAB308',
    ruler: '#E11D48',
    rulerText: '#0F172A',
    crosshair: 'rgba(15, 23, 42, 0.3)'
  }
};

type KiCadPalette = typeof KICAD_PALETTES.dark;

export function Viewer2D({
  pcbData,
  visibility,
  spatialIndex,
  theme = 'dark',
  hoveredNet,
  selectedNet,
  selectedComponent,
  activeTool,
  onHoverNet,
  onSelectNet,
  onSelectComponent,
  onMeasureComplete
}: Viewer2DProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [transform, setTransform] = useState<{ x: number; y: number; scale: number }>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ ref?: string; pad?: string; net?: string } | null>(null);
  const [measureStart, setMeasureStart] = useState<MeasurementPoint | null>(null);
  const [measureCurrent, setMeasureCurrent] = useState<MeasurementPoint | null>(null);
  const [measureResult, setMeasureResult] = useState<MeasurementResult | null>(null);

  const colors = KICAD_PALETTES[theme] || KICAD_PALETTES.dark;

  const toScreen = useCallback(
    (wx: number, wy: number) => ({
      x: wx * transform.scale + transform.x,
      y: wy * transform.scale + transform.y
    }),
    [transform]
  );

  const screenToWorld = useCallback(
    (sx: number, sy: number) => ({
      x: (sx - transform.x) / transform.scale,
      y: (sy - transform.y) / transform.scale
    }),
    [transform]
  );

  const fitBoard = useCallback(() => {
    if (!containerRef.current || !pcbData) return;
    const cw = containerRef.current.clientWidth || 800;
    const ch = containerRef.current.clientHeight || 600;
    if (cw <= 10 || ch <= 10) return;

    const { bounds } = pcbData;
    const bw = Math.max(bounds.maxX - bounds.minX, 10);
    const bh = Math.max(bounds.maxY - bounds.minY, 10);
    const scale = Math.min(cw / (bw + 20), ch / (bh + 20)) * 0.88;

    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;

    if (scale > 0 && isFinite(scale)) {
      setTransform({
        x: cw / 2 - cx * scale,
        y: ch / 2 - cy * scale,
        scale
      });
    }
  }, [pcbData]);

  useEffect(() => {
    fitBoard();
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (entries[0] && entries[0].contentRect.width > 10) {
        fitBoard();
      }
    });
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [fitBoard]);

  useEffect(() => {
    let animationFrameId: number;

    const render = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container || !pcbData) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2.5));
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
        canvas.style.width = `${cw}px`;
        canvas.style.height = `${ch}px`;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, cw, ch);

      drawKiCadGrid(ctx, cw, ch, transform, colors);

      const activeNet = hoveredNet !== null ? hoveredNet : selectedNet;

      if (visibility.board) {
        drawKiCadBoard(ctx, pcbData, toScreen, transform.scale, colors);
      }

      if (visibility.copperZones) {
        drawCopperZones(ctx, pcbData, toScreen, activeNet, visibility);
      }

      if (visibility.bottomCopper || visibility.traces) {
        drawCopperTraces(ctx, pcbData, toScreen, 'back', activeNet, transform.scale, colors);
      }

      if (visibility.topCopper || visibility.traces) {
        drawCopperTraces(ctx, pcbData, toScreen, 'front', activeNet, transform.scale, colors);
      }

      if (visibility.vias) {
        drawVias(ctx, pcbData, toScreen, activeNet, transform.scale, colors);
      }

      if (visibility.pads) {
        drawKiCadPads(ctx, pcbData, toScreen, activeNet, transform.scale, colors);
      }

      if (visibility.silkscreen) {
        drawSilkscreen(ctx, pcbData, toScreen, transform.scale, colors);
      }

      drawCourtyards(ctx, pcbData, toScreen, colors);

      if (visibility.labels) {
        drawFootprintLabels(ctx, pcbData, toScreen, transform.scale, colors);
      }

      if (visibility.ratsnest && pcbData.ratsnest) {
        drawKiCadRatsnest(ctx, pcbData, toScreen, activeNet, colors);
      }

      if (selectedComponent) {
        drawComponentSelection(ctx, selectedComponent, toScreen, transform.scale, colors);
      }

      if (measureStart && measureCurrent) {
        drawRuler(ctx, measureStart, measureCurrent, toScreen);
      }

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    pcbData,
    visibility,
    transform,
    hoveredNet,
    selectedNet,
    selectedComponent,
    measureStart,
    measureCurrent,
    colors,
    toScreen
  ]);

  const [hoveredSnap, setHoveredSnap] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMeasureStart(null);
        setMeasureCurrent(null);
        setMeasureResult(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getSnappedWorldPoint = (sx: number, sy: number) => {
    const wp = screenToWorld(sx, sy);
    const snap = findSnapTarget(pcbData, wp.x, wp.y, 14 / transform.scale);
    if (snap.snapType !== 'free') {
      const sp = toScreen(snap.x, snap.y);
      return {
        screenX: sp.x,
        screenY: sp.y,
        worldX: snap.x,
        worldY: snap.y,
        x: snap.x,
        y: snap.y,
        snapLabel: snap.snapLabel,
        snapType: snap.snapType
      };
    }
    return {
      screenX: sx,
      screenY: sy,
      worldX: wp.x,
      worldY: wp.y,
      x: wp.x,
      y: wp.y,
      snapType: 'free' as const
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && activeTool !== 'measure')) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wp = screenToWorld(sx, sy);
    setCursorPos(wp);

    if (isDragging) {
      setTransform(prev => ({
        ...prev,
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      }));
      return;
    }

    if (activeTool === 'measure') {
      const snapped = getSnappedWorldPoint(sx, sy);
      if (snapped.snapLabel) {
        setHoveredSnap(snapped.snapLabel);
      } else {
        setHoveredSnap(null);
      }

      if (measureStart) {
        setMeasureCurrent(snapped);
      }
      return;
    } else {
      setHoveredSnap(null);
    }

    if (spatialIndex && activeTool === 'select') {
      const radius = 6 / transform.scale;
      const hitPad = spatialIndex.queryPads(wp.x, wp.y, radius);
      if (hitPad) {
        onHoverNet(hitPad.net || null, hitPad.netName);
        setHoveredInfo({
          pad: hitPad.name,
          net: hitPad.netName || (hitPad.net ? `Net-${hitPad.net}` : undefined)
        });
        return;
      }

      const hitTrace = spatialIndex.queryTraces(wp.x, wp.y, radius);
      if (hitTrace) {
        onHoverNet(hitTrace.net || null, hitTrace.netName);
        setHoveredInfo({
          net: hitTrace.netName || (hitTrace.net ? `Net-${hitTrace.net}` : undefined)
        });
        return;
      }

      const hitFp = spatialIndex.queryFootprints(wp.x, wp.y, radius);
      if (hitFp) {
        setHoveredInfo({ ref: hitFp.reference });
        return;
      }

      setHoveredInfo(null);
      if (hoveredNet !== null) onHoverNet(null, null);
    }
  };

  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wp = screenToWorld(sx, sy);

    if (activeTool === 'measure') {
      const pt = getSnappedWorldPoint(sx, sy);
      if (!measureStart) {
        setMeasureStart(pt);
        setMeasureCurrent(pt);
        setMeasureResult(null);
      } else {
        const result = calculateMeasurement(measureStart, pt);
        setMeasureResult(result);
        setMeasureStart(null);
        setMeasureCurrent(null);
        if (onMeasureComplete) onMeasureComplete(result);
      }
      return;
    }

    if (activeTool !== 'select') return;

    const radius = 6 / transform.scale;
    const hitPad = spatialIndex.queryPads(wp.x, wp.y, radius);
    if (hitPad) {
      onSelectNet(hitPad.net || null, hitPad.netName);
      return;
    }

    const hitTrace = spatialIndex.queryTraces(wp.x, wp.y, radius);
    if (hitTrace) {
      onSelectNet(hitTrace.net || null, hitTrace.netName);
      return;
    }

    const hitFp = spatialIndex.queryFootprints(wp.x, wp.y, radius);
    if (hitFp) {
      onSelectComponent(hitFp);
    } else {
      onSelectComponent(null);
      onSelectNet(null, null);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    const newScale = Math.max(0.05, Math.min(transform.scale * zoomFactor, 300));

    setTransform(prev => ({
      x: sx - (sx - prev.x) * (newScale / prev.scale),
      y: sy - (sy - prev.y) * (newScale / prev.scale),
      scale: newScale
    }));
  };

  const touchStateRef = useRef<{
    lastX: number;
    lastY: number;
    dist: number;
    isMultiTouch: boolean;
    touchStartTime: number;
    hasMoved: boolean;
  }>({
    lastX: 0,
    lastY: 0,
    dist: 0,
    isMultiTouch: false,
    touchStartTime: 0,
    hasMoved: false
  });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      touchStateRef.current = {
        lastX: touch.clientX,
        lastY: touch.clientY,
        dist: 0,
        isMultiTouch: false,
        touchStartTime: Date.now(),
        hasMoved: false
      };
      setIsDragging(true);
      setDragStart({ x: touch.clientX - transform.x, y: touch.clientY - transform.y });
    } else if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      touchStateRef.current = {
        lastX: midX,
        lastY: midY,
        dist,
        isMultiTouch: true,
        touchStartTime: Date.now(),
        hasMoved: true
      };
      setIsDragging(false);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (e.touches.length === 1 && !touchStateRef.current.isMultiTouch) {
      const touch = e.touches[0];
      const dx = touch.clientX - touchStateRef.current.lastX;
      const dy = touch.clientY - touchStateRef.current.lastY;

      if (Math.hypot(dx, dy) > 4) {
        touchStateRef.current.hasMoved = true;
      }

      setTransform(prev => ({
        ...prev,
        x: touch.clientX - dragStart.x,
        y: touch.clientY - dragStart.y
      }));

      const sx = touch.clientX - rect.left;
      const sy = touch.clientY - rect.top;
      setCursorPos(screenToWorld(sx, sy));
    } else if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const midY = (t1.clientY + t2.clientY) / 2 - rect.top;

      if (touchStateRef.current.dist > 0 && dist > 0) {
        const factor = dist / touchStateRef.current.dist;
        const newScale = Math.max(0.05, Math.min(transform.scale * factor, 300));
        setTransform(prev => ({
          x: midX - (midX - prev.x) * (newScale / prev.scale),
          y: midY - (midY - prev.y) * (newScale / prev.scale),
          scale: newScale
        }));
      }
      touchStateRef.current.dist = dist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if (!touchStateRef.current.hasMoved && Date.now() - touchStateRef.current.touchStartTime < 300) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const sx = touchStateRef.current.lastX - rect.left;
      const sy = touchStateRef.current.lastY - rect.top;
      const wp = screenToWorld(sx, sy);

      if (activeTool === 'select' && spatialIndex) {
        const radius = 10 / transform.scale;
        const hitPad = spatialIndex.queryPads(wp.x, wp.y, radius);
        if (hitPad) {
          onSelectNet(hitPad.net || null, hitPad.netName);
          return;
        }
        const hitTrace = spatialIndex.queryTraces(wp.x, wp.y, radius);
        if (hitTrace) {
          onSelectNet(hitTrace.net || null, hitTrace.netName);
          return;
        }
        const hitFp = spatialIndex.queryFootprints(wp.x, wp.y, radius);
        if (hitFp) {
          onSelectComponent(hitFp);
        } else {
          onSelectComponent(null);
          onSelectNet(null, null);
        }
      }
    }
  };

  const isLight = theme === 'light';

  return (
    <div
      ref={containerRef}
      className={`w-full h-full relative select-none overflow-hidden cursor-crosshair ${
        isLight ? 'bg-slate-50' : 'bg-[#14171E]'
      }`}
      style={{ touchAction: 'none' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      <div
        className={`hidden sm:flex absolute bottom-3 left-3 px-3.5 py-1.5 rounded-xl border text-xs font-mono shadow-md items-center gap-3 pointer-events-none backdrop-blur-md ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-700'
            : 'bg-[#181B24]/95 border-slate-800 text-slate-300'
        }`}
      >
        <div>
          X: <span className="text-emerald-400 font-bold">{cursorPos ? cursorPos.x.toFixed(3) : '0.000'}</span> mm
        </div>
        <div>
          Y: <span className="text-emerald-400 font-bold">{cursorPos ? cursorPos.y.toFixed(3) : '0.000'}</span> mm
        </div>
        <div className="opacity-40">|</div>
        <div>
          Zoom: <span className="text-sky-400 font-bold">{(transform.scale * 10).toFixed(0)}%</span>
        </div>
        {hoveredInfo && (
          <>
            <div className="opacity-40">|</div>
            {hoveredInfo.ref && <div className="text-amber-400 font-bold">{hoveredInfo.ref}</div>}
            {hoveredInfo.pad && <div className="text-pink-400">Pad {hoveredInfo.pad}</div>}
            {hoveredInfo.net && <div className="text-cyan-400 font-bold">{hoveredInfo.net}</div>}
          </>
        )}
      </div>

      <div className="sm:hidden absolute bottom-3 right-3 z-20 flex items-center gap-1 bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-2xl p-1 shadow-xl backdrop-blur-md">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setTransform(prev => ({
              ...prev,
              scale: Math.min(prev.scale * 1.3, 300)
            }));
          }}
          className="w-8 h-8 flex items-center justify-center rounded-xl font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition text-base"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setTransform(prev => ({
              ...prev,
              scale: Math.max(prev.scale * 0.7, 0.05)
            }));
          }}
          className="w-8 h-8 flex items-center justify-center rounded-xl font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition text-base"
          title="Zoom Out"
        >
          −
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            fitBoard();
          }}
          className="px-2.5 h-8 flex items-center justify-center rounded-xl font-bold text-[11px] text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-slate-800 active:scale-90 transition"
          title="Fit Board"
        >
          Fit
        </button>
      </div>

      {measureResult && (
        <MeasurementOverlayHUD
          result={measureResult}
          onClear={() => setMeasureResult(null)}
          isLight={isLight}
          viewMode="2D"
        />
      )}

      {activeTool === 'measure' && hoveredSnap && !measureResult && (
        <div
          className={`absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full border shadow-xl z-20 flex items-center gap-1.5 text-xs font-mono font-bold backdrop-blur-md transition-all ${
            isLight
              ? 'bg-white/95 border-rose-300 text-rose-600'
              : 'bg-slate-900/95 border-rose-500/50 text-rose-400'
          }`}
        >
          <span>🎯 Snapped:</span>
          <span className="text-slate-800 dark:text-slate-100">{hoveredSnap}</span>
        </div>
      )}
    </div>
  );
}

function drawKiCadGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  transform: { x: number; y: number; scale: number },
  colors: KiCadPalette
) {
  const gridSizeMm = transform.scale > 20 ? 1 : transform.scale > 5 ? 2.54 : 10;
  const gridScreen = gridSizeMm * transform.scale;

  if (gridScreen >= 8) {
    const startX = transform.x % gridScreen;
    const startY = transform.y % gridScreen;

    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = startX; x < width; x += gridScreen) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = startY; y < height; y += gridScreen) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = colors.crosshair;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(transform.x - 18, transform.y);
  ctx.lineTo(transform.x + 18, transform.y);
  ctx.moveTo(transform.x, transform.y - 18);
  ctx.lineTo(transform.x, transform.y + 18);
  ctx.stroke();
}

function drawKiCadBoard(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  scale: number,
  colors: KiCadPalette
) {
  const polygons = pcb.polygons;

  if (polygons && polygons.length > 0) {
    ctx.fillStyle = colors.boardFill;
    ctx.strokeStyle = colors.edgeCuts;
    ctx.lineWidth = Math.max(1.5, 0.25 * scale);

    ctx.beginPath();
    polygons.forEach(poly => {
      if (poly.length < 3) return;
      const p0 = toScreen(poly[0].x, poly[0].y);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < poly.length; i++) {
        const p = toScreen(poly[i].x, poly[i].y);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
    });
    ctx.fill('evenodd');
    ctx.stroke();
  } else {
    const { bounds } = pcb;
    const pTopLeft = toScreen(bounds.minX, bounds.minY);
    const w = (bounds.maxX - bounds.minX) * scale;
    const h = (bounds.maxY - bounds.minY) * scale;

    ctx.fillStyle = colors.boardFill;
    ctx.strokeStyle = colors.edgeCuts;
    ctx.lineWidth = Math.max(1.5, 0.25 * scale);

    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(pTopLeft.x, pTopLeft.y, w, h, 4);
    } else {
      ctx.rect(pTopLeft.x, pTopLeft.y, w, h);
    }
    ctx.fill();
    ctx.stroke();
  }

  if (pcb.boardOutline && pcb.boardOutline.length > 0) {
    ctx.strokeStyle = colors.edgeCuts;
    ctx.lineWidth = Math.max(1.5, 0.25 * scale);
    for (const seg of pcb.boardOutline) {
      if (seg.type === 'line') {
        const p1 = toScreen(seg.x1, seg.y1);
        const p2 = toScreen(seg.x2, seg.y2);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (seg.type === 'arc') {
        const pts = tessellateArc(
          seg.x1,
          seg.y1,
          seg.midX ?? (seg.x1 + seg.x2) / 2,
          seg.midY ?? (seg.y1 + seg.y2) / 2,
          seg.x2,
          seg.y2,
          16
        );
        if (pts.length >= 2) {
          ctx.beginPath();
          const p0 = toScreen(pts[0].x, pts[0].y);
          ctx.moveTo(p0.x, p0.y);
          for (let i = 1; i < pts.length; i++) {
            const p = toScreen(pts[i].x, pts[i].y);
            ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
      } else if (seg.type === 'circle' && seg.cx !== undefined && seg.cy !== undefined && seg.radius) {
        const c = toScreen(seg.cx, seg.cy);
        ctx.beginPath();
        ctx.arc(c.x, c.y, seg.radius * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function drawCourtyards(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  colors: KiCadPalette
) {
  ctx.strokeStyle = colors.courtyard;
  ctx.lineWidth = 1;

  for (const fp of pcb.footprints) {
    for (const line of fp.lines) {
      if (!line.layer.includes('CrtYd')) continue;
      const gp1 = transformLocalPoint(fp.x, fp.y, fp.rotation, line.x1, line.y1);
      const gp2 = transformLocalPoint(fp.x, fp.y, fp.rotation, line.x2, line.y2);
      const p1 = toScreen(gp1.x, gp1.y);
      const p2 = toScreen(gp2.x, gp2.y);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    for (const rect of fp.rectangles) {
      if (!rect.layer.includes('CrtYd')) continue;
      const corners = [
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x1, rect.y1),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x2, rect.y1),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x2, rect.y2),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x1, rect.y2),
      ].map(c => toScreen(c.x, c.y));
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.stroke();
    }
  }
}

function drawCopperZones(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  activeNet: number | null,
  visibility: VisibilityState
) {
  for (const zone of pcb.zones) {

    const filledList = zone.filledPolygons && zone.filledPolygons.length > 0
      ? zone.filledPolygons
      : (zone.filledPoints || []).map(points => ({ layer: zone.layer, points }));

    for (const filled of filledList) {
      const pts = filled.points;
      if (!pts || pts.length < 3) continue;

      const side = classifyCopperLayer(filled.layer || zone.layer);
      if (side === 'front' && !visibility.topCopper) continue;
      if (side === 'back' && !visibility.bottomCopper) continue;
      if (side === 'inner') continue;
      if (side === 'other') continue;

      const isTop = side === 'front';
      const isHigh = activeNet !== null && zone.net === activeNet;

      ctx.fillStyle = isHigh
        ? 'rgba(0, 240, 255, 0.45)'
        : isTop
          ? 'rgba(217, 48, 37, 0.25)'
          : 'rgba(37, 99, 235, 0.25)';

      ctx.beginPath();
      const p0 = toScreen(pts[0].x, pts[0].y);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length; i++) {
        const p = toScreen(pts[i].x, pts[i].y);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawCopperTraces(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  targetSide: 'front' | 'back',
  activeNet: number | null,
  scale: number,
  colors: KiCadPalette
) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const isTop = targetSide === 'front';

  for (const seg of pcb.segments) {
    if (classifyCopperLayer(seg.layer) !== targetSide) continue;
    const isHigh = activeNet !== null && seg.net === activeNet;
    const p1 = toScreen(seg.x1, seg.y1);
    const p2 = toScreen(seg.x2, seg.y2);

    ctx.lineWidth = Math.max(1, (seg.width || 0.25) * scale);
    ctx.strokeStyle = isHigh
      ? colors.highlight
      : isTop
        ? colors.topCopper
        : colors.bottomCopper;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  for (const arc of pcb.arcs) {
    if (classifyCopperLayer(arc.layer) !== targetSide) continue;
    const isHigh = activeNet !== null && arc.net === activeNet;
    ctx.lineWidth = Math.max(1, (arc.width || 0.25) * scale);
    ctx.strokeStyle = isHigh
      ? colors.highlight
      : isTop
        ? colors.topCopper
        : colors.bottomCopper;

    const pts = tessellateArc(arc.startX, arc.startY, arc.midX, arc.midY, arc.endX, arc.endY, 16);
    if (pts.length < 2) continue;

    ctx.beginPath();
    const p0 = toScreen(pts[0].x, pts[0].y);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < pts.length; i++) {
      const p = toScreen(pts[i].x, pts[i].y);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

function drawVias(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  activeNet: number | null,
  scale: number,
  colors: KiCadPalette
) {
  for (const via of pcb.vias) {
    const isHigh = activeNet !== null && via.net === activeNet;
    const sp = toScreen(via.x, via.y);
    const rOuter = Math.max(1.5, ((via.size || 0.8) / 2) * scale);
    const rDrill = Math.min(rOuter * 0.8, Math.max(0.6, ((via.drill || 0.4) / 2) * scale));

    ctx.fillStyle = isHigh ? colors.highlight : colors.viaOuter;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, rOuter, 0, Math.PI * 2, false);
    ctx.arc(sp.x, sp.y, rDrill, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }
}

function drawKiCadPads(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  activeNet: number | null,
  scale: number,
  colors: KiCadPalette
) {
  for (const fp of pcb.footprints) {
    for (const pad of fp.pads) {
      const gp = transformLocalPoint(fp.x, fp.y, fp.rotation, pad.x, pad.y);
      const sp = toScreen(gp.x, gp.y);

      const isHigh = activeNet !== null && pad.net === activeNet;

      const absRot = -((pad.rotation || 0) * Math.PI) / 180;
      const w = (pad.width || 1) * scale;
      const h = (pad.height || 1) * scale;
      const isTop = pad.layers.some(l => classifyCopperLayer(l) === 'front' || l === '*.Cu');
      const isTH = pad.type === 'thru_hole' || pad.type === 'np_thru_hole';

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(absRot);

      ctx.fillStyle = isHigh
        ? colors.highlight
        : isTH
          ? colors.padTHRing
          : isTop
            ? colors.padSMDTop
            : colors.padSMDBot;

      if (pad.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.5, w / 2), 0, Math.PI * 2);
        ctx.fill();
      } else if (pad.shape === 'oval') {
        const r = Math.min(w, h) / 2;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-w / 2, -h / 2, w, h, r);
        } else {
          ctx.rect(-w / 2, -h / 2, w, h);
        }
        ctx.fill();
      } else if (pad.shape === 'roundrect') {
        const rr = pad.roundrectRatio || 0.25;
        const cornerR = Math.min(w, h) * rr;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-w / 2, -h / 2, w, h, cornerR);
        } else {
          ctx.rect(-w / 2, -h / 2, w, h);
        }
        ctx.fill();
      } else {
        ctx.fillRect(-w / 2, -h / 2, w, h);
      }

      if (pad.name === '1') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1, 0.15 * scale);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
      }

      if (pad.drill && pad.drill > 0) {
        const dr = (pad.drill / 2) * scale;
        if (dr > 0.8) {
          ctx.fillStyle = colors.drill;
          ctx.beginPath();
          ctx.arc(0, 0, dr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (scale > 4.5 && pad.name) {
        ctx.fillStyle = '#FFFFFF';
        const fontSize = Math.max(8, Math.min(13, Math.min(w, h) * 0.45));
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (scale > 9.0 && pad.netName && pad.netName !== pad.name) {
          ctx.fillText(pad.name, 0, -fontSize * 0.55);
          const netFontSize = Math.max(7, fontSize * 0.75);
          ctx.font = `${netFontSize}px sans-serif`;
          ctx.fillText(pad.netName, 0, fontSize * 0.65);
        } else {
          ctx.fillText(pad.name, 0, 0);
        }
      }

      ctx.restore();
    }
  }
}

function drawSilkscreen(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  scale: number,
  colors: KiCadPalette
) {
  ctx.strokeStyle = colors.silkscreen;
  ctx.fillStyle = colors.silkscreen;
  ctx.lineWidth = Math.max(1, 0.15 * scale);

  for (const fp of pcb.footprints) {
    for (const line of fp.lines) {
      if (!classifySilkscreenLayer(line.layer)) continue;
      const gp1 = transformLocalPoint(fp.x, fp.y, fp.rotation, line.x1, line.y1);
      const gp2 = transformLocalPoint(fp.x, fp.y, fp.rotation, line.x2, line.y2);
      const p1 = toScreen(gp1.x, gp1.y);
      const p2 = toScreen(gp2.x, gp2.y);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    for (const arc of fp.arcs) {
      if (!classifySilkscreenLayer(arc.layer)) continue;
      const gp1 = transformLocalPoint(fp.x, fp.y, fp.rotation, arc.startX, arc.startY);
      const gpm = transformLocalPoint(fp.x, fp.y, fp.rotation, arc.midX, arc.midY);
      const gp2 = transformLocalPoint(fp.x, fp.y, fp.rotation, arc.endX, arc.endY);
      const pts = tessellateArc(gp1.x, gp1.y, gpm.x, gpm.y, gp2.x, gp2.y, 12);
      if (pts.length >= 2) {
        ctx.beginPath();
        const s0 = toScreen(pts[0].x, pts[0].y);
        ctx.moveTo(s0.x, s0.y);
        for (let i = 1; i < pts.length; i++) {
          const s = toScreen(pts[i].x, pts[i].y);
          ctx.lineTo(s.x, s.y);
        }
        ctx.stroke();
      }
    }

    for (const circle of fp.circles) {
      if (!classifySilkscreenLayer(circle.layer)) continue;
      const g = transformLocalPoint(fp.x, fp.y, fp.rotation, circle.cx, circle.cy);
      const cp = toScreen(g.x, g.y);
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, Math.max(1, (circle.radius || 1) * scale), 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const rect of fp.rectangles) {
      if (!classifySilkscreenLayer(rect.layer)) continue;
      const corners = [
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x1, rect.y1),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x2, rect.y1),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x2, rect.y2),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x1, rect.y2),
      ].map(c => toScreen(c.x, c.y));
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.stroke();
    }

    for (const poly of fp.polygons) {
      if (!classifySilkscreenLayer(poly.layer)) continue;
      if (poly.points.length < 3) continue;
      ctx.beginPath();
      const g0 = transformLocalPoint(fp.x, fp.y, fp.rotation, poly.points[0].x, poly.points[0].y);
      const p0 = toScreen(g0.x, g0.y);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < poly.points.length; i++) {
        const g = transformLocalPoint(fp.x, fp.y, fp.rotation, poly.points[i].x, poly.points[i].y);
        const p = toScreen(g.x, g.y);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      if (poly.fill) ctx.fill();
      else ctx.stroke();
    }
  }

  for (const bg of pcb.boardGraphics || []) {
    if (!classifySilkscreenLayer(bg.layer)) continue;
    ctx.lineWidth = Math.max(1, (bg.width || 0.15) * scale);
    if (bg.kind === 'line' && bg.x1 !== undefined && bg.y1 !== undefined && bg.x2 !== undefined && bg.y2 !== undefined) {
      const p1 = toScreen(bg.x1, bg.y1);
      const p2 = toScreen(bg.x2, bg.y2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (bg.kind === 'arc' && bg.x1 !== undefined && bg.y1 !== undefined && bg.x2 !== undefined && bg.y2 !== undefined) {
      const pts = tessellateArc(bg.x1, bg.y1, bg.midX ?? (bg.x1 + bg.x2) / 2, bg.midY ?? (bg.y1 + bg.y2) / 2, bg.x2, bg.y2, 12);
      if (pts.length >= 2) {
        ctx.beginPath();
        const s0 = toScreen(pts[0].x, pts[0].y);
        ctx.moveTo(s0.x, s0.y);
        for (let i = 1; i < pts.length; i++) {
          const s = toScreen(pts[i].x, pts[i].y);
          ctx.lineTo(s.x, s.y);
        }
        ctx.stroke();
      }
    } else if (bg.kind === 'circle' && bg.cx !== undefined && bg.cy !== undefined && bg.radius) {
      const cp = toScreen(bg.cx, bg.cy);
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, Math.max(1, bg.radius * scale), 0, Math.PI * 2);
      ctx.stroke();
    } else if (bg.kind === 'rect' && bg.x1 !== undefined && bg.y1 !== undefined && bg.x2 !== undefined && bg.y2 !== undefined) {
      const p1 = toScreen(bg.x1, bg.y1);
      const p2 = toScreen(bg.x2, bg.y2);
      ctx.strokeRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
    } else if (bg.kind === 'poly' && bg.points && bg.points.length >= 3) {
      ctx.beginPath();
      const p0 = toScreen(bg.points[0].x, bg.points[0].y);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < bg.points.length; i++) {
        const p = toScreen(bg.points[i].x, bg.points[i].y);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      if (bg.fill) ctx.fill();
      else ctx.stroke();
    } else if (bg.kind === 'text' && bg.visible !== false && bg.text && bg.x1 !== undefined && bg.y1 !== undefined) {
      const sp = toScreen(bg.x1, bg.y1);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(-((bg.rotation || 0) * Math.PI) / 180);
      const fs = Math.max(8, (bg.size || 1.2) * scale);
      ctx.font = `bold ${fs}px "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bg.text, 0, 0);
      ctx.restore();
    }
  }
}

function drawFootprintLabels(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  scale: number,
  colors: KiCadPalette
) {
  if (scale < 0.8) return;

  for (const fp of pcb.footprints) {
    const refTextObj = fp.texts.find(t => t.type === 'reference');
    const valTextObj = fp.texts.find(t => t.type === 'value');

    if (fp.reference && !fp.reference.startsWith('REF?') && (!refTextObj || refTextObj.visible)) {
      const gp = refTextObj
        ? transformLocalPoint(fp.x, fp.y, fp.rotation, refTextObj.x, refTextObj.y)
        : { x: fp.x, y: fp.y };
      const sp = toScreen(gp.x, gp.y);
      const absRot = -((refTextObj?.rotation ?? fp.rotation ?? 0) * Math.PI) / 180;

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(absRot);

      const refFontSize = Math.max(10, Math.min(22, 1.5 * scale));
      ctx.font = `bold ${refFontSize}px "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.lineWidth = 2;
      ctx.strokeText(fp.reference, 0, 0);

      ctx.fillStyle = colors.refText;
      ctx.fillText(fp.reference, 0, 0);
      ctx.restore();
    }

    if (scale > 3.0 && fp.value && fp.value !== fp.reference && (!valTextObj || valTextObj.visible)) {
      const gp = valTextObj
        ? transformLocalPoint(fp.x, fp.y, fp.rotation, valTextObj.x, valTextObj.y)
        : { x: fp.x, y: fp.y };
      const sp = toScreen(gp.x, gp.y);
      const absRot = -((valTextObj?.rotation ?? fp.rotation ?? 0) * Math.PI) / 180;

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(absRot);

      const valFontSize = Math.max(8, Math.min(16, 1.1 * scale));
      ctx.font = `bold ${valFontSize}px "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.strokeText(fp.value, 0, 0);

      ctx.fillStyle = colors.valText;
      ctx.fillText(fp.value, 0, 0);
      ctx.restore();
    }
  }
}

function drawKiCadRatsnest(
  ctx: CanvasRenderingContext2D,
  pcb: PCBData,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  activeNet: number | null,
  colors: KiCadPalette
) {
  if (!pcb.ratsnest || pcb.ratsnest.length === 0) return;

  ctx.lineWidth = 1;
  for (const r of pcb.ratsnest) {
    const isHigh = activeNet !== null && r.net === activeNet;
    const p1 = toScreen(r.x1, r.y1);
    const p2 = toScreen(r.x2, r.y2);

    ctx.strokeStyle = isHigh ? colors.highlight : colors.ratsnest;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
}

function drawComponentSelection(
  ctx: CanvasRenderingContext2D,
  fp: Footprint,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  scale: number,
  colors: KiCadPalette
) {
  const rad = (fp.rotation || 0) * (Math.PI / 180);
  const sp = toScreen(fp.x, fp.y);
  const bounds = fp.bounds || { minX: -2, maxX: 2, minY: -2, maxY: 2 };
  const w = (bounds.maxX - bounds.minX + 1.0) * scale;
  const h = (bounds.maxY - bounds.minY + 1.0) * scale;

  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(rad);

  ctx.strokeStyle = colors.selectedHighlight;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.setLineDash([]);

  ctx.restore();
}

function drawRuler(
  ctx: CanvasRenderingContext2D,
  start: MeasurementPoint,
  curr: MeasurementPoint,
  toScreen: (wx: number, wy: number) => { x: number; y: number }
) {
  const p1 = toScreen(start.worldX ?? start.x, start.worldY ?? start.y);
  const p2 = toScreen(curr.worldX ?? curr.x, curr.worldY ?? curr.y);

  const dxWorld = (curr.worldX ?? curr.x) - (start.worldX ?? start.x);
  const dyWorld = (curr.worldY ?? curr.y) - (start.worldY ?? start.y);
  const distWorld = Math.hypot(dxWorld, dyWorld);
  const distMils = distWorld / 0.0254;

  const dxScreen = p2.x - p1.x;
  const dyScreen = p2.y - p1.y;
  const screenDist = Math.hypot(dxScreen, dyScreen);

  const corner = { x: p2.x, y: p1.y };

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(corner.x, corner.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  const sqSize = 8;
  const sx = Math.sign(p1.x - p2.x) || 1;
  const sy = Math.sign(p2.y - p1.y) || 1;
  ctx.beginPath();
  ctx.moveTo(corner.x + sx * sqSize, corner.y);
  ctx.lineTo(corner.x + sx * sqSize, corner.y + sy * sqSize);
  ctx.lineTo(corner.x, corner.y + sy * sqSize);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  const angle = Math.atan2(dyScreen, dxScreen);
  const perp = angle + Math.PI / 2;
  const tickLen = 7;

  [p1, p2].forEach(p => {
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(perp) * tickLen, p.y - Math.sin(perp) * tickLen);
    ctx.lineTo(p.x + Math.cos(perp) * tickLen, p.y + Math.sin(perp) * tickLen);
    ctx.stroke();
  });

  [p1, p2].forEach((p, idx) => {
    const isSnap = idx === 0 ? start.snapType && start.snapType !== 'free' : curr.snapType && curr.snapType !== 'free';

    ctx.fillStyle = isSnap ? '#38BDF8' : '#F43F5E';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 5);
    ctx.lineTo(p.x + 5, p.y);
    ctx.lineTo(p.x, p.y + 5);
    ctx.lineTo(p.x - 5, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isSnap) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  if (screenDist > 20) {
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;

    const label1 = `${distWorld.toFixed(3)} mm`;
    const label2 = `${distMils.toFixed(1)} mils`;

    ctx.font = 'bold 11px monospace, sans-serif';
    const textWidth = Math.max(ctx.measureText(label1).width, ctx.measureText(label2).width);
    const boxW = textWidth + 24;
    const boxH = 34;

    ctx.save();
    ctx.translate(midX, midY);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 1.5;

    const r = 8;
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, r);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label1, 0, -6);

    ctx.fillStyle = '#FB7185';
    ctx.font = 'bold 9px monospace, sans-serif';
    ctx.fillText(label2, 0, 8);

    ctx.restore();
  }
}
