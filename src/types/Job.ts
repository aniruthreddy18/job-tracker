export type JobStatus = 'listed' | 'applied' | 'inProgress' | 'rejected';

export interface Kit {
  summary?: string;
  questions?: string;
  skills?: string;
  companyBackground?: string;
  coverLetter?: string;
  resumeBullets?: string;
  generatedAt?: string;
}

export interface Job {
  id: string;
  status: JobStatus;
  companyName: string;
  roleTitle: string;
  url?: string;
  rawPageText?: string;
  salaryRange?: string;
  notes?: string;
  dateAdded: string;
  dateStatusChanged?: string;
  kit?: Kit;
}

export const COLUMNS: { id: JobStatus; label: string; color: string }[] = [
  { id: 'listed',     label: 'Listed',      color: '#6366f1' },
  { id: 'applied',    label: 'Applied',     color: '#f59e0b' },
  { id: 'inProgress', label: 'In Progress', color: '#10b981' },
  { id: 'rejected',   label: 'Rejected',    color: '#ef4444' },
];
