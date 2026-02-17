/**
 * AI Agent Dashboard with Sidebar Navigation
 * Includes Command Center + Analytics tabs
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Activity,
  AlertCircle,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  Play,
  Sparkles,
  Target,
  Trophy,
  XCircle,
  Upload,
  BarChart3,
  History,
} from 'lucide-react';
import { cn } from '../ui/utils';
import {
  useDashboardSummary,
  useAgentRuns,
  useAgentDecisions,
  useBenchmarks,
} from '@/hooks/useAIAgentDashboard';
import { AIAgentCommandCenter } from './AIAgentCommandCenter';

export function AIAgentDashboard() {
  const [selectedView, setSelectedView] = useState<'command-center' | 'runs' | 'decisions' | 'benchmarks'>('command-center');

  const { data: summary, loading: summaryLoading } = useDashboardSummary();
  const { data: runsData, loading: runsLoading } = useAgentRuns({ limit: 20 });
  const { data: decisionsData, loading: decisionsLoading } = useAgentDecisions({ limit: 10 });
  const { data: benchmarksData, loading: benchmarksLoading } = useBenchmarks();

  if (summaryLoading && selectedView !== 'command-center') {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
      </div>
    );
  }

  return (
    <div className="h-full bg-white flex">
      {/* Sidebar Navigation */}
      <div className="w-56 border-r border-gray-200 bg-gray-50/50 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Brain className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">AI Agent</h2>
              <p className="text-xs text-gray-500">Control Center</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <button
            onClick={() => setSelectedView('command-center')}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              selectedView === 'command-center'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:bg-white/60 hover:text-gray-900'
            )}
          >
            <Upload className="w-4 h-4" />
            Command Center
          </button>

          <div className="pt-2 pb-1">
            <div className="px-3 py-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Analytics</p>
            </div>
          </div>

          <button
            onClick={() => setSelectedView('runs')}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              selectedView === 'runs'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:bg-white/60 hover:text-gray-900'
            )}
          >
            <Play className="w-4 h-4" />
            Agent Runs
          </button>

          <button
            onClick={() => setSelectedView('decisions')}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              selectedView === 'decisions'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:bg-white/60 hover:text-gray-900'
            )}
          >
            <Sparkles className="w-4 h-4" />
            AI Decisions
          </button>

          <button
            onClick={() => setSelectedView('benchmarks')}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              selectedView === 'benchmarks'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:bg-white/60 hover:text-gray-900'
            )}
          >
            <BarChart3 className="w-4 h-4" />
            Benchmarks
          </button>
        </nav>

        {summary && (
          <div className="p-3 border-t border-gray-200">
            <div className="px-3 py-2 rounded-lg bg-violet-50 border border-violet-200">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs font-medium text-gray-700">LLM Active</span>
              </div>
              <div className="text-xs text-gray-600">
                <div className="flex justify-between mb-1">
                  <span>Cost</span>
                  <span className="font-semibold">${summary.llm.estimated_cost_usd.toFixed(3)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tokens</span>
                  <span className="font-semibold">{(summary.llm.total_tokens / 1000).toFixed(1)}K</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Content Area - No duplicate header */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          {selectedView === 'command-center' && <AIAgentCommandCenter />}
          {selectedView === 'runs' && (
            <>
              <div className="px-8 py-5 border-b border-gray-200 bg-white">
                <h1 className="text-2xl font-semibold text-gray-900">Agent Runs</h1>
                <p className="text-sm text-gray-500 mt-1">Monitor pipeline executions</p>
              </div>
              <RunsContent runs={runsData?.runs || []} loading={runsLoading} />
            </>
          )}
          {selectedView === 'decisions' && (
            <>
              <div className="px-8 py-5 border-b border-gray-200 bg-white">
                <h1 className="text-2xl font-semibold text-gray-900">AI Decisions</h1>
                <p className="text-sm text-gray-500 mt-1">Audit trail of AI decisions</p>
              </div>
              <DecisionsContent decisions={decisionsData?.decisions || []} loading={decisionsLoading} />
            </>
          )}
          {selectedView === 'benchmarks' && (
            <>
              <div className="px-8 py-5 border-b border-gray-200 bg-white">
                <h1 className="text-2xl font-semibold text-gray-900">Benchmarks</h1>
                <p className="text-sm text-gray-500 mt-1">Algorithm performance</p>
              </div>
              <BenchmarksContent data={benchmarksData} loading={benchmarksLoading} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function RunsContent({ runs, loading }: any) {
  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  
  return (
    <div className="max-w-7xl mx-auto px-8 py-6">
      <div className="space-y-4">
        {runs.map((run: any) => (
          <DetailedRunCard key={run.id} run={run} />
        ))}
      </div>
    </div>
  );
}

function DecisionsContent({ decisions, loading }: any) {
  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  
  return (
    <div className="max-w-7xl mx-auto px-8 py-6">
      <div className="space-y-4">
        {decisions.map((decision: any) => (
          <DetailedDecisionCard key={decision.id} decision={decision} />
        ))}
      </div>
    </div>
  );
}

function BenchmarksContent({ data, loading }: any) {
  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-violet-600" /></div>;
  if (!data || data.pipeline_performance.length === 0) {
    return <div className="text-center text-gray-500 py-12">No benchmark data available</div>;
  }
  
  return (
    <div className="max-w-5xl mx-auto px-8 py-6">
      <Card className="border-gray-200 shadow-sm">
        <CardHeader>
          <CardTitle>Pipeline Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {data.pipeline_performance.map((pipeline: any) => (
              <PipelineRow key={pipeline.pipeline} pipeline={pipeline} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DetailedRunCard({ run }: any) {
  const statusConfig: any = {
    completed: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
    failed: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
    running: { icon: Loader2, color: 'text-blue-600', bg: 'bg-blue-50', spin: true },
    pending: { icon: Clock, color: 'text-gray-500', bg: 'bg-gray-50' },
  };

  // ✅ FIX: Add fallback for unknown status
  const config = statusConfig[run.status] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3">
            <div className={cn('p-2 rounded-lg', config.bg)}>
              <Icon className={cn('w-4 h-4', config.color, config.spin && 'animate-spin')} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-base font-semibold text-gray-900">{run.project_name}</h3>
                <Badge variant="outline" className="text-xs">{run.mode}</Badge>
              </div>
              <p className="text-sm text-gray-500 font-mono">{run.id}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-4 mb-4">
          <div>
            <div className="text-xs text-gray-500 mb-1">Target</div>
            <div className="text-sm font-medium text-gray-900">{run.target_column || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Algorithm</div>
            <div className="text-sm font-medium text-gray-900">{run.best_algorithm || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Accuracy</div>
            <div className="text-sm font-medium text-gray-900">
              {run.best_accuracy ? `${(run.best_accuracy * 100).toFixed(1)}%` : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Duration</div>
            <div className="text-sm font-medium text-gray-900">
              {run.execution_time_sec != null ? `${run.execution_time_sec.toFixed(1)}s` : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Tokens</div>
            <div className="text-sm font-medium text-gray-900">
              {run.tokens_used != null ? run.tokens_used.toLocaleString() : '—'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full',
                run.status === 'completed' ? 'bg-green-500' : 
                run.status === 'running' ? 'bg-blue-500' : 
                run.status === 'failed' ? 'bg-red-500' : 'bg-gray-400'
              )}
              style={{ width: `${run.progress}%` }}
            />
          </div>
          <span className="text-xs text-gray-500 font-medium">
            {run.completed_steps}/{run.total_steps}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function DetailedDecisionCard({ decision }: any) {
  return (
    <Card className="border-gray-200 shadow-sm">
      <CardContent className="pt-6">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-violet-50">
            <Sparkles className="w-4 h-4 text-violet-600" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="text-xs">{decision.decision_type}</Badge>
              <Badge variant="outline" className="text-xs">{decision.stage}</Badge>
            </div>
            <p className="text-sm text-gray-900 leading-relaxed mb-3">{decision.diagnosis}</p>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span>{(decision.confidence * 100).toFixed(0)}% confidence</span>
              {decision.llm_powered && decision.model_used && (
                <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-700">{decision.model_used}</span>
              )}
              {decision.tokens_used > 0 && <span>{decision.tokens_used} tokens</span>}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PipelineRow({ pipeline }: any) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50">
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-900">{pipeline.pipeline}</span>
          <span className="text-sm text-gray-600">{pipeline.success_rate.toFixed(1)}% success</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div
            className={cn('h-full rounded-full', pipeline.success_rate >= 75 ? 'bg-green-500' : 'bg-amber-500')}
            style={{ width: `${pipeline.success_rate}%` }}
          />
        </div>
      </div>
      <div className="ml-4 text-xs text-gray-500">
        {pipeline.completed}/{pipeline.total_executions} runs
      </div>
    </div>
  );
}