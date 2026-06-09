import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Job } from '../types/Job';
import { searchJobs, JobSearchError, type JobSearchResult } from '../utils/jobSearch';
import { fetchJobPage, FetchBlockedError } from '../utils/fetchJobPage';

interface Props {
  onAdd: (job: Job) => void;
  existingUrls: Set<string>;
}

export function JobSearchView({ onAdd, existingUrls }: Props) {
  const [role, setRole] = useState('');
  const [country, setCountry] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<JobSearchResult[]>([]);
  const [searchedFor, setSearchedFor] = useState('');
  const [addingIndex, setAddingIndex] = useState<number | null>(null);
  const [addedUrls, setAddedUrls] = useState<Set<string>>(new Set());
  const [typeFilter, setTypeFilter] = useState<'all' | 'remote' | 'onsite'>('all');

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!role.trim() || searching) return;
    setSearching(true);
    setError('');
    setResults([]);
    setTypeFilter('all');
    const countryLabel = country.trim() || 'Worldwide';
    try {
      const found = await searchJobs(role.trim(), countryLabel);
      setResults(found);
      setSearchedFor(`${role.trim()} — ${countryLabel}`);
    } catch (err) {
      setError(err instanceof JobSearchError ? err.message : 'Something went wrong while searching.');
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(result: JobSearchResult, index: number) {
    setAddingIndex(index);
    let rawPageText: string | undefined;
    if (result.url) {
      try {
        rawPageText = await fetchJobPage(result.url);
      } catch (err) {
        if (!(err instanceof FetchBlockedError)) throw err;
      }
    }
    if (!rawPageText && result.summary) rawPageText = result.summary;

    const job: Job = {
      id: uuidv4(),
      status: 'listed',
      companyName: result.companyName,
      roleTitle: result.roleTitle,
      url: result.url || undefined,
      rawPageText,
      salaryRange: result.salaryRange || undefined,
      notes: result.summary
        ? `Found via job search for "${searchedFor}".\n\n${result.summary}`
        : `Found via job search for "${searchedFor}".`,
      dateAdded: new Date().toISOString(),
    };
    onAdd(job);
    if (result.url) setAddedUrls(prev => new Set(prev).add(result.url!));
    setAddingIndex(null);
  }

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-surface)',
    border: '1px solid rgba(255,255,255,0.08)',
    color: '#dde3ee',
    fontFamily: 'var(--font-body)',
    outline: 'none',
    transition: 'border-color 180ms ease',
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-3xl mx-auto flex flex-col gap-6">

        {/* Header */}
        <div>
          <h2 className="text-lg font-bold mb-1" style={{ fontFamily: 'var(--font-display)', color: '#e8edf5' }}>
            Search for jobs
          </h2>
          <p className="text-sm" style={{ color: '#6b7a99' }}>
            Searches <strong style={{ color: '#a5b4fc' }}>Remotive</strong> (remote) +{' '}
            <strong style={{ color: '#a5b4fc' }}>Adzuna</strong> (on-site/hybrid) — real live listings, no AI. Add{' '}
            <code style={{ color: '#c084fc', fontSize: 11 }}>VITE_ADZUNA_APP_ID</code> &amp;{' '}
            <code style={{ color: '#c084fc', fontSize: 11 }}>VITE_ADZUNA_APP_KEY</code> in{' '}
            <code style={{ color: '#c084fc', fontSize: 11 }}>.env</code> for on-site results.
          </p>
        </div>

        {/* Search form */}
        <form onSubmit={handleSearch} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-xl px-4 py-2.5 text-sm"
              style={inputStyle}
              value={role}
              onChange={e => setRole(e.target.value)}
              placeholder="Role — e.g. Frontend Engineer, Product Manager..."
              onFocus={e => (e.target.style.borderColor = 'rgba(99,102,241,0.5)')}
              onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.08)')}
            />
            <input
              className="w-44 rounded-xl px-4 py-2.5 text-sm"
              style={inputStyle}
              value={country}
              onChange={e => setCountry(e.target.value)}
              placeholder="Country (optional)"
              onFocus={e => (e.target.style.borderColor = 'rgba(99,102,241,0.5)')}
              onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.08)')}
            />
            <button
              type="submit"
              disabled={!role.trim() || searching}
              className="btn-add"
              style={{ opacity: (!role.trim() || searching) ? 0.45 : undefined, cursor: (!role.trim() || searching) ? 'not-allowed' : undefined }}
            >
              {searching ? (
                <>
                  <span className="w-3 h-3 border-2 rounded-full animate-spin" style={{ borderColor: 'rgba(255,255,255,0.3)', borderTopColor: '#fff' }} />
                  Searching…
                </>
              ) : (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                  Search
                </>
              )}
            </button>
          </div>
          <p className="text-xs" style={{ color: '#3d4a5c' }}>Leave country blank to search worldwide.</p>
        </form>

        {/* Searching state */}
        {searching && (
          <div className="flex items-center gap-2.5 text-sm" style={{ color: '#6b7a99' }}>
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#6366f1', flexShrink: 0 }} />
            Searching for &ldquo;{role.trim()}&rdquo; in {country.trim() || 'Worldwide'}&hellip;
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-sm rounded-xl p-3.5" style={{ color: '#f87171', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
            {error}
          </div>
        )}

        {/* Empty */}
        {!searching && !error && results.length === 0 && searchedFor && (
          <p className="text-sm" style={{ color: '#6b7a99' }}>No listings found for &ldquo;{searchedFor}&rdquo;. Try a different or broader role.</p>
        )}

        {/* Results */}
        {results.length > 0 && (() => {
          const remoteCount  = results.filter(r => r.type === 'remote').length;
          const onsiteCount  = results.filter(r => r.type === 'onsite').length;
          const visible      = typeFilter === 'all' ? results
                             : results.filter(r => r.type === typeFilter);

          type FilterTab = { key: typeof typeFilter; label: string; count: number; color: string };
          const tabs: FilterTab[] = [
            { key: 'all',    label: 'All',            count: results.length, color: '#a5b4fc' },
            { key: 'remote', label: '🌐 Remote',      count: remoteCount,    color: '#818cf8' },
            { key: 'onsite', label: '🏢 On-site',     count: onsiteCount,    color: '#fbbf24' },
          ];

          return (
          <div className="flex flex-col gap-3">
            {/* Filter tabs */}
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold" style={{ fontFamily: 'var(--font-display)', color: '#3d4a5c' }}>
                {visible.length} result{visible.length !== 1 ? 's' : ''} for &ldquo;{searchedFor}&rdquo;
              </p>
              <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                {tabs.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setTypeFilter(tab.key)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all"
                    style={{
                      fontFamily: 'var(--font-display)',
                      background: typeFilter === tab.key ? `${tab.color}18` : 'transparent',
                      color:      typeFilter === tab.key ? tab.color : '#3d4a5c',
                      border:     typeFilter === tab.key ? `1px solid ${tab.color}30` : '1px solid transparent',
                    }}
                  >
                    {tab.label}
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[10px]"
                      style={{
                        background: typeFilter === tab.key ? `${tab.color}20` : 'rgba(255,255,255,0.06)',
                        color:      typeFilter === tab.key ? tab.color : '#3d4a5c',
                      }}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 && (
              <p className="text-sm py-4 text-center" style={{ color: '#3d4a5c' }}>
                No {typeFilter === 'remote' ? 'remote' : 'on-site'} jobs found for this search.
              </p>
            )}

            {visible.map((r, i) => {
              // Use original index for addingIndex tracking
              const origIdx = results.indexOf(r);
              const already = !!(r.url && (existingUrls.has(r.url) || addedUrls.has(r.url)));
              const initial = (r.companyName?.[0] ?? '?').toUpperCase();
              return (
                <div
                  key={i}
                  className="rounded-2xl p-4 flex flex-col gap-2.5"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    transition: 'border-color 180ms ease',
                  }}
                  onMouseEnter={e => ((e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.13)')}
                  onMouseLeave={e => ((e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.07)')}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="company-avatar flex-shrink-0"
                      style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}
                    >
                      {initial}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm" style={{ fontFamily: 'var(--font-display)', color: '#e8edf5' }}>{r.roleTitle}</p>
                      <p className="text-xs mt-0.5" style={{ color: '#6b7a99' }}>{r.companyName}</p>
                    </div>
                    <button
                      onClick={() => handleAdd(r, origIdx)}
                      disabled={addingIndex === origIdx || already}
                      className="flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg"
                      style={{
                        fontFamily: 'var(--font-display)',
                        background: already ? 'rgba(16,185,129,0.12)' : 'rgba(99,102,241,0.18)',
                        color: already ? '#34d399' : '#a5b4fc',
                        border: already ? '1px solid rgba(16,185,129,0.25)' : '1px solid rgba(99,102,241,0.3)',
                        opacity: addingIndex === origIdx ? 0.6 : 1,
                        cursor: already ? 'default' : 'pointer',
                        transition: 'all 160ms ease',
                      }}
                    >
                      {already ? '✓ Added' : addingIndex === origIdx ? 'Adding…' : '+ Add to board'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {/* Remote / On-site badge */}
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded-full"
                      style={r.type === 'remote'
                        ? { background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }
                        : { background: 'rgba(245,158,11,0.12)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }
                      }
                    >
                      {r.type === 'remote' ? '🌐 Remote' : '🏢 On-site'}
                    </span>
                    {r.location && (
                      <span
                        className="text-xs font-medium px-2 py-0.5 rounded-full"
                        style={{ background: 'rgba(255,255,255,0.05)', color: '#6b7a99', border: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        📍 {r.location}
                      </span>
                    )}
                    {r.salaryRange && (
                      <span
                        className="text-xs font-medium px-2 py-0.5 rounded-full"
                        style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.18)' }}
                      >
                        {r.salaryRange}
                      </span>
                    )}
                  </div>
                  {r.summary && (
                    <p className="text-sm leading-relaxed" style={{ color: '#8892a4' }}>{r.summary}</p>
                  )}
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs truncate"
                      style={{ color: '#4f5b8a', transition: 'color 160ms ease' }}
                      onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = '#818cf8')}
                      onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = '#4f5b8a')}
                    >
                      ↗ {r.url}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
          );
        })()}
      </div>
    </div>
  );
}
