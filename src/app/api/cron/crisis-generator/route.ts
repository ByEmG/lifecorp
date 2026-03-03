import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import Anthropic from '@anthropic-ai/sdk';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

function getAnthropic() {
  return new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });
}

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabase();
  const anthropic = getAnthropic();

  try {
    // Get active profiles with their departments
    const { data: profiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, display_name, company_name, streak_days, current_level');

    if (fetchError) throw fetchError;
    if (!profiles || profiles.length === 0) {
      return NextResponse.json({ message: 'No active profiles' });
    }

    let crisisCount = 0;

    for (const profile of profiles) {
      // Check if user already has too many active crises (max 3)
      const { count: activeCrises } = await supabase
        .from('crisis_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('is_resolved', false);

      if (activeCrises && activeCrises >= 3) continue;

      // Random chance to generate crisis (40% per day)
      if (Math.random() > 0.4) continue;

      // Get user's departments
      const { data: departments } = await supabase
        .from('departments')
        .select('id, name, slug, level, total_tasks_completed')
        .eq('user_id', profile.id);

      if (!departments || departments.length === 0) continue;

      // Get pending tasks
      const { data: pendingTasks } = await supabase
        .from('tasks')
        .select('id, title, department_id, priority, status')
        .eq('user_id', profile.id)
        .eq('status', 'pending')
        .limit(5);

      try {
        const message = await anthropic.messages.create({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 500,
          system: `Generate a company crisis or opportunity event for LifeCorp. It should be relevant to the user's actual departments and tasks. Types: 'deadline' (task about to expire), 'morale' (department neglected), 'opportunity' (bonus XP event), 'challenge' (special one-off task). Make it dramatic and engaging like a game event. Return ONLY valid JSON: { "title": string, "description": string, "type": "deadline"|"morale"|"opportunity"|"challenge", "departmentSlug": string, "actionRequired": string, "rewardXp": number, "expiresInHours": number }`,
          messages: [
            {
              role: 'user',
              content: `Generate a crisis/event for:
- Company: ${profile.company_name}
- CEO Level: ${profile.current_level}
- Streak: ${profile.streak_days} days
- Departments: ${JSON.stringify(departments.map((d) => ({ name: d.name, slug: d.slug, level: d.level, tasks: d.total_tasks_completed })))}
- Pending tasks: ${JSON.stringify(pendingTasks?.map((t) => t.title) || [])}
Prefer 'opportunity' type 40%, 'challenge' 30%, 'morale' 20%, 'deadline' 10%.`,
            },
          ],
        });

        const textBlock = message.content.find((c) => c.type === 'text');
        if (!textBlock || textBlock.type !== 'text') continue;

        // Parse JSON from response
        const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) continue;

        const crisisData = JSON.parse(jsonMatch[0]);

        // Find the matching department
        const targetDept = departments.find(
          (d) => d.slug === crisisData.departmentSlug
        );

        // Calculate expiry
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + (crisisData.expiresInHours || 24));

        // Insert crisis
        await supabase.from('crisis_events').insert({
          user_id: profile.id,
          title: crisisData.title,
          description: crisisData.description,
          type: crisisData.type,
          department_id: targetDept?.id || null,
          is_resolved: false,
          reward_xp: crisisData.rewardXp || 25,
          expires_at: expiresAt.toISOString(),
        });

        crisisCount++;
      } catch (aiError) {
        console.error(`AI error for user ${profile.id}:`, aiError);
        continue;
      }
    }

    return NextResponse.json({
      success: true,
      crisesGenerated: crisisCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Crisis generator cron error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
