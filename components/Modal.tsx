import React, { useEffect } from 'react';
import { X } from 'lucide-react';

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
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6">
      <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-grow border border-secondary">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-text-main">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-secondary text-text-sub">
            <X size={24} />
          </button>
        </div>
        <div>{children}</div>
        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
    </div>
  );
}

