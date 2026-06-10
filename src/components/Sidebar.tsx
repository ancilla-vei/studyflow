import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BookOpen, 
  Timer, 
  BarChart3, 
  FileText, 
  Settings, 
  LogOut,
  Sun,
  Moon,
  GraduationCap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Study Sessions', path: '/sessions', icon: Timer },
    { name: 'Subjects', path: '/subjects', icon: BookOpen },
    { name: 'Statistics', path: '/statistics', icon: BarChart3 },
    { name: 'Notes', path: '/notes', icon: FileText },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Navigation */}
      <aside 
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-white/5 bg-[#0f0b1a]/95 text-zinc-300 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } html.light .glass-card`}
        style={{
          backgroundColor: theme === 'light' ? '#ffffff' : '#0f0b1a',
          borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255,255,255,0.05)'
        }}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center gap-2 px-6 border-b border-white/5 dark:border-white/5 light:border-zinc-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/90 text-white animate-pulse shadow-lg shadow-violet-500/20">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold leading-none text-white light:text-zinc-900">
              StudyFlow
            </h1>
            <span className="text-[10px] font-mono uppercase tracking-wider text-violet-400 font-semibold">
              Study Hub
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1.5 px-4 py-6">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20 font-semibold' 
                    : 'hover:bg-white/5 hover:text-white light:hover:bg-zinc-100 light:text-zinc-600 light:hover:text-zinc-900'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-zinc-400 light:text-zinc-500'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Footer actions & Theme toggle */}
        <div className="p-4 border-t border-white/5 light:border-zinc-200 space-y-2">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium hover:bg-white/5 light:hover:bg-zinc-100 light:text-zinc-600 transition-colors"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <>
                  <Sun className="h-5 w-5 text-amber-400 animate-spin" style={{ animationDuration: '8s' }} />
                  <span className="light:text-zinc-900 text-zinc-300">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-5 w-5 text-indigo-500" />
                  <span className="light:text-zinc-900 text-zinc-300">Dark Mode</span>
                </>
              )}
            </div>
            <span className="text-[10px] font-mono bg-zinc-800 text-zinc-400 light:bg-zinc-200 light:text-zinc-600 px-1.5 py-0.5 rounded">
              {theme.toUpperCase()}
            </span>
          </button>

          {/* User widget */}
          {user && (
            <div className="flex items-center gap-3 px-2 py-3 rounded-xl bg-white/3 light:bg-zinc-50 border border-white/5 light:border-zinc-100">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600/20 text-indigo-400 font-bold uppercase border border-indigo-500/10">
                {user.name.substring(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white light:text-zinc-800 truncate">
                  {user.name}
                </p>
                <p className="text-[10px] text-zinc-500 truncate">
                  {user.email}
                </p>
              </div>
            </div>
          )}

          {/* Logout Button */}
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="h-5 w-5 text-rose-400" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};
