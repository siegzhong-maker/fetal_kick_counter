import React, { useState } from 'react';
import { Modal } from '../Modal';
import { clamp } from '../../utils';
import { ReminderSettings } from '../../types';
import { Save } from 'lucide-react';

export function WeekSettingsModal({
  initialWeek,
  reminders,
  onClose,
  onSave,
  onSaveReminders,
}: {
  initialWeek: number;
  reminders: ReminderSettings;
  onClose: () => void;
  onSave: (week: number) => void;
  onSaveReminders: (next: ReminderSettings) => void;
}) {
  const [week, setWeek] = useState(initialWeek);

  return (
    <Modal
        title="应用设置"
        onClose={onClose}
        footer={
          <button
            onClick={() => {
              onSave(clamp(week, 1, 42));
              // Save empty reminders to clean up state
              onSaveReminders({ enabled: false, times: [] });
              onClose();
            }}
            className="w-full py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold shadow-lg shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Save size={18} />
            保存设置
          </button>
        }
      >
        <div className="space-y-8">
          {/* 1. Week selector */}
          <div className="flex flex-col items-center gap-4">
            <div className="text-text-sub text-sm font-medium">当前孕周</div>
            <div className="flex items-center gap-6">
              <button
                onClick={() => setWeek((p) => clamp(p - 1, 1, 42))}
                className="w-12 h-12 rounded-full bg-secondary text-primary-dark hover:bg-primary hover:text-white transition-colors flex items-center justify-center text-2xl font-bold shadow-sm active:scale-95"
              >
                -
              </button>
              <div className="flex flex-col items-center w-24">
                <span className="text-5xl font-bold text-text-main font-display">{week}</span>
                <span className="text-xs text-text-sub font-medium mt-1">周</span>
              </div>
              <button
                onClick={() => setWeek((p) => clamp(p + 1, 1, 42))}
                className="w-12 h-12 rounded-full bg-secondary text-primary-dark hover:bg-primary hover:text-white transition-colors flex items-center justify-center text-2xl font-bold shadow-sm active:scale-95"
              >
                +
              </button>
            </div>
            <p className="text-[10px] text-text-sub/60">支持 1–42 周调节</p>
          </div>
        </div>
      </Modal>
  );
}

