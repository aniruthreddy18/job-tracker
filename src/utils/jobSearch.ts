/**
 * Job search — combines two live sources:
 *   1. Remotive public API  → real remote jobs, no key needed
 *   2. Adzuna API           → real on-site/hybrid jobs, needs VITE_ADZUNA_APP_ID + VITE_ADZUNA_APP_KEY
 */

const REMOTIVE_API = 'https://remotive.com/api/remote-jobs';
const ADZUNA_BASE  = 'https://api.adzuna.com/v1/api/jobs';

export interface JobSearchResult {
  companyName: string;
  roleTitle: string;
  url?: string;
  salaryRange?: string;
  summary?: string;
  location?: string;
  type: 'remote' | 'onsite';
  publishedAt?: string; // ISO string for sorting
}

export class JobSearchError extends Error {}

// ── Country → Adzuna country code map ────────────────────────────────────────
const COUNTRY_MAP: Record<string, string> = {
  'india': 'in', 'in': 'in',
  'united states': 'us', 'usa': 'us', 'us': 'us', 'america': 'us',
  'united kingdom': 'gb', 'uk': 'gb', 'england': 'gb', 'britain': 'gb',
  'australia': 'au', 'au': 'au',
  'canada': 'ca', 'ca': 'ca',
  'germany': 'de', 'de': 'de',
  'france': 'fr', 'fr': 'fr',
  'singapore': 'sg', 'sg': 'sg',
  'new zealand': 'nz', 'nz': 'nz',
  'south africa': 'za', 'za': 'za',
  'netherlands': 'nl', 'nl': 'nl',
  'poland': 'pl', 'pl': 'pl',
  'brazil': 'br', 'br': 'br',
  'austria': 'at', 'at': 'at',
  'spain': 'es', 'es': 'es',
  'italy': 'it', 'it': 'it',
  'uae': 'ae', 'dubai': 'ae',
  'mexico': 'mx', 'mx': 'mx',
  'argentina': 'ar', 'ar': 'ar',
};

function getAdzunaCode(country: string): string | null {
  return COUNTRY_MAP[country.toLowerCase().trim()] ?? null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function htmlToSummary(html: string, maxLen = 220): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const text = (doc.body?.innerText ?? '').replace(/\s{2,}/g, ' ').trim();
  return text.length > maxLen ? text.slice(0, maxLen).trimEnd() + '…' : text;
}

function salaryStr(min?: number, max?: number, currency?: string): string | undefined {
  if (!min && !max) return undefined;
  const fmt = (n: number) =>
    n >= 1000 ? `${currency ?? ''}${Math.round(n / 1000)}k` : `${currency ?? ''}${n}`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `${fmt(min)}+`;
  return undefined;
}

// ── Remotive ─────────────────────────────────────────────────────────────────
interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  salary: string;
  candidate_required_location: string;
  description: string;
  publication_date: string;
}

