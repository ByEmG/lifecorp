'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { Building2, Users, TrendingUp, Loader2 } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import EmployeeCard from '@/components/EmployeeCard';
import dynamic from 'next/dynamic';

const CityView = dynamic(() => import('@/components/CityView'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[400px] bg-surface rounded-2xl flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  ),
});

export default function CompanyPage() {
  const profile = useGameStore((s) => s.profile);
  const employees = useGameStore((s) => s.employees);
  const departments = useGameStore((s) => s.departments);
  const floors = useGameStore((s) => s.floors);
  const calculateValuation = useGameStore((s) => s.calculateValuation);

  const valuation = calculateValuation();

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <Building2 className="w-7 h-7 text-primary" />
          {profile?.company_name || 'Your Company'}
        </h1>
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1.5 text-secondary">
            <TrendingUp className="w-4 h-4" />
            ${valuation.toLocaleString()}
          </span>
          <span className="flex items-center gap-1.5 text-text-secondary">
            <Users className="w-4 h-4" />
            {employees.length} employees
          </span>
        </div>
      </div>

      {/* 3D City View */}
      <div className="glass-card overflow-hidden rounded-2xl h-[400px]">
        <CityView />
      </div>

      {/* Building info */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-card p-4 text-center">
          <p className="text-3xl font-bold font-mono text-primary">{floors.length}</p>
          <p className="text-text-secondary text-xs">Floors</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-3xl font-bold font-mono text-secondary">{employees.length}</p>
          <p className="text-text-secondary text-xs">Employees</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-3xl font-bold font-mono text-energy">{departments.filter(d => d.level > 1).length}</p>
          <p className="text-text-secondary text-xs">Upgraded Depts</p>
        </div>
      </div>

      {/* Employee roster */}
      <div>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <Users className="w-5 h-5 text-text-secondary" />
          Employee Roster
        </h2>
        {employees.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <Users className="w-10 h-10 text-text-secondary/30 mx-auto mb-3" />
            <p className="text-text-secondary">No employees yet</p>
            <p className="text-text-secondary/50 text-sm mt-1">Create a task to hire your first employee</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {employees.map((emp, i) => {
              const dept = departments.find((d) => d.id === emp.department_id);
              return (
                <motion.div
                  key={emp.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <EmployeeCard employee={emp} departmentColor={dept?.color} />
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
