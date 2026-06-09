import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Job, JobStatus } from '../types/Job';
import { fetchJobPage, FetchBlockedError } from '../utils/fetchJobPage';

interface Props {
  onAdd: (job: Job) => void;
  onClose: () => void;
}

const STATUS_OPTIONS: { value: JobStatus; label: string }[] = [
  { value: 'listed',     label: 'Listed' },
  { value: 'applied',   label: 'Applied' },
  { value: 'inProgress',label: 'In Progress' },
  { value: 'rejected',  label: 'Rejected' },
];

export function AddJobModal({ onAdd, onClose }: Props) {
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [url, setUrl] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<JobStatus>('listed');
  const [manualText, setManualText] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState<'idle' | 'ok' | 'blocked'>('idle');
  const [fetchedText, setFetchedText] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  async function handleFetchUrl() {
    if (!url.trim()) return;
    setFetching(true);
    setFetchStatus('idle');
    try {
      const text = await fetchJobPage(url.trim());
      setFetchedText(text);
      setFetchStatus('ok');
    } catch (e) {
      if (e instanceof FetchBlockedError) {
        setFetchStatus('blocked');
        setShowManual(true);
      }
    } finally {
      setFetching(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || !roleTitle.trim()) return;
    const rawPageText = fetchedText || manualText || undefined;
    const job: Job = {
      id: uuidv4(),
      status,
      companyName: companyName.trim(),
      roleTitle: roleTitle.trim(),
      url: url.trim() || undefined,
      rawPageText,
      salaryRange: salaryRange.trim() || undefined,
      notes: notes.trim() || undefined,
      dateAdded: new Date().toISOString(),
    };
    onAdd(job);
    onClose();
  }

  const inputCls = "w-full bg-[#0f1117] border border-[#2d3148] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-[#1a1d2e] border border-[#2d3148] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#2d3148]">
          <h2 className="text-white font-semibold text-lg" style={{ fontFamily: 'var(--font-display)' }}>Add Job</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-slate-400 text-xs mb-1">Company *</label>
              <input className={inputCls} value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Acme Corp" required />
            </div>
            <div className="flex-1">
              <label className="block text-slate-400 text-xs mb-1">Role *</label>
              <input className={inputCls} value={roleTitle} onChange={e => setRoleTitle(e.target.value)} placeholder="Software Engineer" required />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-xs mb-1">Job URL</label>
            <div className="flex gap-2">
              <input
                className={`${inputCls} flex-1`}
                value={url}
                onChange={e => { setUrl(e.target.value); setFetchStatus('idle'); setFetchedText(''); setShowManual(false); }}
                placeholder="https://careers.example.com/job/123"
              />
              <button
                type="button"
                onClick={handleFetchUrl}
                disabled={!url.trim() || fetching}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm rounded-lg transition-colors flex-shrink-0"
              >
                {fetching ? '...' : 'Fetch'}
              </button>
            </div>
            {fetchStatus === 'ok' && <p className="text-emerald-400 text-xs mt-1">✓ Page fetched ({fetchedText.length} chars)</p>}
            {fetchStatus === 'blocked' && <p className="text-amber-400 text-xs mt-1">Site blocked auto-fetch — paste the job text below</p>}
          </div>

          {(showManual || fetchStatus === 'blocked') && (
            <div>
              <label className="block text-slate-400 text-xs mb-1">Paste job page text</label>
              <textarea className={`${inputCls} resize-none`} rows={5} value={manualText} onChange={e => setManualText(e.target.value)} placeholder="Copy and paste the full job description text here..." />
            </div>
          )}

          {!showManual && fetchStatus === 'idle' && (
            <button type="button" onClick={() => setShowManual(true)} className="text-slate-500 hover:text-slate-300 text-xs text-left transition-colors">
              + Manually paste job description
            </button>
          )}

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-slate-400 text-xs mb-1">Salary Range</label>
              <input className={inputCls} value={salaryRange} onChange={e => setSalaryRange(e.target.value)} placeholder="$120k–$150k" />
            </div>
            <div className="flex-1">
              <label className="block text-slate-400 text-xs mb-1">Initial Status</label>
              <select className={inputCls} value={status} onChange={e => setStatus(e.target.value as JobStatus)}>
                {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-xs mb-1">Notes</label>
            <textarea className={`${inputCls} resize-none`} rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Recruiter name, referral, key notes..." />
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-[#2d3148] text-slate-300 rounded-lg hover:bg-[#2d3148] transition-colors text-sm">
              Cancel
            </button>
            <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors text-sm font-medium">
              Add Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
