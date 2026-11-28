import type {
  EvaluationMetrics,
  FileValidationResult,
  LungZoneFeatures,
  PredictedClass,
  PredictionResponse,
} from '../types/prediction';

export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png'] as const;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const CNN_INPUT_SIZE = 150;

export const MEDICAL_DISCLAIMER =
  'Educational Project Notice: This prediction is generated for academic demonstration only and is NOT a medical diagnosis. Always consult a qualified radiologist or physician for clinical evaluation.';

/**
 * Validates an uploaded file's extension, MIME type, and size before preprocessing.
 */
export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): FileValidationResult {
  if (!file || !file.name) {
    return { valid: false, error: 'Please select an image file to upload.' };
  }

  const parts = file.name.toLowerCase().split('.');
  const extension = parts.length > 1 ? parts[parts.length - 1] : '';

  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    return {
      valid: false,
      error: `Unsupported file format (.${extension || 'unknown'}). Please upload a JPG, JPEG, or PNG chest X-ray image.`,
    };
  }

  if (
    file.type &&
    !ALLOWED_MIME_TYPES.includes(file.type.toLowerCase() as (typeof ALLOWED_MIME_TYPES)[number])
  ) {
    return {
      valid: false,
      error: `Invalid file type (${file.type}). Only JPG, JPEG, and PNG images are accepted.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file is empty. Please choose a valid chest X-ray image.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeMb} MB) exceeds the 10 MB limit. Please upload a smaller image.`,
    };
  }

  return { valid: true, extension };
}

/**
 * Extracts deterministic normalized grayscale features from a resized 150x150 RGBA buffer.
 * Used by the Demonstration Preview analyzer when trained .h5 weights are not attached.
 */
export function computeLungZoneFeatures(
  rgbaData: ArrayLike<number>,
  width: number,
  height: number
): LungZoneFeatures {
  if (width <= 0 || height <= 0 || rgbaData.length < width * height * 4) {
    throw new Error('Invalid pixel buffer dimensions for feature extraction.');
  }

  // Lung window coordinates in standard PA chest X-rays (normalized [0, 1])
  const yStart = Math.floor(height * 0.24);
  const yMid = Math.floor(height * 0.48);
  const yEnd = Math.floor(height * 0.72);

  const leftXStart = Math.floor(width * 0.16);
  const leftXEnd = Math.floor(width * 0.38);
  const rightXStart = Math.floor(width * 0.62);
  const rightXEnd = Math.floor(width * 0.84);

  let totalLungSum = 0;
  let totalLungCount = 0;
  let opaquePixelCount = 0;

  let leftLowerSum = 0;
  let leftLowerCount = 0;
  let rightLowerSum = 0;
  let rightLowerCount = 0;

  const lungValues: number[] = [];

  for (let y = yStart; y < yEnd; y++) {
    for (let x = 0; x < width; x++) {
      const inLeft = x >= leftXStart && x < leftXEnd;
      const inRight = x >= rightXStart && x < rightXEnd;
      if (!inLeft && !inRight) continue;

      const idx = (y * width + x) * 4;
      const r = rgbaData[idx];
      const g = rgbaData[idx + 1];
      const b = rgbaData[idx + 2];
      // Standard ITU-R BT.601 luminance normalized to [0, 1]
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      lungValues.push(lum);
      totalLungSum += lum;
      totalLungCount += 1;

      if (lum > 0.42) {
        opaquePixelCount += 1;
      }

      if (y >= yMid) {
        if (inLeft) {
          leftLowerSum += lum;
          leftLowerCount += 1;
        } else {
          rightLowerSum += lum;
          rightLowerCount += 1;
        }
      }
    }
  }

  const meanLungLuminance = totalLungCount > 0 ? totalLungSum / totalLungCount : 0;
  const leftLowerLuminance = leftLowerCount > 0 ? leftLowerSum / leftLowerCount : 0;
  const rightLowerLuminance = rightLowerCount > 0 ? rightLowerSum / rightLowerCount : 0;
  const bilateralAsymmetry = Math.abs(leftLowerLuminance - rightLowerLuminance);
  const opacityRatio = totalLungCount > 0 ? opaquePixelCount / totalLungCount : 0;

  let varianceSum = 0;
  for (let i = 0; i < lungValues.length; i++) {
    const diff = lungValues[i] - meanLungLuminance;
    varianceSum += diff * diff;
  }
  const contrastStdDev =
    lungValues.length > 0 ? Math.sqrt(varianceSum / lungValues.length) : 0;

  return {
    meanLungLuminance: round4(meanLungLuminance),
    leftLowerLuminance: round4(leftLowerLuminance),
    rightLowerLuminance: round4(rightLowerLuminance),
    bilateralAsymmetry: round4(bilateralAsymmetry),
    opacityRatio: round4(opacityRatio),
    contrastStdDev: round4(contrastStdDev),
  };
}

