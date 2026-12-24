import axios from "axios";
import { authedFetch } from "@/lib/api";
import {
  decodeFileUriToPath,
  getImageMimeType,
  getKicadFileName,
  resolveWorkspaceRelativePath,
} from "@/lib/kicad-pcb";

export interface KicadViewerLocationState {
  filePath?: string;
  fileName?: string;
  workspaceCwd?: string;
  fallbackPaths?: string[];
}

type ElectronFSWindow = Window & {
  electronFS?: {
    readFile?: (filePath: string) => Promise<string>;
  };
};

export function isRemoteUrl(filePath: string): boolean {
  return /^(?:https?|blob|data):/i.test(filePath.trim());
}

export function isAbsoluteFilesystemPath(filePath: string): boolean {
  return /^[a-zA-Z]:[\\/]/.test(filePath) || filePath.startsWith("/");
}

export function isHtmlResponse(res: Response): boolean {
  return (res.headers.get("content-type") || "").toLowerCase().includes("text/html");
}

export function looksLikeHtml(text: string): boolean {
  return /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(text);
}

const PRIORITY_SEARCH_DIRS = new Set([
  "desktop",
  "documents",
  "downloads",
  "projects",
  "project",
  "generated",
  "schematic",
  "schematics",
  "pcb",
  "boards",
  "designs",
  "renders",
  "images",
  "plots",
  "libraries",
  "kicad",
  "output",
  "out",
  "work",
  "workspace",
  ".agent_eda",
  ".hermes",
]);

const IGNORED_SEARCH_DIRS = new Set([
  "node_modules",
  ".git",
  ".venv",
  "venv",
  ".cache",
  "web_dist",
  "dist",
  "build",
  "__pycache__",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
  ".next",
  "target",
  ".tox",
  ".eggs",
]);

async function formatDownloadError(res: Response, filePath: string): Promise<string> {
  const fileLabel = getKicadFileName(filePath);
  try {
    const bodyText = await res.text();
    if (bodyText && !looksLikeHtml(bodyText)) {
      try {
        const parsed = JSON.parse(bodyText) as {
          detail?: unknown;
          message?: unknown;
          error?: unknown;
        };
        const detail = parsed.detail ?? parsed.message ?? parsed.error;
        if (typeof detail === "string" && detail.trim()) {
          return `HTTP ${res.status} loading ${fileLabel}: ${detail.trim()}`;
        }
      } catch {
        const snippet = bodyText.trim().slice(0, 120);
        if (snippet) return `HTTP ${res.status} loading ${fileLabel}: ${snippet}`;
      }
    }
  } catch {
    // Ignore body read failure and fall back to status code.
  }
  return `HTTP ${res.status} loading ${fileLabel}`;
}

async function fetchValidBlob(
  url: string,
  fileLabelPath: string,
  kindLabel: string,
): Promise<{ blob: Blob } | { error: string; status: number }> {
  const res = await authedFetch(url);
  if (!res.ok) {
    return { error: await formatDownloadError(res, fileLabelPath), status: res.status };
  }
  if (isHtmlResponse(res)) {
    return {
      error: `Received HTML instead of ${kindLabel} data for ${getKicadFileName(fileLabelPath)}`,
      status: res.status,
    };
  }
  const blob = await res.blob();
  const mime = (blob.type || "").toLowerCase();
  if (!mime || mime.startsWith("text/") || mime === "application/octet-stream") {
    const head = await blob.slice(0, 256).text();
    if (looksLikeHtml(head)) {
      return {
        error: `Received HTML instead of ${kindLabel} data for ${getKicadFileName(fileLabelPath)}`,
        status: res.status,
      };
    }
  }
  return { blob };
}

async function fetchValidText(
  url: string,
  fileLabelPath: string,
  kindLabel: string,
): Promise<{ text: string } | { error: string; status: number }> {
  const res = await authedFetch(url);
  if (!res.ok) {
    return { error: await formatDownloadError(res, fileLabelPath), status: res.status };
  }
  if (isHtmlResponse(res)) {
    return {
      error: `Received HTML instead of ${kindLabel} data for ${getKicadFileName(fileLabelPath)}`,
      status: res.status,
    };
  }
  const text = await res.text();
  if (looksLikeHtml(text)) {
    return {
      error: `Received HTML instead of ${kindLabel} data for ${getKicadFileName(fileLabelPath)}`,
      status: res.status,
    };
  }
  return { text };
}

