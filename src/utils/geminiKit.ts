import type { Kit } from '../types/Job';

const MODEL = 'openai/gpt-oss-120b:free';
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

const PROMPT = (jobText: string, resumeText: string) => `
You are an expert career coach. Analyze the job listing and the candidate's resume below, then produce a JSON response.

IMPORTANT: Return ONLY a valid JSON object — no outer code fences, no extra keys. Each value must be a Markdown-formatted string using headings (##, ###), bold (**text**), bullet lists (- item), and numbered lists (1. item) so the content is easy to read.

{
  "summary": "## Role Summary\\n\\nA concise overview of the role and what the company is looking for. Use **bold** to highlight key requirements.\\n\\n### Top Fit Signals\\n- bullet 1\\n- bullet 2\\n- bullet 3",
  "questions": "## Interview Questions\\n\\n### 1. [Question]\\n**Model answer:** ...\\n\\n### 2. [Question]\\n**Model answer:** ...\\n\\n(10 questions total, mix of technical and behavioral)",
  "skills": "## Skills to Study\\n\\n### Technical Skills\\n- skill 1\\n- skill 2\\n\\n### Tools & Platforms\\n- tool 1\\n\\n### Soft Skills\\n- skill 1",
  "companyBackground": "## Company Background\\n\\n### Overview\\n...\\n\\n### Culture & Values\\n...",
  "coverLetter": "## Cover Letter\\n\\nDear Hiring Manager,\\n\\n[Paragraph 1 — hook and role interest]\\n\\n[Paragraph 2 — relevant experience]\\n\\n[Paragraph 3 — why this company]\\n\\n[Paragraph 4 — closing]\\n\\nSincerely,\\n[Candidate]",
  "resumeBullets": "## Optimised Resume Bullets\\n\\n- **Action verb** description with measurable result\\n- **Action verb** description with measurable result\\n(4-6 bullets total)"
}

JOB LISTING:
${jobText.slice(0, 8000)}

CANDIDATE RESUME:
${resumeText.slice(0, 4000)}
`.trim();

export async function generateKit(
  jobText: string,
  resumeText: string
): Promise<Kit> {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY as string;
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    throw new Error('OpenRouter API key not set. Add VITE_OPENROUTER_API_KEY to your .env file and restart the dev server.');
  }

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'JobTracker',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: PROMPT(jobText, resumeText) }],
      }),
      signal: AbortSignal.timeout(180000),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('timeout') || msg.toLowerCase().includes('abort')) {
      throw new Error('Request timed out. The model may be busy — try again in a moment.');
    }
    throw new Error('Network error reaching OpenRouter. Check your internet connection.');
  }

  if (!res.ok) {
    let errBody = '';
    try { errBody = await res.text(); } catch { /* ignore */ }
    if (res.status === 401) throw new Error('Invalid OpenRouter API key. Check VITE_OPENROUTER_API_KEY in your .env file.');
    if (res.status === 402) throw new Error('OpenRouter account has no credits. Add credits at openrouter.ai/credits (free models may still require a funded account).');
    if (res.status === 429) throw new Error('OpenRouter rate limit reached. Wait a moment and try again.');
    if (res.status === 503 || res.status === 502) throw new Error('OpenRouter or the model is temporarily unavailable. Try again shortly.');
    throw new Error(`OpenRouter error ${res.status}: ${errBody.slice(0, 120)}`);
  }

  const data = await res.json() as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  };

  if (data.error?.message) {
    throw new Error(`OpenRouter: ${data.error.message.slice(0, 120)}`);
  }

  const raw = data.choices?.[0]?.message?.content?.trim() ?? '';
  if (!raw) throw new Error('OpenRouter returned an empty response. Try regenerating.');

  const cleaned = raw.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();

  try {
    const parsed = JSON.parse(cleaned) as Kit;
    return { ...parsed, generatedAt: new Date().toISOString() };
  } catch {
    throw new Error('Model returned unexpected format. Try regenerating.');
  }
}
