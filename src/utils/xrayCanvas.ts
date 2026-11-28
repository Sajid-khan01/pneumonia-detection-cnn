import { CNN_INPUT_SIZE, computeLungZoneFeatures } from './predictionLogic';
import type { UploadedXrayData } from '../types/prediction';

/**
 * Loads an uploaded File into a browser Image, renders a 150x150 CNN-preprocessed
 * preview on an offscreen canvas, and extracts deterministic pixel features.
 */
export async function preprocessUploadedFile(file: File): Promise<UploadedXrayData> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const { preprocessedPreviewUrl, features } = extractPreprocessedCanvas(img);
    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: file.type || 'image/jpeg',
      originalWidth: img.naturalWidth,
      originalHeight: img.naturalHeight,
      previewUrl: objectUrl,
      preprocessedPreviewUrl,
      features,
      fileObject: file,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Loads a built-in sample chest X-ray URL and converts it into a File + preprocessed tensor preview.
 */
export async function preprocessSampleImage(
  imageUrl: string,
  fileName: string
): Promise<UploadedXrayData> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error('Failed to load sample chest X-ray image.');
  }
  const blob = await response.blob();
  const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
  return preprocessUploadedFile(file);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        reject(new Error('Image has invalid dimensions (0×0).'));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error('Could not decode the file as a valid JPG or PNG image.'));
    };
    img.src = src;
  });
}

function extractPreprocessedCanvas(img: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = CNN_INPUT_SIZE;
  canvas.height = CNN_INPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable for image preprocessing.');
  }

  ctx.drawImage(img, 0, 0, CNN_INPUT_SIZE, CNN_INPUT_SIZE);
  const imageData = ctx.getImageData(0, 0, CNN_INPUT_SIZE, CNN_INPUT_SIZE);
  const features = computeLungZoneFeatures(imageData.data, CNN_INPUT_SIZE, CNN_INPUT_SIZE);
  const preprocessedPreviewUrl = canvas.toDataURL('image/png');

  return { preprocessedPreviewUrl, features };
}
