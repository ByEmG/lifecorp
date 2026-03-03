import { create } from 'zustand';
import type {
  Profile,
  Assistant,
  Department,
  Employee,
  Task,
  BuildingFloor,
  CrisisEvent,
  FocusSession,
  GameNotification,
  Mood,
  Priority,
  PRIORITY_MULTIPLIER,
} from '@/types';

interface GameState {
  // Core data
  profile: Profile | null;
  assistant: Assistant | null;
  departments: Department[];
  employees: Employee[];
  tasks: Task[];
  floors: BuildingFloor[];
  crisisEvents: CrisisEvent[];
  notifications: GameNotification[];

  // Session state
  focusSession: FocusSession | null;
  isLoading: boolean;
  isOnboarded: boolean;

  // Actions - Profile
  setProfile: (profile: Profile) => void;
  updateMood: (mood: Mood) => void;
  addXp: (amount: number) => void;
  spendEnergy: (amount: number) => void;
  refundEnergy: (energyCost: number) => void;
  resetEnergy: () => void;
  incrementStreak: () => void;
  resetStreak: () => void;

  // Actions - Assistant
  setAssistant: (assistant: Assistant) => void;

  // Actions - Departments
  setDepartments: (departments: Department[]) => void;
  levelUpDepartment: (departmentId: string) => void;

  // Actions - Employees
  setEmployees: (employees: Employee[]) => void;
  addEmployee: (employee: Employee) => void;
  addEmployeeXp: (employeeId: string, xp: number) => void;

  // Actions - Tasks
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTaskStatus: (taskId: string, status: Task['status']) => void;
  completeTask: (taskId: string) => void;

  // Actions - Building
  setFloors: (floors: BuildingFloor[]) => void;
  addFloor: (floor: BuildingFloor) => void;

  // Actions - Crisis
  setCrisisEvents: (events: CrisisEvent[]) => void;
  addCrisisEvent: (event: CrisisEvent) => void;
  resolveCrisis: (crisisId: string) => void;

  // Actions - Focus
  startFocusSession: (session: FocusSession) => void;
  endFocusSession: () => void;
  togglePauseFocus: () => void;
  completeFocusSession: () => void;

