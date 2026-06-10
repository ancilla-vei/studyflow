import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import api from '../api.ts';
import { Layout } from '../components/Layout.tsx';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  BookOpen, 
  Timer, 
  Coffee, 
  Sparkles,
  Award,
  CheckCircle2,
  Calendar,
  Flame,
  Volume2
} from 'lucide-react';

export const StudySessions: React.FC = () => {
  const { showToast } = useAuth();
  const { theme } = useTheme();

  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Timer presets in seconds
  const PRESETS = {
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60
  };

  const [sessionType, setSessionType] = useState<'focus' | 'shortBreak' | 'longBreak'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(PRESETS.focus);
  const [isActive, setIsActive] = useState(false);

  // Real-time tracking of active interval
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load subject list on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await api.get('/subjects');
        setSubjects(res.data);
        if (res.data.length > 0) {
          setSelectedSubject(res.data[0].id || res.data[0]._id || res.data[0].title);
        } else {
          setSelectedSubject('General Study');
        }
      } catch (err) {
        console.error('Error fetching subjects for timer selection:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubjects();
  }, []);

  // Soft Web Audio tone creator (beep) for zero-dependency completion chime
  const playChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5 note
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.2);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 1.3);
    } catch (e) {
      console.warn('Audio synthesis browser lock prevents instant beep:', e);
    }
  };

  // Timer mechanics
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, secondsLeft, sessionType, selectedSubject]);

  // Handle preset switching
  const handlePresetChange = (type: 'focus' | 'shortBreak' | 'longBreak') => {
    setIsActive(false);
    setSessionType(type);
    setSecondsLeft(PRESETS[type]);
    showToast(`Switched to ${type === 'focus' ? 'Focus Interval' : type === 'shortBreak' ? 'Short Break' : 'Long Break'}.`, 'info');
  };

  const toggleTimer = () => {
    if (!selectedSubject || !selectedSubject.trim()) {
      showToast('Please select or specify a focus subject in the right sidebar.', 'error');
      return;
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setSecondsLeft(PRESETS[sessionType]);
    showToast('Timer has been reset.', 'info');
  };

  // Server logging on completion
  const handleTimerComplete = async () => {
    setIsActive(false);
    playChime();

    const durationSeconds = PRESETS[sessionType];
    const category = sessionType === 'focus' ? 'focus' : 'break';

    const friendlySessionNames = {
      focus: 'focus interval',
      shortBreak: 'short break',
      longBreak: 'long break'
    };

    try {
      showToast(`Ding! Focus session (${friendlySessionNames[sessionType]}) completed. Syncing session...`, 'success');
      
      // Auto post to sessions route
      await api.post('/sessions', {
        subject: selectedSubject,
        duration: durationSeconds,
        type: category
      });

      showToast('Session logged successfully!', 'success');
    } catch (err: any) {
      console.error('Session post failure:', err);
      showToast('Focus session completed but failed to sync to server.', 'error');
    } finally {
      // Re-initialize timer back to preset
      setSecondsLeft(PRESETS[sessionType]);
    }
  };

  // Convert seconds left to mm:ss format
  const formatTime = () => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Layout title="Focus Timer & Session Engine">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        
        {/* Left Side: Core Interactive HUD - takes 7 columns */}
        <div className="lg:col-span-8 space-y-6">
          <div 
            className="flex flex-col items-center justify-center rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-8 md:p-12 text-center relative overflow-hidden"
            style={{ 
              backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)',
              borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
            }}
          >
            {/* Glowing background decoratives */}
            <div className="absolute top-0 left-0 -translate-x-12 -translate-y-12 h-68 w-68 rounded-full bg-violet-600/5 blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-0 translate-x-12 translate-y-12 h-68 w-68 rounded-full bg-cyan-600/5 blur-3xl pointer-events-none" />

            {/* Title / Info */}
            <div className="mb-8 block space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 text-violet-400 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider font-mono">
                {sessionType === 'focus' ? <Timer className="h-4 w-4" /> : <Coffee className="h-4 w-4" />}
                {sessionType === 'focus' ? 'Focus Interval' : 'Relaxation Break'}
              </span>
            </div>

            {/* Main Timer Display - Large Spaces */}
            <div className="font-display font-extrabold text-7xl md:text-9xl text-white light:text-zinc-900 tracking-tight select-none mb-10 tab-nums">
              {formatTime()}
            </div>

            {/* Presets Tabs */}
            <div className="grid grid-cols-3 gap-2 w-full max-w-sm mb-8 bg-zinc-950/40 light:bg-zinc-100 p-1.5 rounded-xl border border-white/5 light:border-zinc-200">
              <button
                onClick={() => handlePresetChange('focus')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sessionType === 'focus' 
                    ? 'bg-violet-600 text-white shadow-md' 
                    : 'text-zinc-400 hover:text-white light:text-zinc-650 light:hover:text-zinc-900'
                }`}
              >
                Focus (25m)
              </button>
              <button
                onClick={() => handlePresetChange('shortBreak')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sessionType === 'shortBreak' 
                    ? 'bg-violet-600 text-white shadow-md' 
                    : 'text-zinc-400 hover:text-white light:text-zinc-650 light:hover:text-zinc-900'
                }`}
              >
                Short Break (5m)
              </button>
              <button
                onClick={() => handlePresetChange('longBreak')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sessionType === 'longBreak' 
                    ? 'bg-violet-600 text-white shadow-md' 
                    : 'text-zinc-400 hover:text-white light:text-zinc-650 light:hover:text-zinc-900'
                }`}
              >
                Long Break (15m)
              </button>
            </div>

            {/* Controls Row */}
            <div className="flex items-center gap-4">
              <button
                onClick={resetTimer}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/4 border border-white/5 hover:bg-white/10 hover:border-white/10 text-zinc-300 light:bg-zinc-150 light:text-zinc-700 transition-all cursor-pointer"
                title="Reset session clock"
              >
                <RotateCcw className="h-5 w-5" />
              </button>

              <button
                onClick={toggleTimer}
                className={`flex h-14 px-8 items-center justify-center gap-2 rounded-2xl text-white font-bold transition-transform active:scale-95 shadow-lg shadow-violet-500/20 cursor-pointer ${
                  isActive ? 'bg-amber-500 hover:bg-amber-400 hover:shadow-amber-500/10' : 'bg-violet-600 hover:bg-violet-500'
                }`}
              >
                {isActive ? (
                  <>
                    <Pause className="h-5 w-5 fill-white" />
                    Pause Timer
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-white" />
                    Commit Focus
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Focus Subject Subject Settings Panel - takes 5 columns */}
        <div className="lg:col-span-4 space-y-6">
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 flex flex-col justify-between"
            style={{ 
              backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)',
              borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
            }}
          >
            <div>
              <h3 className="font-display text-base font-bold text-white light:text-zinc-900 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-violet-400" />
                Select Focus Subject
              </h3>
              <p className="text-xs text-zinc-500 mb-5">Identify which model or study block this focus interval belongs to.</p>

              {loading ? (
                <div className="py-6 flex justify-center">
                  <div className="h-6 w-6 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
                </div>
              ) : (
                <div className="space-y-4">
                  {subjects.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-violet-500/20 bg-violet-600/5 p-4 text-center block space-y-2">
                      <p className="text-xs text-zinc-400">No core subjects configured yet.</p>
                      <input
                        type="text"
                        value={selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        placeholder="e.g. History Project"
                        className="w-full rounded-lg bg-zinc-950/40 border border-white/5 px-3 py-2 text-xs focus:outline-hidden"
                      />
                      <span className="text-[10px] text-zinc-500 italic block">Type custom tag name above</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {subjects.map((sub: any) => {
                        const isMatch = selectedSubject === sub.id || selectedSubject === sub._id || selectedSubject === sub.title;
                        return (
                          <button
                            key={sub.id || sub._id}
                            onClick={() => {
                              setSelectedSubject(sub.id || sub._id || sub.title);
                            }}
                            className={`flex w-full items-center justify-between p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                              isMatch 
                                ? 'border-violet-500/45 bg-violet-500/10 text-white font-semibold' 
                                : 'border-white/5 bg-white/1 shadow-xs hover:bg-white/3 text-zinc-400 light:text-zinc-650 light:border-zinc-200'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-3 w-3 rounded-full" style={{ backgroundColor: sub.color }} />
                              <span className="text-xs truncate max-w-44">{sub.title}</span>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-zinc-500">
                              {sub.completedHours}h / {sub.targetHours}h
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-8 border-t border-white/5 light:border-zinc-200 pt-5 space-y-4 font-mono text-[11px] text-zinc-500 leading-relaxed">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-violet-400 shrink-0" />
                <span>Focus sessions add progress dynamically to subject logs!</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
};
export default StudySessions;
