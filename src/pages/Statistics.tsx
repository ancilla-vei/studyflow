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
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
  CartesianGrid
} from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Clock, 
  PieChartIcon, 
  Award,
  BookOpen,
  Hourglass,
  Sliders,
  Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const Statistics: React.FC = () => {
  const { showToast } = useAuth();
  const { theme } = useTheme();

  const [subjects, setSubjects] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Computed numerical indicators
  const [metrics, setMetrics] = useState({
    totalHours: 0,
    totalSessionsCount: 0,
    completedRatio: 0,
    favSubject: 'None',
  });

  const [distributionData, setDistributionData] = useState<any[]>([]);
  const [timelineData, setTimelineData] = useState<any[]>([]);

  // Pie chart colors
  const COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#64748b'];

  useEffect(() => {
    const fetchStatsData = async () => {
      try {
        setLoading(true);
        const [subRes, sesRes] = await Promise.all([
          api.get('/subjects'),
          api.get('/sessions')
        ]);

        const fetchedSubs = subRes.data;
        const fetchedSes = sesRes.data;

        setSubjects(fetchedSubs);
        setSessions(fetchedSes);

        // 1. Process base metrics
        const totalSecs = fetchedSes.filter((s: any) => s.type === 'focus').reduce((acc: number, cur: any) => acc + cur.duration, 0);
        const totalHrs = Number((totalSecs / 3600).toFixed(1));

        // Favorite subject (most focus hours or completedHours)
        let favSubTitle = 'None';
        if (fetchedSubs.length > 0) {
          const sortedByHours = [...fetchedSubs].sort((a, b) => b.completedHours - a.completedHours);
          if (sortedByHours[0].completedHours > 0) {
            favSubTitle = sortedByHours[0].title;
          }
        }

        // Target target ratio
        const totalTargetHrs = fetchedSubs.reduce((acc, curr) => acc + (curr.targetHours || 0), 0);
        const totalCompletedHrs = fetchedSubs.reduce((acc, curr) => acc + (curr.completedHours || 0), 0);
        const percentRatio = totalTargetHrs > 0 ? Math.min(Math.round((totalCompletedHrs / totalTargetHrs) * 100), 100) : 0;

        setMetrics({
          totalHours: totalHrs,
          totalSessionsCount: fetchedSes.filter((s: any) => s.type === 'focus').length,
          completedRatio: percentRatio,
          favSubject: favSubTitle,
        });

        // 2. Process subject distribution data (recharts pie/donut chart)
        const distribution = fetchedSubs.map((sub: any) => ({
          name: sub.title,
          value: sub.completedHours || 0,
          color: sub.color
        })).filter((item: any) => item.value > 0);

        setDistributionData(distribution);

        // 3. Process historical month session timelines
        // Group study duration minutes into past 30 days
        const now = new Date();
        const past30Days = Array.from({ length: 30 }).map((_, i) => {
          const d = new Date();
          d.setDate(now.getDate() - i);
          return {
            dateObj: d,
            dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            minutes: 0,
          };
        }).reverse();

        fetchedSes.forEach((s: any) => {
          if (s.type !== 'focus') return;
          const sesDate = new Date(s.createdAt);

          past30Days.forEach((day) => {
            if (sesDate.toDateString() === day.dateObj.toDateString()) {
              day.minutes += s.duration / 60;
            }
          });
        });

        const timeline = past30Days.map(d => ({
          date: d.dateStr,
          studyTime: Math.round(d.minutes)
        }));

        setTimelineData(timeline);

      } catch (err: any) {
        console.error('Fetch statistics failed:', err);
        showToast('Failed to sync statistics charts.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchStatsData();
  }, []);

  if (loading) {
    return (
      <Layout title="Learning Performance">
        <div className="py-24 flex justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-10 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
            <p className="text-sm font-mono text-zinc-500 animate-pulse">Loading study analytics...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Visual Analytics">
      <div className="space-y-8 animate-in fade-in zoom-in duration-300">
        
        {/* Statistics highlights cardsrow */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Card 1: Total Hours Study */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/65 p-4 flex items-center gap-4 glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.65)' }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Cumulative Focus</p>
              <h4 className="font-display font-bold text-xl text-white light:text-zinc-950">{metrics.totalHours} <span className="font-sans text-xs text-zinc-500">hrs</span></h4>
            </div>
          </div>

          {/* Card 2: Total Sessions Complete */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/65 p-4 flex items-center gap-4 glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.65)' }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Sessions Completed</p>
              <h4 className="font-display font-bold text-xl text-white light:text-zinc-950">{metrics.totalSessionsCount} <span className="font-sans text-xs text-zinc-500">runs</span></h4>
            </div>
          </div>

          {/* Card 3: Board Achievement Percent */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/65 p-4 flex items-center gap-4 glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.65)' }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Board Goal Completion</p>
              <h4 className="font-display font-bold text-xl text-white light:text-zinc-950">{metrics.completedRatio}% <span className="font-sans text-xs text-zinc-500">done</span></h4>
            </div>
          </div>

          {/* Card 4: Favorite Module */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/65 p-4 flex items-center gap-4 glow-purple"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.65)' }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Primary Stream</p>
              <h4 className="font-display font-bold text-sm text-white light:text-zinc-950 truncate leading-tight pr-1" title={metrics.favSubject}>
                {metrics.favSubject}
              </h4>
            </div>
          </div>

        </section>

        {/* 30-Day Progress Timeline area */}
        <section 
          className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 glow-purple"
          style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
        >
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white light:text-zinc-950">Focus Timeline (Past 30 Days)</h3>
            <p className="text-xs text-zinc-500">Daily study duration in recorded focus minutes</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorStudy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'light' ? '#e4e4e7' : 'rgba(255,255,255,0.02)'} vertical={false} />
                <XAxis dataKey="date" stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="rounded-lg border border-white/5 bg-zinc-950 p-2 text-xs font-sans">
                          <p className="font-semibold text-white">{payload[0].payload.date}</p>
                          <p className="text-violet-400 mt-0.5">Focus: <span className="font-mono font-bold text-white">{payload[0].value} mins</span></p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="studyTime" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorStudy)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Splits: Subject Percent splits */}
        <section className="w-full">
          
          {/* Pie Distribution Map */}
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 glow-purple flex flex-col justify-between"
            style={{ backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)' }}
          >
            <div>
              <h3 className="font-display text-base font-bold text-white light:text-zinc-950 mb-1">Subject Time Share</h3>
              <p className="text-xs text-zinc-500 mb-6">Distribution of focus hours split by streams</p>
            </div>

            {distributionData.length === 0 ? (
              <div className="h-60 flex flex-col items-center justify-center text-center space-y-2">
                <PieChartIcon className="h-10 w-10 text-zinc-700 animate-pulse" />
                <p className="text-xs text-zinc-500">No time logged inside subjects yet.</p>
                <Link to="/sessions" className="text-xs text-violet-400 font-semibold hover:underline">Complete a focus timer</Link>
              </div>
            ) : (
              <div className="h-60 w-full flex flex-col md:flex-row items-center justify-around gap-4">
                <div className="h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distributionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {distributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="rounded-lg border border-white/5 bg-zinc-950 p-2 text-xs font-sans">
                                <p className="font-semibold text-white">{payload[0].name}</p>
                                <p className="text-cyan-400 mt-0.5">Study logged: <span className="font-mono font-bold text-white">{payload[0].value} hrs</span></p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex-grow max-w-md space-y-2">
                  {distributionData.map((sub: any, i: number) => {
                    const matchedSub = subjects.find(s => s.title === sub.name);
                    const completedHrs = matchedSub?.completedHours || 0;
                    return (
                      <div key={i} className="flex items-center justify-between text-xs font-medium">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                          <span className="text-zinc-300 light:text-zinc-750 font-sans truncate max-w-xs leading-none" title={sub.name}>
                            {sub.name}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-zinc-400">{completedHrs} hrs</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

        </section>

      </div>
    </Layout>
  );
};
export default Statistics;
