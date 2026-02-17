/**
 * Active Runs Context
 * Persists active ML pipeline runs across navigation
 */

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface RunStatus {
  run_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  mode: string;
  current_step: string;
  progress: number;
  project_id: string;
  target_column: string;
  problem_type: string;
  total_steps: number;
  completed_steps: number;
  failed_steps: number;
  steps_log: Array<{
    step: string;
    status: string;
    job_id: string;
    time_sec: number;
    error?: string;
  }>;
  execution_time: number;
  created_at: string;
}

interface ActiveRunsContextType {
  activeRuns: RunStatus[];
  setActiveRuns: React.Dispatch<React.SetStateAction<RunStatus[]>>;
  addRun: (run: RunStatus) => void;
  updateRun: (runId: string, run: RunStatus) => void;
  removeRun: (runId: string) => void;
  clearCompleted: () => void;
}

const ActiveRunsContext = createContext<ActiveRunsContextType | undefined>(undefined);

export function ActiveRunsProvider({ children }: { children: ReactNode }) {
  const [activeRuns, setActiveRuns] = useState<RunStatus[]>(() => {
    // Restore from localStorage on mount
    const saved = localStorage.getItem('activeRuns');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  // Persist to localStorage whenever activeRuns changes
  useEffect(() => {
    localStorage.setItem('activeRuns', JSON.stringify(activeRuns));
  }, [activeRuns]);

  const addRun = (run: RunStatus) => {
    setActiveRuns((prev) => {
      const exists = prev.find((r) => r.run_id === run.run_id);
      if (exists) {
        return prev; // Don't add duplicates
      }
      return [...prev, run];
    });
  };

  const updateRun = (runId: string, run: RunStatus) => {
    setActiveRuns((prev) => {
      const exists = prev.find((r) => r.run_id === runId);
      if (exists) {
        return prev.map((r) => (r.run_id === runId ? run : r));
      } else {
        return [...prev, run];
      }
    });
  };

  const removeRun = (runId: string) => {
    setActiveRuns((prev) => prev.filter((r) => r.run_id !== runId));
  };

  const clearCompleted = () => {
    setActiveRuns((prev) =>
      prev.filter((r) => r.status !== 'completed' && r.status !== 'failed')
    );
  };

  return (
    <ActiveRunsContext.Provider
      value={{ activeRuns, setActiveRuns, addRun, updateRun, removeRun, clearCompleted }}
    >
      {children}
    </ActiveRunsContext.Provider>
  );
}

export function useActiveRuns() {
  const context = useContext(ActiveRunsContext);
  if (context === undefined) {
    throw new Error('useActiveRuns must be used within ActiveRunsProvider');
  }
  return context;
}