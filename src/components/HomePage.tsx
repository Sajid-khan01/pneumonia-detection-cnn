import { useState } from 'react';
import { ArrowRight, BrainCircuit, Layers, ScanLine, ShieldAlert } from 'lucide-react';
import type { PageRoute } from '../types/prediction';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/hero_chest_radiograph_1794716551010.jpg';

const SYSTEM_SPECS = [
  { label: 'Target Focus', value: 'Pneumonia Detection', detail: 'Chest X-Ray Radiographs', mono: false },
  { label: 'Deep Learning Model', value: 'Sequential CNN', detail: '3 Conv2D + Pooling Blocks', mono: false },
  { label: 'Preprocessed Input', value: '150 × 150 × 3', detail: 'Normalized RGB Tensor', mono: true },
  { label: 'Output Classes', value: 'Normal / Pneumonia', detail: 'Binary Sigmoid Classifier', mono: false },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 space-y-14">
      {/* Hero Split */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-center space-y-6 lg:col-span-6">
          <div className="space-y-3">
            <p className="text-xs font-medium tracking-wide text-blue-700">
              MCA 3rd Semester Deep Learning Project · Chest Radiograph Screening
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              AI-Based Human Disease Prediction System
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              An educational deep learning application demonstrating how a Convolutional Neural Network (CNN)
              analyzes chest X-ray images to distinguish between healthy lungs and visual patterns associated with pneumonia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('predict')}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Start Prediction</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('how-it-works')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50"
            >
              See How It Works
            </button>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong className="font-semibold">Educational Project Disclaimer:</strong>{' '}
              This website is built for academic study and demonstration only. Predictions are not a medical diagnosis and never replace consultation with a qualified doctor.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_SRC}
                alt="Clinical radiology workstation displaying a posterior-anterior chest X-ray scan"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-100 to-blue-50 p-8 text-center">
                <ScanLine className="h-10 w-10 text-blue-600" />
                <p className="text-sm font-semibold text-slate-800">
                  Chest Radiograph Analysis Workstation
                </p>
                <p className="text-xs text-slate-500">
                  150 × 150 px Normalized CNN Input Pipeline
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column System Specification Strip */}
      <section aria-label="System architecture overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SYSTEM_SPECS.map((spec) => (
          <div
            key={spec.label}
            className="rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 hover:border-blue-200"
          >
            <p className="text-xs font-medium text-slate-500">{spec.label}</p>
            <p
              className={`mt-1.5 text-lg font-bold text-slate-900 ${
                spec.mono ? 'font-mono tabular-nums' : ''
              }`}
            >
              {spec.value}
            </p>
            <p className="mt-1 text-xs text-slate-600">{spec.detail}</p>
          </div>
        ))}
      </section>

      {/* Core Concept Overview: Basic Working & Simple CNN Explanation */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Basic Working of the System
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">
            The system follows a structured medical image classification pipeline designed so students can trace every step from raw upload to final output:
          </p>

          <ol className="space-y-2.5 text-sm text-slate-700">
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">01.</span>
              <span>Upload a chest X-ray image (JPG, JPEG, or PNG) and inspect the preview.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">02.</span>
              <span>Preprocess the image by resizing it to 150 × 150 pixels and normalizing pixel brightness values between 0.0 and 1.0.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">03.</span>
              <span>Pass the image tensor through Convolutional, ReLU, and MaxPooling layers to extract visual lung patterns.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">04.</span>
              <span>Classify the result as <strong>Normal</strong> or <strong>Pneumonia Detected</strong> alongside a model confidence score and medical disclaimer.</span>
            </li>
          </ol>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('how-it-works')}
              className="cursor-pointer text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Explore the 5-step visual pipeline →
            </button>
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              What Is a Convolutional Neural Network (CNN)?
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">
            A <strong>Convolutional Neural Network (CNN)</strong> is a specialized deep learning architecture built to understand images. Instead of checking individual pixels in isolation, a CNN slides small mathematical filters across the image to recognize spatial patterns.
          </p>

          <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
            <p>
              <strong className="text-slate-900">Early Layers:</strong> Detect simple edges, rib contours, and brightness gradients.
            </p>
            <p>
              <strong className="text-slate-900">Middle Layers:</strong> Combine edges into lung textures and air-space boundaries.
            </p>
            <p>
              <strong className="text-slate-900">Final Classifier:</strong> Weighs those visual features to separate clear healthy lungs from hazy alveolar consolidation typical of pneumonia.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="cursor-pointer text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Read full student explanation & CNN guide →
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}