  // Actions - Notifications
  addNotification: (notification: Omit<GameNotification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // Actions - Misc
  setLoading: (loading: boolean) => void;
  setOnboarded: (onboarded: boolean) => void;
  calculateValuation: () => number;
}

const PRIORITY_MULTIPLIER_MAP: Record<Priority, number> = {
  low: 0.5,
  medium: 1,
  high: 1.5,
  urgent: 2,
};

export const useGameStore = create<GameState>((set, get) => ({
  // Initial state
  profile: null,
  assistant: null,
  departments: [],
  employees: [],
  tasks: [],
  floors: [],
  crisisEvents: [],
  notifications: [],
  focusSession: null,
  isLoading: false,
  isOnboarded: false,

  // Profile actions
  setProfile: (profile) => set({ profile }),

  updateMood: (mood) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, mood } : null,
    })),

  addXp: (amount) =>
    set((state) => {
      if (!state.profile) return {};
      const newXp = state.profile.total_xp + amount;
      const newLevel = Math.floor(newXp / 100) + 1;
      return {
        profile: {
          ...state.profile,
          total_xp: newXp,
          current_level: newLevel,
        },
      };
    }),

  spendEnergy: (amount) =>
    set((state) => {
      if (!state.profile) return {};
      const newEnergy = Math.max(0, state.profile.energy_points - amount);
      return {
        profile: { ...state.profile, energy_points: newEnergy },
      };
    }),

  refundEnergy: (energyCost) =>
    set((state) => {
      if (!state.profile) return {};
      const refund = Math.ceil(energyCost * 0.2);
      const newEnergy = Math.min(
        state.profile.max_energy,
        state.profile.energy_points + refund
      );
      return {
        profile: { ...state.profile, energy_points: newEnergy },
      };
    }),

  resetEnergy: () =>
    set((state) => {
      if (!state.profile) return {};
      let maxEnergy = 100;
      // Health dept level 3: +10
      const healthDept = state.departments.find((d) => d.slug === 'health');
      if (healthDept && healthDept.level >= 3) maxEnergy += 10;
      // Wellness dept level 5: +20
      const wellnessDept = state.departments.find((d) => d.slug === 'wellness');
      if (wellnessDept && wellnessDept.level >= 5) maxEnergy += 20;
      // Streak bonuses
      if (state.profile.streak_days >= 30) maxEnergy += 30;
      else if (state.profile.streak_days >= 7) maxEnergy += 15;

      return {
        profile: {
          ...state.profile,
          energy_points: maxEnergy,
          max_energy: maxEnergy,
        },
      };
    }),

  incrementStreak: () =>
    set((state) => ({
      profile: state.profile
        ? { ...state.profile, streak_days: state.profile.streak_days + 1 }
        : null,
    })),

  resetStreak: () =>
    set((state) => ({
      profile: state.profile
        ? { ...state.profile, streak_days: 0 }
        : null,
    })),

  // Assistant actions
  setAssistant: (assistant) => set({ assistant }),

  // Department actions
  setDepartments: (departments) => set({ departments }),

  levelUpDepartment: (departmentId) =>
    set((state) => ({
      departments: state.departments.map((d) =>
        d.id === departmentId ? { ...d, level: d.level + 1 } : d
      ),
    })),

  // Employee actions
  setEmployees: (employees) => set({ employees }),

  addEmployee: (employee) =>
    set((state) => ({ employees: [...state.employees, employee] })),

  addEmployeeXp: (employeeId, xp) =>
    set((state) => ({
      employees: state.employees.map((e) => {
        if (e.id !== employeeId) return e;
        const newXp = e.xp + xp;
        const newLevel = Math.floor(newXp / 100) + 1;
        return { ...e, xp: newXp, level: newLevel };
      }),
    })),

  // Task actions
  setTasks: (tasks) => set({ tasks }),

  addTask: (task) =>
    set((state) => ({ tasks: [...state.tasks, task] })),

  updateTaskStatus: (taskId, status) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === taskId ? { ...t, status } : t
      ),
    })),

  completeTask: (taskId) => {
    const state = get();
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || !state.profile) return;

    const streakBonus = Math.min(1.6, 1 + state.profile.streak_days * 0.02);
    const priorityMult = PRIORITY_MULTIPLIER_MAP[task.priority];
    const xpGained = Math.round(task.xp_reward * priorityMult * streakBonus);

    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status: 'completed' as const, completed_at: new Date().toISOString() }
          : t
      ),
    }));

    // Award XP
    get().addXp(xpGained);
    // Refund energy
    get().refundEnergy(task.energy_cost);
    // Award employee XP
    if (task.employee_id) {
      get().addEmployeeXp(task.employee_id, xpGained);
    }

    // Notification
    get().addNotification({
      type: 'xp',
      title: 'Task Complete!',
      message: `+${xpGained} XP earned`,
    });
  },

  // Building actions
  setFloors: (floors) => set({ floors }),

  addFloor: (floor) =>
    set((state) => {
      const newFloors = [...state.floors, floor];
      state.addNotification({
        type: 'floor',
        title: 'New Floor Built!',
        message: `Floor ${floor.floor_number} construction complete!`,
      });
      return { floors: newFloors };
    }),

  // Crisis actions
  setCrisisEvents: (events) => set({ crisisEvents: events }),

  addCrisisEvent: (event) =>
    set((state) => {
      state.addNotification({
        type: 'crisis',
        title: event.title,
        message: event.description || 'A new crisis requires your attention!',
      });
      return { crisisEvents: [...state.crisisEvents, event] };
    }),

  resolveCrisis: (crisisId) => {
    const state = get();
    const crisis = state.crisisEvents.find((c) => c.id === crisisId);
    if (!crisis) return;

    set((s) => ({
      crisisEvents: s.crisisEvents.map((c) =>
        c.id === crisisId ? { ...c, is_resolved: true } : c
      ),
    }));

    get().addXp(crisis.reward_xp);
    get().addNotification({
      type: 'achievement',
      title: 'Crisis Resolved!',
      message: `+${crisis.reward_xp} XP bonus earned`,
    });
  },

  // Focus actions
  startFocusSession: (session) => set({ focusSession: session }),

  endFocusSession: () => set({ focusSession: null }),

  togglePauseFocus: () =>
    set((state) => ({
      focusSession: state.focusSession
        ? { ...state.focusSession, isPaused: !state.focusSession.isPaused }
        : null,
    })),

  completeFocusSession: () => {
    const state = get();
    if (!state.focusSession) return;

    const newSession = state.focusSession.currentSession + 1;
    const isTaskDone = newSession >= state.focusSession.totalSessions;

    if (isTaskDone) {
      get().completeTask(state.focusSession.taskId);
      set({ focusSession: null });
    } else {
      set({
        focusSession: {
          ...state.focusSession,
          currentSession: newSession,
          isBreak: true,
        },
      });
    }
  },

  // Notification actions
  addNotification: (notification) =>
    set((state) => ({
      notifications: [
        {
          ...notification,
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          read: false,
        },
        ...state.notifications,
      ],
    })),

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),

  clearNotifications: () => set({ notifications: [] }),

  // Misc
  setLoading: (loading) => set({ isLoading: loading }),
  setOnboarded: (onboarded) => set({ isOnboarded: onboarded }),

  calculateValuation: () => {
    const state = get();
    const totalEmployees = state.employees.length;
    const totalFloors = state.floors.length;
    const streakDays = state.profile?.streak_days || 0;
    const deptLevelSum = state.departments.reduce((sum, d) => sum + d.level, 0);
    const totalTasksCompleted = state.tasks.filter(
      (t) => t.status === 'completed'
    ).length;

    return (
      totalEmployees * 1000 +
      totalFloors * 5000 +
      streakDays * 500 +
      deptLevelSum * 2000 +
      totalTasksCompleted * 100
    );
  },
}));
