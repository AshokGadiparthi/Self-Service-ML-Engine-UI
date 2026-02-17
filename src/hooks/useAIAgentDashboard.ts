/**
 * AI Agent Dashboard Hooks
 * Custom React hooks for AI Agent Dashboard data fetching
 */

import { useState, useEffect } from 'react';
import { dashboardService } from '@/services/aiAgent/dashboardService';
import type {
  DashboardSummary,
  RunsResponse,
  RunTimeline,
  DecisionsResponse,
  BenchmarksResponse,
  PatchesResponse,
  CostResponse,
  HealthResponse,
} from '@/services/aiAgent/dashboardService';

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to fetch dashboard summary
 */
export function useDashboardSummary() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const summary = await dashboardService.getSummary();
      setData(summary);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch dashboard summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, []);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch agent runs
 */
export function useAgentRuns(params?: {
  status?: string;
  mode?: string;
  limit?: number;
  offset?: number;
}) {
  const [data, setData] = useState<RunsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const runs = await dashboardService.getRuns(params);
      setData(runs);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch agent runs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, [params?.status, params?.mode, params?.limit, params?.offset]);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch run timeline
 */
export function useRunTimeline(runId: string | null) {
  const [data, setData] = useState<RunTimeline | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    if (!runId) return;

    try {
      setLoading(true);
      setError(null);
      const timeline = await dashboardService.getRunTimeline(runId);
      setData(timeline);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch run timeline:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (runId) {
      refetch();
    } else {
      setData(null);
    }
  }, [runId]);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch agent decisions
 */
export function useAgentDecisions(params?: {
  stage?: string;
  type?: string;
  llm_only?: boolean;
  limit?: number;
  offset?: number;
}) {
  const [data, setData] = useState<DecisionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const decisions = await dashboardService.getDecisions(params);
      setData(decisions);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch decisions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, [params?.stage, params?.type, params?.llm_only, params?.limit, params?.offset]);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch algorithm benchmarks
 */
export function useBenchmarks() {
  const [data, setData] = useState<BenchmarksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const benchmarks = await dashboardService.getBenchmarks();
      setData(benchmarks);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch benchmarks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, []);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch code patches
 */
export function usePatches() {
  const [data, setData] = useState<PatchesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const patches = await dashboardService.getPatches();
      setData(patches);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch patches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, []);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch LLM cost data
 */
export function useCost(days: number = 7) {
  const [data, setData] = useState<CostResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const cost = await dashboardService.getCost(days);
      setData(cost);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch cost:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, [days]);

  return { data, loading, error, refetch };
}

/**
 * Hook to fetch system health (with auto-refresh)
 */
export function useHealth(refreshInterval?: number) {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      const health = await dashboardService.getHealth();
      setData(health);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to fetch health:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();

    // Auto-refresh if interval provided
    if (refreshInterval) {
      const interval = setInterval(refetch, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval]);

  return { data, loading, error, refetch };
}
