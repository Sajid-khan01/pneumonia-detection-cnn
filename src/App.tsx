import { useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { HowItWorksPage } from './components/HowItWorksPage';
import { ModelInfoPage } from './components/ModelInfoPage';
import { Navbar } from './components/Navbar';
import { PredictPage } from './components/PredictPage';
import type { PageRoute } from './types/prediction';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [flaskBaseUrl, setFlaskBaseUrl] = useState<string | null>(null);
  const [flaskConnected, setFlaskConnected] = useState(false);

  const handleConnectFlask = async (url: string) => {
    if (!url) {
      return { ok: false, message: 'Please enter a valid Flask server URL (e.g. http://localhost:5000).' };
    }
    try {
      const cleanUrl = url.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/health`);
      if (!res.ok) {
        return { ok: false, message: `Flask server responded with status ${res.status}.` };
      }
      const data = (await res.json()) as { modelLoaded?: boolean };
      if (!data.modelLoaded) {
        return {
          ok: false,
          message:
            'Flask server is reachable, but trained weights (models/pneumonia_cnn.h5) are not loaded yet. Run train_model.py first.',
        };
      }
      setFlaskBaseUrl(cleanUrl);
      setFlaskConnected(true);
      return {
        ok: true,
        message: `Connected to trained TensorFlow/Keras CNN model at ${cleanUrl}.`,
      };
    } catch {
      return {
        ok: false,
        message:
          'Could not reach Flask server. Make sure "python app.py" is running locally and CORS is enabled.',
      };
    }
  };

  const handleDisconnectFlask = () => {
    setFlaskBaseUrl(null);
    setFlaskConnected(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar currentPage={currentPage} onNavigate={setCurrentPage} />

      <main className="flex-1">
        {currentPage === 'home' && <HomePage onNavigate={setCurrentPage} />}
        {currentPage === 'predict' && (
          <PredictPage
            flaskBaseUrl={flaskBaseUrl}
            flaskConnected={flaskConnected}
            onNavigate={setCurrentPage}
          />
        )}
        {currentPage === 'how-it-works' && <HowItWorksPage onNavigate={setCurrentPage} />}
        {currentPage === 'about' && <AboutPage onNavigate={setCurrentPage} />}
        {currentPage === 'model-info' && (
          <ModelInfoPage
            flaskBaseUrl={flaskBaseUrl}
            flaskConnected={flaskConnected}
            onConnectFlask={handleConnectFlask}
            onDisconnectFlask={handleDisconnectFlask}
          />
        )}
      </main>

      <Footer onNavigate={setCurrentPage} />
    </div>
  );
}
