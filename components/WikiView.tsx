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
  const { articles, articleStateById, viewArticle, toggleLikeArticle, nightMode } = useAppState();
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
    <div className={`flex flex-col h-full ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>
      <header className="px-6 pt-6 pb-2">
        <div className="flex justify-between items-center mb-4">
          <h1 className={`text-3xl font-bold ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>孕期百科</h1>
          <button onClick={() => setShowNotice(true)} className={`p-2 rounded-full transition-colors ${nightMode ? 'hover:bg-stone-800 text-stone-500' : 'hover:bg-secondary text-text-sub'}`}>
            <Bell size={24} />
          </button>
        </div>
        <p className={`mt-1 text-xs leading-relaxed ${nightMode ? 'text-stone-400' : 'text-text-sub/80'}`}>
          内容为通用孕期科普信息，主要围绕「数胎动」相关主题整理，仅供你自我观察与了解，不作为诊断或治疗依据。
          如有不适或对胎动情况有疑问，请优先咨询专业医生。
        </p>

        <div className="relative group mt-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className={`text-xl transition-colors ${nightMode ? 'text-rose-300' : 'text-primary group-focus-within:text-primary-dark'}`} size={20} />
          </div>
          <input
            className={`block w-full pl-10 pr-3 py-3 border-none rounded-2xl leading-5 transition-all duration-300 shadow-sm focus:outline-none focus:ring-2
              ${nightMode 
                ? 'bg-stone-900 text-stone-200 placeholder-stone-600 focus:ring-rose-300/50 focus:bg-stone-800' 
                : 'bg-background-light text-text-main placeholder-text-sub/70 focus:ring-primary/50 focus:bg-white'
              }
            `}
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
                  activeCategory === cat.label 
                    ? (nightMode ? 'bg-stone-800 border-rose-300 text-rose-300' : 'bg-primary/10 border-primary/30 text-primary-dark') 
                    : (nightMode ? 'bg-stone-900 border-stone-800 text-stone-500' : 'bg-[#FFF5F7] border-secondary text-primary')
                }`}
              >
                <cat.Icon size={22} className={activeCategory === cat.label ? '' : (nightMode ? 'text-stone-500' : cat.color)} />
              </div>
              <span className={`text-xs font-medium ${activeCategory === cat.label ? (nightMode ? 'text-rose-300' : 'text-primary-dark') : (nightMode ? 'text-stone-400' : 'text-text-main')}`}>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Daily Tip Card */}
        <div className={`w-full rounded-2xl p-4 text-white relative overflow-hidden shadow-lg ${nightMode ? 'bg-stone-900 shadow-none border border-stone-800' : 'bg-gradient-to-r from-primary to-primary-dark shadow-primary/30'}`}>
          <div className="absolute right-0 top-0 opacity-10 transform translate-x-4 -translate-y-4">
             <Lightbulb size={120} />
          </div>
          <div className="relative z-10">
            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold mb-2 backdrop-blur-sm ${nightMode ? 'bg-stone-800 text-rose-300' : 'bg-white/20'}`}>
              每日小贴士
            </span>
            <h3 className={`font-bold text-lg mb-1 ${nightMode ? 'text-stone-200' : 'text-white'}`}>左侧卧位对宝宝更好</h3>
            <p className={`text-xs leading-relaxed max-w-[85%] ${nightMode ? 'text-stone-400' : 'text-white/90'}`}>
              孕晚期建议采取左侧卧位，可以减轻子宫对下腔静脉的压迫，增加胎盘血供。
            </p>
          </div>
        </div>

        {/* Article List */}
        <div>
          <div className="flex justify-between items-end mb-3">
            <h3 className={`font-bold text-lg ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>精选文章</h3>
            <button
              onClick={() => setShowAll((v) => !v)}
              className={`text-xs font-medium hover:underline flex items-center ${nightMode ? 'text-rose-300' : 'text-primary-dark'}`}
            >
              {showAll ? '收起' : '更多'}
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {(showAll ? filtered : filtered.slice(0, 3)).map((article) => (
              <div
                key={article.id}
                className={`border rounded-2xl p-4 flex gap-4 transition-colors group cursor-pointer
                  ${nightMode ? 'bg-stone-900/50 border-stone-800 hover:border-stone-700' : 'bg-background-light border-secondary hover:border-primary/30'}
                `}
                onClick={() => {
                  viewArticle(article.id);
                  setSelectedId(article.id);
                }}
              >
                <div className="flex-1">
                  <h4 className={`font-bold mb-2 leading-tight transition-colors ${nightMode ? 'text-stone-200 group-hover:text-rose-300' : 'text-text-main group-hover:text-primary-dark'}`}>
                    {article.title}
                  </h4>
                  <p className={`text-xs line-clamp-2 leading-relaxed ${nightMode ? 'text-stone-500' : 'text-text-sub'}`}>
                    {article.excerpt}
                  </p>
                  <div className={`mt-3 flex items-center gap-3 text-[10px] ${nightMode ? 'text-stone-600' : 'text-text-sub/70'}`}>
                    <span className="flex items-center gap-1">
                      <Eye size={12} /> {formatCount(articleStateById[article.id]?.views ?? article.views)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikeArticle(article.id);
                      }}
                      className={`flex items-center gap-1 transition-colors ${nightMode ? 'hover:text-rose-300' : 'hover:text-primary-dark'}`}
                    >
                      <ThumbsUp size={12} /> {formatCount(articleStateById[article.id]?.likes ?? article.likes)}
                    </button>
                  </div>
                </div>
                <div className={`w-20 h-20 rounded-xl flex-shrink-0 overflow-hidden relative ${nightMode ? 'bg-stone-800' : 'bg-secondary'}`}>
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
            {filtered.length === 0 ? <div className={`text-sm text-center py-10 ${nightMode ? 'text-stone-600' : 'text-text-sub'}`}>没有匹配的文章</div> : null}
          </div>
        </div>

        {/* Disclaimer Card */}
        <div className={`border rounded-2xl p-4 flex items-start gap-3 text-xs leading-relaxed ${nightMode ? 'bg-stone-900 border-stone-800 text-stone-500' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
          <div className="mt-0.5">
            <AlertCircle size={16} />
          </div>
          <div className="space-y-1">
            <p className="font-semibold">重要提示</p>
            <p>
              本应用提供的任何内容与统计结果，均不能替代专业产科医生的面诊判断。如你感到胎动明显异常、持续不适或出现其他紧急症状，请尽快就医。
            </p>
          </div>
        </div>

        {/* Hot Topics */}
        <div className="pb-4">
          <h3 className={`font-bold text-lg mb-3 ${nightMode ? 'text-stone-200' : 'text-text-main'}`}>热门话题</h3>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {hashtags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag((t) => (t === tag ? null : tag))}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                  activeTag === tag 
                    ? (nightMode ? 'bg-stone-800 text-rose-300' : 'bg-primary/20 text-primary-dark') 
                    : (nightMode ? 'bg-stone-900 text-stone-400' : 'bg-secondary/50 text-text-main')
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