async function fetchRemote(role: string, country: string): Promise<JobSearchResult[]> {
  const isWorldwide = !country || country.toLowerCase() === 'worldwide';
  const apiUrl = `${REMOTIVE_API}?search=${encodeURIComponent(role)}&limit=20`;

  let jobs: RemotiveJob[] = [];
  try {
    // Try direct first (Remotive allows CORS)
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(12000) });
    if (res.ok) {
      const data = await res.json() as { jobs: RemotiveJob[] };
      jobs = data.jobs ?? [];
    }
  } catch {
    // Fallback: CORS proxy
    try {
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(apiUrl)}`;
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(18000) });
      if (res.ok) {
        const wrapper = await res.json() as { contents?: string };
        const data = JSON.parse(wrapper.contents ?? '{}') as { jobs: RemotiveJob[] };
        jobs = data.jobs ?? [];
      }
    } catch { /* ignore — Adzuna results will still show */ }
  }

  // Filter by location
  if (!isWorldwide) {
    const needle = country.toLowerCase();
    const strict = jobs.filter(j => {
      const loc = (j.candidate_required_location ?? '').toLowerCase();
      return loc.includes(needle) || loc.includes('worldwide') || loc.includes('remote') || loc === '';
    });
    if (strict.length > 0) jobs = strict;
  }

  return jobs.slice(0, 8).map(j => ({
    companyName: j.company_name ?? 'Unknown',
    roleTitle:   j.title ?? 'Unknown Role',
    url:         j.url || undefined,
    salaryRange: j.salary?.trim() || undefined,
    summary:     j.description ? htmlToSummary(j.description) : undefined,
    location:    j.candidate_required_location?.trim() || 'Remote',
    type:        'remote' as const,
    publishedAt: j.publication_date,
  }));
}

// ── Adzuna ────────────────────────────────────────────────────────────────────
interface AdzunaJob {
  id: string;
  redirect_url: string;
  title: string;
  company: { display_name: string };
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  location: { display_name: string };
  description: string;
  created: string;
}

/** Fetch from a URL trying multiple CORS strategies in sequence. */
async function fetchWithProxies(url: string): Promise<unknown> {
  // 1 — Direct fetch (works if the API sets CORS headers)
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (res.ok) return await res.json();
  } catch { /* try next */ }

  // 2 — corsproxy.io
  try {
    const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) return await res.json();
  } catch { /* try next */ }

  // 3 — allorigins.win (wraps response in { contents: "..." })
  try {
    const res = await fetch(
      `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
      { signal: AbortSignal.timeout(18000) },
    );
    if (res.ok) {
      const wrapper = await res.json() as { contents?: string };
      return JSON.parse(wrapper.contents ?? '{}');
    }
  } catch { /* all proxies failed */ }

  return null;
}

async function fetchOnsite(role: string, countryCode: string): Promise<JobSearchResult[]> {
  const appId  = import.meta.env.VITE_ADZUNA_APP_ID as string | undefined;
  const appKey = import.meta.env.VITE_ADZUNA_APP_KEY as string | undefined;

  if (!appId || !appKey || appId === 'your_app_id_here') return [];

  const params = new URLSearchParams({
    app_id:           appId,
    app_key:          appKey,
    results_per_page: '10',
    what:             role,
    sort_by:          'date',
  });

  const apiUrl = `${ADZUNA_BASE}/${countryCode}/search/1?${params}`;

  let data: unknown = null;
  try {
    data = await fetchWithProxies(apiUrl);
  } catch { return []; }

  if (!data || typeof data !== 'object') return [];
  const jobs: AdzunaJob[] = (data as { results?: AdzunaJob[] }).results ?? [];

  return jobs.map(j => ({
    companyName: j.company?.display_name ?? 'Unknown',
    roleTitle:   j.title ?? 'Unknown Role',
    url:         j.redirect_url || undefined,
    salaryRange: salaryStr(j.salary_min, j.salary_max, j.currency),
    summary:     j.description ? htmlToSummary(j.description) : undefined,
    location:    j.location?.display_name || 'On-site',
    type:        'onsite' as const,
    publishedAt: j.created,
  }));
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function searchJobs(role: string, country: string): Promise<JobSearchResult[]> {
  const isWorldwide = !country || country.toLowerCase() === 'worldwide';
  const adzunaCode = isWorldwide ? null : getAdzunaCode(country);

  // Build Adzuna fetch(es): worldwide → search top 3 markets in parallel; specific country → one call
  let onsitePromise: Promise<JobSearchResult[]>;
  if (isWorldwide) {
    // Search US, GB, IN simultaneously and flatten
    onsitePromise = Promise.all([
      fetchOnsite(role, 'us'),
      fetchOnsite(role, 'gb'),
      fetchOnsite(role, 'in'),
    ]).then(arrays => arrays.flat());
  } else if (adzunaCode) {
    onsitePromise = fetchOnsite(role, adzunaCode);
  } else {
    onsitePromise = Promise.resolve([]);
  }

  // Run remote + on-site in parallel
  const [remoteJobs, onsiteJobs] = await Promise.all([
    fetchRemote(role, country),
    onsitePromise,
  ]);

  // Merge and sort by published date, newest first
  const combined = [...remoteJobs, ...onsiteJobs].sort((a, b) => {
    if (!a.publishedAt) return 1;
    if (!b.publishedAt) return -1;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  if (combined.length === 0) {
    throw new JobSearchError(
      'No jobs found. Try a broader role title, or check that your Adzuna keys are set in .env.'
    );
  }

  return combined;
}
