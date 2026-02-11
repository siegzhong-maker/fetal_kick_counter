import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CalendarCheck,
  ChevronRight,
  Eye,
  Hand,
  Lightbulb,
  Search,
  ThumbsUp,
  TriangleAlert,
  Utensils,
  Baby,
  Calendar,
  Stethoscope,
  Apple,
  FileText
} from 'lucide-react';
import { useAppState } from '../appState';
import { ConfirmModal } from './ConfirmModal';
import { ArticleDetailModal } from './wiki/ArticleDetailModal';
import { formatCount } from '../utils';

const CATEGORIES = [
  { Icon: Hand, label: '数胎动方法' as const, color: 'text-primary' },
  { Icon: Utensils, label: '孕期饮食' as const, color: 'text-primary' },
  { Icon: CalendarCheck, label: '产检助手' as const, color: 'text-primary' },
  { Icon: TriangleAlert, label: '异常预警' as const, color: 'text-[#FF758F]' },
];

const PlaceholderImage = ({ type }: { type: string }) => {
  let Icon = FileText;
  let bg = 'bg-slate-100';
  let text = 'text-slate-400';

  if (type.includes('fetus')) { Icon = Baby; bg = 'bg-pink-100'; text = 'text-pink-400'; }
  else if (type.includes('calendar')) { Icon = Calendar; bg = 'bg-blue-100'; text = 'text-blue-400'; }
  else if (type.includes('doctor') || type.includes('checkup')) { Icon = Stethoscope; bg = 'bg-green-100'; text = 'text-green-400'; }
  else if (type.includes('food')) { Icon = Apple; bg = 'bg-orange-100'; text = 'text-orange-400'; }

  return (
    <div className={`w-full h-full flex items-center justify-center ${bg} ${text}`}>
      <Icon size={32} />
    </div>
  );
};

