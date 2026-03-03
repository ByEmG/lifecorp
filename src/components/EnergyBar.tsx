'use client';

import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

export default function EnergyBar() {
  const profile = useGameStore((s) => s.profile);

  if (!profile) return null;

  const percentage = (profile.energy_points / profile.max_energy) * 100;
  const isLow = percentage < 20;
  const isMedium = percentage >= 20 && percentage < 50;

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Zap className={`w-5 h-5 ${isLow ? 'text-danger' : 'text-energy'}`} />
          <span className="text-sm font-medium text-text-primary">Energy</span>
        </div>
        <span className="font-mono text-sm text-text-secondary">
          {profile.energy_points}/{profile.max_energy}
        </span>
      </div>
      <div className="w-full h-3 bg-deep rounded-full overflow-hidden relative">
        {!isLow && <div className="absolute inset-0 shimmer rounded-full" />}
        <motion.div
          className={`h-full rounded-full ${
            isLow ? 'bg-danger' : isMedium ? 'bg-energy' : 'bg-secondary'
          }`}
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
      {isLow && (
        <p className="text-danger text-xs mt-1.5">Low energy! Rest or complete lighter tasks.</p>
      )}
    </div>
  );
}
