import React, { useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Modal } from '../Modal';
import { KickRecord } from '../../types';
import { formatHM, isSameDay, parseISODate, startOfDay, toISODate } from '../../utils';
import { useAppState } from '../../appState';

export function AllRecordsModal({
  records,
  onClose,
  onEdit,
  onDelete,
}: {
  records: KickRecord[];
  onClose: () => void;
  onEdit: (record: KickRecord) => void;
  onDelete: (record: KickRecord) => void;
}) {
  const { nightMode } = useAppState();
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return records;
    return records.filter((r) => {
      const hay = `${r.label} ${r.duration} ${r.notes ?? ''}`.toLowerCase();
      return hay.includes(query);
    });
  }, [q, records]);

  const groups = useMemo(() => {
    const byDay = new Map<string, KickRecord[]>();
    filtered.forEach((r) => {
      const day = toISODate(startOfDay(new Date(r.timestamp)));
      const list = byDay.get(day) ?? [];
      list.push(r);
      byDay.set(day, list);
    });
    const entries = Array.from(byDay.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
    return entries.map(([day, list]) => ({
      day,
      isToday: isSameDay(parseISODate(day), new Date()),
      list: list.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
    }));
  }, [filtered]);

  return (
    <Modal
      title="全部记录"
      onClose={onClose}
      footer={
        <div className={`text-[11px] ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>支持搜索标题/时长/备注，点击铅笔编辑，点击垃圾桶删除</div>
      }
    >
      <div className="space-y-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className={`block w-full px-4 py-3 border-none rounded-2xl leading-5 transition-all duration-300 shadow-sm focus:outline-none focus:ring-2
             ${nightMode 
                ? 'bg-stone-800 text-stone-200 placeholder-stone-600 focus:ring-rose-300/50 focus:bg-stone-800' 
                : 'bg-background-light text-text-main placeholder-text-sub/70 focus:ring-primary/50 focus:bg-white'
             }
          `}
          placeholder="搜索记录"
        />

        <div className="max-h-[420px] overflow-y-auto custom-scrollbar pr-1 space-y-4">
          {groups.length === 0 ? (
            <div className={`text-sm text-center py-12 ${nightMode ? 'text-stone-600' : 'text-text-sub'}`}>暂无记录</div>
          ) : (
            groups.map((g) => (
              <div key={g.day} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className={`text-xs font-semibold ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
                    {g.isToday ? '今天' : g.day}
                  </div>
                  <div className={`text-[10px] ${nightMode ? 'text-stone-600' : 'text-text-sub/70'}`}>{g.list.length} 条</div>
                </div>
                <div className="space-y-2">
                  {g.list.map((r) => (
                    <div key={r.id} className={`rounded-2xl p-3 flex items-center justify-between border ${nightMode ? 'bg-stone-900/50 border-stone-800' : 'bg-background-light border-secondary'}`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className={`font-semibold truncate ${nightMode ? 'text-stone-300' : 'text-text-main'}`}>{r.label}</div>
                          {r.mode === 'count_to_ten' ? (
                            <div className={`text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${nightMode ? 'bg-blue-900/30 text-blue-300' : 'bg-blue-50 text-blue-700'}`}>
                              数10次
                            </div>
                          ) : null}
                          <div
                            className={`text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${
                              r.targetMet ? (nightMode ? 'bg-green-900/30 text-green-300' : 'bg-green-50 text-green-700') : (nightMode ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-50 text-amber-700')
                            }`}
                          >
                            {r.targetMet ? '大致稳定' : '建议留意'}
                          </div>
                        </div>
                        <div className={`text-xs mt-0.5 ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>{formatHM(r.timestamp)} · {r.duration}</div>
                        {r.notes ? <div className={`text-[11px] mt-1 line-clamp-2 ${nightMode ? 'text-stone-500' : 'text-text-sub/80'}`}>{r.notes}</div> : null}
                      </div>
                      <div className="flex items-center gap-2 pl-3">
                        <button
                          onClick={() => onEdit(r)}
                          className={`w-9 h-9 rounded-xl border transition-colors flex items-center justify-center
                             ${nightMode ? 'bg-stone-800 border-stone-700 hover:bg-stone-700 text-stone-400' : 'bg-white border-secondary hover:bg-secondary/30 text-text-sub'}
                          `}
                          aria-label="编辑"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => onDelete(r)}
                          className={`w-9 h-9 rounded-xl border transition-colors flex items-center justify-center
                             ${nightMode ? 'bg-stone-800 border-stone-700 hover:bg-stone-700 text-stone-400' : 'bg-white border-secondary hover:bg-secondary/30 text-text-sub'}
                          `}
                          aria-label="删除"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
