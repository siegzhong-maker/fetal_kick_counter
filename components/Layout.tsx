import React, { ReactNode } from 'react';
import { useAppState } from '../appState';
import { BottomNav } from './BottomNav';
import { Tab } from '../types';

interface LayoutProps {
  children: ReactNode;
  currentTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentTab, onTabChange }) => {
  const { nightMode } = useAppState();

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-500 ${nightMode ? 'bg-stone-950' : ''}`}>
      <div 
        className={`w-full max-w-md min-h-[850px] h-full rounded-[2.5rem] shadow-xl overflow-hidden flex flex-col relative border transition-colors duration-500
          ${nightMode ? 'bg-stone-950 border-stone-800' : 'bg-white border-secondary'}
        `}
      >
        <main className="flex-1 overflow-hidden pt-4 relative">
            {children}
        </main>
        <BottomNav currentTab={currentTab} onTabChange={onTabChange} nightMode={nightMode} />
      </div>
    </div>
  );
};
