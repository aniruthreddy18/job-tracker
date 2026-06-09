import { useState } from 'react';
import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import type { Job, JobStatus } from '../types/Job';
import { COLUMNS } from '../types/Job';
import { Column } from './Column';
import { JobCard } from './JobCard';

interface Props {
  jobs: Job[];
  onJobsChange: (jobs: Job[]) => void;
  onJobClick: (job: Job) => void;
}

export function KanbanBoard({ jobs, onJobsChange, onJobClick }: Props) {
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  function getJobsByStatus(status: JobStatus) {
    return jobs.filter(j => j.status === status);
  }

  function handleDragStart(event: DragStartEvent) {
    const job = jobs.find(j => j.id === event.active.id);
    setActiveJob(job ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeJob = jobs.find(j => j.id === activeId);
    if (!activeJob) return;

    // Determine target column
    const overIsColumn = COLUMNS.some(c => c.id === overId);
    const overJob = jobs.find(j => j.id === overId);
    const targetStatus: JobStatus | undefined = overIsColumn
      ? (overId as JobStatus)
      : overJob?.status;

    if (!targetStatus || activeJob.status === targetStatus) return;

    onJobsChange(
      jobs.map(j =>
        j.id === activeId
          ? { ...j, status: targetStatus, dateStatusChanged: new Date().toISOString() }
          : j
      )
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveJob(null);
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;
    if (activeId === overId) return;

    // Reorder within same column
    const activeJob = jobs.find(j => j.id === activeId);
    const overJob = jobs.find(j => j.id === overId);

    if (activeJob && overJob && activeJob.status === overJob.status) {
      const columnJobs = getJobsByStatus(activeJob.status);
      const oldIdx = columnJobs.findIndex(j => j.id === activeId);
      const newIdx = columnJobs.findIndex(j => j.id === overId);
      const reordered = arrayMove(columnJobs, oldIdx, newIdx);

      const otherJobs = jobs.filter(j => j.status !== activeJob.status);
      onJobsChange([...otherJobs, ...reordered]);
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 items-start overflow-x-auto pb-4">
        {COLUMNS.map(col => (
          <Column
            key={col.id}
            id={col.id}
            label={col.label}
            color={col.color}
            jobs={getJobsByStatus(col.id)}
            onJobClick={onJobClick}
          />
        ))}
      </div>
      <DragOverlay>
        {activeJob && (
          <div className="rotate-2 opacity-90">
            <JobCard job={activeJob} onClick={() => {}} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
