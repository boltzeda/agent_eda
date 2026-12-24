/**
 * Helpers for detecting KiCad (`.kicad_pcb`, `.kicad_sch`), Mermaid (`.mmd`,
 * `.mermaid`), and image (`.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`,
 * `.bmp`) file paths in text/markdown and building viewer targets.
 */

export type KicadFileKind = "pcb" | "sch";
export type ViewableFileKind = KicadFileKind | "image" | "mmd";

export interface KicadPcbMatch {
  path: string;
  start: number;
  end: number;
}

export interface KicadFileMatch extends KicadPcbMatch {
  kind: KicadFileKind;
}

export interface ViewableFileMatch extends KicadPcbMatch {
  kind: ViewableFileKind;
}

export interface BoardViewerTargetOptions {
  profile?: string;
  sessionId?: string;
  fallbackPaths?: string[];
  contextMessages?: ReadonlyArray<{ content?: string | null }>;
  workspaceCwd?: string;
}

export interface BoardViewerRouteState {
  filePath: string;
  fileName: string;
  fallbackPaths?: string[];
}

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
};

const FILE_URI_RE = /^file:\/\//i;
const HTTP_URL_BEFORE_RE = /(?:https?|wss?|ftp):\/\/[^\s"'`<>]*$/i;

function createPathRegex(extPattern: string): RegExp {
  const pathChar = String.raw`[^\s"'` + "`" + String.raw`<>|*?()[\]{}\u2500-\u257F]`;
  const uriChar = String.raw`[^\s"'` + "`" + String.raw`<>|*?()[\]{}]`;
  return new RegExp(
    `(?:file:\\/\\/\\/${uriChar}+?\\.${extPattern}|[A-Za-z]:[\\\\/]${pathChar}+?\\.${extPattern}|\\\\\\\\${pathChar}+?\\.${extPattern}|(?:~[\\\\/]|\\.{1,2}[\\\\/]|\\/)${pathChar}+?\\.${extPattern}|(?:\\.{3,}|\\u2026)(?:[\\\\/]${pathChar}+)+?\\.${extPattern}|[A-Za-z0-9_.-]+(?:[\\\\/]${pathChar}+)+?\\.${extPattern}|[A-Za-z0-9_][A-Za-z0-9_.-]*\\.${extPattern})`,
    "gi",
  );
}

const MMD_EXTENSIONS = [".mmd", ".mermaid"] as const;

const KICAD_FILE_PATH_RE = createPathRegex("kicad_(?:pcb|sch)");
const VIEWABLE_FILE_PATH_RE = createPathRegex("(?:kicad_(?:pcb|sch)|svg|png|jpe?g|webp|gif|bmp|mmd|mermaid)");

export function decodeFileUriToPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!FILE_URI_RE.test(trimmed)) return trimmed;

  let rest = trimmed.replace(FILE_URI_RE, "");
  try {
    rest = decodeURIComponent(rest);
  } catch {
    // Keep undecoded string if percent-encoding is malformed.
  }

  // `file:///C:/dir/board.kicad_pcb` -> `C:/dir/board.kicad_pcb`
  if (/^\/[A-Za-z]:[\\/]/.test(rest)) {
    return rest.slice(1);
  }
  return rest;
}

export function getKicadPcbFileName(filePath: string): string {
  const normalized = decodeFileUriToPath(filePath);
  const parts = normalized.split(/[\\/]/);
  return parts[parts.length - 1] || "board.kicad_pcb";
}

export function getKicadFileName(filePath: string, fallback = "board.kicad_pcb"): string {
  const normalized = decodeFileUriToPath(filePath);
  const parts = normalized.split(/[\\/]/);
  return parts[parts.length - 1] || fallback;
}

export function getImageExtension(filePath: string): string | null {
  const lower = decodeFileUriToPath(filePath).trim().toLowerCase();
  for (const ext of Object.keys(IMAGE_MIME_BY_EXT)) {
    if (lower.endsWith(ext)) return ext;
  }
  return null;
}

export function getImageMimeType(filePath: string): string | null {
  const ext = getImageExtension(filePath);
  return ext ? IMAGE_MIME_BY_EXT[ext] : null;
}