async function fetchFsDefaultCwd(
  profile: string | null,
  sessionId: string | null = null,
): Promise<string | null> {
  const tryFetch = async (includeSession: boolean): Promise<string | null> => {
    try {
      const params = new URLSearchParams();
      if (profile) params.set("profile", profile);
      if (includeSession && sessionId) params.set("session_id", sessionId);
      const suffix = params.toString() ? `?${params.toString()}` : "";
      const res = await authedFetch(`/api/fs/default-cwd${suffix}`);
      if (!res.ok || isHtmlResponse(res)) return null;
      const data = (await res.json()) as { cwd?: unknown };
      return typeof data.cwd === "string" && data.cwd.trim() ? data.cwd.trim() : null;
    } catch {
      return null;
    }
  };
  if (sessionId) {
    const sessionCwd = await tryFetch(true);
    if (sessionCwd) return sessionCwd;
  }
  return tryFetch(false);
}

async function searchRelativeFileInDirs(
  relativePath: string,
  roots: string[],
  profile: string | null,
): Promise<string | null> {
  const cleanRel = relativePath.replace(/^[.\\/]+/, "");
  const targetSuffix = cleanRel.replace(/\\/g, "/").toLowerCase();
  const targetFileName = getKicadFileName(cleanRel).toLowerCase();
  const stem = targetFileName.replace(
    /\.(?:kicad_(?:pcb|sch)|svg|png|jpe?g|webp|gif|bmp|mmd|mermaid)$/i,
    "",
  );
  const stemTokens = stem.split(/[-_.\s]+/).filter((tok) => tok.length >= 2);

  const visited = new Set<string>();
  const queue: Array<{ dir: string; depth: number }> = [];
  for (const root of roots) {
    const trimmed = root.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!visited.has(key)) {
      visited.add(key);
      queue.push({ dir: trimmed, depth: 0 });
    }
  }

  let checks = 0;
  const maxChecks = 160;
  const maxDepth = 8;

  while (queue.length > 0 && checks < maxChecks) {
    const current = queue.shift()!;
    checks += 1;
    try {
      const params = new URLSearchParams({ path: current.dir });
      if (profile) params.set("profile", profile);
      const res = await authedFetch(`/api/fs/list?${params.toString()}`);
      if (!res.ok || isHtmlResponse(res)) continue;
      const data = (await res.json()) as {
        entries?: Array<{ name?: string; path?: string; isDirectory?: boolean }>;
      };
      const entries = Array.isArray(data.entries) ? data.entries : [];

      for (const entry of entries) {
        if (entry.isDirectory || !entry.path || !entry.name) continue;
        const normalizedEntry = entry.path.replace(/\\/g, "/").toLowerCase();
        if (
          normalizedEntry.endsWith(`/${targetSuffix}`) ||
          entry.name.toLowerCase() === targetFileName
        ) {
          return entry.path;
        }
      }

      if (current.depth < maxDepth) {
        const subdirs = entries.filter(
          (entry) =>
            entry.isDirectory &&
            entry.path &&
            entry.name &&
            !IGNORED_SEARCH_DIRS.has(entry.name.toLowerCase()),
        );
        subdirs.sort((a, b) => {
          const an = (a.name || "").toLowerCase();
          const bn = (b.name || "").toLowerCase();
          const aScore =
            (stem && an.includes(stem) ? 4 : 0) +
            (stemTokens.some((t) => an.includes(t)) ? 2 : 0) +
            (PRIORITY_SEARCH_DIRS.has(an) ? 1 : 0);
          const bScore =
            (stem && bn.includes(stem) ? 4 : 0) +
            (stemTokens.some((t) => bn.includes(t)) ? 2 : 0) +
            (PRIORITY_SEARCH_DIRS.has(bn) ? 1 : 0);
          return bScore - aScore;
        });
        for (const sub of subdirs) {
          const subPath = sub.path!;
          const key = subPath.toLowerCase();
          if (!visited.has(key)) {
            visited.add(key);
            queue.push({ dir: subPath, depth: current.depth + 1 });
          }
        }
      }
    } catch {
      // Skip unreadable directories during fallback search.
    }
  }

  return null;
}

