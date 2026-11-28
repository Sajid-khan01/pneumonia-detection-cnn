export type PageRoute = 'home' | 'predict' | 'how-it-works' | 'about' | 'model-info';

export type PredictedClass = 'Normal' | 'Pneumonia Detected';

export type InferenceMode = 'trained_cnn' | 'demonstration_preview';

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  extension?: string;
}

export interface LungZoneFeatures {
  meanLungLuminance: number;
  leftLowerLuminance: number;
  rightLowerLuminance: number;
  bilateralAsymmetry: number;
  opacityRatio: number;
  contrastStdDev: number;
}

export interface PredictionResponse {
  prediction: PredictedClass;
  confidenceScore: number; // Percentage 0..100 representing model activation score
  rawScore: number; // Sigmoid output 0..1
  mode: InferenceMode;
  modeLabel: string;
  modelName: string;
  explanation: string;
  disclaimer: string;
  preprocessingSummary: string;
  features?: LungZoneFeatures;
}

export interface ConfusionMatrix {
  trueNormal: number;
  falsePneumonia: number;
  falseNormal: number;
  truePneumonia: number;
}

export interface EvaluationMetrics {
  evaluatedAt: string;
  testSampleCount: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: ConfusionMatrix;
}

export interface ModelInfoPayload {
  modelName: string;
  architecture: string;
  inputShape: string;
  outputClasses: string[];
  preprocessing: string[];
  hasTrainedWeights: boolean;
  weightsPath: string;
  metrics: EvaluationMetrics | null;
}

export interface UploadedXrayData {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  originalWidth: number;
  originalHeight: number;
  previewUrl: string;
  preprocessedPreviewUrl: string;
  features: LungZoneFeatures;
  fileObject?: File;
}

export interface ProjectFileEntry {
  path: string;
  title: string;
  language: string;
  description: string;
  content: string;
}
