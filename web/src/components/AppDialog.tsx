import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Trash2, Info, CheckCircle2, X } from 'lucide-react';

export type DialogVariant = 'danger' | 'warning' | 'info' | 'success';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: DialogVariant;
}

export interface AlertOptions {
  title: string;
  message: string;
  okText?: string;
  variant?: DialogVariant;
}

interface DialogContextValue {
  showConfirm: (options: ConfirmOptions) => Promise<boolean>;
  showAlert: (options: AlertOptions) => Promise<void>;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export const useAppDialog = (): DialogContextValue => {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useAppDialog must be used inside DialogProvider');
  }
  return ctx;
};

interface ActiveDialogState {
  mode: 'confirm' | 'alert';
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  variant: DialogVariant;
}

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<ActiveDialogState | null>(null);
  const resolverRef = useRef<((value: any) => void) | null>(null);

  const showConfirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'confirm',
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        variant: options.variant || 'danger',
      });
    });
  }, []);

  const showAlert = useCallback((options: AlertOptions): Promise<void> => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'alert',
        title: options.title,
        message: options.message,
        confirmText: options.okText || 'OK',
        cancelText: '',
        variant: options.variant || 'info',
      });
    });
  }, []);

  const handleClose = (result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) {
      resolve(dialog?.mode === 'confirm' ? result : undefined);
    }
  };

  const getIconConfig = (variant: DialogVariant) => {
    switch (variant) {
      case 'danger':
        return {
          icon: Trash2,
          badge: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
          btn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          badge: 'bg-amber-400/20 text-amber-300 border-amber-400/30',
          btn: 'bg-amber-400 hover:bg-amber-300 text-[#09215E] shadow-amber-400/25',
        };
      case 'success':
        return {
          icon: CheckCircle2,
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
          btn: 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/25',
        };
      default:
        return {
          icon: Info,
          badge: 'bg-blue-400/20 text-blue-200 border-blue-400/30',
          btn: 'bg-amber-400 hover:bg-amber-300 text-[#09215E] shadow-amber-400/25',
        };
    }
  };

  return (
    <DialogContext.Provider value={{ showConfirm, showAlert }}>
      {children}

      {dialog &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#051030]/75 backdrop-blur-sm animate-fade-up"
            onClick={() => handleClose(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/45 shadow-2xl shadow-black/70 p-6 text-[#FFF5E1] space-y-5 animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {(() => {
                    const cfg = getIconConfig(dialog.variant);
                    const Icon = cfg.icon;
                    return (
                      <div
                        className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${cfg.badge}`}
                      >
                        <Icon size={20} />
                      </div>
                    );
                  })()}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      PG Mate
                    </p>
                    <h3 className="text-base font-black text-white leading-snug">
                      {dialog.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleClose(false)}
                  className="p-1.5 rounded-xl text-blue-200/70 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Message */}
              <p className="text-xs text-blue-100/90 leading-relaxed whitespace-pre-line">
                {dialog.message}
              </p>

              {/* Actions */}
              <div className="flex items-center gap-2.5 pt-1">
                {dialog.mode === 'confirm' && (
                  <button
                    type="button"
                    onClick={() => handleClose(false)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-blue-100 font-bold text-xs transition"
                  >
                    {dialog.cancelText}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleClose(true)}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-extrabold text-xs shadow-lg transition ${
                    getIconConfig(dialog.variant).btn
                  }`}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </DialogContext.Provider>
  );
};
