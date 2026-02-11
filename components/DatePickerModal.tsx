import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { addDays, startOfDay, toISODate } from '../utils';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

type DayCell = { date: Date; iso: string; isCurrentMonth: boolean; isToday: boolean };

function buildCalendarGrid(viewYear: number, viewMonth: number): DayCell[] {
  const first = new Date(viewYear, viewMonth, 1);
  const last = new Date(viewYear, viewMonth + 1, 0);
  const firstDow = first.getDay();
  const lastDate = last.getDate();
  const today = startOfDay(new Date());
  const todayISO = toISODate(today);

  const cells: DayCell[] = [];
  const startOffset = firstDow;
  const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
  const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
  const prevLast = new Date(prevYear, prevMonth + 1, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    const d = prevLast - startOffset + 1 + i;
    const date = new Date(prevYear, prevMonth, d);
    cells.push({
      date,
      iso: toISODate(date),
      isCurrentMonth: false,
      isToday: toISODate(date) === todayISO,
    });
  }
  for (let d = 1; d <= lastDate; d++) {
    const date = new Date(viewYear, viewMonth, d);
    cells.push({
      date,
      iso: toISODate(date),
      isCurrentMonth: true,
      isToday: toISODate(date) === todayISO,
    });
  }
  const remaining = 42 - cells.length;
  for (let i = 0; i < remaining; i++) {
    const date = addDays(new Date(viewYear, viewMonth + 1, 1), i);
    cells.push({
      date,
      iso: toISODate(date),
      isCurrentMonth: false,
      isToday: toISODate(date) === todayISO,
    });
  }
  return cells;
}

export function DatePickerModal({
  value,
  onSelect,
  onClose,
}: {
  value: string;
  onSelect: (iso: string) => void;
  onClose: () => void;
}) {
  const initial = useMemo(() => {
    const [y, m] = value.split('-').map(Number);
    return { year: y ?? new Date().getFullYear(), month: (m ?? new Date().getMonth() + 1) - 1 };
  }, [value]);

  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const grid = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };
  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    onSelect(toISODate(new Date()));
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6">
      <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-secondary">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-text-main">选择日期</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-secondary text-text-sub">
            <X size={22} />
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2 rounded-full hover:bg-secondary text-text-sub transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-base font-semibold text-text-main">
            {viewYear}年{String(viewMonth + 1).padStart(2, '0')}月
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            className="p-2 rounded-full hover:bg-secondary text-text-sub transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-0.5 mb-4">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-medium text-text-sub py-1"
            >
              {day}
            </div>
          ))}
          {grid.map((cell) => (
            <button
              key={cell.iso}
              type="button"
              onClick={() => {
                onSelect(cell.iso);
                onClose();
              }}
              className={`
                aspect-square flex items-center justify-center text-sm rounded-lg transition-colors
                ${!cell.isCurrentMonth ? 'text-text-sub/50' : 'text-text-main'}
                ${cell.isToday ? 'bg-primary text-white font-bold' : ''}
                ${value === cell.iso && !cell.isToday ? 'bg-secondary text-primary-dark font-semibold' : ''}
                ${cell.isCurrentMonth && !cell.isToday && value !== cell.iso ? 'hover:bg-secondary/50' : ''}
              `}
            >
              {cell.date.getDate()}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-secondary text-text-main text-sm font-medium hover:bg-secondary/30 transition-colors"
          >
            清除
          </button>
          <button
            type="button"
            onClick={handleToday}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold shadow-md active:scale-95 transition-all"
          >
            今天
          </button>
        </div>
      </div>
    </div>
  );
}
