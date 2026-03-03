'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sunrise,
  TrendingUp,
  Target,
  Plus,
  Zap,
  Trophy,
  Flame,
  Building2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useGameStore } from '@/store/gameStore';
import { supabase } from '@/lib/supabase';
import EnergyBar from '@/components/EnergyBar';
import DepartmentGrid from '@/components/DepartmentGrid';
import AssistantChat from '@/components/AssistantChat';
import type { MorningStandupResponse } from '@/types';

export default function DashboardPage() {
  const profile = useGameStore((s) => s.profile);
  const setProfile = useGameStore((s) => s.setProfile);
  const setDepartments = useGameStore((s) => s.setDepartments);
  const setTasks = useGameStore((s) => s.setTasks);
  const setEmployees = useGameStore((s) => s.setEmployees);
  const setFloors = useGameStore((s) => s.setFloors);
  const setAssistant = useGameStore((s) => s.setAssistant);
  const setCrisisEvents = useGameStore((s) => s.setCrisisEvents);
  const tasks = useGameStore((s) => s.tasks);
  const employees = useGameStore((s) => s.employees);
  const floors = useGameStore((s) => s.floors);
  const calculateValuation = useGameStore((s) => s.calculateValuation);

  const [standup, setStandup] = useState<MorningStandupResponse | null>(null);
  const [loadingStandup, setLoadingStandup] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Load all user data on mount
  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [profileRes, deptRes, tasksRes, employeesRes, floorsRes, assistantRes, crisisRes] =
        await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).single(),
          supabase.from('departments').select('*').eq('user_id', user.id),
          supabase.from('tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('employees').select('*').eq('user_id', user.id),
          supabase.from('building').select('*').eq('user_id', user.id).order('floor_number'),
          supabase.from('assistants').select('*').eq('user_id', user.id).single(),
          supabase.from('crisis_events').select('*').eq('user_id', user.id).eq('is_resolved', false),
        ]);

      if (profileRes.data) setProfile(profileRes.data);
      if (deptRes.data) setDepartments(deptRes.data);
      if (tasksRes.data) setTasks(tasksRes.data);
      if (employeesRes.data) setEmployees(employeesRes.data);
      if (floorsRes.data) setFloors(floorsRes.data);
      if (assistantRes.data) setAssistant(assistantRes.data);
      if (crisisRes.data) setCrisisEvents(crisisRes.data);

      setDataLoaded(true);
    }
    loadData();
  }, []);

  // Get morning standup
  const fetchStandup = async () => {
    if (!profile || loadingStandup) return;
    setLoadingStandup(true);
    try {
      const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
      const recentCompletions = tasks.filter((t) => t.status === 'completed').slice(0, 5);

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'morning_standup',
          payload: {
            userProfile: profile,
            pendingTasks: pendingTasks.map((t) => ({ id: t.id, title: t.title, priority: t.priority })),
            employees: employees.map((e) => ({ name: e.name, roleTitle: e.role_title })),
            mood: profile.mood,
            streakDays: profile.streak_days,
            energyPoints: profile.energy_points,
            recentCompletions: recentCompletions.map((t) => t.title),
            crisisEvents: [],
          },
        }),
      });
      const data = await res.json();
      if (data.greeting) setStandup(data);
    } catch {
      // AI unavailable
    } finally {
      setLoadingStandup(false);
    }
  };

  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const valuation = calculateValuation();

  if (!dataLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Sunrise className="w-8 h-8 text-energy" />
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},
            {' '}{profile?.display_name || 'CEO'}
          </h1>
          <p className="text-text-secondary mt-1">
            {profile?.company_name} HQ — Floor {floors.length || 1}
          </p>
        </div>
        <Link
          href="/tasks/new"
          className="bg-primary hover:bg-primary-light text-white font-semibold py-2.5 px-5 rounded-xl transition-all flex items-center gap-2 shrink-0"
        >
          <Plus className="w-5 h-5" /> New Task
        </Link>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { icon: TrendingUp, label: 'Valuation', value: `$${valuation.toLocaleString()}`, color: 'text-secondary' },
          { icon: Target, label: 'Pending', value: pendingCount.toString(), color: 'text-energy' },
          { icon: Trophy, label: 'Completed', value: completedCount.toString(), color: 'text-primary' },
          { icon: Building2, label: 'Floors', value: floors.length.toString(), color: 'text-secondary' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-2 mb-1">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-text-secondary text-xs">{stat.label}</span>
            </div>
            <p className={`text-2xl font-bold font-mono ${stat.color}`}>{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Energy bar */}
      <EnergyBar />

      {/* Morning Standup */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Sunrise className="w-5 h-5 text-energy" />
            Morning Standup
          </h2>
          {!standup && (
            <button
              onClick={fetchStandup}
              disabled={loadingStandup}
              className="text-sm bg-primary/15 hover:bg-primary/25 text-primary py-1.5 px-4 rounded-lg transition-colors flex items-center gap-2"
            >
              {loadingStandup ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Start Meeting'
              )}
            </button>
          )}
        </div>

        {standup ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            <p className="text-text-primary">{standup.greeting}</p>
            <p className="text-text-secondary text-sm">{standup.moodResponse}</p>
            {standup.topPriority && (
              <div className="bg-primary/10 border border-primary/20 rounded-xl p-3">
                <p className="text-primary text-sm font-medium">Top Priority</p>
                <p className="text-text-primary text-sm mt-1">{standup.topPriority}</p>
              </div>
            )}
            {standup.motivationalNote && (
              <p className="text-text-secondary/70 text-sm italic">
                &ldquo;{standup.motivationalNote}&rdquo;
              </p>
            )}
          </motion.div>
        ) : (
          <p className="text-text-secondary text-sm">
            {loadingStandup
              ? 'Your assistant is preparing the daily briefing...'
              : 'Start your morning standup to get today\'s priorities from your COO.'}
          </p>
        )}
      </div>

      {/* Departments */}
      <div>
        <h2 className="text-lg font-bold mb-3">Departments</h2>
        <DepartmentGrid />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Link
          href="/tasks"
          className="glass-card glass-card-hover p-5 flex items-center justify-between group"
        >
          <div>
            <h3 className="font-semibold text-text-primary">View All Tasks</h3>
            <p className="text-text-secondary text-sm">{pendingCount + inProgressCount} active tasks</p>
          </div>
          <ArrowRight className="w-5 h-5 text-text-secondary group-hover:text-primary transition-colors" />
        </Link>
        <Link
          href="/company"
          className="glass-card glass-card-hover p-5 flex items-center justify-between group"
        >
          <div>
            <h3 className="font-semibold text-text-primary">Your Building</h3>
            <p className="text-text-secondary text-sm">{floors.length} floors, {employees.length} employees</p>
          </div>
          <ArrowRight className="w-5 h-5 text-text-secondary group-hover:text-primary transition-colors" />
        </Link>
      </div>

      {/* Assistant Chat */}
      <AssistantChat />
    </div>
  );
}
