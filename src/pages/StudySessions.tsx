import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import api from '../api.ts';
import { Layout } from '../components/Layout.tsx';
import { motion, AnimatePresence } from 'motion/react';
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
  Volume2,
  X,
  FileText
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

  // Save details modal state
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveModalNotes, setSaveModalNotes] = useState('');
  const [saveModalDuration, setSaveModalDuration] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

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

  // Server logging on completion or early end
  const handleTimerComplete = () => {
    setIsActive(false);
    playChime();

    const durationSeconds = PRESETS[sessionType];
    setSaveModalDuration(durationSeconds);
    setSaveModalNotes('');
    setShowSaveModal(true);
    showToast('Congratulations! Session complete. Enter details to log your achievement.', 'success');
  };

  const handleEndAndLogEarly = () => {
    setIsActive(false);
    const elapsed = PRESETS[sessionType] - secondsLeft;
    if (elapsed < 1) {
      showToast('No elapsed progress to save yet. Start the timer first!', 'warning');
      return;
    }

    setSaveModalDuration(elapsed);
    setSaveModalNotes('');
    setShowSaveModal(true);
  };

  const handleSaveSession = async () => {
    if (!selectedSubject || !selectedSubject.trim()) {
      showToast('Please select or specify a focus subject in the right sidebar.', 'error');
      return;
    }

    setIsSaving(true);
    const category = sessionType === 'focus' ? 'focus' : 'break';

    try {
      await api.post('/sessions', {
        subject: selectedSubject,
        duration: saveModalDuration,
        type: category,
        notes: saveModalNotes.trim()
      });

      showToast('Session logged successfully!', 'success');
      setShowSaveModal(false);
      setSaveModalNotes('');
      
      // Reset the main timer back to its preset
      setSecondsLeft(PRESETS[sessionType]);
    } catch (err: any) {
      console.error('Session save failure:', err);
      showToast('Failed to sync session progress to server.', 'error');
    } finally {
      setIsSaving(false);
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

              {secondsLeft < PRESETS[sessionType] && (
                <button
                  onClick={handleEndAndLogEarly}
                  className="flex h-14 px-6 items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  title="Finish early and save accumulated minutes"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>End & Log</span>
                </button>
              )}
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

      {/* Custom Save Session Details Modal */}
      <AnimatePresence>
        {showSaveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowSaveModal(false);
              }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />
            
            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative w-full max-w-md rounded-2xl border p-6 shadow-2xl z-10 block"
              style={{
                backgroundColor: theme === 'light' ? '#ffffff' : '#0f0b1a',
                borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(139, 92, 246, 0.2)',
                boxShadow: theme === 'light' ? '0 10px 25px -5px rgba(0,0,0,0.05)' : '0 0 40px rgba(139, 92, 246, 0.15)'
              }}
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowSaveModal(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-750 dark:hover:text-zinc-300 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Title & Icon Header */}
              <div className="flex items-center gap-3 mb-5 border-b border-black/10 dark:border-white/5 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Save Session Details
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                    Log your hard work securely
                  </p>
                </div>
              </div>

              {/* Session Meta Card */}
              <div className="rounded-xl bg-zinc-950/30 dark:bg-zinc-950/65 border border-white/5 p-4 mb-5 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">Subject to log:</span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate max-w-55">
                    {subjects.find(sub => sub.id === selectedSubject || sub._id === selectedSubject || sub.title === selectedSubject)?.title || selectedSubject}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">Session Type:</span>
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-400">
                    {sessionType === 'focus' ? 'Focus Session' : 'Relaxation Break'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">Accumulated Time:</span>
                  <span className="font-mono font-bold text-violet-400 text-sm">
                    {Math.floor(saveModalDuration / 60)}m {saveModalDuration % 60}s
                  </span>
                </div>
              </div>

              {/* Description Input */}
              <div className="space-y-1.5 mb-6 text-left">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  What did you accomplish? <span className="font-mono text-[10px] text-zinc-500 font-normal">(Optional)</span>
                </label>
                <textarea
                  value={saveModalNotes}
                  onChange={(e) => setSaveModalNotes(e.target.value)}
                  placeholder="e.g. Completed Chapter 4 review questions, solved trigonometry exercises..."
                  rows={3}
                  className="w-full rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 px-3.5 py-2.5 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-hidden focus:ring-1 focus:ring-violet-500/30 font-sans resize-none text-[12px] leading-relaxed"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleSaveSession}
                  disabled={isSaving}
                  className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 text-xs transition-all duration-200 shadow-md shadow-violet-500/10 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isSaving ? (
                    <div className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Save & Confirm Session
                </button>

                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSaveModal(false);
                      showToast('Session kept paused. You can resume focusing.', 'info');
                    }}
                    className="rounded-lg bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-300 font-medium py-2 text-xs transition-colors cursor-pointer text-center"
                  >
                    Resume Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSaveModal(false);
                      setSecondsLeft(PRESETS[sessionType]);
                      showToast('Progress discarded.', 'warning');
                    }}
                    className="rounded-lg bg-red-400/10 hover:bg-red-500/20 text-red-500 font-medium py-2 text-xs transition-colors cursor-pointer text-center"
                  >
                    Discard Session
                  </button>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
};
export default StudySessions;
