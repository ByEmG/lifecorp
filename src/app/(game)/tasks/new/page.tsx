'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Loader2, Sparkles, Zap, Clock, Target } from 'lucide-react';
import Link from 'next/link';
import { useGameStore } from '@/store/gameStore';
import { supabase } from '@/lib/supabase';
import type { Priority, ResearchResponse, CreateEmployeeResponse } from '@/types';

const ENERGY_PRESETS = [
  { label: 'Light (5 min)', cost: 5, sessions: 1 },
  { label: 'Medium (25 min)', cost: 15, sessions: 1 },
  { label: 'Heavy (1 hr)', cost: 30, sessions: 2 },
  { label: 'Deep Work (2+ hrs)', cost: 50, sessions: 4 },
];

export default function NewTaskPage() {
  const router = useRouter();
  const profile = useGameStore((s) => s.profile);
  const departments = useGameStore((s) => s.departments);
  const addTask = useGameStore((s) => s.addTask);
  const addEmployee = useGameStore((s) => s.addEmployee);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [energyPreset, setEnergyPreset] = useState(1);
  const [step, setStep] = useState<'input' | 'researching' | 'creating' | 'done'>('input');
  const [research, setResearch] = useState<ResearchResponse | null>(null);
  const [employee, setEmployee] = useState<CreateEmployeeResponse | null>(null);

  const selectedDept = departments.find((d) => d.id === departmentId);
  const preset = ENERGY_PRESETS[energyPreset];

  const handleCreate = async () => {
    if (!title || !departmentId || !profile) return;

    // Step 1: Research
    setStep('researching');
    let researchData: ResearchResponse | null = null;
    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: title,
          department: selectedDept?.name || 'General',
          userAge: profile.age,
          isChild: profile.is_child,
        }),
      });
      researchData = await res.json();
      setResearch(researchData);
    } catch {
      // Research unavailable, continue without
    }

    // Step 2: Create employee
    setStep('creating');
    let employeeData: CreateEmployeeResponse | null = null;
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_employee',
          payload: {
            task: title,
            department: selectedDept?.name,
            researchContext: researchData,
            userProfile: { name: profile.display_name, age: profile.age },
          },
        }),
      });
      employeeData = await res.json();
      setEmployee(employeeData);
    } catch {
      // AI unavailable
    }

    // Step 3: Save to Supabase
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Create employee in DB
    let employeeId: string | null = null;
    if (employeeData?.name) {
      const { data: empRecord } = await supabase.from('employees').insert({
        user_id: user.id,
        department_id: departmentId,
        name: employeeData.name,
        role_title: employeeData.roleTitle || 'Specialist',
        specialty: employeeData.specialty || title,
        personality: employeeData.personality || 'Dedicated and focused',
        avatar_config: {},
      }).select().single();

      if (empRecord) {
        employeeId = empRecord.id;
        addEmployee(empRecord);
      }
    }

    // Create task in DB
    const xpReward = 25;
    const { data: taskRecord } = await supabase.from('tasks').insert({
      user_id: user.id,
      employee_id: employeeId,
      department_id: departmentId,
      title,
      description,
      ai_strategy: employeeData?.actionPlan?.join('\n') || null,
      research_context: researchData ? JSON.stringify(researchData) : null,
      energy_cost: preset.cost,
      xp_reward: xpReward,
      priority,
      pomodoro_target: employeeData?.estimatedSessions || preset.sessions,
    }).select().single();

    if (taskRecord) {
      addTask(taskRecord);
    }

    setStep('done');
    setTimeout(() => router.push('/tasks'), 1500);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link href="/tasks" className="flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Tasks
      </Link>

      {step === 'input' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <h1 className="text-2xl font-bold">Create New Task</h1>

          <div className="glass-card p-6 space-y-4">
            <input
              type="text"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-deep border border-surface-hover rounded-xl py-3 px-4 text-lg text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-primary transition-colors"
            />

            <textarea
              placeholder="Add details (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full bg-deep border border-surface-hover rounded-xl py-3 px-4 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-primary transition-colors resize-none"
            />

            {/* Department */}
            <div>
              <label className="text-text-secondary text-sm mb-2 block">Department</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {departments.map((dept) => (
                  <button
                    key={dept.id}
                    onClick={() => setDepartmentId(dept.id)}
                    className={`py-2 px-3 rounded-xl text-sm transition-all flex items-center gap-2 ${
                      departmentId === dept.id
                        ? 'text-white'
                        : 'bg-surface text-text-secondary hover:bg-surface-hover'
                    }`}
                    style={departmentId === dept.id ? { background: dept.color } : {}}
                  >
                    <span>{dept.icon}</span>
                    <span className="truncate text-xs">{dept.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Priority */}
            <div>
              <label className="text-text-secondary text-sm mb-2 block">Priority</label>
              <div className="flex gap-2">
                {(['low', 'medium', 'high', 'urgent'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriority(p)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                      priority === p
                        ? p === 'urgent' ? 'bg-danger text-white'
                          : p === 'high' ? 'bg-energy text-deep'
                          : 'bg-primary text-white'
                        : 'bg-surface text-text-secondary hover:bg-surface-hover'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Energy cost */}
            <div>
              <label className="text-text-secondary text-sm mb-2 block flex items-center gap-2">
                <Zap className="w-4 h-4 text-energy" /> Energy Cost
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ENERGY_PRESETS.map((ep, i) => (
                  <button
                    key={i}
                    onClick={() => setEnergyPreset(i)}
                    className={`py-2.5 px-3 rounded-xl text-sm transition-all flex items-center justify-between ${
                      energyPreset === i
                        ? 'bg-energy/20 border border-energy/40 text-energy'
                        : 'bg-surface text-text-secondary hover:bg-surface-hover'
                    }`}
                  >
                    <span>{ep.label}</span>
                    <span className="font-mono text-xs">{ep.cost}E</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleCreate}
            disabled={!title || !departmentId}
            className="w-full bg-primary hover:bg-primary-light text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-5 h-5" /> Create Task & Hire Employee
          </button>
        </motion.div>
      )}

      {(step === 'researching' || step === 'creating') && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20"
        >
          <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
          <h2 className="text-xl font-bold mb-2">
            {step === 'researching' ? 'Researching strategies...' : 'Hiring your specialist...'}
          </h2>
          <p className="text-text-secondary text-sm">
            {step === 'researching'
              ? 'Your AI team is finding the best approach'
              : 'Creating the perfect employee for this task'}
          </p>
        </motion.div>
      )}

      {step === 'done' && employee && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-8 text-center"
        >
          <div className="w-20 h-20 rounded-3xl bg-secondary/20 flex items-center justify-center mx-auto mb-4 text-3xl">
            {employee.name.charAt(0)}
          </div>
          <h2 className="text-2xl font-bold text-text-primary">{employee.name}</h2>
          <p className="text-secondary text-sm">{employee.roleTitle}</p>
          <p className="text-text-secondary text-sm mt-3 italic">
            &ldquo;{employee.motivationalQuote}&rdquo;
          </p>
          <p className="text-text-secondary/50 text-xs mt-4">Redirecting to tasks...</p>
        </motion.div>
      )}
    </div>
  );
}
