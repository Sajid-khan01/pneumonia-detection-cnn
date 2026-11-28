import { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  FolderTree,
  Info,
  Link2,
  Server,
} from 'lucide-react';
import type { ModelInfoPayload, ProjectFileEntry } from '../types/prediction';

interface ModelInfoPageProps {
  flaskBaseUrl: string | null;
  flaskConnected: boolean;
  onConnectFlask: (url: string) => Promise<{ ok: boolean; message: string }>;
  onDisconnectFlask: () => void;
}

export function ModelInfoPage({
  flaskBaseUrl,
  flaskConnected,
  onConnectFlask,
  onDisconnectFlask,
}: ModelInfoPageProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'backend'>('specs');
  const [modelInfo, setModelInfo] = useState<ModelInfoPayload | null>(null);
  const [projectFiles, setProjectFiles] = useState<ProjectFileEntry[]>([]);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const [flaskInput, setFlaskInput] = useState(flaskBaseUrl || 'http://localhost:5000');
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);

  useEffect(() => {
    const loadInfo = async () => {
      try {
        const endpoint =
          flaskConnected && flaskBaseUrl
            ? `${flaskBaseUrl.replace(/\/$/, '')}/api/model-info`
            : '/api/model-info';
        const res = await fetch(endpoint);
        if (res.ok) {
          const data = (await res.json()) as ModelInfoPayload;
          setModelInfo(data);
        }
      } catch {
        // Keep fallback metadata display clean if network call fails
      }
    };
    void loadInfo();
  }, [flaskConnected, flaskBaseUrl]);

  useEffect(() => {
    const loadFiles = async () => {
      try {
        const res = await fetch('/api/project-files');
        if (res.ok) {
          const data = (await res.json()) as { files: ProjectFileEntry[] };
          setProjectFiles(data.files || []);
        }
      } catch {
        // Ignore if unavailable
      }
    };
    void loadFiles();
  }, []);

  const handleTestAndConnect = async () => {
    setIsTestingConnection(true);
    setConnectionStatus(null);
    const result = await onConnectFlask(flaskInput.trim());
    setConnectionStatus(result.message);
    setIsTestingConnection(false);
  };

  const handleCopyCode = async (file: ProjectFileEntry) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedPath(file.path);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      // Clipboard blocked in some headless browsers
    }
  };

  const selectedFile = projectFiles[selectedFileIndex];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-blue-700">
            Architecture, Dataset Organization & Evaluation
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Model Information & Backend Setup
          </h1>
          <p className="text-sm text-slate-600">
            Technical specifications of the CNN classifier, dataset folder guide, real test evaluation status, and Flask backend code.
          </p>
        </div>

        {/* Clean Segmented Control */}
        <div className="inline-flex items-center gap-1 self-start rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('specs')}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'specs'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Model & Evaluation
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backend')}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'backend'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Flask Backend & Code
          </button>
        </div>
      </div>

      {activeTab === 'specs' && (
        <div className="space-y-8">
          {/* Core Model Specifications */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Model Name</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {modelInfo?.modelName ?? 'Convolutional Neural Network (CNN)'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Input Format</p>
              <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                {modelInfo?.inputShape ?? '150 × 150 × 3 (RGB [0, 1])'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Output Classes</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {(modelInfo?.outputClasses ?? ['Normal', 'Pneumonia']).join(' / ')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Trained Weights Status</p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {modelInfo?.hasTrainedWeights
                  ? 'Loaded (pneumonia_cnn.h5)'
                  : 'Not Trained Yet (Demo Mode)'}
              </p>
            </div>
          </section>

          {/* Preprocessing & Dataset Structure */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Info className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Image Preprocessing Pipeline
                </h2>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700">
                <li className="flex gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5">01.</span>
                  <span>Decode uploaded JPG, JPEG, or PNG radiograph and convert to 3-channel RGB.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5">02.</span>
                  <span>Resize spatially to <strong>150 × 150 pixels</strong> to match the CNN input layer.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5">03.</span>
                  <span>Rescale pixel intensities by dividing by <strong>255.0</strong> into float32 range [0.0, 1.0].</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5">04.</span>
                  <span>Apply gentle augmentation (rotation, zoom, shift, horizontal flip) during training only.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Dataset Organization Guide
                </h2>
              </div>
              <p className="text-sm text-slate-600">
                Use the public <strong>Chest X-Ray Images (Pneumonia)</strong> dataset by Kermany et al. (available on Kaggle) and organize it under <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">backend/dataset/</code>:
              </p>
              <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
{`backend/dataset/
├── train/
│   ├── NORMAL/
│   └── PNEUMONIA/
├── val/
│   ├── NORMAL/
│   └── PNEUMONIA/
└── test/
    ├── NORMAL/
    └── PNEUMONIA/`}
              </pre>
            </div>
          </section>

          {/* Honest Evaluation Metrics Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Model Evaluation Metrics (Test Dataset)
            </h2>

            {modelInfo?.metrics ? (
              <div className="space-y-5">
                <p className="text-xs text-slate-500 font-mono">
                  Evaluated on {modelInfo.metrics.testSampleCount} unseen test images · Recorded at{' '}
                  {modelInfo.metrics.evaluatedAt}
                </p>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Test Accuracy</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {(modelInfo.metrics.accuracy * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Precision</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {(modelInfo.metrics.precision * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Recall</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {(modelInfo.metrics.recall * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">F1-Score</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {(modelInfo.metrics.f1Score * 100).toFixed(2)}%
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-2">
                <p className="text-sm font-semibold text-slate-900">
                  Evaluation Metrics Not Yet Generated
                </p>
                <p className="text-sm leading-relaxed text-slate-600">
                  To maintain academic honesty, accuracy, precision, recall, and F1-score are only displayed once calculated from actual test-set inference. Run{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs border border-slate-200">
                    python backend/train_model.py
                  </code>{' '}
                  with the Kaggle Chest X-ray dataset to generate{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs border border-slate-200">
                    backend/models/evaluation_metrics.json
                  </code>.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'backend' && (
        <div className="space-y-8">
          {/* Connect Local Flask Server */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Server className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Connect Local Python Flask CNN Backend
              </h2>
            </div>

            <p className="text-sm text-slate-600">
              After training your model locally with <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">python train_model.py</code> and starting Flask (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">python app.py</code>), enter your Flask server URL below to route live predictions through TensorFlow/Keras.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label htmlFor="flask-url-input" className="sr-only">
                Flask Backend URL
              </label>
              <input
                id="flask-url-input"
                type="url"
                value={flaskInput}
                onChange={(e) => setFlaskInput(e.target.value)}
                placeholder="http://localhost:5000"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                disabled={isTestingConnection}
                onClick={() => void handleTestAndConnect()}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Link2 className="h-4 w-4" />
                <span>{isTestingConnection ? 'Checking...' : 'Connect Flask Backend'}</span>
              </button>
              {flaskConnected && (
                <button
                  type="button"
                  onClick={() => {
                    onDisconnectFlask();
                    setConnectionStatus('Disconnected from Flask. Returned to Demonstration Preview Mode.');
                  }}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Disconnect
                </button>
              )}
            </div>

            {connectionStatus && (
              <p className="text-xs font-medium text-slate-700">{connectionStatus}</p>
            )}
          </section>

          {/* Project Folder Structure */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <FolderTree className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Complete Project Folder Structure
              </h2>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
{`ai-disease-prediction-cnn/
├── backend/
│   ├── app.py                  # Python Flask REST API (/api/health, /api/model-info, /api/predict)
│   ├── train_model.py          # TensorFlow/Keras CNN training & real test evaluation
│   ├── requirements.txt        # Python packages (Flask, TensorFlow, Pillow, NumPy, scikit-learn)
│   ├── dataset/                # Kaggle Chest X-Ray train/, val/, test/ folders
│   └── models/                 # Saved pneumonia_cnn.h5 & evaluation_metrics.json
├── src/
│   ├── components/             # React UI pages (Home, Predict, HowItWorks, About, ModelInfo)
│   ├── utils/                  # File validation, 150x150 preprocessing & unit tests
│   └── App.tsx
├── server.ts                   # Preview server for live web interface
└── README.md                   # Complete installation & viva guide`}
            </pre>
          </section>

          {/* Interactive Source Code Viewer */}
          {projectFiles.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <Code2 className="h-5 w-5 text-blue-600" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Backend & Training Source Files
                  </h2>
                </div>

                {selectedFile && (
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(selectedFile)}
                    className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedPath === selectedFile.path ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy {selectedFile.path}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {projectFiles.map((file, idx) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedFileIndex(idx)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                      idx === selectedFileIndex
                        ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {file.path}
                  </button>
                ))}
              </div>

              {selectedFile && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">{selectedFile.description}</p>
                  <pre className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                    {selectedFile.content}
                  </pre>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
