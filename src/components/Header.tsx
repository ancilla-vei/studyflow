import React, { useState, useEffect } from 'react';
import { Menu, Clock, Calendar, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface HeaderProps {
  onMenuToggle: () => void;
  title: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle, title }) => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Dynamic live-updating study clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatClock = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatCalendar = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-white/5 bg-[#0a0614]/80 px-6 backdrop-blur-md dark:border-white/5 light:border-zinc-200 light:bg-white/80 sticky top-0 z-30">
      {/* Mobile Toggle & Page Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white lg:hidden light:hover:bg-zinc-100 light:text-zinc-500"
        >
          <Menu className="h-6 w-6" />
        </button>
        <h2 className="font-display text-xl font-bold text-white light:text-zinc-900 tracking-tight">
          {title}
        </h2>
      </div>

      {/* Clock, Status & Daily Streak */}
      <div className="flex items-center gap-4">
        {/* Daily Streak Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-500">
          <Flame className="h-4 w-4 fill-amber-500 animate-bounce" />
          <span>Daily streak: 5 days</span>
        </div>

        {/* Live Clock HUD */}
        <div className="flex items-center gap-3.5 rounded-xl bg-violet-950/20 light:bg-zinc-100 border border-violet-500/15 light:border-zinc-200 px-4 py-1.5 text-xs text-zinc-400">
          <div className="flex items-center gap-1.5 font-medium text-zinc-400 light:text-zinc-600">
            <Calendar className="h-3.5 w-3.5 text-violet-400" />
            <span className="hidden md:inline">{formatCalendar(currentTime)}</span>
            <span className="md:hidden">{currentTime.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' })}</span>
          </div>
          <div className="h-4 w-px bg-violet-500/20 light:bg-zinc-300" />
          <div className="flex items-center gap-1.5 text-violet-300 light:text-violet-600 font-mono font-semibold tracking-wider">
            <Clock className="h-3.5 w-3.5 text-violet-400/80 animate-spin" style={{ animationDuration: '24s' }} />
            <span>{formatClock(currentTime)}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
