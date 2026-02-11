import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useAppState } from '../appState';

export function Modal({
  title,
  children,
  onClose,
  footer,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const { nightMode } = useAppState();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6">
      <div className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-grow border transition-colors duration-300
        ${nightMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-secondary'}
      `}>
        <div className="flex justify-between items-center mb-6">
          <h3 className={`text-xl font-bold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>{title}</h3>
          <button onClick={onClose} className={`p-1 rounded-full transition-colors ${nightMode ? 'hover:bg-stone-800 text-stone-500' : 'hover:bg-secondary text-text-sub'}`}>
            <X size={24} />
          </button>
        </div>
        <div>{children}</div>
        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
    </div>
  );
}

