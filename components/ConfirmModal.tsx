import React from 'react';
import { Modal } from './Modal';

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
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onClose}
            className="py-3 rounded-xl border border-secondary text-text-main font-semibold hover:bg-secondary/20 transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="py-3 rounded-xl bg-primary-dark text-white font-semibold shadow-lg shadow-primary/20 active:scale-95 transition-all"
          >
            {confirmText}
          </button>
        </div>
      }
    >
      <div className="text-sm text-text-sub leading-relaxed">{message}</div>
    </Modal>
  );
}

