import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Job, JobStatus } from '../types/Job';
import { JobCard } from './JobCard';

interface Props {
  id: JobStatus;
  label: string;
  color: string;
  jobs: Job[];
  onJobClick: (job: Job) => void;
}

export function Column({ id, label, color, jobs, onJobClick }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="flex flex-col flex-1 min-w-[268px] max-w-[320px]">
      {/* Column header */}
      <div className="flex items-center gap-2 mb-3 px-1">
        <span
          className="w-2 h-2 rounded-full flex-shrink-0 dot-pulse"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }}
        />
        <span
          className="font-semibold text-sm tracking-wide"
          style={{ fontFamily: 'var(--font-display)', color: '#c8d0e0' }}
        >
          {label}
        </span>
        <span
          className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full"
          style={{
            fontFamily: 'var(--font-display)',
            background: `${color}18`,
            color: color,
            border: `1px solid ${color}30`,
          }}
        >
          {jobs.length}
        </span>
      </div>

      {/* Column body */}
      <div
        ref={setNodeRef}
        className={`kanban-col${isOver ? ' is-over' : ''} flex flex-col gap-2.5 flex-1 p-3 min-h-[200px]`}
        style={{
          borderTop: `2px solid ${color}55`,
          boxShadow: isOver ? `0 0 0 1px ${color}30 inset, 0 0 24px ${color}08` : undefined,
        }}
      >
        <SortableContext items={jobs.map(j => j.id)} strategy={verticalListSortingStrategy}>
          {jobs.map(job => (
            <JobCard key={job.id} job={job} onClick={() => onJobClick(job)} colColor={color} />
          ))}
        </SortableContext>

        {jobs.length === 0 && (
          <div
            className="flex flex-col items-center justify-center flex-1 gap-2 text-xs italic"
            style={{ color: '#3d4a5c' }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
              <rect x="3" y="3" width="18" height="18" rx="3"/>
              <line x1="12" y1="8" x2="12" y2="16"/>
              <line x1="8" y1="12" x2="16" y2="12"/>
            </svg>
            Drop jobs here
          </div>
        )}
      </div>
    </div>
  );
}
