import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabase();

  try {
    // Get all profiles
    const { data: profiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, energy_points, max_energy, streak_days, last_active');

    if (fetchError) throw fetchError;
    if (!profiles || profiles.length === 0) {
      return NextResponse.json({ message: 'No profiles to update' });
    }

    const today = new Date().toISOString().split('T')[0];
    let resetCount = 0;
    let streakResetCount = 0;

    for (const profile of profiles) {
      const lastActive = profile.last_active
        ? new Date(profile.last_active).toISOString().split('T')[0]
        : null;

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      // Check if user was active yesterday for streak
      const wasActiveYesterday = lastActive === yesterdayStr;
      const wasActiveToday = lastActive === today;

      const updates: Record<string, unknown> = {
        energy_points: profile.max_energy, // Reset energy to max
      };

      // If they weren't active yesterday or today, reset streak
      if (!wasActiveYesterday && !wasActiveToday) {
        updates.streak_days = 0;
        streakResetCount++;
      }

      await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile.id);

      resetCount++;
    }

    // Create daily log entries for yesterday
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    for (const profile of profiles) {
      // Count tasks completed yesterday
      const { count: tasksCompleted } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('status', 'completed')
        .gte('completed_at', `${yesterdayStr}T00:00:00`)
        .lt('completed_at', `${new Date().toISOString().split('T')[0]}T00:00:00`);

      // Only create log if there was activity
      if (tasksCompleted && tasksCompleted > 0) {
        const energySpent = profile.max_energy - profile.energy_points;

        await supabase.from('daily_logs').upsert({
          user_id: profile.id,
          log_date: yesterdayStr,
          tasks_completed: tasksCompleted,
          energy_spent: energySpent > 0 ? energySpent : 0,
          xp_earned: 0,
          focus_minutes: 0,
        }, {
          onConflict: 'user_id,log_date',
        });
      }
    }

    return NextResponse.json({
      success: true,
      energyReset: resetCount,
      streaksReset: streakResetCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Energy reset cron error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
