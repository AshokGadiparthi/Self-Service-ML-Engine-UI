/**
 * GenAI ML Agent Engine - React Hook
 * Custom hook for easy agent integration with React components
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { agentService } from '../services/agent/agentService';
import type {
  InsightRequest,
  InsightResponse,
  AskRequest,
  AskResponse,
  ValidateRequest,
  ValidateResponse,
  RecommendRequest,
  RecommendResponse,
  ReadinessResponse,
  ConversationMessage,
  ScreenType,
  LLMUsage,
  ActionType,
} from '../services/agent/types';

// ============================================================================
// HOOK: useInsights
// ============================================================================

export interface UseInsightsOptions {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  user_id?: string;
  use_llm?: LLMUsage;
  extra?: Record<string, any>;
  enabled?: boolean;
  refetchOnMount?: boolean;
}

export function useInsights(options: UseInsightsOptions) {
  const [data, setData] = useState<InsightResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const isMountedRef = useRef(false);

  const fetchInsights = useCallback(async () => {
    if (!options.enabled) return;

    setLoading(true);
    setError(null);

    try {
      const response = await agentService.getInsights({
        screen: options.screen,
        dataset_id: options.dataset_id,
        project_id: options.project_id,
        model_id: options.model_id,
        user_id: options.user_id,
        use_llm: options.use_llm || 'auto',
        extra: options.extra,
      });
      setData(response);
    } catch (err: any) {
      setError(err);
      console.error('[useInsights] Error:', err);
    } finally {
      setLoading(false);
    }
  }, [
    options.enabled,
    options.screen,
    options.dataset_id,
    options.project_id,
    options.model_id,
    options.user_id,
    options.use_llm,
    JSON.stringify(options.extra),
  ]);

  useEffect(() => {
    if (options.enabled !== false) {
      if (options.refetchOnMount !== false || !isMountedRef.current) {
        fetchInsights();
        isMountedRef.current = true;
      }
    }
  }, [fetchInsights, options.refetchOnMount]);

  return {
    insights: data?.insights || [],
    patterns: data?.patterns || [],
    recommendations: data?.recommendations || {},
    counts: data?.counts || { critical: 0, warning: 0, total: 0, patterns: 0 },
    contextSummary: data?.context_summary,
    advice: data?.advice,
    source: data?.source,
    timing: data?.timing,
    loading,
    error,
    refetch: fetchInsights,
  };
}

// ============================================================================
// HOOK: useAIChat
// ============================================================================

export function useAIChat(options: {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  user_id?: string;
  use_llm?: LLMUsage;
}) {
  const [conversation, setConversation] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastResponse, setLastResponse] = useState<AskResponse | null>(null);

  const ask = useCallback(
    async (question: string) => {
      if (!question.trim()) return;

      setLoading(true);
      setError(null);

      // Add user message immediately
      const userMessage: ConversationMessage = { role: 'user', content: question };
      setConversation((prev) => [...prev, userMessage]);

      try {
        const response = await agentService.ask({
          screen: options.screen,
          question,
          dataset_id: options.dataset_id,
          project_id: options.project_id,
          model_id: options.model_id,
          user_id: options.user_id,
          use_llm: options.use_llm || 'always',
          conversation_history: conversation,
        });

        // Add assistant response
        const assistantMessage: ConversationMessage = {
          role: 'assistant',
          content: response.answer,
        };
        setConversation((prev) => [...prev, assistantMessage]);
        setLastResponse(response);
      } catch (err: any) {
        setError(err);
        console.error('[useAIChat] Error:', err);
        // Remove the user message on error
        setConversation((prev) => prev.slice(0, -1));
      } finally {
        setLoading(false);
      }
    },
    [
      options.screen,
      options.dataset_id,
      options.project_id,
      options.model_id,
      options.user_id,
      options.use_llm,
      conversation,
    ]
  );

  const clear = useCallback(() => {
    setConversation([]);
    setLastResponse(null);
    setError(null);
  }, []);

  return {
    conversation,
    loading,
    error,
    ask,
    clear,
    followUpQuestions: lastResponse?.follow_up_questions || [],
    supportingInsights: lastResponse?.supporting_insights || [],
  };
}

// ============================================================================
// HOOK: useValidation
// ============================================================================

export function useValidation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [result, setResult] = useState<ValidateResponse | null>(null);

  const validate = useCallback(async (params: ValidateRequest) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await agentService.validate(params);
      setResult(response);
      return response;
    } catch (err: any) {
      setError(err);
      console.error('[useValidation] Error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    validate,
    loading,
    error,
    result,
    canProceed: result?.can_proceed ?? null,
    blockers: result?.blockers || [],
    warnings: result?.warnings || [],
  };
}

// ============================================================================
// HOOK: useRecommendations
// ============================================================================

export function useRecommendations(options: {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  extra?: Record<string, any>;
  enabled?: boolean;
}) {
  const [data, setData] = useState<RecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchRecommendations = useCallback(async () => {
    if (!options.enabled) return;

    setLoading(true);
    setError(null);

    try {
      const response = await agentService.recommend({
        screen: options.screen,
        dataset_id: options.dataset_id,
        project_id: options.project_id,
        model_id: options.model_id,
        extra: options.extra,
      });
      setData(response);
    } catch (err: any) {
      setError(err);
      console.error('[useRecommendations] Error:', err);
    } finally {
      setLoading(false);
    }
  }, [
    options.enabled,
    options.screen,
    options.dataset_id,
    options.project_id,
    options.model_id,
    JSON.stringify(options.extra),
  ]);

  useEffect(() => {
    if (options.enabled !== false) {
      fetchRecommendations();
    }
  }, [fetchRecommendations]);

  return {
    algorithms: data?.algorithms || [],
    featureSelection: data?.feature_selection,
    imputation: data?.imputation,
    loading,
    error,
    refetch: fetchRecommendations,
  };
}

// ============================================================================
// HOOK: useReadiness
// ============================================================================

export function useReadiness(datasetId?: string, enabled: boolean = true) {
  const [data, setData] = useState<ReadinessResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchReadiness = useCallback(async () => {
    if (!datasetId || !enabled) return;

    setLoading(true);
    setError(null);

    try {
      const response = await agentService.getReadiness(datasetId);
      setData(response);
    } catch (err: any) {
      setError(err);
      console.error('[useReadiness] Error:', err);
    } finally {
      setLoading(false);
    }
  }, [datasetId, enabled]);

  useEffect(() => {
    if (enabled && datasetId) {
      fetchReadiness();
    }
  }, [fetchReadiness, enabled, datasetId]);

  return {
    score: data?.overall_score,
    components: data?.components,
    verdict: data?.verdict,
    suggestions: data?.suggestions || [],
    loading,
    error,
    refetch: fetchReadiness,
  };
}

// ============================================================================
// HOOK: useFeedback
// ============================================================================

export function useFeedback() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const submitFeedback = useCallback(
    async (
      insightRuleId: string,
      helpful: boolean,
      userId?: string,
      screen?: ScreenType,
      comment?: string
    ) => {
      setLoading(true);
      setError(null);

      try {
        await agentService.feedback({
          insight_rule_id: insightRuleId,
          helpful,
          user_id: userId,
          screen,
          comment,
        });
      } catch (err: any) {
        setError(err);
        console.error('[useFeedback] Error:', err);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    submitFeedback,
    loading,
    error,
  };
}

// ============================================================================
// HOOK: useAgentHealth
// ============================================================================

export function useAgentHealth(checkOnMount: boolean = true) {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await agentService.health();
      setIsHealthy(response.status === 'healthy');
    } catch (err: any) {
      setError(err);
      setIsHealthy(false);
      console.error('[useAgentHealth] Error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (checkOnMount) {
      checkHealth();
    }
  }, [checkOnMount, checkHealth]);

  return {
    isHealthy,
    loading,
    error,
    checkHealth,
  };
}
