import { useState } from 'react';
import type { Job } from './types/Job';
import { loadJobs, saveJobs } from './utils/storage';
import { KanbanBoard } from './components/KanbanBoard';
import { AddJobModal } from './components/AddJobModal';
import { JobDetailModal } from './components/JobDetailModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { JobSearchView } from './components/JobSearchView';

type View = 'board' | 'search';

export default function App() {
  const [jobs, setJobs] = useState<Job[]>(loadJobs);
  const [view, setView] = useState<View>('board');
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  function updateJobs(updated: Job[]) {
    setJobs(updated);
    saveJobs(updated);
  }
  function handleAddJob(job: Job)        { updateJobs([...jobs, job]); }
  function handleDeleteJob(id: string)   { updateJobs(jobs.filter(j => j.id !== id)); }
  function handleDataCleared()           { setJobs([]); setSelectedJob(null); }
  function handleUpdateJob(updated: Job) {
    updateJobs(jobs.map(j => (j.id === updated.id ? updated : j)));
    setSelectedJob(updated);
  }

  return (
    <div className="min-h-screen bg-[#0f1117] flex flex-col">
      {/* Header */}
      <header
        className="sticky top-0 z-40 flex items-center gap-4 px-6 py-0"
        style={{
          height: 60,
          background: 'rgba(7,9,15,0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 mr-auto">
          <div
            className="flex items-center justify-center rounded-xl text-white text-sm font-bold"
            style={{
              width: 34,
              height: 34,
              background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
              boxShadow: '0 0 16px rgba(99,102,241,0.4)',
              fontFamily: 'var(--font-display)',
            }}
          >
            JT
          </div>
          <span
            className="gradient-text text-lg font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            JobTracker
          </span>
        </div>

        {/* Board / Search tabs */}
        <nav className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <button className={`nav-pill${view === 'board' ? ' active' : ''}`} onClick={() => setView('board')}>
            Board
          </button>
          <button className={`nav-pill${view === 'search' ? ' active' : ''}`} onClick={() => setView('search')}>
            Search
          </button>
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2.5 py-1 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.05)',
              color: '#6b7a99',
              border: '1px solid rgba(255,255,255,0.07)',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
            }}
          >
            {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
          </span>

          <button
            onClick={() => setShowSettings(true)}
            title="Settings"
            className="flex items-center justify-center rounded-xl transition-all"
            style={{
              width: 36,
              height: 36,
              color: '#6b7a99',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.color = '#c4cde0';
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.12)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.color = '#6b7a99';
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.06)';
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </button>

          <button className="btn-add" onClick={() => setShowAdd(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Job
          </button>
        </div>
      </header>

      {/* Main view */}
      {view === 'board' ? (
        <main className="flex-1 p-6 overflow-x-auto">
          <KanbanBoard jobs={jobs} onJobsChange={updateJobs} onJobClick={setSelectedJob} />
        </main>
      ) : (
        <JobSearchView
          onAdd={handleAddJob}
          existingUrls={new Set(jobs.map(j => j.url).filter((u): u is string => !!u))}
        />
      )}

      {/* Modals */}
      {showAdd && <AddJobModal onAdd={handleAddJob} onClose={() => setShowAdd(false)} />}

      {selectedJob && (
        <JobDetailModal
          job={jobs.find(j => j.id === selectedJob.id) ?? selectedJob}
          onUpdate={handleUpdateJob}
          onDelete={handleDeleteJob}
          onClose={() => setSelectedJob(null)}
        />
      )}

      {showSettings && (
        <SettingsDrawer onClose={() => setShowSettings(false)} onDataCleared={handleDataCleared} />
      )}
    </div>
  );
}