export function getMmdExtension(filePath: string): string | null {
  const lower = decodeFileUriToPath(filePath).trim().toLowerCase();
  for (const ext of MMD_EXTENSIONS) {
    if (lower.endsWith(ext)) return ext;
  }
  return null;
}

export function getKicadFileKind(filePath: string): KicadFileKind | null {
  const lower = decodeFileUriToPath(filePath).trim().toLowerCase();
  if (lower.endsWith(".kicad_pcb")) return "pcb";
  if (lower.endsWith(".kicad_sch")) return "sch";
  return null;
}

export function getViewableFileKind(filePath: string): ViewableFileKind | null {
  const kicadKind = getKicadFileKind(filePath);
  if (kicadKind) return kicadKind;
  if (getMmdExtension(filePath)) return "mmd";
  return getImageExtension(filePath) ? "image" : null;
}

export function getViewableViewerName(
  filePath: string,
): "Board Viewer" | "Schematic Viewer" | "Image Viewer" | "MMD Viewer" {
  const kind = getViewableFileKind(filePath);
  if (kind === "sch") return "Schematic Viewer";
  if (kind === "image") return "Image Viewer";
  if (kind === "mmd") return "MMD Viewer";
  return "Board Viewer";
}

function getKnownExtensionLength(fileName: string): { kind: ViewableFileKind; extLen: number } | null {
  const kicadKind = getKicadFileKind(fileName);
  if (kicadKind) {
    return { kind: kicadKind, extLen: kicadKind === "pcb" ? ".kicad_pcb".length : ".kicad_sch".length };
  }
  const mmdExt = getMmdExtension(fileName);
  if (mmdExt) {
    return { kind: "mmd", extLen: mmdExt.length };
  }
  const imageExt = getImageExtension(fileName);
  if (imageExt) {
    return { kind: "image", extLen: imageExt.length };
  }
  return null;
}

function hasValidViewableStem(filePath: string, requiredKind?: ViewableFileKind): boolean {
  const fileName = getKicadFileName(filePath, "");
  const info = getKnownExtensionLength(fileName);
  if (!info || (requiredKind && info.kind !== requiredKind)) return false;
  const stem = fileName.slice(0, -info.extLen);
  return stem.trim().length > 0 && !/[*?<>|"'`\r\n]/.test(stem) && stem !== "." && stem !== "..";
}

function hasValidKicadStem(filePath: string, requiredKind?: KicadFileKind): boolean {
  const kind = getKicadFileKind(getKicadFileName(filePath, ""));
  if (!kind || (requiredKind && kind !== requiredKind)) return false;
  return hasValidViewableStem(filePath, kind);
}

export function isImageFilePath(filePath: string): boolean {
  const normalized = decodeFileUriToPath(filePath).trim();
  if (!normalized || /[\r\n*?<>|]/.test(normalized)) return false;
  return hasValidViewableStem(normalized, "image");
}

export function isMmdFilePath(filePath: string): boolean {
  const normalized = decodeFileUriToPath(filePath).trim();
  if (!normalized || /[\r\n*?<>|]/.test(normalized)) return false;
  return hasValidViewableStem(normalized, "mmd");
}

export function isViewableFilePath(filePath: string): boolean {
  const normalized = decodeFileUriToPath(filePath).trim();
  if (!normalized || /[\r\n*?<>|]/.test(normalized)) return false;
  return hasValidViewableStem(normalized);
}

export function isKicadFilePath(filePath: string): boolean {
  const normalized = decodeFileUriToPath(filePath).trim();
  if (!normalized || /[\r\n*?<>|]/.test(normalized)) return false;
  return hasValidKicadStem(normalized);
}

export function isKicadPcbPath(filePath: string): boolean {
  const normalized = decodeFileUriToPath(filePath).trim();
  if (!normalized || /[\r\n*?<>|]/.test(normalized)) return false;
  return hasValidKicadStem(normalized, "pcb");
}

export function isKicadSchPath(filePath: string): boolean {
  const normalized = decodeFileUriToPath(filePath).trim();
  if (!normalized || /[\r\n*?<>|]/.test(normalized)) return false;
  return hasValidKicadStem(normalized, "sch");
}

function extractMatchesWithPattern(text: string, pattern: RegExp): ViewableFileMatch[] {
  const results: ViewableFileMatch[] = [];
  pattern.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const raw = match[0];
    const end = start + raw.length;

    const before = text.slice(0, start);
    if (HTTP_URL_BEFORE_RE.test(before) || before.endsWith("://")) {
      continue;
    }
    if (start > 0) {
      const prev = text[start - 1];
      if (/[A-Za-z0-9_\\/]/.test(prev)) {
        continue;
      }
      if (prev === ":" && /(?:^|[^A-Za-z0-9_.\\/-])[A-Za-z]:$|file:$/i.test(before)) {
        continue;
      }
    }
    if (/^(?:[A-Za-z0-9_]|\.[A-Za-z0-9_])/.test(text.slice(end))) {
      continue;
    }

    const decoded = decodeFileUriToPath(raw);
    const kind = getViewableFileKind(decoded);
    if (!kind || !hasValidViewableStem(decoded, kind)) {
      continue;
    }

    results.push({ kind, path: decoded, start, end });
  }

  return results;
}

