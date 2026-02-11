import React, { useMemo } from 'react';
import { ChevronLeft, Eye, Baby, Calendar, Stethoscope, Apple, FileText } from 'lucide-react';
import { useAppState } from '../../appState';
import { Article } from '../../types';
import { formatCount } from '../../utils';

const PlaceholderThumb = ({ type }: { type: string }) => {
  let Icon = FileText;
  let bg = 'bg-slate-100';
  let text = 'text-slate-400';

  if (type.includes('fetus')) { Icon = Baby; bg = 'bg-pink-50'; text = 'text-pink-300'; }
  else if (type.includes('calendar')) { Icon = Calendar; bg = 'bg-blue-50'; text = 'text-blue-300'; }
  else if (type.includes('doctor') || type.includes('checkup')) { Icon = Stethoscope; bg = 'bg-green-50'; text = 'text-green-300'; }
  else if (type.includes('food')) { Icon = Apple; bg = 'bg-orange-50'; text = 'text-orange-300'; }

  return (
    <div className={`w-full h-full flex items-center justify-center ${bg} ${text}`}>
      <Icon size={48} />
    </div>
  );
};

export function ArticleDetailPage({
  article,
  viewCount,
  onBack,
}: {
  article: Article;
  viewCount: number;
  onBack: () => void;
}) {
  const { nightMode } = useAppState();
  const lines = useMemo(() => article.content.split('\n').filter(Boolean), [article.content]);

  return (
    <div className={`flex flex-col h-full ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
      {/* 二级页头部：返回 + 文章标题 */}
      <header className={`shrink-0 flex items-center gap-3 px-4 py-3 border-b ${nightMode ? 'border-stone-800 bg-stone-950' : 'border-secondary bg-white'}`}>
        <button
          type="button"
          onClick={onBack}
          className={`p-2 -ml-1 rounded-full transition-colors ${nightMode ? 'hover:bg-stone-800 text-stone-300' : 'hover:bg-secondary text-text-sub'}`}
          aria-label="返回"
        >
          <ChevronLeft size={24} />
        </button>
        <h2 className={`flex-1 text-lg font-bold truncate ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
          {article.title}
        </h2>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-6 py-4">
        <div className="min-h-[50vh] space-y-4">
        {/* 封面区：缩小高度 */}
        <div className={`w-full h-28 rounded-xl overflow-hidden ${nightMode ? 'bg-stone-900' : 'bg-secondary'}`}>
          {article.imageUrl.startsWith('http') ? (
            <img alt="" src={article.imageUrl} className="w-full h-full object-cover opacity-90" />
          ) : (
            <PlaceholderThumb type={article.imageUrl} />
          )}
        </div>

        <div className={`flex items-center gap-3 text-[11px] ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
          <span className="flex items-center gap-1">
            <Eye size={12} /> {formatCount(viewCount)}
          </span>
          <span className={`px-2 py-0.5 rounded-full font-medium ${nightMode ? 'bg-stone-800 text-rose-300' : 'bg-secondary text-primary-dark'}`}>
            {article.category}
          </span>
        </div>

        <div className={`space-y-3 text-sm leading-relaxed ${nightMode ? 'text-stone-400' : 'text-text-sub'}`}>
          {lines.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {article.tags.map((t) => (
            <span
              key={t}
              className={`px-3 py-1 rounded-xl text-xs font-medium ${nightMode ? 'bg-stone-800 text-stone-300' : 'bg-secondary/50 text-text-main'}`}
            >
              #{t}
            </span>
          ))}
        </div>

        <p className={`text-[11px] leading-relaxed ${nightMode ? 'text-stone-500' : 'text-amber-800'}`}>
          本文内容为通用孕期科普信息，仅供你自我观察和参考，不能替代专业医疗意见。如对胎动或身体状况有疑问，请遵循所在医院或产科医生的建议。
        </p>

        {article.sourceName ? (
          <div className={`pt-3 border-t text-[11px] ${nightMode ? 'border-stone-800 text-stone-500' : 'border-secondary/50 text-text-sub'}`}>
            参考来源：<span className="font-medium">{article.sourceName}</span>
          </div>
        ) : null}
        </div>
      </div>
    </div>
  );
}
