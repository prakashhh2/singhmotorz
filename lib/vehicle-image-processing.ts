'use client';

export const MAX_VEHICLE_IMAGE_BYTES = 1024 * 1024;
export const MAX_VEHICLE_IMAGE_DIMENSION = 1920;
const TARGET_MIN_BYTES = 200 * 1024;
const TARGET_MAX_BYTES = 500 * 1024;
const HEIF_BRANDS = ['heic', 'heix', 'hevc', 'hevx', 'heif', 'mif1', 'msf1'];

export type ImageProcessingStage = 'preparing' | 'converting' | 'optimizing';
export type ProcessedVehicleImage = { file: File; originalSize: number; optimizedSize: number; originalName: string; format: 'webp' | 'jpeg' };

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode.apply(null, Array.from(bytes.slice(start, start + length)));
}

async function fileHeader(file: File) {
  return new Uint8Array(await file.slice(0, 32).arrayBuffer());
}

export async function validateVehicleImageFile(file: File) {
  const header = await fileHeader(file);
  const mime = file.type.toLowerCase();
  const jpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const png = ascii(header, 0, 8) === '\x89PNG\r\n\x1a\n';
  const webp = ascii(header, 0, 4) === 'RIFF' && ascii(header, 8, 4) === 'WEBP';
  const majorBrand = ascii(header, 8, 4).trim();
  const heif = ascii(header, 4, 4) === 'ftyp' && HEIF_BRANDS.includes(majorBrand);
  const namedHeif = /\.(heic|heif)$/i.test(file.name) || mime === 'image/heic' || mime === 'image/heif' || mime === 'image/heif-sequence';
  if (!jpeg && !png && !webp && !heif && !namedHeif) throw new Error(`${file.name} is not a supported image file.`);
  if (file.size <= 0) throw new Error(`${file.name} is empty.`);
  return { isHeif: heif || namedHeif };
}

function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('The image could not be decoded.')); };
    image.src = url;
  });
}

async function decodeImage(blob: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if ('createImageBitmap' in window) {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  }
  const image = await loadImage(blob);
  return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => undefined };
}

function canvasBlob(canvas: HTMLCanvasElement, type: 'image/webp' | 'image/jpeg', quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

function dimensionsFor(longSide: number) {
  return Array.from(new Set([MAX_VEHICLE_IMAGE_DIMENSION, 1600, 1400, 1280, 1024, 900, 720, longSide].filter((value) => value <= longSide))).sort((a, b) => b - a);
}

function candidateDistance(size: number) {
  if (size < TARGET_MIN_BYTES) return TARGET_MIN_BYTES - size;
  if (size > TARGET_MAX_BYTES) return size - TARGET_MAX_BYTES;
  return Math.abs(size - 350 * 1024);
}

export async function processVehicleImage(file: File, onStage?: (stage: ImageProcessingStage) => void): Promise<ProcessedVehicleImage> {
  onStage?.('preparing');
  const { isHeif } = await validateVehicleImageFile(file);
  let sourceBlob: Blob = file;
  if (isHeif) {
    onStage?.('converting');
    const { heicTo } = await import('heic-to/next');
    sourceBlob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
  }
  onStage?.('optimizing');
  const decoded = await decodeImage(sourceBlob);
  const longSide = Math.max(decoded.width, decoded.height);
  const qualityLevels = [0.85, 0.78, 0.7, 0.62, 0.54, 0.46, 0.38];
  let best: { blob: Blob; type: 'image/webp' | 'image/jpeg'; distance: number } | null = null;
  try {
    for (const targetLongSide of dimensionsFor(longSide)) {
      const scale = Math.min(1, targetLongSide / longSide);
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.drawImage(decoded.source, 0, 0, width, height);
      for (const quality of qualityLevels) {
        const webp = await canvasBlob(canvas, 'image/webp', quality);
        const candidates: Array<{ blob: Blob; type: 'image/webp' | 'image/jpeg' }> = webp?.type === 'image/webp' ? [{ blob: webp, type: 'image/webp' }] : [];
        if (!candidates.length) {
          const jpeg = await canvasBlob(canvas, 'image/jpeg', quality);
          if (jpeg) candidates.push({ blob: jpeg, type: 'image/jpeg' as const });
        }
        for (const candidate of candidates) {
          if (candidate.blob.size > MAX_VEHICLE_IMAGE_BYTES) continue;
          const distance = candidateDistance(candidate.blob.size);
          if (!best || distance < best.distance) best = { ...candidate, distance };
          if (candidate.blob.size >= TARGET_MIN_BYTES && candidate.blob.size <= TARGET_MAX_BYTES) {
            const extension = candidate.type === 'image/webp' ? 'webp' : 'jpg';
            const name = file.name.replace(/\.[^.]+$/, '') || 'vehicle-photo';
            return { file: new File([candidate.blob], `${name}.${extension}`, { type: candidate.type, lastModified: Date.now() }), originalSize: file.size, optimizedSize: candidate.blob.size, originalName: file.name, format: extension === 'webp' ? 'webp' : 'jpeg' };
          }
        }
      }
      canvas.width = 1;
      canvas.height = 1;
    }
  } finally {
    decoded.close();
  }
  if (!best) throw new Error(`${file.name} could not be optimized below 1 MB.`);
  const extension = best.type === 'image/webp' ? 'webp' : 'jpg';
  const name = file.name.replace(/\.[^.]+$/, '') || 'vehicle-photo';
  return { file: new File([best.blob], `${name}.${extension}`, { type: best.type, lastModified: Date.now() }), originalSize: file.size, optimizedSize: best.blob.size, originalName: file.name, format: extension === 'webp' ? 'webp' : 'jpeg' };
}
