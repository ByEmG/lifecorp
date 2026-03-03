'use client';

import { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, X, Coffee, Flame, Sparkles, Loader2 } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { supabase } from '@/lib/supabase';

export default function FocusPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-deep flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      }
    >
      <FocusPageContent />
    </Suspense>
  );
}

function FocusPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const taskId = searchParams.get('taskId');

  const tasks = useGameStore((s) => s.tasks);
  const employees = useGameStore((s) => s.employees);
  const departments = useGameStore((s) => s.departments);
  const profile = useGameStore((s) => s.profile);
  const focusSession = useGameStore((s) => s.focusSession);
  const startFocusSession = useGameStore((s) => s.startFocusSession);
  const endFocusSession = useGameStore((s) => s.endFocusSession);
  const togglePauseFocus = useGameStore((s) => s.togglePauseFocus);
  const completeFocusSession = useGameStore((s) => s.completeFocusSession);
  const spendEnergy = useGameStore((s) => s.spendEnergy);
  const updateTaskStatus = useGameStore((s) => s.updateTaskStatus);

  const [timeLeft, setTimeLeft] = useState(1500); // 25 min
  const [coachMessage, setCoachMessage] = useState('');
  const [showCelebration, setShowCelebration] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const midpointNotified = useRef(false);

  const task = tasks.find((t) => t.id === taskId);
  const employee = task?.employee_id ? employees.find((e) => e.id === task.employee_id) : null;
  const dept = task ? departments.find((d) => d.id === task.department_id) : null;

  // Initialize session
  useEffect(() => {
    if (task && !focusSession) {
      startFocusSession({
        taskId: task.id,
        employeeId: task.employee_id || '',
        currentSession: task.pomodoro_sessions,
        totalSessions: task.pomodoro_target,
        startedAt: Date.now(),
        duration: 1500,
        breakDuration: 300,
        isBreak: false,
        isPaused: false,
      });
      spendEnergy(task.energy_cost);
      setTimeLeft(1500);
      midpointNotified.current = false;
    }
  }, [task]);

  // Timer
  useEffect(() => {
    if (focusSession && !focusSession.isPaused) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (focusSession.isBreak) {
              // Break done, start next work session
              startFocusSession({
                ...focusSession,
                isBreak: false,
              });
              midpointNotified.current = false;
              return 1500;
            } else {
              // Work session done
              setShowCelebration(true);
              completeFocusSession();

              // Update in DB
              if (task) {
                supabase.from('tasks').update({
                  pomodoro_sessions: task.pomodoro_sessions + 1,
                }).eq('id', task.id);
              }

              setTimeout(() => {
                setShowCelebration(false);
                const updatedSession = useGameStore.getState().focusSession;
                if (updatedSession) {
                  // Start break
                  startFocusSession({
                    ...updatedSession,
                    isBreak: true,
                  });
                  return 300;
                }
              }, 3000);
              return 0;
            }
          }

          // Midpoint coaching
          const duration = focusSession.isBreak ? 300 : 1500;
          if (!focusSession.isBreak && prev === Math.floor(duration / 2) && !midpointNotified.current) {
            midpointNotified.current = true;
            fetchCoaching();
          }

          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [focusSession?.isPaused, focusSession?.isBreak]);

  const fetchCoaching = async () => {
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'focus_session_coach',
          payload: {
            task: task?.title,
            currentSession: focusSession?.currentSession,
            totalSessions: focusSession?.totalSessions,
            employeeName: employee?.name,
            mood: profile?.mood,
          },
        }),
      });
      const data = await res.json();
      setCoachMessage(data.message || data.encouragement || '');
      setTimeout(() => setCoachMessage(''), 8000);
    } catch {
      // Coach unavailable
    }
  };

  const handleQuit = () => {
    endFocusSession();
    router.push('/tasks');
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = focusSession
    ? 1 - timeLeft / (focusSession.isBreak ? 300 : 1500)
    : 0;

  if (!task) {
    return (
      <div className="min-h-screen bg-deep flex items-center justify-center">
        <div className="text-center">
          <p className="text-text-secondary">No task selected</p>
          <button onClick={() => router.push('/tasks')} className="text-primary mt-2">
            Go to Tasks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-deep flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background gradient */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          background: `radial-gradient(circle at center, ${dept?.color || '#7C5CFC'} 0%, transparent 70%)`,
        }}
      />

      {/* Quit button */}
      <button
        onClick={handleQuit}
        className="absolute top-6 right-6 text-text-secondary hover:text-text-primary transition-colors z-20"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Employee avatar */}
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="mb-8"
      >
        <div
          className="w-28 h-28 rounded-3xl flex items-center justify-center text-5xl font-bold"
          style={{ background: `${dept?.color || '#7C5CFC'}20`, color: dept?.color || '#7C5CFC' }}
        >
          {employee?.name.charAt(0) || '?'}
        </div>
        <p className="text-center text-text-primary font-semibold mt-3">
          {employee?.name || 'Specialist'}
        </p>
        <p className="text-center text-text-secondary text-sm">
          {employee?.role_title || 'Working...'}
        </p>
      </motion.div>

      {/* Timer ring */}
      <div className="relative w-64 h-64 mb-8">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 256 256">
          <circle
            cx="128"
            cy="128"
            r="120"
            fill="none"
            stroke="#1A1D27"
            strokeWidth="8"
          />
          <circle
            cx="128"
            cy="128"
            r="120"
            fill="none"
            stroke={focusSession?.isBreak ? '#00D4AA' : dept?.color || '#7C5CFC'}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 120}
            strokeDashoffset={2 * Math.PI * 120 * (1 - progress)}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-5xl font-bold text-text-primary">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          <span className="text-text-secondary text-sm mt-1">
            {focusSession?.isBreak ? (
              <span className="flex items-center gap-1 text-secondary">
                <Coffee className="w-4 h-4" /> Break Time
              </span>
            ) : (
              `Session ${(focusSession?.currentSession || 0) + 1} of ${focusSession?.totalSessions || 1}`
            )}
          </span>
        </div>
      </div>

      {/* Task info */}
      <p className="text-text-primary font-medium mb-2">{task.title}</p>
      <div className="flex items-center gap-2 mb-8">
        {dept && <span className="text-lg">{dept.icon}</span>}
        <span className="text-text-secondary text-sm">{dept?.name}</span>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => togglePauseFocus()}
          className="w-16 h-16 rounded-full bg-primary hover:bg-primary-light text-white flex items-center justify-center transition-all"
        >
          {focusSession?.isPaused ? (
            <Play className="w-7 h-7 ml-1" />
          ) : (
            <Pause className="w-7 h-7" />
          )}
        </button>
      </div>

      {/* Coach message */}
      <AnimatePresence>
        {coachMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 glass-card p-4 max-w-sm text-center"
          >
            <p className="text-text-primary text-sm">{coachMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Celebration overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-deep/80 z-30"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring' }}
              className="text-center"
            >
              <Sparkles className="w-16 h-16 text-energy mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-text-primary mb-2">Session Complete!</h2>
              <p className="text-secondary text-lg font-mono">+{task.xp_reward} XP</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
