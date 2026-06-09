import { useState, useEffect } from 'react';
import { loadResume, saveResume, clearAllData } from '../utils/storage';
import { parseResumeFile } from '../utils/parseResume';

interface Props {
  onClose: () => void;
  onDataCleared: () => void;
}

export function SettingsDrawer({ onClose, onDataCleared }: Props) {
  const [resumeStatus, setResumeStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [resumeInfo, setResumeInfo] = useState(() => {
    const text = loadResume();
    return text ? `${text.split(/\s+/).length} words loaded` : '';
  });
  const [resumeError, setResumeError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeStatus('loading');
    setResumeError('');
    try {
      const text = await parseResumeFile(file);
      saveResume(text);
      setResumeInfo(`${text.split(/\s+/).length} words loaded from ${file.name}`);
      setResumeStatus('ok');
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : 'Failed to parse file');
      setResumeStatus('error');
    }
    e.target.value = '';
  }

  function handleClearAll() {
    clearAllData();
    onDataCleared();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#1a1d2e] border border-[#2d3148] rounded-2xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#2d3148]">
          <div>
            <h2 className="text-white font-semibold text-lg" style={{ fontFamily: 'var(--font-display)' }}>
              Settings
            </h2>
            <p className="text-slate-500 text-xs mt-0.5">Manage resume and data</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-6 p-6">

          {/* Resume upload */}
          <div>
            <label className="block text-slate-400 text-xs font-medium mb-2">Resume</label>
            <p className="text-slate-500 text-xs mb-3">
              Used to generate tailored cover letters and resume bullets when you generate a Kit.
            </p>
            <label className="flex items-center gap-4 cursor-pointer rounded-xl p-4 transition-all bg-[#0f1117] border border-dashed border-indigo-500/20 hover:border-indigo-500/40">
              {/* Icon */}
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="12" y1="18" x2="12" y2="12"/>
                  <line x1="9" y1="15" x2="15" y2="15"/>
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  Upload .pdf or .docx
                </p>
                {resumeStatus === 'loading' && (
                  <p className="text-xs text-slate-500 mt-0.5">Parsing file…</p>
                )}
                {resumeStatus === 'ok' && (
                  <p className="text-xs text-emerald-400 mt-0.5">✓ {resumeInfo}</p>
                )}
                {resumeStatus === 'error' && (
                  <p className="text-xs text-red-400 mt-0.5">{resumeError}</p>
                )}
                {resumeStatus === 'idle' && resumeInfo && (
                  <p className="text-xs text-slate-500 mt-0.5">{resumeInfo}</p>
                )}
                {resumeStatus === 'idle' && !resumeInfo && (
                  <p className="text-xs text-slate-500 mt-0.5">No resume uploaded yet</p>
                )}
              </div>
              <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleResumeUpload} />
            </label>
          </div>

          {/* Danger zone */}
          <div className="border-t border-[#2d3148] pt-5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-3" style={{ fontFamily: 'var(--font-display)' }}>
              Danger Zone
            </p>
            {!confirmClear ? (
              <button
                onClick={() => setConfirmClear(true)}
                className="text-red-400 bg-red-500/8 border border-red-500/20 hover:bg-red-500/14 hover:border-red-500/35 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Clear all data
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-400" style={{ fontFamily: 'var(--font-display)' }}>Are you sure?</span>
                <button
                  onClick={handleClearAll}
                  className="px-3.5 py-1.5 rounded-lg bg-red-500 text-white text-sm font-bold transition-colors hover:bg-red-400"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Yes, clear everything
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#2d3148] text-slate-300 text-sm hover:bg-[#2d3148] transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
