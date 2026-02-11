import React, { useState, Component, ErrorInfo, ReactNode } from 'react';
import { Tab } from './types';
import { AppStateProvider } from './appState';
import { ToastProvider } from './components/Toast';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { WikiView } from './components/WikiView';
import { StatsView } from './components/StatsView';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
          <h2 className="text-xl font-bold text-text-main mb-2">出了一点小问题</h2>
          <p className="text-text-sub text-sm mb-4">
            抱歉，应用遇到了一些意外情况。
            <br />
            {this.state.error?.message}
          </p>
          <button
            onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
            }}
            className="px-6 py-2 bg-primary text-white rounded-xl shadow-md active:scale-95 transition-all"
          >
            刷新重试
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<Tab>('monitor');

  const renderContent = () => {
    switch (currentTab) {
      case 'monitor':
        return <HomeView />;
      case 'wiki':
        return <WikiView />;
      case 'stats':
        return <StatsView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <ErrorBoundary>
      <AppStateProvider>
        <ToastProvider>
          <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white min-h-[850px] h-full rounded-[2.5rem] shadow-xl overflow-hidden flex flex-col relative border border-secondary">
              <main className="flex-1 overflow-hidden pt-4">{renderContent()}</main>
              <BottomNav currentTab={currentTab} onTabChange={setCurrentTab} />
            </div>
          </div>
        </ToastProvider>
      </AppStateProvider>
    </ErrorBoundary>
  );
};

export default App;
