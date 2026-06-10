import React, { useState } from 'react';
import { Sidebar } from './Sidebar.tsx';
import { Header } from './Header.tsx';
import { useAuth, Toast } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { X, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toasts, removeToast } = useAuth();
  const { theme } = useTheme();

  const getToastIcon = (type: any) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-emerald-400" />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-rose-400" />;
      default:
        return <Info className="h-5 w-5 text-sky-400" />;
    }
  };

  const getToastStyle = (type: any) => {
    switch (type) {
      case 'success':
        return 'border-emerald-500/20 bg-emerald-950/20 text-emerald-200';
      case 'error':
        return 'border-rose-500/20 bg-rose-950/20 text-rose-200';
      default:
        return 'border-sky-500/20 bg-sky-950/20 text-sky-200';
    }
  };

  return (
    <div 
      className="flex min-h-screen bg-[#060408] text-white transition-colors duration-300 antialiased"
      style={{
        backgroundColor: theme === 'light' ? '#f4f4f5' : '#060408',
        color: theme === 'light' ? '#18181b' : '#f4f4f5'
      }}
    >
      {/* Navigation Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main View Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header HUD */}
        <Header onMenuToggle={() => setSidebarOpen(true)} title={title} />

        {/* Scrollable View Canvas */}
        <main className="flex-1 overflow-y-auto px-4 py-8 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="mx-auto w-full max-w-7xl"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Floating Animated Toast Container */}
      <div className="fixed right-4 bottom-4 z-[9999] flex w-full max-w-sm flex-col gap-3.5 px-4 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast: Toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.2 } }}
              className={`flex items-start gap-3 rounded-xl border p-4 shadow-xl backdrop-blur-md pointer-events-auto ${getToastStyle(
                toast.type
              )}`}
              style={{
                backgroundColor: theme === 'light' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 10, 24, 0.92)',
                borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.08)'
              }}
            >
              <div className="flex h-5 w-5 shrink-0 items-center justify-center">
                {getToastIcon(toast.type)}
              </div>
              <div className="flex-1 text-sm font-medium leading-normal text-zinc-200 light:text-zinc-800">
                {toast.message}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="shrink-0 text-zinc-400 hover:text-white hover:bg-white/5 light:hover:bg-zinc-100 rounded-lg p-0.5 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
