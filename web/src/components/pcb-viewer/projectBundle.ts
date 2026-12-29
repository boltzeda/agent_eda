export interface ExtractedProjectBundle {
  pcbContent: string | null;
  fileName: string | null;
  projectDir?: string;
  modelAssets: Map<string, string>;
}

const MODEL_EXTENSIONS = ['.wrl', '.vrml', '.step', '.stp'];

export function is3DModelFileName(name: string): boolean {
  const lower = (name || '').toLowerCase();
  return MODEL_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function isKiCadPcbFileName(name: string): boolean {
  const lower = (name || '').toLowerCase();
  return lower.endsWith('.kicad_pcb') || lower.endsWith('.brd');
}

interface ZipEntryRecord {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function readZipCentralDirectory(bytes: Uint8Array): ZipEntryRecord[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8');

  // Search backwards for End of Central Directory signature 0x06054b50
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP archive: End of Central Directory not found');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const entries: ZipEntryRecord[] = [];
  let cursor = cdOffset;

  for (let idx = 0; idx < totalEntries && cursor + 46 <= bytes.length; idx++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;

    const compressionMethod = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const fileNameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLen;
    const name = decoder.decode(bytes.subarray(nameStart, nameEnd));
    cursor = nameEnd + extraLen + commentLen;

    if (!name.endsWith('/')) {
      entries.push({
        name,
        compressionMethod,
        compressedSize,
        localHeaderOffset,
      });
    }
  }

  return entries;
}

async function decodeZipEntryText(bytes: Uint8Array, entry: ZipEntryRecord): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = entry.localHeaderOffset;
  if (offset + 30 > bytes.length || view.getUint32(offset, true) !== 0x04034b50) {
    throw new Error(`Invalid ZIP local file header for ${entry.name}`);
  }

  const nameLen = view.getUint16(offset + 26, true);
  const extraLen = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + nameLen + extraLen;
  const compressed = bytes.subarray(dataStart, dataStart + entry.compressedSize);

  let raw: Uint8Array;
  if (entry.compressionMethod === 0) {
    raw = compressed;
  } else if (entry.compressionMethod === 8) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('ZIP deflate decompression is not supported in this environment');
    }
    const stream = new Blob([compressed as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const ab = await new Response(stream).arrayBuffer();
    raw = new Uint8Array(ab);
  } else {
    throw new Error(`Unsupported ZIP compression method (${entry.compressionMethod}) for ${entry.name}`);
  }

  return new TextDecoder('utf-8').decode(raw);
}

export async function extractProjectZip(
  zipData: ArrayBuffer | Uint8Array | Blob
): Promise<ExtractedProjectBundle> {
  let bytes: Uint8Array;
  if (zipData instanceof Blob) {
    bytes = new Uint8Array(await zipData.arrayBuffer());
  } else if (zipData instanceof Uint8Array) {
    bytes = zipData;
  } else {
    bytes = new Uint8Array(zipData);
  }

  const entries = readZipCentralDirectory(bytes);
  let pcbContent: string | null = null;
  let fileName: string | null = null;
  let projectDir: string | undefined;
  const rawModels = new Map<string, string>();

  const cleanEntries = entries.filter(
    (entry) => !entry.name.startsWith('__MACOSX/') && !entry.name.split('/').pop()?.startsWith('._')
  );

  for (const entry of cleanEntries) {
    const normPath = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
    if (isKiCadPcbFileName(normPath) && !pcbContent) {
      pcbContent = await decodeZipEntryText(bytes, entry);
      fileName = normPath.split('/').pop() || normPath;
      const slashIdx = normPath.lastIndexOf('/');
      projectDir = slashIdx > 0 ? normPath.slice(0, slashIdx) : '';
    } else if (is3DModelFileName(normPath)) {
      const content = await decodeZipEntryText(bytes, entry);
      if (content) {
        rawModels.set(normPath, content);
      }
    }
  }

  const modelAssets = new Map<string, string>();
  rawModels.forEach((content, path) => {
    modelAssets.set(path, content);

    if (projectDir && path.startsWith(`${projectDir}/`)) {
      modelAssets.set(path.slice(projectDir.length + 1), content);
    }
  });

  return { pcbContent, fileName, projectDir, modelAssets };
}

export async function extractFilesToBundle(
  files: FileList | File[]
): Promise<ExtractedProjectBundle> {
  const list = Array.from(files);
  const modelAssets = new Map<string, string>();
  let pcbContent: string | null = null;
  let fileName: string | null = null;
  let projectDir: string | undefined;

  for (const f of list) {
    const relPath = ((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name).replace(/\\/g, '/');
    if (f.name.toLowerCase().endsWith('.zip')) {
      const buf = await f.arrayBuffer();
      const zipBundle = await extractProjectZip(buf);
      if (zipBundle.pcbContent && !pcbContent) {
        pcbContent = zipBundle.pcbContent;
        fileName = zipBundle.fileName;
        projectDir = zipBundle.projectDir;
      }
      zipBundle.modelAssets.forEach((v, k) => modelAssets.set(k, v));
    } else if (isKiCadPcbFileName(f.name) && !pcbContent) {
      pcbContent = await f.text();
      fileName = f.name;
      const slashIdx = relPath.lastIndexOf('/');
      projectDir = slashIdx > 0 ? relPath.slice(0, slashIdx) : undefined;
    } else if (is3DModelFileName(f.name)) {
      const text = await f.text();
      modelAssets.set(relPath, text);
    }
  }

  return { pcbContent, fileName, projectDir, modelAssets };
}
