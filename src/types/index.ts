// ============================================
// LifeCorp — TypeScript Interfaces
// ============================================

// ---------- Database Models ----------

export interface Profile {
  id: string;
  display_name: string;
  gender: 'male' | 'female' | 'other';
  age: number;
  is_child: boolean;
  avatar_config: AvatarConfig;
  company_name: string;
  company_valuation: number;
  total_xp: number;
  current_level: number;
  energy_points: number;
  max_energy: number;
  streak_days: number;
  last_active: string | null;
  mood: Mood;
  created_at: string;
}

export interface Assistant {
  id: string;
  user_id: string;
  name: string;
  gender: 'male' | 'female' | 'other';
  personality_mode: string;
  avatar_config: AvatarConfig;
  created_at: string;
}

export interface Department {
  id: string;
  user_id: string;
  name: string;
  slug: DepartmentSlug;
  icon: string;
  color: string;
  level: number;
  total_tasks_completed: number;
  perk_unlocked: string | null;
  created_at: string;
}

export interface Employee {
  id: string;
  user_id: string;
  department_id: string;
  name: string;
  role_title: string;
  avatar_config: AvatarConfig;
  specialty: string;
  level: number;
  xp: number;
  tasks_completed: number;
  personality: string;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  employee_id: string | null;
  department_id: string;
  title: string;
  description: string | null;
  ai_strategy: string | null;
  research_context: string | null;
  status: TaskStatus;
  energy_cost: number;
  xp_reward: number;
  priority: Priority;
  due_date: string | null;
  completed_at: string | null;
  pomodoro_sessions: number;
  pomodoro_target: number;
  created_at: string;
}

export interface BuildingFloor {
  id: string;
  user_id: string;
  floor_number: number;
  department_id: string;
  style: string;
  unlocked_at: string;
}

export interface CrisisEvent {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  type: CrisisType;
  department_id: string | null;
  is_resolved: boolean;
  reward_xp: number;
  expires_at: string | null;
  created_at: string;
}

export interface DailyLog {
  id: string;
  user_id: string;
  log_date: string;
  tasks_completed: number;
  energy_spent: number;
  xp_earned: number;
  mood: string | null;
  focus_minutes: number;
  assistant_notes: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  context: string | null;
  created_at: string;
}

// ---------- Enums & Unions ----------

export type Mood = 'neutral' | 'motivated' | 'excited' | 'stressed' | 'anxious' | 'tired' | 'low' | 'frustrated';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type CrisisType = 'deadline' | 'morale' | 'opportunity' | 'challenge';

export type DepartmentSlug =
  | 'health'
  | 'finance'
  | 'learning'
  | 'creative'
  | 'social'
  | 'career'
  | 'home'
  | 'wellness';

// ---------- Avatar ----------

export interface AvatarConfig {
  skinTone?: string;
  hairStyle?: string;
  hairColor?: string;
  outfitColor?: string;
  accessory?: string;
  preset?: string;
}

// ---------- AI API Types ----------

export interface ResearchRequest {
  task: string;
  department: string;
  userAge: number;
  isChild: boolean;
}

export interface ResearchResponse {
  strategies: string[];
  tools: string[];
  estimatedMinutes: number;
  steps: string[];
  tips: string[];
  commonPitfalls: string[];
}

export type AIAction =
  | 'create_employee'
  | 'morning_standup'
  | 'weekly_board_meeting'
  | 'generate_crisis'
  | 'focus_session_coach'
  | 'detect_mood';

export interface AIRequest {
  action: AIAction;
  payload: Record<string, unknown>;
}

export interface CreateEmployeeResponse {
  name: string;
  roleTitle: string;
  personality: string;
  specialty: string;
  avatarDescription: string;
  actionPlan: string[];
  motivationalQuote: string;
  estimatedSessions: number;
}

export interface MorningStandupResponse {
  greeting: string;
  moodResponse: string;
  topPriority: string;
  suggestedSchedule: {
    taskId: string;
    employeeName: string;
    reason: string;
  }[];
  crisisAlerts: string[];
  motivationalNote: string;
}

export interface WeeklyBoardMeetingResponse {
  headline: string;
  weekInReview: string;
  topAccomplishments: string[];
  departmentReports: {
    name: string;
    grade: string;
    summary: string;
  }[];
  valuationChange: string;
  nextWeekGoals: string[];
  ceoPerformanceRating: string;
}

export interface GenerateCrisisResponse {
  title: string;
  description: string;
  type: CrisisType;
  departmentSlug: DepartmentSlug;
  actionRequired: string;
  rewardXp: number;
  expiresInHours: number;
}

export interface FocusCoachResponse {
  message: string;
  tip: string;
  encouragement: string;
}

export interface DetectMoodResponse {
  detectedMood: Mood;
  confidence: number;
  suggestedApproach: string;
}

// ---------- Game State ----------

export interface FocusSession {
  taskId: string;
  employeeId: string;
  currentSession: number;
  totalSessions: number;
  startedAt: number;
  duration: number; // in seconds (default 1500 = 25min)
  breakDuration: number; // in seconds (default 300 = 5min)
  isBreak: boolean;
  isPaused: boolean;
}

export interface GameNotification {
  id: string;
  type: 'xp' | 'level_up' | 'floor' | 'crisis' | 'achievement' | 'info';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

// ---------- Formulas ----------

export const PRIORITY_MULTIPLIER: Record<Priority, number> = {
  low: 0.5,
  medium: 1,
  high: 1.5,
  urgent: 2,
};

export const ENERGY_COSTS = {
  light: 5,
  medium: 15,
  heavy: 30,
  deep: 50,
} as const;

export const XP_PER_LEVEL = 100;
export const EMPLOYEE_LEVELS_PER_DEPT_LEVEL = 5;
export const DEPT_LEVELS_PER_FLOOR = 3;