/**
 * Deterministic demonstration classifier using extracted lung-zone opacity and asymmetry.
 * Never uses random numbers or fixed outputs; produces a sigmoid-bounded score in [0, 1].
 */
export function classifyXrayMetrics(features: LungZoneFeatures): PredictionResponse {
  // Combine lower-lung opacity ratio, bilateral asymmetry, and mean lung brightness
  const linearLogit =
    (features.opacityRatio - 0.31) * 6.5 +
    (features.bilateralAsymmetry - 0.09) * 14.0 +
    (features.meanLungLuminance - 0.34) * 3.5;

  const rawScore = round4(1 / (1 + Math.exp(-linearLogit)));
  const isPneumonia = rawScore >= 0.5;
  const prediction: PredictedClass = isPneumonia ? 'Pneumonia Detected' : 'Normal';

  // Model output activation score for the predicted class (50.0% to 99.4%)
  const rawClassScore = isPneumonia ? rawScore : 1 - rawScore;
  const confidenceScore = Number(
    Math.min(99.4, Math.max(50.1, rawClassScore * 100)).toFixed(1)
  );

  const explanation = isPneumonia
    ? `Elevated hazy opacity (${(features.opacityRatio * 100).toFixed(0)}% of sampled lung fields) and bilateral lower-zone luminance asymmetry (${(features.bilateralAsymmetry * 100).toFixed(1)}%) were detected in the preprocessed 150×150 radiograph, which resembles consolidation patterns seen in pneumonia.`
    : `Sampled lung zones show relatively clear, dark aerated fields (mean normalized luminance ${(features.meanLungLuminance * 100).toFixed(1)}%) with balanced left-right symmetry (asymmetry ${(features.bilateralAsymmetry * 100).toFixed(1)}%), consistent with a normal chest radiograph.`;

  return {
    prediction,
    confidenceScore,
    rawScore,
    mode: 'demonstration_preview',
    modeLabel: 'Demonstration Preview Mode (Heuristic Pixel Analysis — Trained .h5 Weights Not Loaded)',
    modelName: 'Convolutional Neural Network (CNN) — Demo Preview Pipeline',
    explanation,
    disclaimer: MEDICAL_DISCLAIMER,
    preprocessingSummary:
      'Resized to 150×150 px, converted to normalized RGB luminance tensor [0.0, 1.0].',
    features,
  };
}

/**
 * Parses and validates real evaluation metrics generated by train_model.py.
 * Returns null if no real test evaluation exists.
 */
export function parseEvaluationMetrics(raw: unknown): EvaluationMetrics | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (
    typeof obj.accuracy !== 'number' ||
    typeof obj.precision !== 'number' ||
    typeof obj.recall !== 'number' ||
    typeof obj.f1Score !== 'number' ||
    typeof obj.testSampleCount !== 'number' ||
    !obj.confusionMatrix ||
    typeof obj.confusionMatrix !== 'object'
  ) {
    return null;
  }

  const cm = obj.confusionMatrix as Record<string, unknown>;
  if (
    typeof cm.trueNormal !== 'number' ||
    typeof cm.falsePneumonia !== 'number' ||
    typeof cm.falseNormal !== 'number' ||
    typeof cm.truePneumonia !== 'number'
  ) {
    return null;
  }

  return {
    evaluatedAt: typeof obj.evaluatedAt === 'string' ? obj.evaluatedAt : 'Unknown',
    testSampleCount: obj.testSampleCount,
    accuracy: obj.accuracy,
    precision: obj.precision,
    recall: obj.recall,
    f1Score: obj.f1Score,
    confusionMatrix: {
      trueNormal: cm.trueNormal,
      falsePneumonia: cm.falsePneumonia,
      falseNormal: cm.falseNormal,
      truePneumonia: cm.truePneumonia,
    },
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}