export const WikiView: React.FC = () => {
  const { articles, articleStateById, viewArticle, toggleLikeArticle } = useAppState();
  const [q, setQ] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNotice, setShowNotice] = useState(false);

  const hashtags = useMemo(() => {
    const tags = new Set<string>();
    articles.forEach((a) => a.tags.forEach((t) => tags.add(t)));
    return Array.from(tags).slice(0, 10);
  }, [articles]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return articles
      .filter((a) => (activeCategory ? a.category === activeCategory : true))
      .filter((a) => (activeTag ? a.tags.includes(activeTag) : true))
      .filter((a) => {
        if (!query) return true;
        const hay = `${a.title} ${a.excerpt} ${a.content} ${a.tags.join(' ')}`.toLowerCase();
        return hay.includes(query);
      })
      .sort((a, b) => (articleStateById[b.id]?.views ?? b.views) - (articleStateById[a.id]?.views ?? a.views));
  }, [activeCategory, activeTag, articleStateById, articles, q]);

  const selectedArticle = selectedId ? articles.find((a) => a.id === selectedId) ?? null : null;

  return (
    <div className="flex flex-col h-full">
      <header className="px-6 pt-6 pb-2">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-bold text-text-main">孕期百科</h1>
          <button onClick={() => setShowNotice(true)} className="p-2 rounded-full hover:bg-secondary text-text-sub transition-colors">
            <Bell size={24} />
          </button>
        </div>
        <p className="mt-1 text-xs text-text-sub/80 leading-relaxed">
          内容为通用孕期科普信息，主要围绕「数胎动」相关主题整理，仅供你自我观察与了解，不作为诊断或治疗依据。
          如有不适或对胎动情况有疑问，请优先咨询专业医生。
        </p>

        <div className="relative group mt-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="text-primary text-xl group-focus-within:text-primary-dark transition-colors" size={20} />
          </div>
          <input
            className="block w-full pl-10 pr-3 py-3 border-none rounded-2xl leading-5 bg-background-light text-text-main placeholder-text-sub/70 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-white transition-all duration-300 shadow-sm"
            placeholder="搜索孕期知识"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6 space-y-6">
        {/* Categories Grid */}
        <div className="grid grid-cols-4 gap-4 pt-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              onClick={() => setActiveCategory((c) => (c === cat.label ? null : cat.label))}
              className="flex flex-col items-center gap-2 group"
            >
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center shadow-sm group-hover:shadow-md group-hover:scale-105 transition-all duration-300 ${
                  activeCategory === cat.label ? 'bg-primary/10 border-primary/30' : 'bg-[#FFF5F7] border-secondary'
                }`}
              >
                <cat.Icon size={22} className={cat.color} />
              </div>
              <span className={`text-xs font-medium ${activeCategory === cat.label ? 'text-primary-dark' : 'text-text-main'}`}>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Daily Tip Card */}
        <div className="w-full bg-gradient-to-r from-primary to-primary-dark rounded-2xl p-4 text-white relative overflow-hidden shadow-lg shadow-primary/30">
          <div className="absolute right-0 top-0 opacity-10 transform translate-x-4 -translate-y-4">
             <Lightbulb size={120} />
          </div>
          <div className="relative z-10">
            <span className="inline-block px-2 py-0.5 bg-white/20 rounded-md text-[10px] font-bold mb-2 backdrop-blur-sm">
              每日小贴士
            </span>
            <h3 className="font-bold text-lg mb-1">左侧卧位对宝宝更好</h3>
            <p className="text-xs text-white/90 leading-relaxed max-w-[85%]">
              孕晚期建议采取左侧卧位，可以减轻子宫对下腔静脉的压迫，增加胎盘血供。
            </p>
          </div>
        </div>

        {/* Article List */}
        <div>
          <div className="flex justify-between items-end mb-3">
            <h3 className="font-bold text-lg text-text-main">精选文章</h3>
            <button
              onClick={() => setShowAll((v) => !v)}
              className="text-xs text-primary-dark font-medium hover:underline flex items-center"
            >
              {showAll ? '收起' : '更多'}
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {(showAll ? filtered : filtered.slice(0, 3)).map((article) => (
              <div
                key={article.id}
                className="bg-background-light border border-secondary rounded-2xl p-4 flex gap-4 hover:border-primary/30 transition-colors group cursor-pointer"
                onClick={() => {
                  viewArticle(article.id);
                  setSelectedId(article.id);
                }}
              >
                <div className="flex-1">
                  <h4 className="font-bold text-text-main mb-2 leading-tight group-hover:text-primary-dark transition-colors">
                    {article.title}
                  </h4>
                  <p className="text-xs text-text-sub line-clamp-2 leading-relaxed">
                    {article.excerpt}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-[10px] text-text-sub/70">
                    <span className="flex items-center gap-1">
                      <Eye size={12} /> {formatCount(articleStateById[article.id]?.views ?? article.views)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikeArticle(article.id);
                      }}
                      className="flex items-center gap-1 hover:text-primary-dark transition-colors"
                    >
                      <ThumbsUp size={12} /> {formatCount(articleStateById[article.id]?.likes ?? article.likes)}
                    </button>
                  </div>
                </div>
                <div className="w-20 h-20 rounded-xl bg-secondary flex-shrink-0 overflow-hidden relative">
                  {article.imageUrl.startsWith('http') ? (
                    <img
                        alt="Article thumbnail"
                        className="w-full h-full object-cover opacity-80"
                        src={article.imageUrl}
                    />
                  ) : (
                    <PlaceholderImage type={article.imageUrl} />
                  )}
                </div>
              </div>
            ))}
            {filtered.length === 0 ? <div className="text-sm text-text-sub text-center py-10">没有匹配的文章</div> : null}
          </div>
        </div>

        {/* Disclaimer Card */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <div className="mt-0.5">
            <AlertCircle size={16} />
          </div>
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold">重要提示</p>
            <p>
              本应用提供的任何内容与统计结果，均不能替代专业产科医生的面诊判断。如你感到胎动明显异常、持续不适或出现其他紧急症状，请尽快就医。
            </p>
          </div>
        </div>

        {/* Hot Topics */}
        <div className="pb-4">
          <h3 className="font-bold text-lg text-text-main mb-3">热门话题</h3>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {hashtags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag((t) => (t === tag ? null : tag))}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                  activeTag === tag ? 'bg-primary/20 text-primary-dark' : 'bg-secondary/50 text-text-main'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {selectedArticle ? (
        <ArticleDetailModal
          article={selectedArticle}
          state={articleStateById[selectedArticle.id] ?? { liked: false, likes: selectedArticle.likes, views: selectedArticle.views }}
          onClose={() => setSelectedId(null)}
          onToggleLike={() => toggleLikeArticle(selectedArticle.id)}
        />
      ) : null}

      {showNotice ? (
        <ConfirmModal
          title="通知"
          message="当前为本地版，暂无系统通知推送功能。你在这里的浏览和点赞数据仅保存在本机，用于帮助你自己回顾阅读情况，如有任何不适请及时就医。"
          confirmText="我知道了"
          onConfirm={() => {}}
          onClose={() => setShowNotice(false)}
        />
      ) : null}
    </div>
  );
};