export interface LoadKicadTextFileOptions {
  rawPath: string;
  profile?: string | null;
  sessionId?: string | null;
  workspaceCwd?: string | null;
  fallbackPaths?: string[] | null;
  routeFileName?: string | null;
  token?: string | null;
  kindLabel?: string;
}

function buildLoadCandidateEntries(
  localPath: string,
  fallbackPaths: ReadonlyArray<string> | null | undefined,
  workspaceCwd: string | null,
  sessionId: string | null,
): Array<{ path: string; includeSession: boolean }> {
  const candidates: Array<{ path: string; includeSession: boolean }> = [];
  const seen = new Set<string>();
  const push = (raw: string | null | undefined, includeSession: boolean) => {
    if (!raw) return;
    const path = decodeFileUriToPath(raw).trim();
    if (!path) return;
    const key = `${includeSession ? "1" : "0"}:${path}`;
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push({ path, includeSession });
    }
  };

  push(localPath, Boolean(sessionId));
  if (sessionId) {
    push(localPath, false);
  }
  if (fallbackPaths) {
    for (const fb of fallbackPaths) {
      push(fb, Boolean(sessionId));
      if (sessionId) {
        push(fb, false);
      }
    }
  }
  if (workspaceCwd) {
    const cwdResolved = resolveWorkspaceRelativePath(localPath, workspaceCwd);
    if (cwdResolved && cwdResolved !== localPath) {
      push(cwdResolved, false);
    }
  }
  return candidates;
}

function stripEllipsisPrefix(filePath: string): string {
  return filePath
    .replace(/^.*?[\\/]+(?:\.{3,}|\u2026)[\\/]+/, "")
    .replace(/^(?:\.[\\/])?(?:\.{3,}|\u2026)[\\/]/, "");
}

async function tryElectronReadCandidates(
  readFile: (filePath: string) => Promise<string>,
  localPath: string,
  fallbackPaths: ReadonlyArray<string> | null | undefined,
  workspaceCwd: string | null,
): Promise<string | null> {
  const candidates = buildLoadCandidateEntries(localPath, fallbackPaths, workspaceCwd, null);
  for (const candidate of candidates) {
    try {
      return await readFile(candidate.path);
    } catch {
      // Try next candidate or fall through to backend HTTP loader.
    }
  }
  return null;
}

