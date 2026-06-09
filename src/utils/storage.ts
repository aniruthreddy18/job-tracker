import type { Job } from '../types/Job';

const JOBS_KEY = 'jt_jobs';
const RESUME_KEY = 'jt_resume';

export function loadJobs(): Job[] {
  try {
    const raw = localStorage.getItem(JOBS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveJobs(jobs: Job[]): void {
  localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
}

export function loadResume(): string {
  return localStorage.getItem(RESUME_KEY) ?? '';
}

export function saveResume(text: string): void {
  localStorage.setItem(RESUME_KEY, text);
}

export function clearAllData(): void {
  localStorage.removeItem(JOBS_KEY);
  localStorage.removeItem(RESUME_KEY);
}
