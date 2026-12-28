import { useCallback, useEffect, useRef, useState, type JSX } from "react";
import { Download, GitBranch, Loader2, Upload } from "lucide-react";
import { useLocation, useSearchParams } from "react-router";
import { MmdViewer } from "@/components/MmdViewer";
import { loadKicadTextFile, type KicadViewerLocationState } from "@/lib/kicad-file-loader";
import { getKicadFileName, getMmdExtension } from "@/lib/kicad-pcb";

export { MmdViewer } from "@/components/MmdViewer";
export type { MmdViewerProps } from "@/components/MmdViewer";

export default function MmdViewerPage(): JSX.Element {
  const [token] = useState(() => localStorage.getItem("token"));
  const [content, setContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const routeState = (location.state as KicadViewerLocationState | null) ?? null;

  const queryPath =
    searchParams.get("file_path") ||
    searchParams.get("path") ||
    searchParams.get("file") ||
    routeState?.filePath ||
    "";
  const requestedProfile = searchParams.get("profile") || null;
  const requestedSessionId = searchParams.get("session_id") || null;
  const routeFileName = routeState?.fileName ?? null;
  const workspaceCwd = routeState?.workspaceCwd ?? null;
  const fallbackPaths = routeState?.fallbackPaths ?? null;

  useEffect(() => {
    if (!queryPath) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setLoading(true);
      setError("");
      setContent("");
    });

    void loadKicadTextFile({
      rawPath: queryPath,
      profile: requestedProfile,
      sessionId: requestedSessionId,
      workspaceCwd,
      fallbackPaths,
      routeFileName,
      token,
      kindLabel: "Mermaid diagram",
    })
      .then((loaded) => {
        if (cancelled) return;
        setContent(loaded.content);
        setFileName(loaded.fileName);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to fetch Mermaid diagram");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fallbackPaths, queryPath, requestedProfile, requestedSessionId, routeFileName, token, workspaceCwd]);

  const loadFile = useCallback((file: File | undefined) => {
    if (!file) return;
    if (!getMmdExtension(file.name)) {
      setError("File must end with .mmd or .mermaid");
      return;
    }
    setError("");
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => setContent(String(event.target?.result ?? ""));
    reader.readAsText(file);
  }, []);

  const handleDownload = useCallback(() => {
    if (!content) return;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName || getKicadFileName(queryPath || "diagram.mmd", "diagram.mmd");
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [content, fileName, queryPath]);

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept=".mmd,.mermaid"
      className="hidden"
      onChange={(e) => {
        loadFile(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  if (loading) {
    return (
      <div className="flex h-[calc(100dvh-5.5rem)] min-h-[36rem] items-center justify-center rounded-xl border border-border bg-card text-foreground">
        {fileInput}
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-violet-500" />
          <p className="text-lg font-bold text-foreground">Loading Mermaid Diagram...</p>
        </div>
      </div>
    );
  }

  if (content) {
    const extBadge = (getMmdExtension(fileName || queryPath) || ".mmd").slice(1).toUpperCase();
    return (
      <div className="flex h-[calc(100dvh-5.5rem)] min-h-[36rem] w-full flex-col overflow-hidden rounded-xl border border-border bg-card">
        {fileInput}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/95 px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <GitBranch className="h-4 w-4 shrink-0 text-violet-500" />
            <span className="truncate font-mono font-semibold text-foreground" title={fileName}>
              {fileName || "diagram.mmd"}
            </span>
            <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-600 dark:text-violet-300">
              {extBadge}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-7 items-center gap-1 rounded border border-border bg-background-base px-2.5 text-[11px] font-medium text-foreground hover:bg-muted"
            >
              <Upload className="h-3.5 w-3.5" />
              Open
            </button>
            <button
              type="button"
              onClick={handleDownload}
              aria-label={`Download ${fileName || "diagram.mmd"}`}
              className="inline-flex h-7 items-center gap-1 rounded border border-violet-500/30 bg-violet-600/10 px-2.5 text-[11px] font-medium text-violet-600 dark:text-violet-300 hover:bg-violet-600/20"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1">
          <MmdViewer content={content} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-[calc(100dvh-5.5rem)] min-h-[36rem] w-full flex-col items-center justify-center rounded-xl border border-border bg-background-base p-6"
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        loadFile(e.dataTransfer.files[0]);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
    >
      {fileInput}
      <div
        className={`max-w-md rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragging ? "border-violet-500 bg-violet-500/10" : "border-border bg-card"
        }`}
      >
        <GitBranch className="mx-auto mb-3 h-10 w-10 text-violet-500" />
        <p className="mb-3 text-base font-bold text-foreground">Drop your .mmd file here</p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-md border border-border bg-muted px-4 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
        >
          Select .mmd File
        </button>
        {error && <p className="mt-4 text-xs text-rose-500">{error}</p>}
      </div>
    </div>
  );
}
