'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  TrendingUp,
  Star,
  Target,
  Award,
  Loader2,
  ChevronRight,
  BarChart3,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { supabase } from '@/lib/supabase';
import type { WeeklyBoardMeetingResponse, DailyLog } from '@/types';

export default function BoardroomPage() {
  const profile = useGameStore((s) => s.profile);
  const departments = useGameStore((s) => s.departments);
  const employees = useGameStore((s) => s.employees);
  const tasks = useGameStore((s) => s.tasks);
  const floors = useGameStore((s) => s.floors);
  const calculateValuation = useGameStore((s) => s.calculateValuation);

  const [boardMeeting, setBoardMeeting] = useState<WeeklyBoardMeetingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [weeklyLogs, setWeeklyLogs] = useState<DailyLog[]>([]);
  const [lastMeetingDate, setLastMeetingDate] = useState<string | null>(null);

  // Load weekly logs
  useEffect(() => {
    async function loadLogs() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const { data } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('log_date', weekAgo.toISOString().split('T')[0])
        .order('log_date', { ascending: false });

      if (data) setWeeklyLogs(data);
    }
    loadLogs();
  }, []);

  async function runBoardMeeting() {
    if (!profile) return;
    setLoading(true);

    try {
      const completedThisWeek = tasks.filter((t) => {
        if (t.status !== 'completed' || !t.completed_at) return false;
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return new Date(t.completed_at) >= weekAgo;
      });

      const newEmployeesThisWeek = employees.filter((e) => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return new Date(e.created_at) >= weekAgo;
      });

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'weekly_board_meeting',
          payload: {
            weeklyLogs,
            tasksCompleted: completedThisWeek.length,
            newEmployees: newEmployeesThisWeek.map((e) => ({
              name: e.name,
              role: e.role_title,
              department: departments.find((d) => d.id === e.department_id)?.name,
            })),
            departmentGrowth: departments.map((d) => ({
              name: d.name,
              level: d.level,
              totalTasks: d.total_tasks_completed,
            })),
            companyValuation: calculateValuation(),
            buildingFloors: floors.length,
            streakDays: profile.streak_days,
            totalEmployees: employees.length,
          },
        }),
      });

      const data = await res.json();
      setBoardMeeting(data);
      setLastMeetingDate(new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }));
    } catch (err) {
      console.error('Board meeting error:', err);
    } finally {
      setLoading(false);
    }
  }

  const gradeColors: Record<string, string> = {
    'A+': 'text-success',
    'A': 'text-success',
    'A-': 'text-success',
    'B+': 'text-primary',
    'B': 'text-primary',
    'B-': 'text-primary',
    'C+': 'text-energy',
    'C': 'text-energy',
    'C-': 'text-energy',
    'D': 'text-danger',
    'F': 'text-danger',
  };

  return (
    <div className="min-h-screen p-6 lg:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-text-primary flex items-center gap-3">
              <Users className="w-8 h-8 text-primary" />
              Boardroom
            </h1>
            <p className="text-text-secondary mt-1">
              Weekly board meeting — Review performance & set goals
            </p>
          </div>
          <button
            onClick={runBoardMeeting}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Report...
              </>
            ) : (
              <>
                <RefreshCw className="w-5 h-5" />
                Run Board Meeting
              </>
            )}
          </button>
        </div>
      </motion.div>

      {/* Pre-meeting stats */}
      {!boardMeeting && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Quick Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Company Valuation',
                value: `$${calculateValuation().toLocaleString()}`,
                icon: TrendingUp,
                color: 'text-success',
              },
              {
                label: 'Total Employees',
                value: employees.length.toString(),
                icon: Users,
                color: 'text-primary',
              },
              {
                label: 'Building Floors',
                value: floors.length.toString(),
                icon: BarChart3,
                color: 'text-energy',
              },
              {
                label: 'Streak',
                value: `${profile?.streak_days || 0} days`,
                icon: Award,
                color: 'text-danger',
              },
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-5 text-center">
                <stat.icon className={`w-6 h-6 ${stat.color} mx-auto mb-2`} />
                <p className={`text-2xl font-mono font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-text-secondary mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Call to action */}
          <div className="glass-card p-12 text-center">
            <div className="w-20 h-20 rounded-2xl bg-primary/20 flex items-center justify-center mx-auto mb-6">
              <Users className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-2xl font-heading font-bold text-text-primary mb-3">
              Ready for your Board Meeting?
            </h2>
            <p className="text-text-secondary max-w-lg mx-auto mb-6">
              Your AI COO will present a comprehensive review of this week&apos;s performance,
              department grades, accomplishments, and goals for next week.
            </p>
            <button
              onClick={runBoardMeeting}
              className="px-8 py-4 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl transition-all text-lg"
            >
              Start Board Meeting
            </button>
          </div>

          {/* Weekly logs summary */}
          {weeklyLogs.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="text-lg font-heading font-semibold text-text-primary mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                This Week&apos;s Activity
              </h3>
              <div className="space-y-2">
                {weeklyLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface-hover/50"
                  >
                    <span className="text-sm text-text-secondary">{log.log_date}</span>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-success">{log.tasks_completed} tasks</span>
                      <span className="text-primary">+{log.xp_earned} XP</span>
                      <span className="text-energy">{log.focus_minutes}m focus</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Loading state */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="glass-card p-16 text-center"
          >
            <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-6" />
            <h2 className="text-2xl font-heading font-bold text-text-primary mb-2">
              Board Meeting in Progress...
            </h2>
            <p className="text-text-secondary">
              Your COO is analyzing this week&apos;s data and preparing the report
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Board Meeting Results */}
      <AnimatePresence>
        {boardMeeting && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Header Card */}
            <div className="glass-card p-8 gradient-border">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-text-secondary text-sm mb-1">{lastMeetingDate}</p>
                  <h2 className="text-2xl font-heading font-bold text-text-primary">
                    {boardMeeting.headline}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-text-secondary">CEO Rating</p>
                  <p className="text-3xl font-mono font-bold text-primary">
                    {boardMeeting.ceoPerformanceRating}
                  </p>
                </div>
              </div>
              <p className="text-text-secondary leading-relaxed">{boardMeeting.weekInReview}</p>
              <div className="mt-4 pt-4 border-t border-surface-hover">
                <p className="text-sm text-text-secondary">
                  <TrendingUp className="w-4 h-4 inline mr-1 text-success" />
                  Valuation Change: <span className="text-success font-mono">{boardMeeting.valuationChange}</span>
                </p>
              </div>
            </div>

            {/* Top Accomplishments */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-heading font-semibold text-text-primary mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-energy" />
                Top Accomplishments
              </h3>
              <div className="space-y-3">
                {boardMeeting.topAccomplishments.map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3 py-2"
                  >
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center mt-0.5 shrink-0">
                      <ChevronRight className="w-3.5 h-3.5 text-success" />
                    </div>
                    <p className="text-text-primary text-sm">{item}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Department Reports */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-heading font-semibold text-text-primary mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Department Reports
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {boardMeeting.departmentReports.map((dept, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="p-4 rounded-xl bg-surface-hover/50 border border-surface-hover"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-text-primary">{dept.name}</h4>
                      <span className={`text-2xl font-mono font-bold ${gradeColors[dept.grade] || 'text-text-secondary'}`}>
                        {dept.grade}
                      </span>
                    </div>
                    <p className="text-sm text-text-secondary">{dept.summary}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Next Week Goals */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-heading font-semibold text-text-primary mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-danger" />
                Next Week&apos;s Goals
              </h3>
              <div className="space-y-3">
                {boardMeeting.nextWeekGoals.map((goal, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3 py-2"
                  >
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center mt-0.5 shrink-0">
                      <Target className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <p className="text-text-primary text-sm">{goal}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
