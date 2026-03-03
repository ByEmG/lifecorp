'use client';

import { motion } from 'framer-motion';
import { Star, Briefcase } from 'lucide-react';
import type { Employee } from '@/types';

interface EmployeeCardProps {
  employee: Employee;
  departmentColor?: string;
  onClick?: () => void;
}

export default function EmployeeCard({ employee, departmentColor = '#7C5CFC', onClick }: EmployeeCardProps) {
  const xpProgress = employee.xp % 100;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="glass-card glass-card-hover p-4 cursor-pointer"
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0"
          style={{ background: `${departmentColor}20`, color: departmentColor }}
        >
          {employee.name.charAt(0)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-text-primary text-sm truncate">
              {employee.name}
            </h3>
            <span className="flex items-center gap-1 text-xs text-energy font-mono shrink-0">
              <Star className="w-3 h-3" />
              Lv.{employee.level}
            </span>
          </div>
          <p className="text-text-secondary text-xs flex items-center gap-1 mt-0.5">
            <Briefcase className="w-3 h-3" />
            {employee.role_title}
          </p>

          {/* XP bar */}
          <div className="w-full h-1 bg-deep rounded-full mt-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${xpProgress}%`, background: departmentColor }}
            />
          </div>

          <p className="text-text-secondary/60 text-[10px] mt-1 italic truncate">
            &ldquo;{employee.personality}&rdquo;
          </p>
        </div>
      </div>
    </motion.div>
  );
}