/**
 * Extract `.kicad_pcb` and `.kicad_sch` file path occurrences from arbitrary text or code.
 * Ignores bare extensions, globs (`*.kicad_pcb`, `*.kicad_sch`), HTTP URLs,
 * and longer suffixes like `.kicad_pcb.bak`.
 */
export function extractKicadFileMatches(text: string): KicadFileMatch[] {
  return extractMatchesWithPattern(text, KICAD_FILE_PATH_RE).filter(
    (m): m is KicadFileMatch => m.kind === "pcb" || m.kind === "sch",
  );
}

/**
 * Extract KiCad (`.kicad_pcb`, `.kicad_sch`) and image (`.svg`, `.png`, `.jpg`,
 * `.jpeg`, `.webp`, `.gif`, `.bmp`) file path occurrences from text or code.
 */
export function extractViewableFileMatches(text: string): ViewableFileMatch[] {
  return extractMatchesWithPattern(text, VIEWABLE_FILE_PATH_RE);
}

export function extractKicadPcbMatches(text: string): KicadPcbMatch[] {
  return extractKicadFileMatches(text)
    .filter((match) => match.kind === "pcb")
    .map(({ path, start, end }) => ({ path, start, end }));
}

export function extractKicadSchMatches(text: string): KicadPcbMatch[] {
  return extractKicadFileMatches(text)
    .filter((match) => match.kind === "sch")
    .map(({ path, start, end }) => ({ path, start, end }));
}

/**
 * When an entire inline-code span represents a single `.kicad_pcb` or `.kicad_sch` path
 * (possibly containing spaces, e.g. `C:\My Projects\board.kicad_sch`),
 * returns that path; otherwise returns `null`.
 */
