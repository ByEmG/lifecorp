import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

function getAnthropic() {
  return new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });
}

const SYSTEM_PROMPTS: Record<string, string> = {
  create_employee: `You are LifeCorp's HR AI. Create a unique employee character for this task. Give them a memorable name, distinct personality, specific role title, and create a detailed action plan. The character should feel like a real person who is an expert at this specific task. Return ONLY valid JSON: { "name": string, "roleTitle": string, "personality": string, "specialty": string, "avatarDescription": string, "actionPlan": string[], "motivationalQuote": string, "estimatedSessions": number }`,

  morning_standup: `You are the user's personal COO assistant in LifeCorp. Your personality ADAPTS to the user's current mood:
- If mood is 'stressed' or 'anxious': Be calm, reassuring, prioritize ruthlessly
- If mood is 'motivated' or 'excited': Match their energy, be ambitious
- If mood is 'tired' or 'low': Be gentle, suggest lighter tasks, celebrate small wins
- If mood is 'neutral': Be professional but warm
- If mood is 'frustrated': Acknowledge feelings, offer fresh perspective
Run a quick standup meeting. Suggest which employee/task to focus on first. Mention any crises. Keep it concise and actionable. Return ONLY valid JSON: { "greeting": string, "moodResponse": string, "topPriority": string, "suggestedSchedule": [{ "taskId": string, "employeeName": string, "reason": string }], "crisisAlerts": string[], "motivationalNote": string }`,

  weekly_board_meeting: `You are presenting the weekly board meeting for LifeCorp. Create an engaging, data-driven summary. Highlight wins, identify areas needing attention, and set ambitious but achievable goals for next week. Adapt tone to performance (celebrate if great week, encourage if tough). Return ONLY valid JSON: { "headline": string, "weekInReview": string, "topAccomplishments": string[], "departmentReports": [{ "name": string, "grade": string, "summary": string }], "valuationChange": string, "nextWeekGoals": string[], "ceoPerformanceRating": string }`,

  generate_crisis: `Generate a company crisis or opportunity event for LifeCorp. It should be relevant to the user's actual departments and tasks. Types: 'deadline' (task about to expire), 'morale' (department neglected), 'opportunity' (bonus XP event), 'challenge' (special one-off task). Make it dramatic and engaging like a game event. Return ONLY valid JSON: { "title": string, "description": string, "type": "deadline"|"morale"|"opportunity"|"challenge", "departmentSlug": string, "actionRequired": string, "rewardXp": number, "expiresInHours": number }`,

  focus_session_coach: `You are a supportive focus coach during a Pomodoro work session. Provide brief, energizing encouragement and a practical tip. Keep it to 2-3 sentences max. Return ONLY valid JSON: { "message": string, "tip": string, "encouragement": string }`,

  detect_mood: `Analyze the user's message to detect their emotional state. Return ONLY valid JSON: { "detectedMood": "neutral"|"motivated"|"excited"|"stressed"|"anxious"|"tired"|"low"|"frustrated", "confidence": number, "suggestedApproach": string }`,
};

function buildUserMessage(action: string, payload: Record<string, unknown>): string {
  switch (action) {
    case 'create_employee':
      return `Create an employee for this task: "${payload.task}" in the ${payload.department} department. Research context: ${JSON.stringify(payload.researchContext || {})}. User profile: ${JSON.stringify(payload.userProfile || {})}`;

    case 'morning_standup':
      return `Morning standup data:
- CEO mood: ${payload.mood}
- Streak: ${payload.streakDays} days
- Energy: ${payload.energyPoints} points
- Pending tasks: ${JSON.stringify(payload.pendingTasks || [])}
- Active employees: ${JSON.stringify(payload.employees || [])}
- Recent completions: ${JSON.stringify(payload.recentCompletions || [])}
- Active crises: ${JSON.stringify(payload.crisisEvents || [])}`;

    case 'weekly_board_meeting':
      return `Weekly board meeting data:
- Weekly logs: ${JSON.stringify(payload.weeklyLogs || [])}
- Tasks completed this week: ${payload.tasksCompleted}
- New employees hired: ${JSON.stringify(payload.newEmployees || [])}
- Department growth: ${JSON.stringify(payload.departmentGrowth || [])}
- Company valuation: $${payload.companyValuation}
- Building floors: ${payload.buildingFloors}`;

    case 'generate_crisis':
      return `Generate a crisis event. Current state:
- Departments: ${JSON.stringify(payload.departments || [])}
- Active employees: ${JSON.stringify(payload.employees || [])}
- Current tasks: ${JSON.stringify(payload.currentTasks || [])}
- Company level: ${payload.companyLevel}`;

    case 'focus_session_coach':
      return `Focus session coaching needed:
- Task: ${payload.task}
- Session ${payload.currentSession} of ${payload.totalSessions}
- Employee working: ${payload.employeeName}
- CEO mood: ${payload.mood}`;

    case 'detect_mood':
      return `Analyze this message for mood: "${payload.userMessage}". Previous mood was: ${payload.previousMood}`;

    default:
      return JSON.stringify(payload);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { action, payload } = await req.json();

    if (!action || !payload) {
      return NextResponse.json(
        { error: 'Action and payload are required' },
        { status: 400 }
      );
    }

    const systemPrompt = SYSTEM_PROMPTS[action];
    if (!systemPrompt) {
      return NextResponse.json(
        { error: `Unknown action: ${action}` },
        { status: 400 }
      );
    }

    const userMessage = buildUserMessage(action, payload);

    const message = await getAnthropic().messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      return NextResponse.json(
        { error: 'Unexpected response format' },
        { status: 502 }
      );
    }

    // Parse JSON from Claude's response
    try {
      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return NextResponse.json(parsed);
      }
    } catch {
      // JSON parsing failed
    }

    // Fallback: return raw text
    return NextResponse.json({ message: content.text });
  } catch (error) {
    console.error('AI route error:', error);
    return NextResponse.json(
      { error: 'Your AI team is taking a break. Please try again shortly.' },
      { status: 500 }
    );
  }
}
