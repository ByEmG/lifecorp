import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { task, department, userAge, isChild } = await req.json();

    if (!task || !department) {
      return NextResponse.json(
        { error: 'Task and department are required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.PERPLEXITY_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Perplexity API key not configured' },
        { status: 500 }
      );
    }

    let systemPrompt = `You are a productivity research assistant. Given a task, research and return the most effective strategies, tools, time estimates, and step-by-step approaches to accomplish it efficiently. Be specific and actionable. Format as JSON with fields: { "strategies": string[], "tools": string[], "estimatedMinutes": number, "steps": string[], "tips": string[], "commonPitfalls": string[] }`;

    if (isChild) {
      systemPrompt += ' Ensure all content is age-appropriate for children.';
    }

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Research the best approach for this task in the "${department}" category: "${task}". The user is ${userAge} years old.`,
          },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Perplexity API error:', errorText);
      return NextResponse.json(
        { error: 'Research service temporarily unavailable' },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: 'No research results returned' },
        { status: 502 }
      );
    }

    // Try to parse JSON from the response
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return NextResponse.json(parsed);
      }
    } catch {
      // If JSON parsing fails, return structured fallback
    }

    return NextResponse.json({
      strategies: [content],
      tools: [],
      estimatedMinutes: 30,
      steps: ['Review the research and begin working on the task'],
      tips: [],
      commonPitfalls: [],
    });
  } catch (error) {
    console.error('Research route error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
