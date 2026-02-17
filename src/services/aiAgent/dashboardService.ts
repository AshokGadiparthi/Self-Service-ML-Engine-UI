/**
 * AI Agent Dashboard Service
 * Service layer for AI Agent Control Center API integration
 * Backend: http://192.168.1.147:8000/api/v1/ai-agent/dashboard
 */

import { apiClient } from '../client';

const API_BASE = 'http://192.168.1.147:8000/api/v1/ai-agent/dashboard';

// ============================================================================
// TYPES (Based on Real API Responses)
// ============================================================================

export interface DashboardSummary {
  runs: {
    total: number;
    completed: number;
    failed: number;
    running: number;
    pending: number;
    success_rate: number;
    avg_execution_time_sec: number;
    today: number;
    this_week: number;
    trend_7d: Array<{
      date: string;
      day: string;
      completed: number;
      failed: number;
      total: number;
    }>;
  };
  models: {
    total_registered: number;
    total_versions: number;
    best_accuracy: number;
    best_algorithm: string;
    best_model_name: string;
    avg_accuracy: number;
    latest_model: {
      id: string;
      name: string;
      algorithm: string;
      accuracy: number;
      status: string;
      created_at: string;
    };
  };
  pipelines: {
    total_executed: number;
    completed: number;
    failed: number;
    pass_rate: number;
    avg_time_sec: number;
    slowest_pipeline: string | null;
    failure_hotspots: Array<{
      pipeline: string;
      failures: number;
    }>;
  };
  llm: {
    total_calls: number;
    total_tokens: number;
    avg_tokens_per_call: number;
    total_latency_ms: number;
    avg_latency_ms: number;
    estimated_cost_usd: number;
    calls_today: number;
    models_used: string[];
  };
  decisions: {
    total: number;
    by_type: Record<string, number>;
    avg_confidence: number;
    llm_powered: number;
    heuristic: number;
  };
  patches: {
    total: number;
    active: number;
    inactive: number;
    total_applies: number;
  };
  datasets: {
    total_processed: number;
    problem_types: Record<string, number>;
  };
  system: {
    llm_enabled: boolean;
    llm_provider: string;
    llm_model: string;
    engine_path: string;
  };
}

export interface AgentRun {
  id: string;
  status: 'completed' | 'failed' | 'running' | 'pending';
  mode: 'suggest' | 'autofix' | 'explain';
  run_type: string;
  project_id: string;
  project_name: string;
  dataset_id: string;
  model_id: string | null;
  target_column: string;
  problem_type: string;
  best_algorithm: string | null;
  best_accuracy: number | null;
  total_steps: number;
  completed_steps: number;
  failed_steps: number;
  progress: number;
  execution_time_sec: number;
  tokens_used: number;
  llm_cost_usd: number;
  decisions_count: number;
  steps_log: Array<{
    step: string;
    status: 'completed' | 'failed' | 'running' | 'pending';
    job_id: string;
    time_sec: number;
    error?: string;
  }>;
  error: string | null;
  error_stage: string | null;
  created_at: string;
  started_at: string;
  completed_at: string;
}

export interface RunsResponse {
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  runs: AgentRun[];
}

export interface RunTimeline {
  run: {
    id: string;
    status: string;
    mode: string;
    run_type: string;
    project_id: string;
    project_name: string;
    dataset_id: string;
    dataset_name: string;
    model_id: string | null;
    target_column: string;
    problem_type: string;
    best_algorithm: string | null;
    best_accuracy: number | null;
    total_steps: number;
    completed_steps: number;
    failed_steps: number;
    execution_time_sec: number;
    created_at: string;
    started_at: string;
    completed_at: string;
  };
  timeline: Array<{
    type: 'step' | 'decision';
    name?: string;
    status?: string;
    time_sec?: number;
    cumulative_sec?: number;
    job_id?: string;
    error?: string;
    id?: string;
    stage?: string;
    decision_type?: string;
    input_summary?: string;
    diagnosis?: string;
    confidence?: number;
    llm_powered?: boolean;
    model_used?: string | null;
    tokens_used?: number | null;
    latency_ms?: number | null;
    cost_usd?: number;
    created_at?: string;
  }>;
  summary: {
    total_steps: number;
    completed_steps: number;
    failed_steps: number;
    total_time_sec: number;
    total_decisions: number;
    llm_decisions: number;
    heuristic_decisions: number;
    total_tokens: number;
    llm_cost_usd: number;
  };
}

export interface AgentDecision {
  id: string;
  run_id: string;
  stage: string;
  decision_type: string;
  input_summary: string;
  diagnosis: string;
  root_cause: string | null;
  severity: string | null;
  category: string | null;
  suggested_fix: string | null;
  fix_description: string | null;
  fix_applied: boolean;
  fix_patch_id: string | null;
  confidence: number;
  outcome: string | null;
  llm_powered: boolean;
  model_used: string | null;
  tokens_used: number | null;
  latency_ms: number | null;
  cost_usd: number;
  created_at: string;
}

export interface DecisionsResponse {
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  aggregate: {
    total_tokens: number;
    total_cost_usd: number;
    avg_confidence: number;
    llm_powered: number;
    heuristic: number;
    stages: Record<string, number>;
    types: Record<string, number>;
    outcomes: Record<string, number>;
  };
  decisions: AgentDecision[];
}

