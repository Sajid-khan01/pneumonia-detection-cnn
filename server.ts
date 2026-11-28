import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  classifyXrayMetrics,
  parseEvaluationMetrics,
  validateImageFile,
} from './src/utils/predictionLogic';
import type { LungZoneFeatures, ProjectFileEntry } from './src/types/prediction';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const MODEL_WEIGHTS_PATH = path.join(BACKEND_DIR, 'models', 'pneumonia_cnn.h5');
const METRICS_JSON_PATH = path.join(BACKEND_DIR, 'models', 'evaluation_metrics.json');

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readRealMetrics() {
  try {
    const raw = await fs.readFile(METRICS_JSON_PATH, 'utf-8');
    return parseEvaluationMetrics(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', async (_req, res) => {
    const hasTrainedWeights = await fileExists(MODEL_WEIGHTS_PATH);
    res.json({
      status: 'ok',
      runtime: 'express-preview',
      modelLoaded: hasTrainedWeights,
      mode: hasTrainedWeights ? 'trained_cnn_available' : 'demonstration_preview',
    });
  });

  app.get('/api/model-info', async (_req, res) => {
    const hasTrainedWeights = await fileExists(MODEL_WEIGHTS_PATH);
    const metrics = await readRealMetrics();

    res.json({
      modelName: 'Convolutional Neural Network (CNN)',
      architecture:
        '3x (Conv2D + ReLU + MaxPooling2D) -> Flatten -> Dropout(0.5) -> Dense(128, ReLU) -> Dense(1, Sigmoid)',
      inputShape: '150 x 150 x 3 (RGB Normalized [0, 1])',
      outputClasses: ['Normal', 'Pneumonia'],
      preprocessing: [
        'Convert uploaded image to 3-channel RGB format',
        'Resize image to 150 x 150 pixels',
        'Normalize pixel intensities by dividing by 255.0',
      ],
      hasTrainedWeights,
      weightsPath: 'backend/models/pneumonia_cnn.h5',
      metrics,
    });
  });

  app.post('/api/predict', async (req, res) => {
    const { fileName, mimeType, fileSizeBytes, features } = req.body as {
      fileName?: string;
      mimeType?: string;
      fileSizeBytes?: number;
      features?: LungZoneFeatures;
    };

    const validation = validateImageFile({
      name: fileName ?? '',
      type: mimeType ?? '',
      size: typeof fileSizeBytes === 'number' ? fileSizeBytes : 0,
    });

    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    if (
      !features ||
      typeof features.meanLungLuminance !== 'number' ||
      typeof features.bilateralAsymmetry !== 'number' ||
      typeof features.opacityRatio !== 'number'
    ) {
      res.status(400).json({
        error: 'Missing preprocessed 150x150 pixel tensor features for radiograph analysis.',
      });
      return;
    }

    const result = classifyXrayMetrics(features);
    res.json(result);
  });

  app.get('/api/project-files', async (_req, res) => {
    const specs: Array<{
      relPath: string;
      title: string;
      language: string;
      description: string;
    }> = [
      {
        relPath: 'backend/app.py',
        title: 'Flask Backend API',
        language: 'python',
        description: 'REST API loading the trained Keras CNN model and serving /api/predict.',
      },
      {
        relPath: 'backend/train_model.py',
        title: 'CNN Training & Evaluation Script',
        language: 'python',
        description: 'TensorFlow/Keras training pipeline with ImageDataGenerator and test metrics.',
      },
      {
        relPath: 'backend/requirements.txt',
        title: 'Python Dependencies',
        language: 'text',
        description: 'Required Python packages for running Flask and TensorFlow locally.',
      },
      {
        relPath: 'README.md',
        title: 'Project Setup & Viva Guide',
        language: 'markdown',
        description: 'Dataset folder structure, training steps, and local execution commands.',
      },
    ];

    const files: ProjectFileEntry[] = await Promise.all(
      specs.map(async (spec) => {
        try {
          const content = await fs.readFile(path.join(ROOT_DIR, spec.relPath), 'utf-8');
          return {
            path: spec.relPath,
            title: spec.title,
            language: spec.language,
            description: spec.description,
            content,
          };
        } catch {
          return {
            path: spec.relPath,
            title: spec.title,
            language: spec.language,
            description: spec.description,
            content: `# File ${spec.relPath} not found`,
          };
        }
      })
    );

    res.json({ files });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    app.use(express.static(path.join(ROOT_DIR, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(ROOT_DIR, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PneumoVision server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