async function resolveWithFallbacks<T>(options: {
  localPath: string;
  profile: string | null;
  sessionId: string | null;
  workspaceCwd: string | null;
  fallbackPaths?: ReadonlyArray<string> | null;
  fetchUrl: (url: string, labelPath: string) => Promise<{ value: T } | { error: string }>;
  fetchDevFs: (fsUrl: string) => Promise<T | null>;
}): Promise<T> {
  const {
    localPath,
    profile,
    sessionId,
    workspaceCwd,
    fallbackPaths,
    fetchUrl,
    fetchDevFs,
  } = options;
  const candidates = buildLoadCandidateEntries(localPath, fallbackPaths, workspaceCwd, sessionId);

  let lastErrorMessage = `Failed to load ${getKicadFileName(localPath)}`;

  for (const candidate of candidates) {
    const params = new URLSearchParams({ path: candidate.path });
    if (profile) params.set("profile", profile);
    if (candidate.includeSession && sessionId) {
      params.set("session_id", sessionId);
    }
    const result = await fetchUrl(`/api/fs/download?${params.toString()}`, candidate.path);
    if ("value" in result) return result.value;
    lastErrorMessage = result.error;
  }

  const isRelativeCandidate = (value: string): boolean =>
    Boolean(value) &&
    !isAbsoluteFilesystemPath(value) &&
    !value.startsWith("~") &&
    !value.startsWith("\\\\");

  const relativeFallback = [localPath, ...(fallbackPaths ?? [])]
    .map((p) => stripEllipsisPrefix(decodeFileUriToPath(p).trim()))
    .find(isRelativeCandidate);

  if (relativeFallback) {
    const managedParams = new URLSearchParams({ path: relativeFallback });
    if (profile) managedParams.set("profile", profile);
    const managedResult = await fetchUrl(
      `/api/files/download?${managedParams.toString()}`,
      relativeFallback,
    );
    if ("value" in managedResult) return managedResult.value;

    const sessionCwd = sessionId ? await fetchFsDefaultCwd(profile, sessionId) : null;
    const defaultCwd = await fetchFsDefaultCwd(profile, null);
    const uniqueRoots: string[] = [];
    const seenRoots = new Set<string>();
    for (const root of [workspaceCwd, sessionCwd, defaultCwd]) {
      if (!root || !root.trim()) continue;
      const trimmed = root.trim();
      const key = trimmed.toLowerCase();
      if (!seenRoots.has(key)) {
        seenRoots.add(key);
        uniqueRoots.push(trimmed);
      }
    }

    for (const root of uniqueRoots) {
      const rootCandidate = resolveWorkspaceRelativePath(relativeFallback, root);
      if (rootCandidate && rootCandidate !== relativeFallback) {
        const params = new URLSearchParams({ path: rootCandidate });
        if (profile) params.set("profile", profile);
        const res = await fetchUrl(`/api/fs/download?${params.toString()}`, rootCandidate);
        if ("value" in res) return res.value;
      }
    }

    const matchedPath = await searchRelativeFileInDirs(relativeFallback, uniqueRoots, profile);
    if (matchedPath) {
      const params = new URLSearchParams({ path: matchedPath });
      if (profile) params.set("profile", profile);
      const res = await fetchUrl(`/api/fs/download?${params.toString()}`, matchedPath);
      if ("value" in res) return res.value;
    }
  }

  if (import.meta.env.DEV) {
    for (const candidate of candidates) {
      const normalized = candidate.path.replace(/\\/g, "/");
      if (!isAbsoluteFilesystemPath(normalized)) continue;
      const fsUrl = normalized.startsWith("/") ? `/@fs${normalized}` : `/@fs/${normalized}`;
      const devResult = await fetchDevFs(fsUrl);
      if (devResult !== null) return devResult;
    }
  }

  throw new Error(lastErrorMessage);
}

/**
 * Loads raw text content for a KiCad `.kicad_pcb` or `.kicad_sch` file from Electron FS,
 * `/api/fs/download` (with session/workspace/default-cwd/shallow-search fallbacks),
 * `/api/files/download`, Vite `/@fs/` in dev, or remote URLs.
 */