export interface BenchmarksResponse {
  algorithm_leaderboard: Array<{
    algorithm: string;
    wins: number;
    avg_accuracy: number;
    avg_time_sec: number;
    datasets_count: number;
    best_accuracy: number;
    worst_accuracy: number;
  }>;
  failure_analysis: {
    by_stage: Record<string, number>;
    by_category: Record<string, number>;
    by_severity: Record<string, number>;
    most_common_errors: Array<{
      error: string;
      count: number;
    }>;
    total_failures: number;
  };
  dataset_stats: {
    total_benchmarked: number;
    by_status: Record<string, number>;
    by_problem_type: Array<{
      problem_type: string;
      count: number;
    }>;
  };
  pipeline_performance: Array<{
    pipeline: string;
    total_executions: number;
    completed: number;
    failed: number;
    success_rate: number;
    avg_time_sec: number | null;
    min_time_sec: number | null;
    max_time_sec: number | null;
  }>;
}

export interface PatchesResponse {
  total: number;
  active: number;
  inactive: number;
  total_applies: number;
  patches: Array<{
    id: string;
    patch_id: string;
    target_module: string;
    target_function: string;
    description: string;
    fix_code: string;
    active: boolean;
    confidence: number;
    safe_to_auto_apply: boolean;
    apply_count: number;
    decision_id: string;
    created_at: string;
    last_applied_at: string | null;
  }>;
}

export interface CostResponse {
  period_days: number;
  total_cost_usd: number;
  total_tokens: number;
  total_calls: number;
  avg_tokens_per_call: number;
  avg_cost_per_call_usd: number;
  daily_breakdown: Array<{
    date: string;
    tokens: number;
    cost: number;
    calls: number;
  }>;
  by_model: Array<{
    model: string;
    tokens: number;
    cost: number;
    calls: number;
    avg_latency_ms: number;
  }>;
  by_type: Array<{
    type: string;
    tokens: number;
    cost: number;
    calls: number;
  }>;
  by_stage: Array<{
    stage: string;
    tokens: number;
    cost: number;
    calls: number;
  }>;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'critical';
  issues: string[];
  llm: {
    status: string;
    enabled: boolean;
    provider: string;
    model: string;
    has_api_key: boolean;
    last_call_at: string | null;
    avg_latency_ms: number;
  };
  engine: {
    path: string;
    exists: boolean;
    has_pyproject: boolean;
  };
  database: {
    tables: Record<string, number>;
    total_rows: number;
  };
  uptime: {
    first_run_at: string | null;
    latest_run_at: string | null;
    total_runs: number;
  };
}

// ============================================================================
// SERVICE METHODS
// ============================================================================

export const dashboardService = {
  /**
   * Get dashboard summary (overview metrics)
   * GET /api/v1/ai-agent/dashboard/summary
   */
  async getSummary(): Promise<DashboardSummary> {
    const response = await fetch(`${API_BASE}/summary`);
    if (!response.ok) {
      throw new Error(`Failed to fetch summary: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get agent runs list with filters and pagination
   * GET /api/v1/ai-agent/dashboard/runs
   */
  async getRuns(params?: {
    status?: string;
    mode?: string;
    limit?: number;
    offset?: number;
  }): Promise<RunsResponse> {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.mode) queryParams.append('mode', params.mode);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());

    const url = `${API_BASE}/runs${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch runs: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get detailed run timeline with steps and decisions
   * GET /api/v1/ai-agent/dashboard/run/{run_id}/timeline
   */
  async getRunTimeline(runId: string): Promise<RunTimeline> {
    const response = await fetch(`${API_BASE}/run/${runId}/timeline`);
    if (!response.ok) {
      throw new Error(`Failed to fetch run timeline: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get agent decisions audit trail
   * GET /api/v1/ai-agent/dashboard/decisions
   */
  async getDecisions(params?: {
    stage?: string;
    type?: string;
    llm_only?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<DecisionsResponse> {
    const queryParams = new URLSearchParams();
    if (params?.stage) queryParams.append('stage', params.stage);
    if (params?.type) queryParams.append('type', params.type);
    if (params?.llm_only !== undefined) queryParams.append('llm_only', params.llm_only.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());

    const url = `${API_BASE}/decisions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch decisions: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get algorithm benchmarks and performance metrics
   * GET /api/v1/ai-agent/dashboard/benchmarks
   */
  async getBenchmarks(): Promise<BenchmarksResponse> {
    const response = await fetch(`${API_BASE}/benchmarks`);
    if (!response.ok) {
      throw new Error(`Failed to fetch benchmarks: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get active code patches
   * GET /api/v1/ai-agent/dashboard/patches
   */
  async getPatches(): Promise<PatchesResponse> {
    const response = await fetch(`${API_BASE}/patches`);
    if (!response.ok) {
      throw new Error(`Failed to fetch patches: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get LLM cost breakdown
   * GET /api/v1/ai-agent/dashboard/cost
   */
  async getCost(days: number = 7): Promise<CostResponse> {
    const response = await fetch(`${API_BASE}/cost?days=${days}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch cost: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * Get system health status
   * GET /api/v1/ai-agent/dashboard/health
   */
  async getHealth(): Promise<HealthResponse> {
    const response = await fetch(`${API_BASE}/health`);
    if (!response.ok) {
      throw new Error(`Failed to fetch health: ${response.statusText}`);
    }
    return response.json();
  },
};

// Export types
export type {
  DashboardSummary,
  AgentRun,
  RunsResponse,
  RunTimeline,
  AgentDecision,
  DecisionsResponse,
  BenchmarksResponse,
  PatchesResponse,
  CostResponse,
  HealthResponse,
};
