import { useState, useRef, useEffect, useCallback, useId, type JSX } from "react";
import mermaid from "mermaid";
import { GitBranch, AlertTriangle, Plus, Minus, RotateCcw } from "lucide-react";
import { useTheme } from "@/themes";

function configureMermaidTheme(isDark: boolean) {
  mermaid.initialize({
    startOnLoad: false,
    theme: isDark ? "dark" : "default",
    themeVariables: isDark
      ? {
          primaryColor: "#1e1b2e",
          primaryTextColor: "#f3e8ff",
          primaryBorderColor: "#a855f7",
          secondaryColor: "#171426",
          tertiaryColor: "#12101f",
          lineColor: "#c084fc",
          mainBkg: "#0f172a",
          nodeColor: "#1e1b2e",
          nodeBorder: "#a855f7",
          clusterBkg: "#161224",
          titleColor: "#f3e8ff",
          edgeLabelBackground: "#1e1b2e",
          nodeTextColor: "#f8fafc",
          fontFamily: "JetBrains Mono, monospace",
        }
      : {
          primaryColor: "#ffffff",
          primaryTextColor: "#0f172a",
          primaryBorderColor: "#7c3aed",
          secondaryColor: "#faf5ff",
          tertiaryColor: "#f8fafc",
          lineColor: "#7c3aed",
          mainBkg: "#ffffff",
          nodeColor: "#ffffff",
          nodeBorder: "#7c3aed",
          clusterBkg: "#faf5ff",
          titleColor: "#0f172a",
          edgeLabelBackground: "#ffffff",
          nodeTextColor: "#0f172a",
          fontFamily: "JetBrains Mono, monospace",
        },
  });
}

const MIN_SCALE = 0.15;
const MAX_SCALE = 8;
const ZOOM_STEP = 0.2;

