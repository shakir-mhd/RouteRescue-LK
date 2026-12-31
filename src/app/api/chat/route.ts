export const maxDuration = 30;
export const dynamic = 'force-dynamic';

const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as const;
const MODEL_TIMEOUT_MS = 10000;

function getSafetyTipFallback(lastUserMessage: string): string | null {
  if (/\b(brakes?|braking)\b/i.test(lastUserMessage)) {
    return (
      'Rescue AI is busy. Here is a basic safety tip:\n\n' +
      '🛑 **Brake Safety Guide**:\n' +
      '• **Slow Down Gently**: Turn on hazard lights and shift to lower gears.\n' +
      '• **Stop Safely**: Pull over and stop in a safe place off the road.\n' +
      '• **Do Not Drive Again**: Do not drive again until a mechanic checks the brakes.'
    );
  }

  if (/\b(overheat(?:s|ed|ing)?|temp|temperature|smok(?:e|es|ed|ing))\b/i.test(lastUserMessage)) {
    return (
      'Rescue AI is busy. Here is a basic safety tip:\n\n' +
      '🚨 **Engine Overheating Safety Guide**:\n' +
      '• **Pull Over Safely**: Park on the road shoulder & turn off ignition immediately.\n' +
      '• **Do NOT Open Radiator Cap**: Boiling coolant under pressure causes severe burns.\n' +
      '• **Pop Hood From Inside**: Allow engine heat to vent while waiting for your mechanic.'
    );
  }

  if (/\b(batter(?:y|ies)|start(?:s|ed|ing)?|dead)\b/i.test(lastUserMessage)) {
    return (
      'Rescue AI is busy. Here is a basic safety tip:\n\n' +
      '🔋 **Battery / Starting Guide**:\n' +
      '• **Check Terminals**: Ensure clean, tight connection without corrosion.\n' +
      '• **Jumpstart Caution**: Red (+) to Positive, Black (-) to Ground/Chassis.\n' +
      '• **Dispatch Assistance**: Tap "Report Breakdown" to dispatch a mobile battery unit.'
    );
  }

  if (/\b(tires?|tyres?|flat)\b/i.test(lastUserMessage)) {
    return (
      'Rescue AI is busy. Here is a basic safety tip:\n\n' +
      '🚗 **Flat Tire Emergency Guide**:\n' +
      '• **Turn On Hazard Lights**: Ensure visibility to oncoming drivers.\n' +
      '• **Park on Level Ground**: Engage handbrake firmly before jacking vehicle.\n' +
      '• **Stay Safe**: Stand behind guardrails if on a high-speed road.'
    );
  }

  return null;
}

function buildFallbackResponse(lastUserMessage: string): Response {
  const tip = getSafetyTipFallback(lastUserMessage);
  if (tip) {
    return new Response(tip, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Rescue-Model': 'fallback',
      },
    });
  }

  return Response.json(
    { error: 'Rescue AI is busy right now. Please try again.' },
    { status: 503 }
  );
}

async function callGeminiModel(
  model: string,
  apiKey: string,
  systemPrompt: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>
): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents,
        }),
        signal: controller.signal,
      }
    );

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      console.error('Rescue AI Gemini error:', {
        model,
        httpStatus: res.status,
        googleStatus: data?.error?.status || 'UNKNOWN',
        googleMessage: data?.error?.message || res.statusText || 'Request failed',
      });
      return null;
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    const answerText = Array.isArray(parts)
      ? parts
          .filter((p: any) => p && !p.thought && typeof p.text === 'string')
          .map((p: any) => p.text)
          .join('')
          .trim()
      : '';

    if (!answerText) {
      console.error('Rescue AI Gemini error:', {
        model,
        httpStatus: res.status,
        googleStatus: 'EMPTY_RESPONSE',
        googleMessage: 'Model returned an empty answer',
      });
      return null;
    }

    return answerText;
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError';
    console.error('Rescue AI Gemini error:', {
      model,
      httpStatus: isTimeout ? 408 : 0,
      googleStatus: isTimeout ? 'TIMEOUT' : 'FETCH_ERROR',
      googleMessage: isTimeout
        ? 'Request timed out after 10 seconds'
        : err?.message || 'Request failed',
    });
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function POST(req: Request) {
  let lastUserMessage = '';

  try {
    const GEMINI_API_KEY =
      process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

    if (!GEMINI_API_KEY) {
      return Response.json(
        { error: 'Rescue AI is unavailable right now.' },
        { status: 503 }
      );
    }

    const { messages, userRole } = await req.json();

    let systemPrompt =
      'You are Rescue AI, the roadside assistant for RouteRescue LK motorists in Sri Lanka.\n' +
      'CRITICAL RESPONSE RULES:\n' +
      '1. For simple greetings (e.g. "hi", "hello", "how are you"), reply naturally in 1-2 short sentences without long disclaimers.\n' +
      '2. Only provide breakdown safety instructions if the user asks for vehicle help or reports an issue.\n' +
      '3. Keep all responses clear, complete, and easy to read on a mobile phone (maximum 3 brief bullet points, under 50 words total).\n' +
      '4. The only help button in the app is "Report Breakdown & Triage", on the Motorist Dashboard. Never invent other button names, and never say that help has already been sent.\n' +
      '5. On a highway, advise leaving the vehicle by the side away from traffic if it is safe, and waiting behind the guardrail.';

    if (userRole === 'mechanic') {
      systemPrompt =
        'You are Rescue AI, technical diagnostic technician for RouteRescue LK mechanics.\n' +
        'Keep responses concise, practical, and under 60 words unless complex diagnostics are requested.';
    } else if (userRole === 'admin') {
      systemPrompt =
        'You are Rescue AI, operations assistant for RouteRescue LK Super Admin.\n' +
        'Keep summaries executive, concise, and under 60 words.';
    }

    const validMessages = (Array.isArray(messages) ? messages : [])
      .filter((m: any) => m && typeof m.content === 'string' && m.content.trim().length > 0)
      .slice(-10);

    const lastUser = [...validMessages].reverse().find((m: any) => m.role !== 'assistant');
    lastUserMessage = (lastUser?.content || validMessages[validMessages.length - 1]?.content || '')
      .trim()
      .slice(0, 1000);

    const formattedContents = validMessages.map((m: any) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.trim().slice(0, 1000) }],
    }));

    if (formattedContents.length === 0) {
      return buildFallbackResponse('');
    }

    for (const model of MODELS) {
      const answerText = await callGeminiModel(
        model,
        GEMINI_API_KEY,
        systemPrompt,
        formattedContents
      );

      if (answerText) {
        return new Response(answerText, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'X-Rescue-Model': model,
          },
        });
      }
    }

    return buildFallbackResponse(lastUserMessage);
  } catch (err: any) {
    console.error('Rescue AI Route Error:', err?.message || 'Unexpected error');
    return buildFallbackResponse(lastUserMessage);
  }
}
