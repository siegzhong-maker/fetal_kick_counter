import React, { useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Modal } from '../Modal';
import { KickRecord } from '../../types';
import { formatHM, isSameDay, parseISODate, startOfDay, toISODate } from '../../utils';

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
        <div className="text-[11px] text-text-sub">支持搜索标题/时长/备注，点击铅笔编辑，点击垃圾桶删除</div>
      }
    >
      <div className="space-y-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="block w-full px-4 py-3 border-none rounded-2xl leading-5 bg-background-light text-text-main placeholder-text-sub/70 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-white transition-all duration-300 shadow-sm"
          placeholder="搜索记录"
        />

        <div className="max-h-[420px] overflow-y-auto custom-scrollbar pr-1 space-y-4">
          {groups.length === 0 ? (
            <div className="text-sm text-text-sub text-center py-12">暂无记录</div>
          ) : (
            groups.map((g) => (
              <div key={g.day} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-text-sub">
                    {g.isToday ? '今天' : g.day}
                  </div>
                  <div className="text-[10px] text-text-sub/70">{g.list.length} 条</div>
                </div>
                <div className="space-y-2">
                  {g.list.map((r) => (
                    <div key={r.id} className="bg-background-light border border-secondary rounded-2xl p-3 flex items-center justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="font-semibold text-text-main truncate">{r.label}</div>
                          {r.mode === 'count_to_ten' ? (
                            <div className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 whitespace-nowrap">
                              数10次
                            </div>
                          ) : null}
                          <div
                            className={`text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${
                              r.targetMet ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {r.targetMet ? '大致稳定' : '建议留意'}
                          </div>
                        </div>
                        <div className="text-xs text-text-sub mt-0.5">{formatHM(r.timestamp)} · {r.duration}</div>
                        {r.notes ? <div className="text-[11px] text-text-sub/80 mt-1 line-clamp-2">{r.notes}</div> : null}
                      </div>
                      <div className="flex items-center gap-2 pl-3">
                        <button
                          onClick={() => onEdit(r)}
                          className="w-9 h-9 rounded-xl bg-white border border-secondary hover:bg-secondary/30 transition-colors flex items-center justify-center text-text-sub"
                          aria-label="编辑"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => onDelete(r)}
                          className="w-9 h-9 rounded-xl bg-white border border-secondary hover:bg-secondary/30 transition-colors flex items-center justify-center text-text-sub"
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
