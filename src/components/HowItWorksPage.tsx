import { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  FileCheck2,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type { PageRoute } from '../types/prediction';

interface HowItWorksPageProps {
  onNavigate: (page: PageRoute) => void;
}

const PIPELINE_STEPS = [
  {
    stepNumber: '01',
    title: 'User Uploads a Chest X-Ray Image',
    shortLabel: 'Image Upload',
    icon: UploadCloud,
    tensorState: 'Raw JPG / JPEG / PNG File (Variable Resolution)',
    summary:
      'The user selects a posterior-anterior (PA) chest radiograph through the web interface.',
    details:
      'Before any computation begins, the browser and backend validate the file extension (.jpg, .jpeg, .png), MIME type, and file size (up to 10 MB) to reject invalid documents such as PDFs or text files.',
  },
  {
    stepNumber: '02',
    title: 'The Image Is Preprocessed',
    shortLabel: 'Preprocessing',
    icon: SlidersHorizontal,
    tensorState: 'Normalized Tensor: (1, 150, 150, 3) float32 in [0.0, 1.0]',
    summary:
      'Every radiograph is standardized to a fixed size and pixel range so the CNN receives uniform input.',
    details:
      'Because X-ray machines produce images of different widths and heights, the image is converted to 3-channel RGB, resized to 150 × 150 pixels, and divided by 255.0 so every pixel value falls between 0.0 and 1.0.',
  },
  {
    stepNumber: '03',
    title: 'The CNN Model Analyses the Image',
    shortLabel: 'CNN Feature Extraction',
    icon: Cpu,
    tensorState: 'Hierarchical Feature Maps: 32 → 64 → 128 Filters',
    summary:
      'Convolutional layers scan the lung fields for edges, textures, and hazy white opacity patterns.',
    details:
      'Three Conv2D + ReLU + MaxPooling blocks progressively compress spatial size while increasing pattern depth—moving from simple rib edges in Block 1 to potential fluid consolidation regions in Block 3.',
  },
  {
    stepNumber: '04',
    title: 'The Model Predicts the Class',
    shortLabel: 'Sigmoid Classification',
    icon: Sparkles,
    tensorState: 'Binary Sigmoid Output: p ∈ [0.0, 1.0] (Threshold = 0.50)',
    summary:
      'A fully connected Dense layer maps extracted visual features into a binary classification score.',
    details:
      'The final Dense(1, activation="sigmoid") neuron outputs a score between 0 and 1. Scores of 0.50 or higher map to Pneumonia Detected, while scores below 0.50 map to Normal.',
  },
  {
    stepNumber: '05',
    title: 'The Website Displays the Result',
    shortLabel: 'Result & Disclaimer',
    icon: FileCheck2,
    tensorState: 'Predicted Class + Confidence Score + Medical Disclaimer',
    summary:
      'The interface presents the uploaded image, predicted class, model score, explanation, and doctor advisory.',
    details:
      'Results clearly state whether trained CNN weights or Demonstration Preview Mode produced the output, and always include a medical disclaimer reminding users to consult a qualified physician.',
  },
];

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeStep = PIPELINE_STEPS[selectedIndex];
  const ActiveIcon = activeStep.icon;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-medium text-blue-700">
          End-to-End Image Classification Workflow
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          How the Disease Prediction System Works
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          Follow the five stages that transform an uploaded chest X-ray image into a structured educational prediction. Click any step below to inspect its tensor transformation.
        </p>
      </div>

      {/* 5-Step Horizontal Flow */}
      <section aria-label="Five-step prediction pipeline" className="grid grid-cols-1 gap-3 md:grid-cols-5">
        {PIPELINE_STEPS.map((step, index) => {
          const Icon = step.icon;
          const isSelected = index === selectedIndex;
          return (
            <button
              key={step.stepNumber}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-pressed={isSelected}
              className={`cursor-pointer rounded-xl border p-4 text-left transition-all duration-150 ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  Step {step.stepNumber}
                </span>
                <Icon
                  className={`h-4 w-4 ${
                    isSelected ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
              </div>
              <p className="mt-2.5 text-sm font-semibold text-slate-900">
                {step.shortLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {step.summary}
              </p>
            </button>
          );
        })}
      </section>

      {/* Active Step Deep Dive */}
      <section className="rounded-2xl border border-slate-200 bg-white p-7 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <ActiveIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-blue-700">
                Step {activeStep.stepNumber} of 05
              </p>
              <h2 className="text-xl font-bold text-slate-900">{activeStep.title}</h2>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-700">
            {activeStep.tensorState}
          </div>
        </div>

        <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
          {activeStep.details}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedIndex === 0}
              onClick={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
              className="cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous Step
            </button>
            <button
              type="button"
              disabled={selectedIndex === PIPELINE_STEPS.length - 1}
              onClick={() =>
                setSelectedIndex((prev) => Math.min(PIPELINE_STEPS.length - 1, prev + 1))
              }
              className="cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next Step →
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('predict')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <span>Try the Prediction Pipeline</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
