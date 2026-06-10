import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import api from '../api.ts';
import { Layout } from '../components/Layout.tsx';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  CartesianGrid
} from 'recharts';
import { 
  Clock, 
  BookOpen, 
  Flame, 
  Sparkles, 
  ChevronRight, 
  Timer, 
  CheckCircle,
  HelpCircle,
  TrendingUp
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const { user, showToast } = useAuth();
  const { theme } = useTheme();

  const [subjects, setSubjects] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Stats calculation
  const [stats, setStats] = useState({
    todayMinutes: 0,
    activeCount: 0,
    streak: 5,
    weeklyTotalHours: 0,
    dailyTargetAchievement: 0,
  });

  const [chartData, setChartData] = useState<any[]>([]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [subjectsRes, sessionsRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/sessions')
      ]);

      const fetchedSubjects = subjectsRes.data;
      const fetchedSessions = sessionsRes.data;

      setSubjects(fetchedSubjects);
      setSessions(fetchedSessions);

      // Perform analytics calculations
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      // Filter focus sessions today
      const todaySessions = fetchedSessions.filter((s: any) => {
        const sesDate = new Date(s.createdAt);
        return sesDate >= startOfToday && s.type === 'focus';
      });

      const todaySeconds = todaySessions.reduce((acc: number, cur: any) => acc + cur.duration, 0);
      const todayMins = Math.round(todaySeconds / 60);

      // Weekly study sessions calculation (for Recharts)
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const past7DaysData = Array.from({ length: 7 }).map((_, i) => {
        const d = new Date();
        d.setDate(now.getDate() - i);
        return {
          dateObj: d,
          dayName: daysOfWeek[d.getDay()],
          minutes: 0,
          dateStr: d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' })
        };
      }).reverse();

      // Aggregate focal durations into calendar days
      let totalSecondsThisWeek = 0;
      fetchedSessions.forEach((s: any) => {
        if (s.type !== 'focus') return;
        const sesDate = new Date(s.createdAt);
        totalSecondsThisWeek += s.duration;

        past7DaysData.forEach((day: any) => {
          if (sesDate.toDateString() === day.dateObj.toDateString()) {
            day.minutes += s.duration / 60;
          }
        });
      });

      // Round weekly minutes
      past7DaysData.forEach((day: any) => {
        day.minutes = Math.round(day.minutes);
      });

      const weeklyTotalHrs = Number((totalSecondsThisWeek / 3600).toFixed(1));
      const dailyGoal = 60; // 1 hour default path
      const targetPercent = Math.min(Math.round((todayMins / dailyGoal) * 100), 100);

      setStats({
        todayMinutes: todayMins,
        activeCount: fetchedSubjects.length,
        streak: 5, // Static representation per specification with dynamic growth potential
        weeklyTotalHours: weeklyTotalHrs,
        dailyTargetAchievement: targetPercent,
      });

      setChartData(past7DaysData);
    } catch (err: any) {
      console.error('Error fetching dashboard statistics:', err);
      showToast('Could not load dashboard statistics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Layout title="Dashboard">
        <div className="flex h-96 items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-10 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
            <p className="text-zinc-500 font-mono text-sm animate-pulse">Loading study statistics...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Dashboard`}>
      <div className="space-y-8">
        
        {/* Welcome Banner Card */}
        <section 
          className="relative overflow-hidden rounded-2xl border border-violet-500/10 bg-gradient-to-r from-violet-950/20 to-purple-950/10 p-6 md:p-8"
          style={{
            backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 10, 24, 0.4)',
            borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(139, 92, 246, 0.1)'
          }}
        >
          {/* Decorative glows */}
          <div className="absolute right-0 top-0 -mr-6 -mt-6 h-48 w-48 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 bottom-0 -ml-6 -mb-6 h-36 w-36 rounded-full bg-cyan-600/5 blur-2xl pointer-events-none" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 text-violet-400 light:bg-violet-100 light:text-violet-600 px-3 py-1 text-xs font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  Optimal Focus Flow Active
                </span>
              </div>
              <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white light:text-zinc-900 tracking-tight">
                Welcome back, {user?.name || 'Scholar'}
              </h1>
              <p className="text-zinc-400 light:text-zinc-500 max-w-xl text-sm leading-relaxed">
                StudyFlow is synchronized. Your study sessions, courses, and resource attachments are stored securely. Ready to clock in some focus?
              </p>
            </div>
            <Link 
              to="/sessions" 
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-5 py-3 font-semibold text-white transition-all duration-200 cursor-pointer shadow-lg shadow-violet-500/10 hover:-translate-y-0.5"
            >
              <Timer className="h-4.5 w-4.5" />
              Start Study Session
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* 4 Bento Statistical Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          
          {/* Card 1: Today's study time */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-5 flex items-start gap-4 hover:border-violet-500/20 transition-all glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
              <Clock className="h-5.5 w-5.5" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Today's Focus</span>
              <p className="font-display text-2xl font-bold text-white light:text-zinc-900">
                {stats.todayMinutes} <span className="text-sm font-sans font-medium text-zinc-400">mins</span>
              </p>
              <p className="text-[10px] text-zinc-500">
                Daily target: {stats.dailyTargetAchievement}%
              </p>
            </div>
          </div>

          {/* Card 2: Active subjects count */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-5 flex items-start gap-4 hover:border-violet-500/20 transition-all glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/10">
              <BookOpen className="h-5.5 w-5.5" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Active Subjects</span>
              <p className="font-display text-2xl font-bold text-white light:text-zinc-900">
                {stats.activeCount} <span className="text-sm font-sans font-medium text-zinc-400">modules</span>
              </p>
              <Link to="/subjects" className="text-[10px] text-violet-400 font-semibold hover:underline flex items-center gap-0.5">
                Manage Courses <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Card 3: Study Streak */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-5 flex items-start gap-4 hover:border-violet-500/20 transition-all glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/10">
              <Flame className="h-5.5 w-5.5 fill-amber-500/15" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Study Streak</span>
              <p className="font-display text-2xl font-bold text-white light:text-zinc-900">
                {stats.streak} <span className="text-sm font-sans font-medium text-zinc-400">days</span>
              </p>
              <p className="text-[10px] text-zinc-500 flex items-center gap-0.5">
                Leveling Up Scholar Status
              </p>
            </div>
          </div>

          {/* Card 4: Weekly hours logged */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-5 flex items-start gap-4 hover:border-violet-500/20 transition-all glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
              <TrendingUp className="h-5.5 w-5.5" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Weekly Total</span>
              <p className="font-display text-2xl font-bold text-white light:text-zinc-900">
                {stats.weeklyTotalHours} <span className="text-sm font-sans font-medium text-zinc-400">hours</span>
              </p>
              <p className="text-[10px] text-zinc-500">
                Over past 7 days tracked
              </p>
            </div>
          </div>

        </section>

        {/* Chart Section & Recent logs split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          
          {/* Recharts Weekly Distribution */}
          <section 
            className="lg:col-span-2 rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 flex flex-col justify-between"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div className="mb-4">
              <h3 className="font-display text-base font-bold text-white light:text-zinc-900">Weekly Performance</h3>
              <p className="text-xs text-zinc-500">Distribution of study duration (minutes) over past 7 calendar intervals</p>
            </div>

            <div className="h-68 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'light' ? '#e4e4e7' : 'rgba(255,255,255,0.03)'} vertical={false} />
                  <XAxis 
                    dataKey="dayName" 
                    stroke="#a1a1aa" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="#a1a1aa" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(139, 92, 246, 0.04)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="rounded-lg border border-white/5 bg-zinc-950 p-3 shadow-xl font-sans text-xs">
                            <p className="font-semibold text-white">{payload[0].payload.dateStr}</p>
                            <p className="mt-1 text-violet-400">Study duration: <span className="font-mono font-bold text-white">{payload[0].value} mins</span></p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.minutes > 0 ? '#8b5cf6' : theme === 'light' ? '#e4e4ezinc' : '#27272a'} 
                        fillOpacity={entry.minutes > 0 ? 0.85 : 0.4}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Recent sessions log */}
          <section 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 flex flex-col justify-between"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div>
              <h3 className="font-display text-base font-bold text-white light:text-zinc-900">Recent Session Feed</h3>
              <p className="text-xs text-zinc-500 mb-4">Latest completed focus & break intervals</p>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-1 select-none max-h-68">
              {sessions.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center text-center space-y-2">
                  <Timer className="h-8 w-8 text-zinc-600 animate-pulse" />
                  <p className="text-zinc-500 text-xs">No logged sessions yet.</p>
                  <Link to="/sessions" className="text-xs font-semibold text-violet-400 hover:underline">Start Focus Session</Link>
                </div>
              ) : (
                sessions.slice(0, 5).map((ses: any, index: number) => {
                  const subjectMatched = subjects.find(s => s.id === ses.subject || s._id === ses.subject || s.title === ses.subject);
                  const subjectColor = subjectMatched?.color || '#8b5cf6';
                  const subjectTitle = subjectMatched?.title || ses.subject;

                  return (
                    <div 
                      key={ses.id || index}
                      className="flex items-center justify-between border-b border-white/5 light:border-zinc-150 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <div 
                          className="h-2 w-2 rounded-full ring-4 shadow-sm"
                          style={{ 
                            backgroundColor: subjectColor,
                            ringColor: `${subjectColor}15`
                          }}
                        />
                        <div>
                          <p className="text-xs font-semibold text-zinc-200 light:text-zinc-800 line-clamp-1">
                            {subjectTitle}
                          </p>
                          {ses.notes && (
                            <p className="text-[10px] text-zinc-400 light:text-zinc-500 line-clamp-2 mt-0.5 max-w-sm italic">
                              "{ses.notes}"
                            </p>
                          )}
                          <span className={`inline-block text-[9px] font-mono font-bold uppercase rounded px-1 mt-1 ${
                            ses.type === 'focus' 
                              ? 'bg-violet-950/40 text-violet-400 border border-violet-500/10' 
                              : 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/10'
                          }`}>
                            {ses.type}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-xs font-semibold text-zinc-400 light:text-zinc-700">
                          {Math.round(ses.duration / 60)} min
                        </p>
                        <p className="text-[9px] text-zinc-500">
                          {new Date(ses.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

        </div>

      </div>
    </Layout>
  );
};
export default Dashboard;
