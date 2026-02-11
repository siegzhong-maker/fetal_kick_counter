import React from 'react';
import { Home, BarChart2, BookOpen } from 'lucide-react';
import { Tab } from '../types';

interface BottomNavProps {
  currentTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onTabChange }) => {
  const getButtonClass = (isActive: boolean) => 
    `w-full h-full flex flex-col items-center justify-center gap-1 transition-colors ${
      isActive ? 'text-primary-dark' : 'text-text-sub hover:text-primary-dark'
    }`;

  return (
    <div className="h-20 bg-white border-t border-secondary grid grid-cols-3 items-center px-6 pb-2 shrink-0 z-20">
      <button onClick={() => onTabChange('monitor')} className={getButtonClass(currentTab === 'monitor')}>
        <Home size={24} />
        <span className="text-[10px] font-medium">监测</span>
      </button>
      <button onClick={() => onTabChange('stats')} className={getButtonClass(currentTab === 'stats')}>
        <BarChart2 size={24} />
        <span className="text-[10px] font-medium">统计</span>
      </button>
      <button onClick={() => onTabChange('wiki')} className={getButtonClass(currentTab === 'wiki')}>
        <BookOpen size={24} />
        <span className="text-[10px] font-medium">百科</span>
      </button>
    </div>
  );
};
