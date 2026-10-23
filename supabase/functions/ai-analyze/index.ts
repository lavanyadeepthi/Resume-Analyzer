import "@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

interface CandidatePayload {
  fullName: string;
  skills: string[];
  yearsExperience: number;
  rawText?: string;
}

interface JobPayload {
  title: string;
  requiredSkills: string[];
  description: string;
  minExperienceYears?: number;
}

function extractJsonObject(raw: string): { rationale?: unknown; questions?: unknown } | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { candidate, job, apiKey, model } = (await req.json()) as {
      candidate?: CandidatePayload;
      job?: JobPayload;
      apiKey?: string;
      model?: string;
    };
    const openRouterApiKey = (apiKey || Deno.env.get('OPENROUTER_API_KEY') || '').trim();

    if (!candidate || !job) {
      return new Response(JSON.stringify({ error: 'Candidate and job are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const skills = Array.isArray(candidate.skills) ? candidate.skills : [];
    const reqSkills = Array.isArray(job.requiredSkills) ? job.requiredSkills : [];

    let rationale = '';
    let questions: string[] = [];
    let source: 'openrouter' | 'fallback' = 'fallback';
    let warning: string | undefined;

    if (openRouterApiKey) {
      try {
        const selectedModel = model || 'openai/gpt-4o-mini';
        const resumeSnippet = candidate.rawText ? candidate.rawText.slice(0, 2500) : 'Not provided';

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openRouterApiKey}`,
            'HTTP-Referer': new URL(req.url).origin,
            'X-Title': 'TalentFit AI Resume Scoring'
          },
          body: JSON.stringify({
            model: selectedModel,
            temperature: 0.3,
            messages: [
              {
                role: 'system',
                content:
                  'You are a senior technical recruiter. Respond ONLY with valid JSON containing two keys: "rationale" (concise 2-3 sentence assessment string) and "questions" (array of 3 specific technical interview question strings).'
              },
              {
                role: 'user',
                content: `Assess candidate "${candidate.fullName}" for role "${job.title}".
Candidate Experience: ${candidate.yearsExperience} years
Candidate Skills: ${skills.join(', ')}
Resume Excerpt: ${resumeSnippet}

Role Required Skills: ${reqSkills.join(', ')}
Role Min Experience: ${job.minExperienceYears ?? 0} years
Role Description: ${job.description.slice(0, 1500)}`
              }
            ]
          })
        });

        if (!response.ok) {
          const errBody = await response.text();
          throw new Error(`OpenRouter HTTP ${response.status}: ${errBody.slice(0, 200)}`);
        }

        const data = await response.json();
        const content: string | undefined = data.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('OpenRouter returned empty completion');
        }

        const parsed = extractJsonObject(content);
        if (parsed && typeof parsed.rationale === 'string' && Array.isArray(parsed.questions)) {
          rationale = parsed.rationale;
          questions = parsed.questions.filter((q): q is string => typeof q === 'string' && q.trim().length > 0);
          source = 'openrouter';
        } else {
          rationale = content.trim();
          questions = [
            `Walk through a production system you built using ${skills[0] || reqSkills[0] || 'your core stack'}.`,
            `How do you evaluate trade-offs when scaling services for ${job.title}?`
          ];
          source = 'openrouter';
        }
      } catch (err) {
        warning = err instanceof Error ? err.message : 'OpenRouter request failed';
        console.warn('OpenRouter API call failed, using fallback:', warning);
      }
    }

    if (!rationale) {
      const matched = reqSkills.filter((rs) =>
        skills.some((cs) => cs.toLowerCase().includes(rs.toLowerCase()) || rs.toLowerCase().includes(cs.toLowerCase()))
      );
      const missing = reqSkills.filter((rs) => !matched.includes(rs));
      rationale = `${candidate.fullName} brings ${candidate.yearsExperience} years of experience${
        matched.length > 0 ? ` with verified strengths in ${matched.slice(0, 4).join(', ')}` : ''
      }.${missing.length > 0 ? ` Areas to probe: ${missing.slice(0, 3).join(', ')}.` : ''}`;
      questions = [
        `Walk through a recent architecture decision you made using ${matched[0] || skills[0] || 'TypeScript'}.`,
        missing[0]
          ? `What is your hands-on familiarity with ${missing[0]}, and how would you apply it here?`
          : `How do you ensure code quality and performance across production deployments?`
      ];
    }

    return new Response(JSON.stringify({ rationale, questions, source, warning }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error in AI analysis:', error);
    return new Response(JSON.stringify({ error: 'Failed to analyze resume' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