export async function loadKicadTextFile({
  rawPath,
  profile = null,
  sessionId = null,
  workspaceCwd = null,
  fallbackPaths = null,
  routeFileName = null,
  token = null,
  kindLabel = "KiCad",
}: LoadKicadTextFileOptions): Promise<{ content: string; fileName: string }> {
  const localPath = decodeFileUriToPath(rawPath).trim();
  let text = "";
  const win = window as ElectronFSWindow;

  if (win.electronFS?.readFile && !isRemoteUrl(localPath)) {
    const electronText = await tryElectronReadCandidates(
      win.electronFS.readFile,
      localPath,
      fallbackPaths,
      workspaceCwd,
    );
    if (electronText !== null) {
      text = electronText;
    }
  }

  if (!text &&
    import.meta.env.VITE_NODE_URL &&
    !isAbsoluteFilesystemPath(localPath) &&
    !localPath.startsWith("~") &&
    !localPath.startsWith("\\\\")
  ) {
    const urlresponse = await axios.get(`${import.meta.env.VITE_NODE_URL}/downloadfile`, {
      params: { file_path: localPath },
      headers: { Authorization: `Bearer ${token}` },
    });

    if (
      typeof urlresponse.data === "string" &&
      (urlresponse.data.includes("(kicad_pcb") ||
        urlresponse.data.includes("(kicad_board") ||
        urlresponse.data.includes("(kicad_sch") ||
        urlresponse.data.includes("(general"))
    ) {
      text = urlresponse.data;
    } else if (urlresponse.data?.url) {
      const res = await fetch(urlresponse.data.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to download file from signed URL`);
      text = await res.text();
    } else if (typeof urlresponse.data?.data === "string") {
      text = urlresponse.data.data;
    } else {
      throw new Error(`Download response did not contain a valid URL or ${kindLabel} file content`);
    }
  } else if (!text && !isRemoteUrl(localPath)) {
    text = await resolveWithFallbacks<string>({
      localPath,
      profile,
      sessionId,
      workspaceCwd,
      fallbackPaths,
      fetchUrl: async (url, labelPath) => {
        const res = await fetchValidText(url, labelPath, kindLabel);
        return "text" in res ? { value: res.text } : { error: res.error };
      },
      fetchDevFs: async (fsUrl) => {
        const fsResponse = await fetch(fsUrl);
        if (fsResponse.ok && !isHtmlResponse(fsResponse)) {
          const fsBody = await fsResponse.text();
          if (!looksLikeHtml(fsBody)) return fsBody;
        }
        return null;
      },
    });
  } else if (!text) {
    const res = await fetch(localPath);
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${getKicadFileName(localPath)}`);
    text = await res.text();
  }

  const cleanText = text.replace(/^\uFEFF/, "");
  if (looksLikeHtml(cleanText)) {
    throw new Error(`Received HTML instead of ${kindLabel} data for ${getKicadFileName(localPath)}`);
  }
  if (!cleanText.trim()) {
    throw new Error(`Downloaded ${kindLabel} file is empty`);
  }

  return {
    content: cleanText,
    fileName: routeFileName || getKicadFileName(localPath),
  };
}

export interface LoadedImageFile {
  blob: Blob;
  fileName: string;
  mimeType: string;
  size: number;
  isSvg: boolean;
}

/**
 * Loads an image file (`.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.bmp`)
 * as a binary `Blob` without UTF-8 decoding corruption, reusing the backend
 * `/api/fs/download` + `/api/files/download` fallback chain.
 */
export async function loadImageFile({
  rawPath,
  profile = null,
  sessionId = null,
  workspaceCwd = null,
  fallbackPaths = null,
  routeFileName = null,
}: Omit<LoadKicadTextFileOptions, "token" | "kindLabel">): Promise<LoadedImageFile> {
  const localPath = decodeFileUriToPath(rawPath).trim();
  const inferredMime = getImageMimeType(localPath) || "application/octet-stream";
  const win = window as ElectronFSWindow;
  let rawBlob: Blob | null = null;

  if (win.electronFS?.readFile && !isRemoteUrl(localPath) && inferredMime === "image/svg+xml") {
    const electronText = await tryElectronReadCandidates(
      win.electronFS.readFile,
      localPath,
      fallbackPaths,
      workspaceCwd,
    );
    if (electronText !== null) {
      rawBlob = new Blob([electronText], { type: "image/svg+xml" });
    }
  }

  if (!rawBlob && !isRemoteUrl(localPath)) {
    rawBlob = await resolveWithFallbacks<Blob>({
      localPath,
      profile,
      sessionId,
      workspaceCwd,
      fallbackPaths,
      fetchUrl: async (url, labelPath) => {
        const res = await fetchValidBlob(url, labelPath, "image");
        return "blob" in res ? { value: res.blob } : { error: res.error };
      },
      fetchDevFs: async (fsUrl) => {
        const fsResponse = await fetch(fsUrl);
        if (fsResponse.ok && !isHtmlResponse(fsResponse)) {
          return fsResponse.blob();
        }
        return null;
      },
    });
  } else if (!rawBlob) {
    const res = await fetch(localPath);
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${getKicadFileName(localPath)}`);
    if (isHtmlResponse(res)) {
      throw new Error(`Received HTML instead of image data for ${getKicadFileName(localPath)}`);
    }
    rawBlob = await res.blob();
  }

  if (rawBlob.size === 0) {
    throw new Error("Downloaded image file is empty");
  }

  const normalizedType =
    !rawBlob.type || rawBlob.type === "application/octet-stream" || rawBlob.type === "text/plain"
      ? inferredMime
      : rawBlob.type;
  const blob = rawBlob.type === normalizedType ? rawBlob : new Blob([rawBlob], { type: normalizedType });

  return {
    blob,
    fileName: routeFileName || getKicadFileName(localPath, "image"),
    mimeType: normalizedType,
    size: blob.size,
    isSvg: normalizedType === "image/svg+xml" || inferredMime === "image/svg+xml",
  };
}
