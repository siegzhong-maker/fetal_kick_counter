import React from 'react';
import { ChevronLeft, Eye, Share2, ThumbsUp, Baby, Calendar, Stethoscope, Apple, FileText } from 'lucide-react';
import { Modal } from '../Modal';
import { Article, ArticleState } from '../../types';
import { formatCount } from '../../utils';

const PlaceholderHeader = ({ type }: { type: string }) => {
  let Icon = FileText;
  let bg = 'bg-slate-100';
  let text = 'text-slate-400';

  if (type.includes('fetus')) { Icon = Baby; bg = 'bg-pink-50'; text = 'text-pink-300'; }
  else if (type.includes('calendar')) { Icon = Calendar; bg = 'bg-blue-50'; text = 'text-blue-300'; }
  else if (type.includes('doctor') || type.includes('checkup')) { Icon = Stethoscope; bg = 'bg-green-50'; text = 'text-green-300'; }
  else if (type.includes('food')) { Icon = Apple; bg = 'bg-orange-50'; text = 'text-orange-300'; }

  return (
    <div className={`w-full h-full flex items-center justify-center ${bg} ${text}`}>
      <Icon size={64} />
    </div>
  );
};

export function ArticleDetailModal({
  article,
  state,
  onClose,
  onToggleLike,
}: {
  article: Article;
  state: ArticleState;
  onClose: () => void;
  onToggleLike: () => void;
}) {
  const lines = useMemo(() => article.content.split('\n').filter(Boolean), [article.content]);

  return (
    <Modal
      title="文章详情"
      onClose={onClose}
      footer={
        <button
          onClick={onToggleLike}
          className={`w-full py-3.5 rounded-xl font-bold shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 ${
            state.liked ? 'bg-primary-dark text-white shadow-primary/30' : 'bg-white border border-secondary text-primary-dark'
          }`}
        >
          <Heart size={18} className={state.liked ? 'fill-white' : ''} />
          {state.liked ? '已点赞' : '点赞'} · {formatCount(state.likes)}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="w-full h-40 rounded-2xl overflow-hidden bg-secondary">
          {article.imageUrl.startsWith('http') ? (
            <img alt="cover" src={article.imageUrl} className="w-full h-full object-cover opacity-90" />
          ) : (
            <PlaceholderHeader type={article.imageUrl} />
          )}
        </div>

        <div>
          <div className="text-lg font-bold text-text-main leading-snug">{article.title}</div>
          <div className="mt-2 flex items-center gap-3 text-[11px] text-text-sub">
            <span className="flex items-center gap-1">
              <Eye size={12} /> {formatCount(state.views)}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-secondary text-primary-dark font-semibold">{article.category}</span>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 leading-relaxed">
          本文内容为通用孕期科普信息，仅供你自我观察和参考，不能替代专业医疗意见。如你对胎动或身体状况有疑问，请遵循所在医院或产科医生的建议。
        </div>

        <div className="space-y-3 text-sm text-text-sub leading-relaxed">
          {lines.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {article.tags.map((t) => (
            <span key={t} className="px-3 py-1 bg-secondary/50 text-text-main rounded-xl text-xs font-medium">
              #{t}
            </span>
          ))}
        </div>
      </div>
    </Modal>
  );
}

