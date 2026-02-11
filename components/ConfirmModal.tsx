import React from 'react';
import { Modal } from './Modal';
import { useAppState } from '../appState';

export function ConfirmModal({
  title,
  message,
  confirmText,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmText: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { nightMode } = useAppState();

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onClose}
            className={`py-3 rounded-xl border font-semibold transition-colors
                ${nightMode ? 'border-stone-700 text-stone-400 hover:bg-stone-800' : 'border-secondary text-text-main hover:bg-secondary/20'}
            `}
          >
            取消
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`py-3 rounded-xl font-semibold shadow-lg active:scale-95 transition-all
                ${nightMode ? 'bg-rose-900/50 text-rose-200 shadow-none border border-rose-900' : 'bg-primary-dark text-white shadow-primary/20'}
            `}
          >
            {confirmText}
          </button>
        </div>
      }
    >
      <div className={`text-sm leading-relaxed ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>{message}</div>
    </Modal>
  );
}

