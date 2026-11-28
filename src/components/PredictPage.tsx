import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Eye,
  FileImage,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { formatFileSize, validateImageFile } from '../utils/predictionLogic';
import { preprocessSampleImage, preprocessUploadedFile } from '../utils/xrayCanvas';
import type {
  PageRoute,
  PredictionResponse,
  UploadedXrayData,
} from '../types/prediction';

interface PredictPageProps {
  flaskBaseUrl: string | null;
  flaskConnected: boolean;
  onNavigate: (page: PageRoute) => void;
}

const SAMPLE_XRAYS = [
  {
    id: 'normal',
    label: 'Load Normal Sample',
    fileName: 'sample_normal_chest_xray.jpg',
    url: '/src/assets/images/sample_xray_normal_1794716550103.jpg',
    caption: 'Clear symmetric lung fields',
  },
  {
    id: 'pneumonia',
    label: 'Load Pneumonia Sample',
    fileName: 'sample_pneumonia_chest_xray.jpg',
    url: '/src/assets/images/sample_xray_pneumonia_1794716551362.jpg',
    caption: 'Right lower-zone consolidation',
  },
];

export function PredictPage({
  flaskBaseUrl,
  flaskConnected,
  onNavigate,
}: PredictPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedXray, setUploadedXray] = useState<UploadedXrayData | null>(null);
  const [previewMode, setPreviewMode] = useState<'original' | 'preprocessed'>('original');
  const [isDragging, setIsDragging] = useState(false);
  const [isPredicting, setIsPredicting] = useState(false);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);

  const resetAll = () => {
    if (uploadedXray?.previewUrl) {
      URL.revokeObjectURL(uploadedXray.previewUrl);
    }
    setUploadedXray(null);
    setResult(null);
    setErrorMessage(null);
    setPreviewMode('original');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileSelection = async (file: File) => {
    setErrorMessage(null);
    setResult(null);

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error ?? 'Invalid file selected.');
      return;
    }

    setIsLoadingImage(true);
    try {
      const processed = await preprocessUploadedFile(file);
      if (uploadedXray?.previewUrl) {
        URL.revokeObjectURL(uploadedXray.previewUrl);
      }
      setUploadedXray(processed);
      setPreviewMode('original');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to process the selected image.'
      );
    } finally {
      setIsLoadingImage(false);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFileSelection(file);
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelection(file);
    }
  };

  const handleLoadSample = async (sample: (typeof SAMPLE_XRAYS)[number]) => {
    setErrorMessage(null);
    setResult(null);
    setIsLoadingImage(true);
    try {
      const processed = await preprocessSampleImage(sample.url, sample.fileName);
      if (uploadedXray?.previewUrl) {
        URL.revokeObjectURL(uploadedXray.previewUrl);
      }
      setUploadedXray(processed);
      setPreviewMode('original');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to load sample radiograph.'
      );
    } finally {
      setIsLoadingImage(false);
    }
  };

  const handlePredict = async () => {
    if (!uploadedXray) {
      setErrorMessage('Please upload a chest X-ray image before running prediction.');
      return;
    }

    setErrorMessage(null);
    setIsPredicting(true);

    try {
      if (flaskConnected && flaskBaseUrl && uploadedXray.fileObject) {
        const formData = new FormData();
        formData.append('file', uploadedXray.fileObject);

        const response = await fetch(`${flaskBaseUrl.replace(/\/$/, '')}/api/predict`, {
          method: 'POST',
          body: formData,
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || 'Flask CNN backend returned an error.');
        }

        setResult(payload as PredictionResponse);
      } else {
        // Built-in Express /api/predict demonstration preview endpoint
        const response = await fetch('/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: uploadedXray.fileName,
            mimeType: uploadedXray.mimeType,
            fileSizeBytes: uploadedXray.fileSizeBytes,
            features: uploadedXray.features,
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || 'Prediction request failed.');
        }

        setResult(payload as PredictionResponse);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Prediction failed. Please verify the image and try again.'
      );
    } finally {
      setIsPredicting(false);
    }
  };

  const isPneumonia = result?.prediction === 'Pneumonia Detected';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Title & Active Inference Mode Strip */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Chest X-Ray Radiograph Screening · Binary Classification
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Disease Prediction Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload a chest X-ray image (JPG, JPEG, or PNG) to inspect preprocessing and run pneumonia prediction.
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs md:items-end">
          <span className="font-semibold text-slate-800">
            {flaskConnected
              ? 'Active Engine: Trained Flask CNN Backend'
              : 'Active Engine: Demonstration Preview Mode'}
          </span>
          <span className="text-slate-500">
            {flaskConnected
              ? `Connected to ${flaskBaseUrl}`
              : 'No trained .h5 weights loaded · Deterministic 150×150 pixel analysis'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('model-info')}
            className="cursor-pointer font-medium text-blue-700 hover:underline"
          >
            {flaskConnected ? 'Manage Flask Connection' : 'Connect Local Flask CNN Backend →'}
          </button>
        </div>
      </div>

      {/* Explicit Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="font-semibold">Unable to process file</p>
            <p className="mt-0.5 text-red-800">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="cursor-pointer text-xs font-semibold text-red-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-Column Diagnostic Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Upload, Samples & Preview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              1. Upload Chest X-Ray
            </h2>
            <span className="text-xs text-slate-500">JPG, JPEG, PNG · Max 10 MB</span>
          </div>

          {/* Drag & Drop Input */}
          <label
            htmlFor="xray-file-input"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors duration-150 ${
              isDragging
                ? 'border-blue-500 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30'
            }`}
          >
            <Upload className="h-7 w-7 text-blue-600" />
            <p className="mt-2.5 text-sm font-semibold text-slate-800">
              Click to choose an X-ray image or drag it here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports standard posterior-anterior (PA) chest radiographs
            </p>
            <input
              ref={fileInputRef}
              id="xray-file-input"
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={handleFileInputChange}
              className="sr-only"
            />
          </label>

          {/* Classroom Quick Samples */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600">
              Or test immediately with sample radiographs for demonstration:
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SAMPLE_XRAYS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isLoadingImage || isPredicting}
                  onClick={() => void handleLoadSample(sample)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-50"
                >
                  <p className="text-xs font-semibold text-slate-800">{sample.label}</p>
                  <p className="text-[11px] text-slate-500">{sample.caption}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Image Preview */}
          {isLoadingImage && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-10 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <span>Reading and preprocessing radiograph...</span>
            </div>
          )}

          {uploadedXray && !isLoadingImage && (
            <div className="space-y-3.5 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                  Radiograph Preview
                </h3>

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('original')}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      previewMode === 'original'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('preprocessed')}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      previewMode === 'preprocessed'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    150×150 Input
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                <img
                  src={
                    previewMode === 'original'
                      ? uploadedXray.previewUrl
                      : uploadedXray.preprocessedPreviewUrl
                  }
                  alt={`Chest X-ray preview (${previewMode})`}
                  className="mx-auto max-h-60 w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
                <span className="truncate max-w-[180px]" title={uploadedXray.fileName}>
                  {uploadedXray.fileName}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {uploadedXray.originalWidth}×{uploadedXray.originalHeight} px
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatFileSize(uploadedXray.fileSizeBytes)}</span>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={isPredicting}
                  onClick={() => void handlePredict()}
                  className="flex-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPredicting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Running Analysis...</span>
                    </>
                  ) : (
                    <>
                      <Activity className="h-4 w-4" />
                      <span>Predict Disease</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isPredicting}
                  onClick={resetAll}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Result Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              2. Prediction Result & Explanation
            </h2>
            {result && (
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                Raw Sigmoid: {result.rawScore.toFixed(4)}
              </span>
            )}
          </div>

          {/* Empty State */}
          {!result && !isPredicting && (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <FileImage className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                {uploadedXray
                  ? 'Ready to Analyze Radiograph'
                  : 'No Chest X-Ray Selected Yet'}
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">
                {uploadedXray
                  ? 'Click "Predict Disease" on the left panel to evaluate the preprocessed 150 × 150 chest X-ray image.'
                  : 'Upload a JPG or PNG chest X-ray image—or choose one of the demonstration samples—to view preprocessing and prediction output.'}
              </p>
            </div>
          )}

          {/* Loading State */}
          {isPredicting && (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
              <Loader2 className="h-9 w-9 animate-spin text-blue-600" />
              <div className="space-y-1">
                <p className="text-base font-semibold text-slate-900">
                  Analyzing Chest X-Ray Radiograph...
                </p>
                <p className="text-xs text-slate-500">
                  Normalizing 150 × 150 tensor and evaluating lung-field features
                </p>
              </div>
            </div>
          )}

          {/* Result Card */}
          {result && !isPredicting && uploadedXray && (
            <div className="mt-5 space-y-5" data-testid="prediction-result-card">
              {/* Honest Mode Label */}
              <div
                className={`rounded-xl border px-4 py-3 text-xs ${
                  result.mode === 'trained_cnn'
                    ? 'border-blue-200 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <span className="font-semibold">Inference Mode:</span> {result.modeLabel}
              </div>

              {/* Thumbnail + Predicted Class + Confidence Score */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-4">
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                    <img
                      src={uploadedXray.previewUrl}
                      alt="Analyzed chest X-ray"
                      className="aspect-square w-full object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-4 sm:col-span-8">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Predicted Class</p>
                    <div className="mt-1 flex items-center gap-2.5">
                      {isPneumonia ? (
                        <AlertCircle className="h-6 w-6 shrink-0 text-amber-600" />
                      ) : (
                        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                      )}
                      <p
                        className={`text-2xl font-bold tracking-tight ${
                          isPneumonia ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {result.prediction}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between">
                      <p className="text-xs font-medium text-slate-500">
                        Model Output Confidence Score
                      </p>
                      <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {result.confidenceScore.toFixed(1)}%
                      </p>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isPneumonia ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, result.confidenceScore))}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Note: This score reflects the model&apos;s classification activation for the predicted label, not the clinical probability that a person has the disease.
                    </p>
                  </div>
                </div>
              </div>

              {/* Educational Explanation */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Eye className="h-4 w-4 text-blue-600" />
                  <span>Observation & Result Explanation</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-700">
                  {result.explanation}
                </p>
                <p className="text-xs text-slate-500">
                  Preprocessing applied: {result.preprocessingSummary}
                </p>
              </div>

              {/* Feature Telemetry (in Demonstration Preview Mode) */}
              {result.features && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="text-[11px] text-slate-500">Mean Lung Brightness</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {(result.features.meanLungLuminance * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="text-[11px] text-slate-500">High-Opacity Area</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {(result.features.opacityRatio * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3 col-span-2 sm:col-span-1">
                    <p className="text-[11px] text-slate-500">L/R Asymmetry</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {(result.features.bilateralAsymmetry * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              )}

              {/* Mandatory Doctor Disclaimer */}
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p>{result.disclaimer}</p>
              </div>

              {/* Upload Another Image CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Upload Another Image</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline"
                >
                  How did the CNN process this image? →
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
