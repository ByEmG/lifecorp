'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ListTodo,
  Building2,
  Timer,
  Users,
  AlertTriangle,
  Menu,
  X,
  Zap,
  Trophy,
  Flame,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/focus', label: 'Focus', icon: Timer },
  { href: '/company', label: 'Company', icon: Building2 },
  { href: '/boardroom', label: 'Boardroom', icon: Users },
  { href: '/crisis', label: 'Crisis', icon: AlertTriangle },
];

export default function GameLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const profile = useGameStore((s) => s.profile);
  const crisisEvents = useGameStore((s) => s.crisisEvents);

  const unresolvedCrises = crisisEvents.filter((c) => !c.is_resolved).length;

  // Don't show sidebar on onboarding
  if (pathname === '/onboarding') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-deep flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-surface border-r border-surface-hover">
        {/* Logo */}
        <div className="p-6 border-b border-surface-hover">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-heading font-bold text-lg text-text-primary leading-tight">
                LifeCorp
              </h1>
              <p className="text-text-secondary text-xs">
                {profile?.company_name || 'Your Company'}
              </p>
            </div>
          </Link>
        </div>

        {/* Stats bar */}
        {profile && (
          <div className="px-4 py-3 border-b border-surface-hover space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-energy">
                <Zap className="w-4 h-4" />
                {profile.energy_points}/{profile.max_energy}
              </span>
              <span className="flex items-center gap-1.5 text-primary">
                <Trophy className="w-4 h-4" />
                Lv.{profile.current_level}
              </span>
              <span className="flex items-center gap-1.5 text-danger">
                <Flame className="w-4 h-4" />
                {profile.streak_days}d
              </span>
            </div>
            {/* XP bar */}
            <div className="w-full h-1.5 bg-deep rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full xp-bar-fill"
                style={{ width: `${(profile.total_xp % 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all relative ${
                  isActive
                    ? 'bg-primary/15 text-primary'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
                {item.href === '/crisis' && unresolvedCrises > 0 && (
                  <span className="absolute right-3 w-5 h-5 bg-danger rounded-full text-xs flex items-center justify-center text-white font-bold">
                    {unresolvedCrises}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User info */}
        {profile && (
          <div className="p-4 border-t border-surface-hover">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                {profile.display_name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">
                  {profile.display_name}
                </p>
                <p className="text-xs text-text-secondary">CEO</p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile bottom nav */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface border-t border-surface-hover">
        <nav className="flex justify-around py-2">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-1 px-3 relative ${
                  isActive ? 'text-primary' : 'text-text-secondary'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-[10px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-lg border-b border-surface-hover">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            <span className="font-heading font-bold text-text-primary">LifeCorp</span>
          </div>
          {profile && (
            <div className="flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 text-energy">
                <Zap className="w-3.5 h-3.5" />{profile.energy_points}
              </span>
              <span className="flex items-center gap-1 text-primary">
                <Trophy className="w-3.5 h-3.5" />Lv.{profile.current_level}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 lg:overflow-auto">
        <div className="lg:p-0 pt-14 pb-20 lg:pt-0 lg:pb-0">
          {children}
        </div>
      </main>
    </div>
  );
}
