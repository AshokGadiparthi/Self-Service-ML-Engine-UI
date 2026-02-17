/**
 * AI Agent Command Center - Phase 3 Action Endpoints
 * Clean, professional interface for all agent actions
 */

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Upload,
  Zap,
  PlayCircle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Loader2,
  ChevronDown,
  ChevronRight,
  FileText,
  Sparkles,
  TrendingUp,
  Activity,
  ExternalLink,
  Trophy,
} from 'lucide-react';
import { cn } from '../ui/utils';
import { toast } from 'sonner';
import LivePipelineProgress from './LivePipelineProgress';
import { useProject } from '@/contexts/ProjectContext';
import { useActiveRuns } from '@/contexts/ActiveRunsContext';
import { useDashboardSummary } from '@/hooks/useAIAgentDashboard';

const API_BASE = 'http://192.168.1.147:8000/api/v1/ai-agent';

// ============================================================================
// TYPES
// ============================================================================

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

interface HistoryRun {
  run_id: string;
  status: string;
  mode: string;
  target_column: string;
  problem_type: string;
  execution_time: number;
  created_at: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AIAgentCommandCenter() {
  const { currentProject } = useProject();
  const { data: summary, loading: summaryLoading } = useDashboardSummary();
  const { activeRuns, setActiveRuns } = useActiveRuns();
  const [recentRuns, setRecentRuns] = useState<HistoryRun[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [expandedRun, setExpandedRun] = useState<string | null>(null);

  // Fetch history on mount
  useEffect(() => {
    fetchHistory();
  }, []);

  // Poll active runs
  useEffect(() => {
    const interval = setInterval(() => {
      activeRuns.forEach((run) => {
        if (run.status === 'running' || run.status === 'pending') {
          pollRunStatus(run.run_id);
        }
      });
    }, 3000); // Poll every 3 seconds

    return () => clearInterval(interval);
  }, [activeRuns]);

  const fetchHistory = async () => {
    try {
      const response = await fetch(`${API_BASE}/history?limit=5`);
      const data = await response.json();
      setRecentRuns(data.runs || []);
      
      // ✅ FIX: Initialize active runs from pending/running runs in history
      const pendingOrRunning = (data.runs || []).filter(
        (run: any) => run.status === 'pending' || run.status === 'running'
      );
      
      console.log(`[CommandCenter] Found ${pendingOrRunning.length} active runs in history`);
      
      // Poll status for each pending/running run
      pendingOrRunning.forEach((run: any) => {
        pollRunStatus(run.run_id);
      });
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const pollRunStatus = async (runId: string) => {
    try {
      const response = await fetch(`${API_BASE}/status/${runId}`);
      const data = await response.json();
      
      // 🛡️ FILTER: Only apply project_id checks if the run is NOT already in activeRuns
      // (we trust runs we created ourselves)
      const existingRun = activeRuns.find((r) => r.run_id === runId);
      
      if (!existingRun) {
        // Only filter orphaned/cross-project runs if we didn't create them
        if (!data.project_id) {
          console.warn(`[CommandCenter] ⚠️ Ignoring orphaned run ${runId} (no project_id)`);
          return;
        }
        
        // Only show runs from the current project
        if (currentProject && data.project_id !== currentProject.id) {
          console.warn(`[CommandCenter] ⚠️ Ignoring run ${runId} from different project`);
          return;
        }
      }
      
      console.log(`[CommandCenter] Polled run ${runId}:`, {
        status: data.status,
        current_step: data.current_step,
        progress: data.progress,
        completed_steps: data.completed_steps,
        total_steps: data.total_steps,
      });
      
      setActiveRuns((prev) => {
        const exists = prev.find((r) => r.run_id === runId);
        if (exists) {
          // Preserve project_id from existing run if backend doesn't return it
          const updatedRun = {
            ...data,
            project_id: data.project_id || exists.project_id,
          };
          return prev.map((r) => (r.run_id === runId ? updatedRun : r));
        } else {
          return [...prev, data];
        }
      });

      // Remove from active if completed/failed
      if (data.status === 'completed' || data.status === 'failed') {
        console.log(`[CommandCenter] Run ${runId} finished, removing in 5s`);
        
        // ✅ Show success notification with link to Model Registry
        if (data.status === 'completed') {
          toast.success(
            '🎉 Auto-ML completed! Model registered successfully. Check the Model Registry to view your trained models.',
            { duration: 10000 }
          );
        } else {
          toast.error(
            'Auto-ML pipeline failed. Check the logs for details.',
            { duration: 8000 }
          );
        }
        
        setTimeout(() => {
          setActiveRuns((prev) => prev.filter((r) => r.run_id !== runId));
          fetchHistory(); // Refresh history
        }, 5000); // Keep showing for 5 seconds
      }
    } catch (error) {
      console.error('Failed to poll run status:', error);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!currentProject) {
      toast.error('Please select a project first');
      return;
    }
    
    console.log('[CommandCenter] 🚀 Starting file upload:', {
      fileName: file.name,
      fileSize: file.size,
      projectId: currentProject.id,
      projectName: currentProject.name,
    });
    
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', 'suggest');
      formData.append('project_name', currentProject.name); // ✅ FIX: Backend expects project_name, not project_id!
      formData.append('target_column', ''); // Empty for suggest mode
      formData.append('config', ''); // Empty config

      console.log('[CommandCenter] 📤 Sending POST to:', `${API_BASE}/auto-ml`);
      
      const response = await fetch(`${API_BASE}/auto-ml`, {
        method: 'POST',
        body: formData,
      });

      console.log('[CommandCenter] 📥 Response status:', response.status);
      
      const data = await response.json();
      
      console.log('[CommandCenter] 📦 Response data:', data);
      
      if (data.run_id) {
        console.log('[CommandCenter] ✅ Auto-ML started! Run ID:', data.run_id);
        toast.success('Auto-ML started successfully!');
        
        // ✅ FIX: Immediately add to activeRuns with project_id from context
        // This prevents it from being filtered out before the first poll
        const initialRun: RunStatus = {
          run_id: data.run_id,
          status: data.status || 'pending',
          mode: data.mode || 'suggest',
          current_step: 'Initializing...',
          progress: 0,
          project_id: currentProject.id, // ✅ Use project_id from context
          target_column: '',
          problem_type: '',
          total_steps: 7,
          completed_steps: 0,
          failed_steps: 0,
          steps_log: [],
          execution_time: 0,
          created_at: new Date().toISOString(),
        };
        
        console.log('[CommandCenter] 📌 Adding initial run to activeRuns:', initialRun);
        setActiveRuns((prev) => [...prev, initialRun]);
        
        // Now start polling
        console.log('[CommandCenter] 🔄 Starting to poll run:', data.run_id);
        pollRunStatus(data.run_id);
      } else {
        console.warn('[CommandCenter] ⚠️ No run_id in response:', data);
        toast.error('Auto-ML started but no run_id returned');
      }
    } catch (error) {
      console.error('[CommandCenter] ❌ Upload failed:', error);
      toast.error('Failed to start Auto-ML');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDiagnose = async (jobId: string) => {
    try {
      const response = await fetch(`${API_BASE}/diagnose/${jobId}`, {
        method: 'POST',
      });
      const data = await response.json();
      toast.success('Diagnosis complete!');
      console.log('Diagnosis:', data);
    } catch (error) {
      toast.error('Failed to diagnose job');
      console.error(error);
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-6">
      <div className="space-y-6">
        {/* Header Section */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Autonomous ML Pipeline Orchestration
          </h2>
          <p className="text-sm text-gray-600">
            Drop a CSV file and let AI handle the entire ML workflow
          </p>
        </div>

        {/* Large KPI Cards Grid */}
        <div className="grid grid-cols-5 gap-4">
          <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-lg bg-gray-50">
                  <Activity className="w-5 h-5 text-gray-600" />
                </div>
                <div className="text-sm font-medium text-gray-600">Runs</div>
              </div>
              <div className="text-3xl font-bold text-gray-900">{recentRuns.length}</div>
              <div className="text-xs text-gray-500 mt-1">Total executions</div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-lg bg-blue-50">
                  <Loader2 className={cn('w-5 h-5 text-blue-600', activeRuns.length > 0 && 'animate-spin')} />
                </div>
                <div className="text-sm font-medium text-blue-600">Active</div>
              </div>
              <div className="text-3xl font-bold text-blue-600">{activeRuns.length}</div>
              <div className="text-xs text-gray-500 mt-1">Running now</div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-lg bg-green-50">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
                <div className="text-sm font-medium text-green-600">Success</div>
              </div>
              <div className="text-3xl font-bold text-green-600">{calculateSuccessRate(recentRuns)}%</div>
              <div className="text-xs text-gray-500 mt-1">Success rate</div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-lg bg-amber-50">
                  <Trophy className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-sm font-medium text-amber-600">Best</div>
              </div>
              {summaryLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-gray-400 mt-2" />
              ) : summary && summary.models?.best_accuracy ? (
                <>
                  <div className="text-3xl font-bold text-amber-600">
                    {(summary.models.best_accuracy * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-500 mt-1 truncate">{summary.models.best_algorithm}</div>
                </>
              ) : (
                <>
                  <div className="text-3xl font-bold text-gray-400">—</div>
                  <div className="text-xs text-gray-500 mt-1">No data yet</div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-lg bg-violet-50">
                  <Clock className="w-5 h-5 text-violet-600" />
                </div>
                <div className="text-sm font-medium text-violet-600">Avg Time</div>
              </div>
              <div className="text-3xl font-bold text-violet-600">{calculateAvgTime(recentRuns)}s</div>
              <div className="text-xs text-gray-500 mt-1">Per pipeline</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Action Area - Compact Grid */}
        <div className="grid grid-cols-12 gap-4">
          {/* Left: Primary Actions */}
          <div className="col-span-5">
            <UploadCard onFileUpload={handleFileUpload} isUploading={isUploading} />
          </div>

          {/* Right: Live Activity */}
          <div className="col-span-7">
            <Card className="border-gray-200 shadow-sm h-full">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-violet-600" />
                    <CardTitle className="text-base font-semibold">Live Activity</CardTitle>
                  </div>
                  {activeRuns.length > 0 && (
                    <Badge className="bg-blue-100 text-blue-700 border-0">
                      {activeRuns.length} active
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {activeRuns.length === 0 ? (
                  <EmptyState />
                ) : (
                  <div className="space-y-4">
                    {activeRuns.map((run) => (
                      <LivePipelineProgress
                        key={run.run_id}
                        runId={run.run_id}
                        projectName={run.target_column || 'Auto-ML Run'}
                        onComplete={() => {
                          fetchHistory();
                          setTimeout(() => {
                            setActiveRuns((prev) => prev.filter((r) => r.run_id !== run.run_id));
                          }, 3000);
                        }}
                        onDiagnose={handleDiagnose}
                        collapsed={false}
                      />
                    ))}
                  </div>
                )}

                {/* Recent Runs */}
                {recentRuns.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-gray-700">Recent Runs</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-violet-600 hover:text-violet-700 h-auto p-0"
                      >
                        View All <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {recentRuns.slice(0, 3).map((run) => (
                        <RecentRunCard key={run.run_id} run={run} />
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function UploadCard({ onFileUpload, isUploading }: any) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      onFileUpload(file);
    } else {
      toast.error('Please upload a CSV file');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-600" />
          <CardTitle className="text-base font-semibold">Auto-ML</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            'border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer',
            isDragging ? 'border-violet-500 bg-violet-50' : 'border-gray-300 hover:border-violet-400',
            isUploading && 'opacity-50 pointer-events-none'
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-upload')?.click()}
        >
          <input
            id="file-upload"
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileSelect}
          />
          {isUploading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-10 h-10 text-violet-600 animate-spin" />
              <p className="text-sm text-gray-600">Starting Auto-ML...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="p-3 rounded-full bg-violet-100">
                <Upload className="w-6 h-6 text-violet-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">
                  Drop CSV or click to upload
                </p>
                <p className="text-xs text-gray-500">AI will auto-detect target and train models</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-2">What happens next:</p>
          <ul className="space-y-1 text-xs text-gray-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-green-600" />
              Auto-detect target column
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-green-600" />
              Clean and validate data
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-green-600" />
              Train multiple algorithms
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-green-600" />
              Select best model
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentRunCard({ run }: { run: HistoryRun }) {
  const statusConfig = {
    completed: { dot: 'bg-green-500', text: 'text-green-700' },
    running: { dot: 'bg-blue-500', text: 'text-blue-700' },
    pending: { dot: 'bg-yellow-500', text: 'text-yellow-700' },
    failed: { dot: 'bg-red-500', text: 'text-red-700' },
  };

  const config = statusConfig[run.status] || { dot: 'bg-gray-400', text: 'text-gray-700' };

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-violet-300 hover:shadow-sm transition-all cursor-pointer">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className={cn('w-2 h-2 rounded-full', config.dot)} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{run.target_column || 'Auto-ML Run'}</p>
          <p className="text-xs text-gray-500 font-mono">{run.run_id.substring(0, 8)}...</p>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-semibold text-gray-900">
          {run.execution_time ? `${run.execution_time.toFixed(0)}s` : '—'}
        </p>
        <p className="text-xs text-gray-500">
          {run.created_at ? new Date(run.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
        </p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-12">
      <div className="inline-flex p-4 rounded-full bg-gray-100 mb-4">
        <PlayCircle className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-sm font-semibold text-gray-900 mb-1">No active runs</h3>
      <p className="text-sm text-gray-500">Upload a CSV file to start Auto-ML</p>
    </div>
  );
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function calculateSuccessRate(runs: HistoryRun[]): number {
  if (runs.length === 0) return 0;
  const completed = runs.filter((r) => r.status === 'completed').length;
  return Math.round((completed / runs.length) * 100);
}

function calculateAvgTime(runs: HistoryRun[]): number {
  if (runs.length === 0) return 0;
  const validRuns = runs.filter((r) => r.execution_time != null);
  if (validRuns.length === 0) return 0;
  const total = validRuns.reduce((sum, r) => sum + r.execution_time, 0);
  return Math.round(total / validRuns.length);
}