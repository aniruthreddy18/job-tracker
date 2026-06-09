import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Job } from '../types/Job';

interface Props {
  job: Job;
  onClick: () => void;
  colColor?: string;
}

export function JobCard({ job, onClick, colColor = '#6366f1' }: Props) {
  const [hovered, setHovered] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: job.id });

  const dateStr = new Date(job.dateAdded).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const initial = (job.companyName?.[0] ?? '?').toUpperCase();
  const baseTransform = CSS.Transform.toString(transform);

  const style: React.CSSProperties = {
    transform: hovered && !isDragging
      ? `${baseTransform ?? ''} translateY(-3px)`
      : (baseTransform ?? undefined),
    transition: isDragging ? transition : `${transition ?? ''}, transform 180ms cubic-bezier(0.34,1.4,0.64,1), box-shadow 200ms ease`,
    opacity: isDragging ? 0.35 : 1,
    borderLeft: `3px solid ${colColor}`,
    boxShadow: hovered && !isDragging
      ? `0 8px 28px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.1), 0 0 20px ${colColor}1a`
      : `0 2px 8px rgba(0,0,0,0.3)`,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="job-card p-3.5 select-none"
    >
      {/* Top row: avatar + company + kit badge */}
      <div className="flex items-start gap-2.5 mb-2.5">
        <div
          className="company-avatar flex-shrink-0"
          style={{
            background: `${colColor}22`,
            color: colColor,
            border: `1px solid ${colColor}35`,
          }}
        >
          {initial}
        </div>
        <div className="flex-1 min-w-0">
          <p
            className="text-sm font-semibold leading-snug truncate"
            style={{ fontFamily: 'var(--font-display)', color: '#e8edf5' }}
          >
            {job.companyName}
          </p>
          <p className="text-xs leading-snug truncate mt-0.5" style={{ color: '#6b7a99' }}>
            {job.roleTitle}
          </p>
        </div>
        {job.kit && (
          <span
            className="flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
            style={{
              fontFamily: 'var(--font-display)',
              background: 'rgba(168,85,247,0.12)',
              color: '#c084fc',
              border: '1px solid rgba(168,85,247,0.25)',
            }}
          >
            ✦ Kit
          </span>
        )}
      </div>

      {/* Bottom row: salary + date */}
      <div className="flex items-center gap-1.5">
        {job.salaryRange && (
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded-full"
            style={{
              background: 'rgba(16,185,129,0.1)',
              color: '#34d399',
              border: '1px solid rgba(16,185,129,0.18)',
            }}
          >
            {job.salaryRange}
          </span>
        )}
        <span className="ml-auto text-[11px]" style={{ color: '#3d4a5c' }}>
          {dateStr}
        </span>
      </div>
    </div>
  );
}
