import React, { useState, useEffect } from 'react';
import { useAppDialog } from './AppDialog';
import { Smartphone, Download, X, Share, PlusSquare, Check } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const InstallPwaModal: React.FC = () => {
  const { showAlert } = useAppDialog();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Check if already running in standalone PWA mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) {
      setInstalled(true);
      return;
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    // Capture standard PWA install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Show popup after a short friendly delay (800ms) unless dismissed in this session
    const hasDismissed = sessionStorage.getItem('pwa_prompt_dismissed');
    if (!hasDismissed) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
        setIsOpen(false);
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      // Keep open so user can read iOS instructions
    } else {
      setIsOpen(false);
      await showAlert({
        title: 'Install PG Mate',
        message: 'Open your browser menu (⋮) and tap "Add to Home screen" or "Install App".',
        okText: 'Got it',
        variant: 'info',
      });
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem('pwa_prompt_dismissed', 'true');
    setIsOpen(false);
  };

  if (!isOpen || installed) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm transition-all animate-in fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 transform transition-all animate-in slide-in-from-bottom-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base leading-tight">
                Install PG Manager App
              </h3>
              <p className="text-xs text-slate-500">Fast, instant mobile & web app</p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="bg-slate-50 rounded-2xl p-4 mb-5 border border-slate-100 text-xs text-slate-600 space-y-2">
          <div className="flex items-center gap-2 font-medium text-slate-800">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">✓</span>
            <span>No App Store download required</span>
          </div>
          <div className="flex items-center gap-2 font-medium text-slate-800">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">✓</span>
            <span>Works smoothly offline & on 4G/5G mobile</span>
          </div>
          <div className="flex items-center gap-2 font-medium text-slate-800">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">✓</span>
            <span>Instant 1-tap launch from your phone home screen</span>
          </div>
        </div>

        {/* iOS specific guidance */}
        {isIOS && (
          <div className="mb-5 p-3.5 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-900 space-y-1.5">
            <p className="font-semibold flex items-center gap-1.5">
              <Share className="w-4 h-4 text-blue-600" /> On iPhone / Safari:
            </p>
            <p className="text-slate-600 pl-5">
              1. Tap the <span className="font-bold text-slate-800">Share button</span> at the bottom of the screen.
            </p>
            <p className="text-slate-600 pl-5 flex items-center gap-1">
              2. Scroll down and tap <span className="font-bold text-slate-800">Add to Home Screen</span> <PlusSquare className="w-3.5 h-3.5 text-slate-800 inline" />.
            </p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleDismiss}
            className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition"
          >
            Maybe Later
          </button>
          <button
            onClick={handleInstallClick}
            className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            <span>Install Now</span>
          </button>
        </div>
      </div>
    </div>
  );
};
