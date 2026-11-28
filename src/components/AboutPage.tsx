import { useState } from 'react';
import { BookOpen, BrainCircuit, Stethoscope } from 'lucide-react';
import type { PageRoute } from '../types/prediction';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const CNN_LAYERS = [
  {
    name: 'Input Layer',
    shape: '150 × 150 × 3',
    role: 'Receives the resized, normalized RGB chest X-ray tensor.',
  },
  {
    name: 'Conv2D (32) + ReLU + MaxPool',
    shape: '75 × 75 × 32',
    role: '32 small 3×3 filters scan for basic brightness edges, rib outlines, and lung boundaries.',
  },
  {
    name: 'Conv2D (64) + ReLU + MaxPool',
    shape: '37 × 37 × 64',
    role: '64 deeper filters combine edges into lung tissue textures and vascular markings.',
  },
  {
    name: 'Conv2D (128) + ReLU + MaxPool',
    shape: '18 × 18 × 128',
    role: '128 high-level filters detect larger hazy alveolar opacities or clear air spaces.',
  },
  {
    name: 'Flatten + Dropout (0.5)',
    shape: '41,472 features',
    role: 'Converts 2D feature maps into a 1D vector and randomly drops 50% neurons during training to prevent overfitting.',
  },
  {
    name: 'Dense (128, ReLU) → Dense (1, Sigmoid)',
    shape: '1 scalar [0.0, 1.0]',
    role: 'Combines extracted features into a final classification score between Normal (0) and Pneumonia (1).',
  },
];

const EDUCATIONAL_TOPICS = [
  {
    title: '01. What Is Deep Learning?',
    body: 'Deep Learning is a branch of Machine Learning that uses multi-layered artificial neural networks inspired by the human brain. Instead of a programmer writing manual "if-else" rules to recognize objects, a deep learning model learns visual patterns directly from thousands of labeled example images.',
  },
  {
    title: '02. What Is a Convolutional Neural Network (CNN)?',
    body: 'A Convolutional Neural Network (CNN) is a neural network specially designed for images. It uses sliding filters (convolutions) to detect shapes, ReLU activation to keep useful positive signals, and MaxPooling to shrink image size while keeping the strongest features.',
  },
  {
    title: '03. Why Is CNN Suitable for Medical Image Classification?',
    body: 'Medical radiographs contain subtle spatial patterns—such as bone edges, lung symmetry, and cloudy fluid patches—that shift slightly in position from patient to patient. CNNs preserve spatial relationships and recognize these patterns regardless of small shifts, scale differences, or brightness changes.',
  },
  {
    title: '04. What Is Pneumonia?',
    body: 'Pneumonia is an acute respiratory infection that inflames the tiny air sacs (alveoli) in one or both lungs. When those sacs fill with fluid or pus, X-rays pass through them differently, appearing on a chest radiograph as bright hazy white areas (consolidation) rather than clear dark air.',
  },
  {
    title: '05. How Does This System Work?',
    body: 'When a student or user uploads a chest X-ray image, the frontend validates and previews it, sends it to the backend for 150 × 150 RGB normalization, passes it through the CNN model, and displays the predicted class (Normal or Pneumonia Detected), confidence score, explanation, and a medical disclaimer.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [selectedLayer, setSelectedLayer] = useState(0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-medium text-blue-700">
          MCA 3rd Semester Academic Study Guide
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          About the Project & Deep Learning Concepts
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          Written in clear, student-friendly language so you can explain the healthcare motivation, deep learning fundamentals, and CNN architecture during project presentations.
        </p>
      </div>

      {/* 5 Core Educational Questions */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {EDUCATIONAL_TOPICS.map((topic, idx) => (
          <article
            key={topic.title}
            className={`rounded-2xl border border-slate-200 bg-white p-6 space-y-2.5 ${
              idx === EDUCATIONAL_TOPICS.length - 1 ? 'md:col-span-2' : ''
            }`}
          >
            <h2 className="text-lg font-bold text-slate-900">{topic.title}</h2>
            <p className="text-sm leading-relaxed text-slate-600">{topic.body}</p>
          </article>
        ))}
      </section>

      {/* Interactive CNN Layer Architecture Diagram */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Interactive CNN Layer Architecture
              </h2>
              <p className="text-xs text-slate-500">
                Select any layer below to inspect its output shape and classroom explanation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('model-info')}
            className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline self-start sm:self-center"
          >
            Inspect training code & dataset details →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CNN_LAYERS.map((layer, idx) => {
            const active = idx === selectedLayer;
            return (
              <button
                key={layer.name}
                type="button"
                onClick={() => setSelectedLayer(idx)}
                className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-200 bg-slate-50/50 hover:border-blue-300'
                }`}
              >
                <p className="font-mono text-[11px] font-semibold text-blue-700 tabular-nums">
                  Layer {idx + 1} · {layer.shape}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {layer.name}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <p className="font-mono text-xs font-semibold text-blue-700">
            Selected Layer Output Shape: {CNN_LAYERS[selectedLayer].shape}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
            {CNN_LAYERS[selectedLayer].role}
          </p>
        </div>
      </section>

      {/* Clinical Responsibility Reminder */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              Academic & Ethical Responsibility
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 max-w-2xl">
              AI screening models assist researchers and students in understanding medical pattern recognition, but real clinical diagnosis requires a licensed physician examining patient history, symptoms, and lab tests.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('predict')}
          className="inline-flex cursor-pointer shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <BookOpen className="h-4 w-4" />
          <span>Go to Prediction</span>
        </button>
      </section>
    </div>
  );
}
