import { useState, useEffect } from 'react';
import type { Job } from '../types/Job';
import { COLUMNS } from '../types/Job';
import { generateKit } from '../utils/geminiKit';
import { loadResume } from '../utils/storage';
import { KitPanel } from './KitPanel';

interface Props {
  job: Job;
  onUpdate: (job: Job) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function JobDetailModal({ job, onUpdate, onDelete, onClose }: Props) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [editNotes, setEditNotes] = useState(job.notes ?? '');
  const [showRaw, setShowRaw] = useState(false);

  const column = COLUMNS.find(c => c.id === job.status);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  async function handleGenerateKit() {
    const resumeText = loadResume();

    if (!job.rawPageText) {
      setError('No job page text available. Edit the job to add page text.');
      return;
    }

    setGenerating(true);
    setError('');
    try {
      const kit = await generateKit(job.rawPageText, resumeText);
      onUpdate({ ...job, kit });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate kit');
    } finally {
      setGenerating(false);
    }
  }

  function handleSaveNotes() {
    onUpdate({ ...job, notes: editNotes });
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-[#1a1d2e] border border-[#2d3148] rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between p-5 border-b border-[#2d3148]">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h2 className="text-white font-semibold text-xl">{job.companyName}</h2>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: `${column?.color}22`, color: column?.color }}
              >
                {column?.label}
              </span>
            </div>
            <p className="text-slate-400 text-sm">{job.roleTitle}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors text-xl leading-none mt-1">×</button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Meta */}
          <div className="flex flex-wrap gap-3 text-sm">
            {job.salaryRange && (
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full px-3 py-1 text-xs">
                {job.salaryRange}
              </span>
            )}
            <span className="text-slate-500 text-xs self-center">
              Added {new Date(job.dateAdded).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 hover:text-indigo-300 text-xs self-center underline underline-offset-2"
              >
                View listing ↗
              </a>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-slate-400 text-xs mb-1">Notes</label>
            <div className="flex gap-2">
              <textarea
                className="flex-1 bg-[#0f1117] border border-[#2d3148] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
                rows={3}
                value={editNotes}
                onChange={e => setEditNotes(e.target.value)}
                placeholder="Your notes..."
              />
              {editNotes !== (job.notes ?? '') && (
                <button
                  onClick={handleSaveNotes}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-lg transition-colors self-start"
                >
                  Save
                </button>
              )}
            </div>
          </div>

          {/* Raw page text toggle */}
          {job.rawPageText && (
            <div>
              <button
                onClick={() => setShowRaw(v => !v)}
                className="text-slate-500 hover:text-slate-300 text-xs transition-colors"
              >
                {showRaw ? '▼ Hide' : '▶ Show'} job page text ({job.rawPageText.length} chars)
              </button>
              {showRaw && (
                <div className="mt-2 bg-[#0f1117] border border-[#2d3148] rounded-xl p-3 text-slate-500 text-xs max-h-40 overflow-y-auto whitespace-pre-wrap">
                  {job.rawPageText}
                </div>
              )}
            </div>
          )}

          {/* Kit section */}
          <div className="border-t border-[#2d3148] pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-medium text-sm">Interview Prep Kit</h3>
              <button
                onClick={handleGenerateKit}
                disabled={generating}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs rounded-lg transition-colors font-medium flex items-center gap-2"
              >
                {generating ? (
                  <>
                    <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Generating...
                  </>
                ) : job.kit ? 'Regenerate Kit' : 'Generate Kit'}
              </button>
            </div>

            {error && (
              <p className="text-red-400 text-xs mb-3 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
            )}

            {job.kit ? (
              <KitPanel kit={job.kit} />
            ) : (
              <div className="bg-[#0f1117] border border-[#2d3148] border-dashed rounded-xl p-6 text-center text-slate-500 text-sm">
                <p>No kit generated yet.</p>
                <p className="text-xs mt-1">Make sure you have job page text and your resume uploaded in Settings.</p>
              </div>
            )}
          </div>

          {/* Delete */}
          <div className="border-t border-[#2d3148] pt-4 flex justify-end">
            <button
              onClick={() => { onDelete(job.id); onClose(); }}
              className="text-red-400 hover:text-red-300 text-xs transition-colors"
            >
              Delete job
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
