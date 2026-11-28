import type { PageRoute } from '../types/prediction';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">
            AI-Based Human Disease Prediction System Using Deep Learning
          </p>
          <p className="text-xs text-slate-500">
            MCA 3rd Semester Academic Project ·By Sajid Khan· Educational Demonstration Only · Not a Replacement for Medical Diagnosis
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('predict')}
            className="cursor-pointer hover:text-blue-700 transition-colors"
          >
            Predict
          </button>
          <button
            type="button"
            onClick={() => onNavigate('how-it-works')}
            className="cursor-pointer hover:text-blue-700 transition-colors"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="cursor-pointer hover:text-blue-700 transition-colors"
          >
            About CNN
          </button>
          <button
            type="button"
            onClick={() => onNavigate('model-info')}
            className="cursor-pointer hover:text-blue-700 transition-colors"
          >
            Model & Code
          </button>
        </div>
      </div>
    </footer>
  );
}
