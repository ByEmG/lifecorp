'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  Gift,
  Swords,
  Timer,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  HeartCrack,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { supabase } from '@/lib/supabase';
import type { CrisisEvent, CrisisType } from '@/types';

const CRISIS_CONFIG: Record<CrisisType, {
  icon: typeof AlertTriangle;
  color: string;
  bgColor: string;
  label: string;
}> = {
  deadline: {
    icon: Clock,
    color: 'text-danger',
    bgColor: 'bg-danger/20',
    label: 'Deadline Crisis',
  },
  morale: {
    icon: HeartCrack,
    color: 'text-energy',
    bgColor: 'bg-energy/20',
    label: 'Morale Alert',
  },
  opportunity: {
    icon: Sparkles,
    color: 'text-success',
    bgColor: 'bg-success/20',
    label: 'Opportunity',
  },
  challenge: {
    icon: Swords,
    color: 'text-primary',
    bgColor: 'bg-primary/20',
    label: 'Challenge',
  },
};

export default function CrisisPage() {
  const crisisEvents = useGameStore((s) => s.crisisEvents);
  const setCrisisEvents = useGameStore((s) => s.setCrisisEvents);
  const profile = useGameStore((s) => s.profile);
  const addXp = useGameStore((s) => s.addXp);
  const resolveCrisis = useGameStore((s) => s.resolveCrisis);

  const [resolving, setResolving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const activeCrises = crisisEvents.filter((c) => !c.is_resolved);
  const resolvedCrises = crisisEvents.filter((c) => c.is_resolved);

  useEffect(() => {
    async function loadCrises() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('crisis_events')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (data) setCrisisEvents(data);
      setLoading(false);
    }
    loadCrises();
  }, [setCrisisEvents]);

  async function handleResolve(crisis: CrisisEvent) {
    setResolving(crisis.id);

    try {
      // Update in Supabase
      await supabase
        .from('crisis_events')
        .update({ is_resolved: true })
        .eq('id', crisis.id);

      // Add XP reward
      if (crisis.reward_xp > 0) {
        addXp(crisis.reward_xp);

        // Update profile XP in DB
        if (profile) {
          await supabase
            .from('profiles')
            .update({ total_xp: profile.total_xp + crisis.reward_xp })
            .eq('id', profile.id);
        }
      }

      // Update local state
      resolveCrisis(crisis.id);
    } catch (err) {
      console.error('Error resolving crisis:', err);
    } finally {
      setResolving(null);
    }
  }

  function getTimeRemaining(expiresAt: string | null): string {
    if (!expiresAt) return 'No expiry';
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();

    if (diff <= 0) return 'Expired';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h remaining`;
    }
    return `${hours}h ${minutes}m remaining`;
  }

  function isExpired(expiresAt: string | null): boolean {
    if (!expiresAt) return false;
    return new Date(expiresAt).getTime() < Date.now();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-heading font-bold text-text-primary flex items-center gap-3">
          <AlertTriangle className="w-8 h-8 text-danger" />
          Crisis Center
        </h1>
        <p className="text-text-secondary mt-1">
          Active events, challenges, and opportunities for your company
        </p>
      </motion.div>

      {/* Active Crises */}
      <div className="mb-10">
        <h2 className="text-lg font-heading font-semibold text-text-primary mb-4 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-danger" />
          Active Events
          {activeCrises.length > 0 && (
            <span className="ml-2 w-6 h-6 bg-danger rounded-full text-xs flex items-center justify-center text-white font-bold">
              {activeCrises.length}
            </span>
          )}
        </h2>

        {activeCrises.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-success/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-xl font-heading font-semibold text-text-primary mb-2">
              All Clear!
            </h3>
            <p className="text-text-secondary">
              No active crises or events. Your company is running smoothly.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {activeCrises.map((crisis, i) => {
                const config = CRISIS_CONFIG[crisis.type];
                const CrisisIcon = config.icon;
                const expired = isExpired(crisis.expires_at);

                return (
                  <motion.div
                    key={crisis.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: i * 0.1 }}
                    className={`glass-card p-6 border-l-4 ${
                      crisis.type === 'opportunity'
                        ? 'border-l-success'
                        : crisis.type === 'challenge'
                        ? 'border-l-primary'
                        : crisis.type === 'morale'
                        ? 'border-l-energy'
                        : 'border-l-danger'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-12 h-12 rounded-xl ${config.bgColor} flex items-center justify-center shrink-0`}>
                          <CrisisIcon className={`w-6 h-6 ${config.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${config.bgColor} ${config.color}`}>
                              {config.label}
                            </span>
                            {crisis.expires_at && (
                              <span className={`text-xs flex items-center gap-1 ${expired ? 'text-danger' : 'text-text-secondary'}`}>
                                <Timer className="w-3 h-3" />
                                {getTimeRemaining(crisis.expires_at)}
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-text-primary mb-1">{crisis.title}</h3>
                          <p className="text-sm text-text-secondary mb-3">{crisis.description}</p>
                          <div className="flex items-center gap-4">
                            <span className="text-xs text-primary flex items-center gap-1">
                              <Zap className="w-3 h-3" />
                              +{crisis.reward_xp} XP reward
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleResolve(crisis)}
                        disabled={resolving === crisis.id}
                        className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shrink-0 ${
                          crisis.type === 'opportunity'
                            ? 'bg-success/20 text-success hover:bg-success/30'
                            : 'bg-primary/20 text-primary hover:bg-primary/30'
                        } disabled:opacity-50`}
                      >
                        {resolving === crisis.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : crisis.type === 'opportunity' ? (
                          'Claim'
                        ) : (
                          'Resolve'
                        )}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Resolved History */}
      {resolvedCrises.length > 0 && (
        <div>
          <h2 className="text-lg font-heading font-semibold text-text-primary mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-success" />
            Resolved Events
          </h2>
          <div className="space-y-3">
            {resolvedCrises.map((crisis) => {
              const config = CRISIS_CONFIG[crisis.type];
              const CrisisIcon = config.icon;

              return (
                <div
                  key={crisis.id}
                  className="glass-card p-4 opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${config.bgColor} flex items-center justify-center shrink-0`}>
                      <CrisisIcon className={`w-4 h-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-text-primary">{crisis.title}</h4>
                      <p className="text-xs text-text-secondary">{config.label} • +{crisis.reward_xp} XP earned</p>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
