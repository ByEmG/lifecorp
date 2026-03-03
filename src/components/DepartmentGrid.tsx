'use client';

import { motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';

export default function DepartmentGrid() {
  const departments = useGameStore((s) => s.departments);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {departments.map((dept, i) => (
        <motion.div
          key={dept.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="glass-card glass-card-hover p-4 text-center cursor-pointer"
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-2"
            style={{ background: `${dept.color}20` }}
          >
            {dept.icon}
          </div>
          <h3 className="text-sm font-medium text-text-primary truncate">{dept.name}</h3>
          <div className="flex items-center justify-center gap-2 mt-1.5">
            <span
              className="text-xs font-mono font-bold"
              style={{ color: dept.color }}
            >
              Lv.{dept.level}
            </span>
            <span className="text-text-secondary/50 text-xs">
              {dept.total_tasks_completed} tasks
            </span>
          </div>
          {/* Level bar */}
          <div className="w-full h-1 bg-deep rounded-full mt-2 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, (dept.total_tasks_completed % 5) * 20)}%`,
                background: dept.color,
              }}
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
