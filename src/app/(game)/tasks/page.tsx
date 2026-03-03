'use client';

import { motion } from 'framer-motion';
import { ListTodo, Plus, Clock, Zap, Play, CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';
import type { Task } from '@/types';

const STATUS_CONFIG = {
  pending: { icon: Circle, color: 'text-text-secondary', bg: 'bg-surface', label: 'Pending' },
  in_progress: { icon: Clock, color: 'text-energy', bg: 'bg-energy/10', label: 'In Progress' },
  completed: { icon: CheckCircle2, color: 'text-secondary', bg: 'bg-secondary/10', label: 'Completed' },
  failed: { icon: AlertCircle, color: 'text-danger', bg: 'bg-danger/10', label: 'Failed' },
};

const PRIORITY_COLORS = {
  low: 'border-l-text-secondary',
  medium: 'border-l-primary',
  high: 'border-l-energy',
  urgent: 'border-l-danger',
};

export default function TasksPage() {
  const router = useRouter();
  const tasks = useGameStore((s) => s.tasks);
  const employees = useGameStore((s) => s.employees);
  const departments = useGameStore((s) => s.departments);
  const updateTaskStatus = useGameStore((s) => s.updateTaskStatus);

  const activeTasks = tasks.filter((t) => t.status !== 'completed' && t.status !== 'failed');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const getEmployee = (id: string | null) => employees.find((e) => e.id === id);
  const getDepartment = (id: string) => departments.find((d) => d.id === id);

  const startFocus = (task: Task) => {
    updateTaskStatus(task.id, 'in_progress');
    router.push(`/focus?taskId=${task.id}`);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <ListTodo className="w-7 h-7 text-primary" />
          Tasks
        </h1>
        <Link
          href="/tasks/new"
          className="bg-primary hover:bg-primary-light text-white font-semibold py-2 px-4 rounded-xl transition-all flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" /> New Task
        </Link>
      </div>

      {/* Active tasks */}
      <div className="space-y-3">
        <h2 className="text-text-secondary text-sm font-medium">
          Active ({activeTasks.length})
        </h2>
        {activeTasks.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <ListTodo className="w-10 h-10 text-text-secondary/30 mx-auto mb-3" />
            <p className="text-text-secondary">No active tasks</p>
            <p className="text-text-secondary/50 text-sm mt-1">Create a task to hire your first employee</p>
          </div>
        ) : (
          activeTasks.map((task, i) => {
            const emp = getEmployee(task.employee_id);
            const dept = getDepartment(task.department_id);
            const statusConfig = STATUS_CONFIG[task.status];
            const StatusIcon = statusConfig.icon;

            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`glass-card glass-card-hover p-4 border-l-4 ${PRIORITY_COLORS[task.priority]} cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusIcon className={`w-4 h-4 ${statusConfig.color} shrink-0`} />
                      <h3 className="font-semibold text-text-primary truncate">{task.title}</h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-secondary">
                      {emp && <span>{emp.name} ({emp.role_title})</span>}
                      {dept && (
                        <span className="flex items-center gap-1">
                          {dept.icon} {dept.name.split(' ')[0]}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Zap className="w-3 h-3 text-energy" /> {task.energy_cost}
                      </span>
                      <span className="capitalize font-medium" style={{
                        color: task.priority === 'urgent' ? '#FF4C6A' : task.priority === 'high' ? '#FFB020' : '#7C5CFC'
                      }}>
                        {task.priority}
                      </span>
                    </div>
                    {/* Pomodoro progress */}
                    <div className="flex items-center gap-2 mt-2">
                      {Array.from({ length: task.pomodoro_target }).map((_, j) => (
                        <div
                          key={j}
                          className={`w-6 h-1.5 rounded-full ${
                            j < task.pomodoro_sessions ? 'bg-secondary' : 'bg-surface-hover'
                          }`}
                        />
                      ))}
                      <span className="text-text-secondary/50 text-[10px] font-mono">
                        {task.pomodoro_sessions}/{task.pomodoro_target}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => startFocus(task)}
                    className="shrink-0 w-10 h-10 rounded-xl bg-primary/15 hover:bg-primary/25 text-primary flex items-center justify-center transition-colors"
                  >
                    <Play className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Completed tasks */}
      {completedTasks.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-text-secondary text-sm font-medium">
            Completed ({completedTasks.length})
          </h2>
          {completedTasks.slice(0, 10).map((task) => {
            const dept = getDepartment(task.department_id);
            return (
              <div key={task.id} className="glass-card p-4 opacity-60">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                  <span className="text-text-primary text-sm line-through truncate">{task.title}</span>
                  {dept && <span className="text-xs text-text-secondary shrink-0">{dept.icon}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
