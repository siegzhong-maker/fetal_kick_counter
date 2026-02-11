import React, { useMemo, useState } from 'react';
import { Modal } from '../Modal';
import { KickRecord } from '../../types';
import { clamp, formatDurationSeconds } from '../../utils';

function toDatetimeLocalValue(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

function parseDatetimeLocalValue(v: string): Date {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return new Date();
  return d;
}

export function RecordEditorModal({
  title,
  initial,
  onClose,
  onSave,
}: {
  title: string;
  initial?: KickRecord;
  onClose: () => void;
  onSave: (record: KickRecord) => void;
}) {
  const initDate = useMemo(() => (initial ? new Date(initial.timestamp) : new Date()), [initial]);
  const [label, setLabel] = useState(initial?.label ?? '手动记录');
  const [dt, setDt] = useState(toDatetimeLocalValue(initDate));
  const [count, setCount] = useState(String(initial?.count ?? 1));
  const [minutes, setMinutes] = useState(String(Math.max(1, Math.round((initial?.elapsedSeconds ?? 3600) / 60))));
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const elapsedSeconds = clamp(Math.round(Number(minutes) * 60), 60, 6 * 3600);
  const countNum = clamp(Math.round(Number(count)), 0, 999);
  const rate = countNum / (elapsedSeconds / 3600);
  
  // Determine targetMet logic based on mode
  const mode = initial?.mode ?? 'timer';
  const targetMet = mode === 'count_to_ten' 
      ? (elapsedSeconds <= 7200 && countNum >= 10) // < 2 hours for 10 kicks
      : (rate >= 3); // > 3 kicks per hour

  const durationText = mode === 'count_to_ten' 
      ? `数${countNum}次耗时${formatDurationSeconds(elapsedSeconds)}`
      : `${formatDurationSeconds(elapsedSeconds)}${countNum}次`;

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <button
          onClick={() => {
            const ts = parseDatetimeLocalValue(dt).toISOString();
            const id = initial?.id ?? `${Date.now()}`;
            onSave({
              id,
              timestamp: ts,
              elapsedSeconds,
              duration: durationText,
              count: countNum,
              status: 'completed',
              label: label.trim() ? label.trim() : '记录',
              targetMet,
              notes: notes.trim() ? notes.trim() : undefined,
              mode,
            });
          }}
          className="w-full py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold shadow-lg shadow-primary/30 active:scale-95 transition-all"
        >
          保存
        </button>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <div className="text-xs font-semibold text-text-sub mb-1">标题</div>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-background-light border border-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="例如：午间记录"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <div className="text-xs font-semibold text-text-sub mb-1">时间</div>
            <input
              value={dt}
              onChange={(e) => setDt(e.target.value)}
              type="datetime-local"
              className="w-full px-3 py-3 rounded-2xl bg-background-light border border-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </label>
          <label className="block">
            <div className="text-xs font-semibold text-text-sub mb-1">次数</div>
            <input
              value={count}
              onChange={(e) => setCount(e.target.value)}
              type="number"
              min={0}
              max={999}
              className="w-full px-3 py-3 rounded-2xl bg-background-light border border-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </label>
        </div>

        <label className="block">
          <div className="text-xs font-semibold text-text-sub mb-1">监测时长（分钟）</div>
          <input
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            type="number"
            min={1}
            max={360}
            className="w-full px-4 py-3 rounded-2xl bg-background-light border border-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <div className="mt-2 text-[11px] text-text-sub">
            当前：{durationText}，平均 {rate.toFixed(1)} 次/小时，{targetMet ? '大致稳定' : '建议留意'}（仅供你自己参考，如有不适请及时就医）
          </div>
        </label>

        <label className="block">
          <div className="text-xs font-semibold text-text-sub mb-1">备注（可选）</div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-4 py-3 rounded-2xl bg-background-light border border-secondary focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            placeholder="例如：饭后宝宝更活跃"
          />
        </label>
      </div>
    </Modal>
  );
}