function EmptyTabState({
  icon,
  label,
  hint,
}: {
  icon: JSX.Element;
  label: string;
  hint: string;
}): JSX.Element {
  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="text-center">
        <div className="mx-auto mb-3 text-muted-foreground">{icon}</div>
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

export interface MmdViewerProps {
  content: string | null;
}

export function MmdViewer({ content }: MmdViewerProps): JSX.Element {
  const { isDark } = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const diagramRef = useRef<HTMLDivElement>(null);
  const rawId = useId();
  const safeBaseId = `mmd-${rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "diagram"}`;
  const renderSeqRef = useRef(0);

  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [showHint, setShowHint] = useState(true);

  const stateRef = useRef({ scale: 1, tx: 0, ty: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, lastDist: 0 });
  const [zoomPct, setZoomPct] = useState(100);

  const applyTransform = useCallback((animate = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { scale, tx, ty } = stateRef.current;
    canvas.style.transition = animate ? "transform .25s cubic-bezier(.4,0,.2,1)" : "none";
    canvas.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    setZoomPct(Math.round(scale * 100));
  }, []);

  const clamp = useCallback((newTx: number, newTy: number) => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const { scale } = stateRef.current;
    const margin = 80;
    const cw = canvas.scrollWidth * scale;
    const ch = canvas.scrollHeight * scale;
    stateRef.current.tx = Math.min(root.clientWidth - margin, Math.max(margin - cw, newTx));
    stateRef.current.ty = Math.min(root.clientHeight - margin, Math.max(margin - ch, newTy));
  }, []);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, delta: number) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const ox = clientX - rect.left;
      const oy = clientY - rect.top;
      const { scale, tx, ty } = stateRef.current;
      const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * (1 + delta)));
      const factor = newScale / scale;
      stateRef.current.scale = newScale;
      clamp(ox - factor * (ox - tx), oy - factor * (oy - ty));
      applyTransform(false);
    },
    [clamp, applyTransform]
  );

  const fitToView = useCallback(
    (animate = true) => {
      const root = rootRef.current;
      const svgEl = canvasRef.current?.querySelector("svg");
      if (!root || !svgEl) return;

      let sw = svgEl.viewBox?.baseVal?.width || 0;
      let sh = svgEl.viewBox?.baseVal?.height || 0;

      if (!sw || !sh) {
        try {
          const bbox = (svgEl as SVGSVGElement).getBBox();
          if (bbox && bbox.width > 0 && bbox.height > 0) {
            sw = bbox.width;
            sh = bbox.height;
          }
        } catch {
          // ignore
        }
      }

      if (!sw || !sh) {
        const rect = svgEl.getBoundingClientRect();
        const currentScale = stateRef.current.scale || 1;
        sw = (svgEl.clientWidth || rect.width) / currentScale;
        sh = (svgEl.clientHeight || rect.height) / currentScale;
      }

      if (!sw || !sh) return;
      const rw = root.clientWidth;
      const rh = root.clientHeight;
      const padX = 64;
      const padY = 64;
      const targetScale = Math.min((rw - padX) / sw, (rh - padY) / sh, MAX_SCALE);
      stateRef.current.scale = Math.max(targetScale, MIN_SCALE);
      stateRef.current.tx = (rw - sw * stateRef.current.scale) / 2;
      stateRef.current.ty = (rh - sh * stateRef.current.scale) / 2;
      applyTransform(animate);
    },
    [applyTransform]
  );

  const resetView = useCallback(() => {
    stateRef.current = { scale: 1, tx: 32, ty: 32 };
    applyTransform(true);
  }, [applyTransform]);

  // Automatically adapt diagram when container size changes
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !ready) return;
    let timer: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fitToView(false);
      }, 60);
    });
    ro.observe(root);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [ready, fitToView]);

  // Zoom buttons: zoom toward center
  const zoomCenter = useCallback(
    (delta: number) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, delta);
    },
    [zoomAt]
  );

  // Wheel zoom
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 0.12 : -0.12);
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Mouse drag
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      dragRef.current.active = true;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      root.style.cursor = "grabbing";
      setShowHint(false);
    };
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current.active) return;
      const { tx, ty } = stateRef.current;
      clamp(tx + e.clientX - dragRef.current.lastX, ty + e.clientY - dragRef.current.lastY);
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      applyTransform(false);
    };
    const onUp = () => {
      dragRef.current.active = false;
      root.style.cursor = "grab";
    };

    root.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      root.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [clamp, applyTransform]);

  // Touch drag + pinch zoom
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        dragRef.current.lastDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      } else {
        dragRef.current.active = true;
        dragRef.current.lastX = e.touches[0].clientX;
        dragRef.current.lastY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        if (dragRef.current.lastDist) zoomAt(cx, cy, dist / dragRef.current.lastDist - 1);
        dragRef.current.lastDist = dist;
      } else if (dragRef.current.active) {
        const { tx, ty } = stateRef.current;
        clamp(tx + e.touches[0].clientX - dragRef.current.lastX, ty + e.touches[0].clientY - dragRef.current.lastY);
        dragRef.current.lastX = e.touches[0].clientX;
        dragRef.current.lastY = e.touches[0].clientY;
        applyTransform(false);
      }
    };
    const onTouchEnd = () => {
      dragRef.current.active = false;
      dragRef.current.lastDist = 0;
    };

    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    root.addEventListener("touchend", onTouchEnd);
    return () => {
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchmove", onTouchMove);
      root.removeEventListener("touchend", onTouchEnd);
    };
  }, [zoomAt, clamp, applyTransform]);

  // Render diagram
  useEffect(() => {
    if (!content || !diagramRef.current) return;
    let cancelled = false;
    stateRef.current = { scale: 1, tx: 0, ty: 0 };
    const renderId = `${safeBaseId}-${++renderSeqRef.current}`;

    const render = async () => {
      try {
        setError(null);
        setReady(false);
        configureMermaidTheme(isDark);
        const { svg } = await mermaid.render(renderId, content);
        if (cancelled || !diagramRef.current) return;
        if (diagramRef.current) {
          diagramRef.current.innerHTML = svg;

          const svgEl = diagramRef.current.querySelector("svg");
          if (svgEl) {
            svgEl.removeAttribute("width");
            svgEl.removeAttribute("height");
            svgEl.style.maxWidth = "none";
            svgEl.style.minWidth = "none";
            svgEl.style.display = "block";

            if (svgEl.viewBox && svgEl.viewBox.baseVal && svgEl.viewBox.baseVal.width > 0) {
              const vbW = svgEl.viewBox.baseVal.width;
              const vbH = svgEl.viewBox.baseVal.height;
              svgEl.style.width = `${vbW}px`;
              svgEl.style.height = `${vbH}px`;
              svgEl.setAttribute("width", `${vbW}`);
              svgEl.setAttribute("height", `${vbH}`);
            }

            svgEl.querySelectorAll(".node rect, .node polygon, .node circle, .node ellipse").forEach((el) => {
              (el as HTMLElement).style.setProperty("fill", isDark ? "#18142b" : "#ffffff", "important");
              (el as HTMLElement).style.setProperty("stroke", isDark ? "#a855f7" : "#7c3aed", "important");
              (el as HTMLElement).style.setProperty("stroke-width", "2px", "important");
            });

            svgEl.querySelectorAll(".node .label, .nodeLabel, .node text, .node span").forEach((el) => {
              (el as HTMLElement).style.setProperty("color", isDark ? "#f8fafc" : "#0f172a", "important");
              (el as HTMLElement).style.setProperty("fill", isDark ? "#f8fafc" : "#0f172a", "important");
              (el as HTMLElement).style.setProperty("font-weight", "600", "important");
            });

            svgEl.querySelectorAll(".edgeLabel rect, .labelBkg").forEach((el) => {
              (el as HTMLElement).style.setProperty("fill", isDark ? "#1e1b2e" : "#ffffff", "important");
              (el as HTMLElement).style.setProperty("stroke", isDark ? "#4c1d95" : "#e2e8f0", "important");
              (el as HTMLElement).style.setProperty("opacity", "1", "important");
            });

            svgEl.querySelectorAll(".edgeLabel span, .edgeLabel p, .edgeLabel").forEach((el) => {
              (el as HTMLElement).style.setProperty("color", isDark ? "#ddd6fe" : "#6d28d9", "important");
              (el as HTMLElement).style.setProperty("background", "transparent", "important");
              (el as HTMLElement).style.setProperty("font-weight", "600", "important");
            });

            svgEl.querySelectorAll(".cluster rect").forEach((el) => {
              (el as HTMLElement).style.setProperty("fill", isDark ? "#120f20" : "#faf5ff", "important");
              (el as HTMLElement).style.setProperty("stroke", isDark ? "#5b21b6" : "#ddd6fe", "important");
            });

            if (isDark) {
              svgEl.querySelectorAll("path.path, .flowchart-link, marker path").forEach((el) => {
                (el as HTMLElement).style.setProperty("stroke", "#c084fc", "important");
              });
            }

            if (!isDark) {
              svgEl.querySelectorAll("[fill='white'], [fill='#ffffff'], [fill='rgb(255,255,255)']").forEach((el) => {
                el.setAttribute("fill", "#ffffff");
              });
            }
          }

          setReady(true);
          requestAnimationFrame(() => fitToView(false));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to parse diagram");
        }
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [content, fitToView, isDark, safeBaseId]);

  if (!content) {
    return (
      <EmptyTabState
        icon={<GitBranch className="h-10 w-10 text-muted-foreground" />}
        label="No MMD diagram"
        hint="Provide a valid .mmd file content string"
      />
    );
  }

  return (
    <div className={`h-full flex flex-col ${isDark ? "bg-slate-950" : "bg-slate-50"}`}>
      <div
        ref={rootRef}
        onDoubleClick={() => {
          if (zoomPct >= 90 && zoomPct <= 110) {
            fitToView(true);
          } else {
            stateRef.current = { scale: 1, tx: 32, ty: 32 };
            applyTransform(true);
          }
        }}
        className={`relative flex-1 overflow-hidden cursor-grab select-none ${
          isDark ? "bg-slate-950/80" : "bg-slate-50/60"
        }`}
        style={{
          backgroundImage: `radial-gradient(circle, ${isDark ? "#334155" : "#cbd5e1"} 1.2px, transparent 1.2px)`,
          backgroundSize: "24px 24px",
        }}
      >
        {/* Panning canvas */}
        <div
          ref={canvasRef}
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: "max-content", minWidth: "max-content" }}
        >
          {error ? (
            <div className="flex flex-col items-center gap-3 p-8 max-w-sm">
              <AlertTriangle className="h-8 w-8 text-rose-500" />
              <p className="text-sm text-rose-500 font-mono">{error}</p>
            </div>
          ) : (
            <div
              ref={diagramRef}
              className="p-8 inline-block"
              style={{ width: "max-content", minWidth: "max-content" }}
            />
          )}
        </div>

        {/* Pan hint */}
        {showHint && ready && (
          <div
            className={`absolute top-3 left-1/2 -translate-x-1/2 text-[11px] font-semibold pointer-events-none whitespace-nowrap backdrop-blur px-3 py-1 rounded-full border shadow-xs ${
              isDark
                ? "text-slate-400 bg-slate-900/80 border-slate-800"
                : "text-slate-400 bg-white/80 border-slate-200/60"
            }`}
          >
            drag to pan · scroll to zoom · double-click to toggle fit
          </div>
        )}

        {/* Toolbar */}
        <div
          className={`absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 backdrop-blur-md border shadow-lg rounded-2xl px-3 py-1.5 z-20 select-none ${
            isDark
              ? "bg-slate-900/95 border-slate-700/80 shadow-black/30"
              : "bg-white/95 border-slate-200/90 shadow-slate-900/5"
          }`}
        >
          <button
            type="button"
            onClick={() => zoomCenter(-ZOOM_STEP)}
            className={`p-1.5 rounded-xl transition-colors ${
              isDark
                ? "hover:bg-violet-500/20 text-slate-300 hover:text-violet-300"
                : "hover:bg-violet-50 text-slate-600 hover:text-violet-700"
            }`}
            title="Zoom out"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span
            className={`text-xs font-mono font-bold min-w-[46px] text-center tabular-nums px-1 ${
              isDark ? "text-slate-100" : "text-slate-800"
            }`}
          >
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => zoomCenter(ZOOM_STEP)}
            className={`p-1.5 rounded-xl transition-colors ${
              isDark
                ? "hover:bg-violet-500/20 text-slate-300 hover:text-violet-300"
                : "hover:bg-violet-50 text-slate-600 hover:text-violet-700"
            }`}
            title="Zoom in"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <div className={`w-px h-4 mx-1 ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
          <button
            type="button"
            onClick={() => {
              stateRef.current = { scale: 1, tx: 32, ty: 32 };
              applyTransform(true);
            }}
            className={`px-2 py-1 rounded-xl transition-colors text-xs font-bold ${
              isDark
                ? "hover:bg-violet-500/20 text-slate-300 hover:text-violet-300"
                : "hover:bg-violet-50 text-slate-600 hover:text-violet-700"
            }`}
            title="Zoom to 100%"
          >
            100%
          </button>
          <button
            type="button"
            onClick={resetView}
            className={`p-1.5 rounded-xl transition-colors ${
              isDark
                ? "hover:bg-violet-500/20 text-slate-300 hover:text-violet-300"
                : "hover:bg-violet-50 text-slate-600 hover:text-violet-700"
            }`}
            title="Reset view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default MmdViewer;