export function extractStandaloneViewableFilePath(
  inlineCode: string,
  requiredKind?: ViewableFileKind,
): string | null {
  let candidate = inlineCode.trim();
  if (
    (candidate.startsWith('"') && candidate.endsWith('"')) ||
    (candidate.startsWith("'") && candidate.endsWith("'"))
  ) {
    candidate = candidate.slice(1, -1).trim();
  }

  if (!candidate || /[\r\n*?<>|`]|&&|\|\|/.test(candidate)) {
    return null;
  }
  if (/^(?:https?|wss?|ftp):\/\//i.test(candidate)) {
    return null;
  }

  const decoded = decodeFileUriToPath(candidate);
  if (!hasValidViewableStem(decoded, requiredKind)) {
    return null;
  }

  if (!/\s/.test(decoded)) {
    return decoded;
  }

  const startsLikePath =
    /^[A-Za-z]:[\\/]/.test(decoded) ||
    decoded.startsWith("\\\\") ||
    decoded.startsWith("/") ||
    decoded.startsWith("~/") ||
    decoded.startsWith("~\\") ||
    decoded.startsWith("./") ||
    decoded.startsWith(".\\") ||
    decoded.startsWith("../") ||
    decoded.startsWith("..\\") ||
    /^(?:\.[\\/])?(?:\.{3,}|\u2026)[\\/]/.test(decoded);

  return startsLikePath ? decoded : null;
}

export function extractStandaloneKicadFilePath(
  inlineCode: string,
  requiredKind?: KicadFileKind,
): string | null {
  if (requiredKind) {
    return extractStandaloneViewableFilePath(inlineCode, requiredKind);
  }
  const path = extractStandaloneViewableFilePath(inlineCode);
  return path && getKicadFileKind(path) ? path : null;
}

export function extractStandaloneKicadPcbPath(inlineCode: string): string | null {
  return extractStandaloneKicadFilePath(inlineCode, "pcb");
}

export function extractStandaloneKicadSchPath(inlineCode: string): string | null {
  return extractStandaloneKicadFilePath(inlineCode, "sch");
}

export function isAbsoluteOrAnchoredPath(filePath: string): boolean {
  const trimmed = decodeFileUriToPath(filePath).trim();
  return (
    /^[A-Za-z]:[\\/]/.test(trimmed) ||
    trimmed.startsWith("\\\\") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("~/") ||
    trimmed.startsWith("~\\") ||
    /^(?:https?|file):\/\//i.test(filePath.trim())
  );
}

export function resolveWorkspaceRelativePath(filePath: string, workspaceCwd?: string | null): string {
  const decoded = decodeFileUriToPath(filePath).trim();
  if (!workspaceCwd || !decoded || isAbsoluteOrAnchoredPath(decoded)) {
    return decoded;
  }
  const sep = workspaceCwd.includes("\\") && !workspaceCwd.includes("/") ? "\\" : "/";
  const cleanRel = decoded.replace(/^\.[\\/]+/, "").replace(/[\\/]+/g, sep);
  const trimmedBase = workspaceCwd.replace(/[\\/]+$/, "");
  return `${trimmedBase}${sep}${cleanRel}`;
}

const ELLIPSIS_LEADING_RE = /^(?:\.[\\/])?(?:\.{3,}|\u2026)[\\/](.+)$/;
const ELLIPSIS_INFIX_RE = /^(.*?)[\\/]+(?:\.{3,}|\u2026)[\\/]+(.+)$/;
const ANCHORED_TEXT_PATH_RE = new RegExp(
  `(?:file:\\/\\/\\/[^\\s"'` + "`" + `<>|*?()[\\]{}]+|[A-Za-z]:[\\\\/][^\\s"'` + "`" + `<>|*?()[\\]{}\\u2500-\\u257F]+|\\\\\\\\[^\\s"'` + "`" + `<>|*?()[\\]{}\\u2500-\\u257F]+|(?:~[\\\\/]|\\/)[^\\s"'` + "`" + `<>|*?()[\\]{}\\u2500-\\u257F]+)`,
  "gi",
);
const PEER_ARTIFACT_SUBDIRS = [
  "schematic",
  "pcb",
  "renders",
  "images",
  "output",
  "out",
  "plots",
];

export interface ResolvedViewablePathCandidates {
  primaryPath: string;
  fallbackPaths: string[];
}

function isWindowsPathStyle(filePath: string): boolean {
  return /^[A-Za-z]:/.test(filePath) || /^\\\\/.test(filePath) || filePath.includes("\\");
}

function getPathParentDir(dirPath: string): string | null {
  const trimmed = dirPath.replace(/[\\/]+$/, "");
  if (!trimmed || /^[A-Za-z]:$/.test(trimmed) || trimmed === "~") {
    return null;
  }
  if (/^\\\\[^\\/]+[\\/][^\\/]+$/.test(trimmed)) {
    return null;
  }
  const sepIdx = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  if (sepIdx < 0) return null;
  if (sepIdx === 0) return "/";
  const parent = trimmed.slice(0, sepIdx);
  if (/^[A-Za-z]:$/.test(parent) || parent === "~") {
    return null;
  }
  return parent;
}

function walkAncestorDirs(dirPath: string, maxDepth = 8): string[] {
  const results: string[] = [];
  let current: string | null = dirPath.replace(/[\\/]+$/, "");
  while (current && results.length <= maxDepth) {
    results.push(current);
    current = getPathParentDir(current);
  }
  return results;
}

function joinAnchorDir(dirPath: string, relativePath: string): string {
  const cleanDir = dirPath.replace(/[\\/]+$/, "");
  const sep = isWindowsPathStyle(cleanDir) ? "\\" : "/";
  const cleanRel = relativePath
    .replace(/^\.[\\/]+/, "")
    .replace(/^[\\/]+/, "")
    .replace(/[\\/]+/g, sep);
  return `${cleanDir}${sep}${cleanRel}`;
}

function normalizeCandidateKey(candidate: string): string {
  const trimmed = candidate.trim();
  return /^[A-Za-z]:|^\\\\/.test(trimmed)
    ? trimmed.replace(/\//g, "\\").toLowerCase()
    : trimmed;
}

function trimTrailingPathPunctuation(raw: string): string {
  return raw.replace(/[.,;:!?]+$/, "");
}

function parseEllipsisPath(filePath: string): { prefix: string; suffix: string } | null {
  const infix = filePath.match(ELLIPSIS_INFIX_RE);
  if (infix) {
    const suffix = infix[2].replace(/^\.[\\/]+/, "").trim();
    return suffix ? { prefix: infix[1].trim(), suffix } : null;
  }
  const leading = filePath.match(ELLIPSIS_LEADING_RE);
  if (leading) {
    const suffix = leading[1].replace(/^\.[\\/]+/, "").trim();
    return suffix ? { prefix: "", suffix } : null;
  }
  return null;
}

function extractAnchoredDirsFromText(text: string): string[] {
  const dirs: string[] = [];
  const seen = new Set<string>();

  const pushDir = (dir: string | null) => {
    if (!dir) return;
    const normalized = dir.replace(/[\\/]+$/, "");
    if (!normalized || /^[A-Za-z]:$/.test(normalized) || normalized === "~") return;
    const key = normalizeCandidateKey(normalized);
    if (!seen.has(key)) {
      seen.add(key);
      dirs.push(normalized);
    }
  };

  for (const m of extractViewableFileMatches(text)) {
    if (/[\\/]/.test(m.path) && !parseEllipsisPath(m.path) && isAbsoluteOrAnchoredPath(m.path)) {
      pushDir(getPathParentDir(m.path));
    }
  }

  ANCHORED_TEXT_PATH_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ANCHORED_TEXT_PATH_RE.exec(text)) !== null) {
    const start = match.index;
    const before = text.slice(0, start);
    if (HTTP_URL_BEFORE_RE.test(before) || before.endsWith("://")) {
      continue;
    }
    if (start > 0 && /[A-Za-z0-9_\\/.:-]/.test(text[start - 1])) {
      continue;
    }
    const raw = trimTrailingPathPunctuation(match[0]);
    const decoded = decodeFileUriToPath(raw);
    if (/(?:\.{3,}|\u2026)/.test(decoded)) continue;
    if (decoded.startsWith("/") && !decoded.endsWith("/") && decoded.split("/").filter(Boolean).length < 2) {
      continue;
    }
    if (/[\\/]$/.test(decoded)) {
      pushDir(decoded);
      continue;
    }
    const lastSeg = decoded.split(/[\\/]/).pop() || "";
    if (/\.[A-Za-z0-9]{1,12}$/.test(lastSeg)) {
      pushDir(getPathParentDir(decoded));
    } else {
      pushDir(decoded);
    }
  }

  return dirs;
}

export function resolveViewablePathCandidatesFromMessages(
  filePath: string,
  messages: ReadonlyArray<{ content?: string | null }>,
  options?: {
    preferredMessageContent?: string | null;
    workspaceCwd?: string | null;
  },
): ResolvedViewablePathCandidates {
  const trimmed = decodeFileUriToPath(filePath.trim());
  const ellipsis = parseEllipsisPath(trimmed);

  if (!ellipsis && isAbsoluteOrAnchoredPath(trimmed)) {
    return { primaryPath: trimmed, fallbackPaths: [] };
  }

  const orderedTexts: string[] = [];
  if (options?.preferredMessageContent) {
    orderedTexts.push(options.preferredMessageContent);
  }
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const content = messages[i]?.content;
    if (content && content !== options?.preferredMessageContent) {
      orderedTexts.push(content);
    }
  }

  const anchorDirs: string[] = [];
  const seenAnchors = new Set<string>();
  const addAnchorDir = (dir: string | null | undefined) => {
    if (!dir) return;
    const clean = dir.trim().replace(/[\\/]+$/, "");
    if (!clean) return;
    const key = normalizeCandidateKey(clean);
    if (!seenAnchors.has(key)) {
      seenAnchors.add(key);
      anchorDirs.push(clean);
    }
  };
  for (const text of orderedTexts) {
    for (const dir of extractAnchoredDirsFromText(text)) {
      addAnchorDir(dir);
    }
  }
  const trimmedCwd = options?.workspaceCwd?.trim() || "";

  const candidates: string[] = [];
  const seenCandidates = new Set<string>();
  const pushCandidate = (candidate: string | null | undefined) => {
    if (!candidate) return;
    const clean = candidate.trim();
    if (!clean) return;
    const key = normalizeCandidateKey(clean);
    if (!seenCandidates.has(key)) {
      seenCandidates.add(key);
      candidates.push(clean);
    }
  };

  if (ellipsis) {
    const suffixParts = ellipsis.suffix.split(/[\\/]/).filter(Boolean);
    const normPrefix = ellipsis.prefix ? normalizeCandidateKey(ellipsis.prefix.replace(/[\\/]+$/, "")) : "";

    const searchDirs = [...anchorDirs];
    if (trimmedCwd) searchDirs.push(trimmedCwd.replace(/[\\/]+$/, ""));

    for (const dir of searchDirs) {
      const ancestors = walkAncestorDirs(dir, 8).filter((anc) =>
        normPrefix ? normalizeCandidateKey(anc).startsWith(normPrefix) : true,
      );
      if (!ancestors.length) continue;

      if (suffixParts.length >= 2 && ancestors.length >= 2 && dir !== trimmedCwd) {
        pushCandidate(joinAnchorDir(ancestors[1], ellipsis.suffix));
        pushCandidate(joinAnchorDir(ancestors[0], ellipsis.suffix));
        for (const anc of ancestors.slice(2)) {
          pushCandidate(joinAnchorDir(anc, ellipsis.suffix));
        }
      } else {
        for (const anc of ancestors) {
          pushCandidate(joinAnchorDir(anc, ellipsis.suffix));
        }
      }
    }

    if (trimmedCwd) {
      pushCandidate(resolveWorkspaceRelativePath(ellipsis.suffix, trimmedCwd));
    }
    pushCandidate(ellipsis.suffix);
    return {
      primaryPath: candidates[0] ?? ellipsis.suffix,
      fallbackPaths: candidates.slice(1),
    };
  }

  const targetName = getKicadFileName(trimmed, "").toLowerCase();
  const targetKind = getViewableFileKind(trimmed);
  const cleanRel = trimmed.replace(/^\.[\\/]+/, "").replace(/\//g, "\\").toLowerCase();
  const hasDirSegment = /[\\/]/.test(trimmed.replace(/^\.[\\/]+/, ""));

  for (const text of orderedTexts) {
    const matches = extractViewableFileMatches(text);
    for (const m of [...matches].reverse()) {
      if (parseEllipsisPath(m.path) || !isAbsoluteOrAnchoredPath(m.path)) continue;
      if (targetKind && m.kind !== targetKind) continue;
      if (getKicadFileName(m.path, "").toLowerCase() !== targetName) continue;
      if (hasDirSegment) {
        const normFull = m.path.replace(/\//g, "\\").toLowerCase();
        if (normFull.endsWith(`\\${cleanRel}`)) {
          pushCandidate(m.path);
        }
      } else {
        pushCandidate(m.path);
      }
    }
  }

  for (const dir of anchorDirs) {
    pushCandidate(joinAnchorDir(dir, trimmed));
    const parent = getPathParentDir(dir);
    if (parent) {
      pushCandidate(joinAnchorDir(parent, trimmed));
    }
  }

  if (!hasDirSegment) {
    for (const dir of anchorDirs) {
      const parent = getPathParentDir(dir);
      if (!parent) continue;
      for (const peer of PEER_ARTIFACT_SUBDIRS) {
        pushCandidate(joinAnchorDir(joinAnchorDir(parent, peer), trimmed));
      }
    }
  }

  if (trimmedCwd) {
    pushCandidate(resolveWorkspaceRelativePath(trimmed, trimmedCwd));
  }
  pushCandidate(trimmed);

  return {
    primaryPath: candidates[0] ?? trimmed,
    fallbackPaths: candidates.slice(1),
  };
}

export function resolveViewablePathFromMessages(
  filePath: string,
  messages: ReadonlyArray<{ content?: string | null }>,
): string {
  return resolveViewablePathCandidatesFromMessages(filePath, messages).primaryPath;
}

export function resolveKicadPathFromMessages(
  filePath: string,
  messages: ReadonlyArray<{ content?: string | null }>,
): string {
  return resolveViewablePathFromMessages(filePath, messages);
}

function buildRouteTarget(
  routePath: string,
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  url: string;
  state: BoardViewerRouteState;
} {
  let targetPath = decodeFileUriToPath(filePath).trim();
  let fallbacks = options?.fallbackPaths ? [...options.fallbackPaths] : [];
  if (
    !fallbacks.length &&
    (options?.contextMessages?.length || options?.workspaceCwd)
  ) {
    const resolved = resolveViewablePathCandidatesFromMessages(
      targetPath,
      options.contextMessages ?? [],
      { workspaceCwd: options.workspaceCwd },
    );
    targetPath = resolved.primaryPath;
    fallbacks = resolved.fallbackPaths;
  }
  const normalized = decodeFileUriToPath(targetPath).trim();
  const params = new URLSearchParams({ path: normalized });
  if (options?.profile) params.set("profile", options.profile);
  if (options?.sessionId) params.set("session_id", options.sessionId);
  const state: BoardViewerRouteState = {
    filePath: normalized,
    fileName: getKicadFileName(normalized),
  };
  if (fallbacks.length > 0) {
    state.fallbackPaths = fallbacks;
  }
  return {
    url: `${routePath}?${params.toString()}`,
    state,
  };
}

export function buildBoardViewerUrl(
  filePath: string,
  options?: BoardViewerTargetOptions,
): string {
  return buildRouteTarget("/board-viewer", filePath, options).url;
}

export function buildBoardViewerTarget(
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  url: string;
  state: BoardViewerRouteState;
} {
  return buildRouteTarget("/board-viewer", filePath, options);
}

export function buildSchematicViewerUrl(
  filePath: string,
  options?: BoardViewerTargetOptions,
): string {
  return buildRouteTarget("/schematic-viewer", filePath, options).url;
}

export function buildSchematicViewerTarget(
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  url: string;
  state: BoardViewerRouteState;
} {
  return buildRouteTarget("/schematic-viewer", filePath, options);
}

export function buildKicadViewerTarget(
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  kind: KicadFileKind;
  url: string;
  state: BoardViewerRouteState;
} {
  const kind: KicadFileKind = getKicadFileKind(filePath) ?? "pcb";
  const routePath = kind === "sch" ? "/schematic-viewer" : "/board-viewer";
  return {
    kind,
    ...buildRouteTarget(routePath, filePath, options),
  };
}

export function buildImageViewerUrl(
  filePath: string,
  options?: BoardViewerTargetOptions,
): string {
  return buildRouteTarget("/image-viewer", filePath, options).url;
}

export function buildImageViewerTarget(
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  url: string;
  state: BoardViewerRouteState;
} {
  return buildRouteTarget("/image-viewer", filePath, options);
}

export function buildMmdViewerUrl(
  filePath: string,
  options?: BoardViewerTargetOptions,
): string {
  return buildRouteTarget("/mmd-viewer", filePath, options).url;
}

export function buildMmdViewerTarget(
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  url: string;
  state: BoardViewerRouteState;
} {
  return buildRouteTarget("/mmd-viewer", filePath, options);
}

export function buildViewableViewerTarget(
  filePath: string,
  options?: BoardViewerTargetOptions,
): {
  kind: ViewableFileKind;
  url: string;
  state: BoardViewerRouteState;
} {
  const kind: ViewableFileKind = getViewableFileKind(filePath) ?? "pcb";
  const routePath =
    kind === "sch"
      ? "/schematic-viewer"
      : kind === "image"
        ? "/image-viewer"
        : kind === "mmd"
          ? "/mmd-viewer"
          : "/board-viewer";
  return {
    kind,
    ...buildRouteTarget(routePath, filePath, options),
  };
}
