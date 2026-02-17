/**
 * GenAI ML Agent Engine - Service Layer
 * Production-ready service for AI Agent API integration
 */

import type {
  InsightRequest,
  InsightResponse,
  AskRequest,
  AskResponse,
  ValidateRequest,
  ValidateResponse,
  RecommendRequest,
  RecommendResponse,
  FeedbackRequest,
  FeedbackResponse,
  ReadinessResponse,
  HealthResponse,
  AgentError,
  CacheKey,
  CachedResponse,
  SmartConfigRequest,
  SmartConfigResponse,
  CompareModelsRequest,
  CompareModelsResponse,
  ExplainWinnerRequest,
  ExplainWinnerResponse,
  HeadToHeadRequest,
  HeadToHeadResponse,
  ProductionReadinessRequest,
  ProductionReadinessResponse,
  NextStepsRequest,
  NextStepsResponse,
  DeepAnalysisRequest,
  DeepAnalysisResponse,
  RegistryAnalysisRequest,
  RegistryAnalysisResponse,
  LogIntelligenceRequest,
  LogIntelligenceResponse,
  QuickHealthRequest,
  QuickHealthResponse,
  DeepFEAnalysisRequest,
  DeepFEAnalysisResponse,
} from './types';

// ============================================================================
// CONFIGURATION
// ============================================================================

const API_BASE = 'http://192.168.1.147:8000/api/v1';
const AGENT_BASE = 'http://192.168.1.147:8001/api/v1/agent';

const DEFAULT_TIMEOUT = 30000; // 30 seconds
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// ============================================================================
// IN-MEMORY CACHE
// ============================================================================

class AgentCache {
  private cache = new Map<string, CachedResponse<any>>();
  private pendingRequests = new Map<string, Promise<any>>();

  private getCacheKey(endpoint: string, params: any): string {
    return `${endpoint}::${JSON.stringify(params)}`;
  }

  get<T>(endpoint: string, params: any): T | null {
    const key = this.getCacheKey(endpoint, params);
    const cached = this.cache.get(key);

    if (!cached) return null;

    if (Date.now() > cached.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return cached.data as T;
  }

  set<T>(endpoint: string, params: any, data: T, ttl: number = CACHE_DURATION): void {
    const key = this.getCacheKey(endpoint, params);
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + ttl,
    });
  }

  getPendingRequest<T>(endpoint: string, params: any): Promise<T> | null {
    const key = this.getCacheKey(endpoint, params);
    return this.pendingRequests.get(key) || null;
  }

  setPendingRequest<T>(endpoint: string, params: any, promise: Promise<T>): void {
    const key = this.getCacheKey(endpoint, params);
    this.pendingRequests.set(key, promise);

    // Clean up when request completes
    promise.finally(() => {
      this.pendingRequests.delete(key);
    });
  }

  invalidate(endpoint?: string): void {
    if (endpoint) {
      // Invalidate specific endpoint
      for (const key of this.cache.keys()) {
        if (key.startsWith(endpoint)) {
          this.cache.delete(key);
        }
      }
    } else {
      // Invalidate all
      this.cache.clear();
    }
  }

  clear(): void {
    this.cache.clear();
    this.pendingRequests.clear();
  }
}

const cache = new AgentCache();

// ============================================================================
// HTTP CLIENT
// ============================================================================

class AgentClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);

    try {
      const response = await fetch(`${AGENT_BASE}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const error: AgentError = await response.json().catch(() => ({
          code: 'AGENT_ERROR',
          message: `HTTP ${response.status}: ${response.statusText}`,
        }));
        throw error;
      }

      return await response.json();
    } catch (error: any) {
      clearTimeout(timeout);

      if (error.name === 'AbortError') {
        throw {
          code: 'TIMEOUT',
          message: 'Request timed out',
        } as AgentError;
      }

      if (error.code && error.message) {
        throw error as AgentError;
      }

      throw {
        code: 'NETWORK_ERROR',
        message: error.message || 'Network request failed',
        details: error,
      } as AgentError;
    }
  }

  async post<T>(endpoint: string, body: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'GET',
    });
  }
}

const client = new AgentClient();

// ============================================================================
// AGENT SERVICE
// ============================================================================

export class AgentService {
  /**
   * Get AI insights for any screen
   * Implements request deduplication and caching
   */
  async getInsights(params: InsightRequest): Promise<InsightResponse> {
    const cacheKey = { endpoint: 'insights', params };

    // Check cache first
    const cached = cache.get<InsightResponse>('insights', params);
    if (cached) {
      console.log('[AgentService] Cache hit for insights:', params.screen);
      return cached;
    }

    // Check for pending request (deduplication)
    const pending = cache.getPendingRequest<InsightResponse>('insights', params);
    if (pending) {
      console.log('[AgentService] Deduplicating request for insights:', params.screen);
      return pending;
    }

    // Make new request
    console.log('[AgentService] Fetching insights for:', params.screen);
    const promise = client.post<InsightResponse>('/insights', params);
    cache.setPendingRequest('insights', params, promise);

    try {
      const response = await promise;
      // Cache successful responses
      cache.set('insights', params, response);
      return response;
    } catch (error) {
      console.error('[AgentService] Failed to fetch insights:', error);
      throw error;
    }
  }

  /**
   * Ask ML expert a question
   * Multi-turn conversation support
   */
  async ask(params: AskRequest): Promise<AskResponse> {
    console.log('[AgentService] Asking question:', params.question);
    try {
      return await client.post<AskResponse>('/ask', params);
    } catch (error) {
      console.error('[AgentService] Failed to ask question:', error);
      throw error;
    }
  }

  /**
   * Validate before critical action
   * No caching - always fresh validation
   */
  async validate(params: ValidateRequest): Promise<ValidateResponse> {
    console.log('[AgentService] Validating action:', params.action);
    try {
      return await client.post<ValidateResponse>('/validate', params);
    } catch (error) {
      console.error('[AgentService] Failed to validate:', error);
      throw error;
    }
  }

  /**
   * Get algorithm & strategy recommendations
   * Cached for performance
   */
  async recommend(params: RecommendRequest): Promise<RecommendResponse> {
    const cached = cache.get<RecommendResponse>('recommend', params);
    if (cached) {
      console.log('[AgentService] Cache hit for recommendations');
      return cached;
    }

    console.log('[AgentService] Fetching recommendations');
    try {
      const response = await client.post<RecommendResponse>('/recommend', params);
      cache.set('recommend', params, response);
      return response;
    } catch (error) {
      console.error('[AgentService] Failed to get recommendations:', error);
      throw error;
    }
  }

  /**
   * Record insight feedback
   */
  async feedback(params: FeedbackRequest): Promise<FeedbackResponse> {
    console.log('[AgentService] Recording feedback:', params.insight_rule_id);
    try {
      return await client.post<FeedbackResponse>('/feedback', params);
    } catch (error) {
      console.error('[AgentService] Failed to record feedback:', error);
      throw error;
    }
  }

  /**
   * Get data readiness score
   */
  async getReadiness(datasetId: string): Promise<ReadinessResponse> {
    const cached = cache.get<ReadinessResponse>('readiness', { datasetId });
    if (cached) {
      console.log('[AgentService] Cache hit for readiness');
      return cached;
    }

    console.log('[AgentService] Fetching readiness score');
    try {
      const response = await client.get<ReadinessResponse>(`/readiness?dataset_id=${datasetId}`);
      cache.set('readiness', { datasetId }, response);
      return response;
    } catch (error) {
      console.error('[AgentService] Failed to get readiness:', error);
      throw error;
    }
  }

  /**
   * Check agent health
   */
  async health(): Promise<HealthResponse> {
    console.log('[AgentService] Checking health');
    try {
      return await client.get<HealthResponse>('/health');
    } catch (error) {
      console.error('[AgentService] Failed to check health:', error);
      throw error;
    }
  }

  /**
   * Invalidate cache for specific endpoint or all
   */
  invalidateCache(endpoint?: string): void {
    cache.invalidate(endpoint);
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    cache.clear();
  }

  /**
   * Get smart configuration
   */
  async getSmartConfig(params: SmartConfigRequest): Promise<SmartConfigResponse> {
    console.log('[AgentService] Fetching smart configuration');
    try {
      return await client.post<SmartConfigResponse>('/mlflow/smart-config', params);
    } catch (error) {
      console.error('[AgentService] Failed to get smart configuration:', error);
      throw error;
    }
  }

  /**
   * Compare models
   */
  async compareModels(params: CompareModelsRequest): Promise<CompareModelsResponse> {
    console.log('[AgentService] Comparing models');
    try {
      return await client.post<CompareModelsResponse>('/mlflow/compare', params);
    } catch (error) {
      console.error('[AgentService] Failed to compare models:', error);
      throw error;
    }
  }

  /**
   * Explain winner
   */
  async explainWinner(params: ExplainWinnerRequest): Promise<ExplainWinnerResponse> {
    console.log('[AgentService] Explaining winner');
    try {
      return await client.post<ExplainWinnerResponse>('/mlflow/explain', params);
    } catch (error) {
      console.error('[AgentService] Failed to explain winner:', error);
      throw error;
    }
  }

  /**
   * Head-to-head comparison
   */
  async headToHead(params: HeadToHeadRequest): Promise<HeadToHeadResponse> {
    console.log('[AgentService] Performing head-to-head comparison');
    try {
      return await client.post<HeadToHeadResponse>('/mlflow/head-to-head', params);
    } catch (error) {
      console.error('[AgentService] Failed to perform head-to-head comparison:', error);
      throw error;
    }
  }

  /**
   * Get production readiness
   */
  async getProductionReadiness(params: ProductionReadinessRequest): Promise<ProductionReadinessResponse> {
    console.log('[AgentService] Fetching production readiness');
    try {
      return await client.post<ProductionReadinessResponse>('/mlflow/production-readiness', params);
    } catch (error) {
      console.error('[AgentService] Failed to get production readiness:', error);
      throw error;
    }
  }

  /**
   * Get next steps
   */
  async getNextSteps(params: NextStepsRequest): Promise<NextStepsResponse> {
    console.log('[AgentService] Fetching next steps');
    try {
      return await client.post<NextStepsResponse>('/mlflow/next-steps', params);
    } catch (error) {
      console.error('[AgentService] Failed to get next steps:', error);
      throw error;
    }
  }

  /**
   * Get deep analysis
   */
  async getDeepAnalysis(params: DeepAnalysisRequest): Promise<DeepAnalysisResponse> {
    console.log('[AgentService] Fetching deep analysis');
    try {
      return await client.post<DeepAnalysisResponse>('/mlflow/deep-analysis', params);
    } catch (error) {
      console.error('[AgentService] Failed to get deep analysis:', error);
      throw error;
    }
  }

  /**
   * Get registry analysis
   */
  async getRegistryAnalysis(params: RegistryAnalysisRequest): Promise<RegistryAnalysisResponse> {
    console.log('[AgentService] Fetching registry analysis');
    try {
      return await client.post<RegistryAnalysisResponse>('/mlflow/registry-analysis', params);
    } catch (error) {
      console.error('[AgentService] Failed to get registry analysis:', error);
      throw error;
    }
  }

  /**
   * Get log intelligence
   */
  async getLogIntelligence(params: LogIntelligenceRequest): Promise<LogIntelligenceResponse> {
    console.log('[AgentService] Fetching log intelligence');
    try {
      return await client.post<LogIntelligenceResponse>('/features/log-intelligence', params);
    } catch (error) {
      console.error('[AgentService] Failed to get log intelligence:', error);
      throw error;
    }
  }

  /**
   * Get quick health
   */
  async getQuickHealth(params: QuickHealthRequest): Promise<QuickHealthResponse> {
    console.log('[AgentService] Fetching quick health');
    try {
      return await client.post<QuickHealthResponse>('/features/quick-health', params);
    } catch (error) {
      console.error('[AgentService] Failed to get quick health:', error);
      throw error;
    }
  }

  /**
   * Get deep feature engineering analysis
   */
  async getDeepFEAnalysis(params: DeepFEAnalysisRequest): Promise<DeepFEAnalysisResponse> {
    console.log('[AgentService] Fetching deep feature engineering analysis');
    try {
      return await client.post<DeepFEAnalysisResponse>('/features/deep-analysis', params);
    } catch (error) {
      console.error('[AgentService] Failed to get deep feature engineering analysis:', error);
      throw error;
    }
  }

  /**
   * Get feature engineering intelligence from database
   * Uses cached analysis results instead of parsing logs
   */
  async getFEIntelligence(datasetId: string): Promise<LogIntelligenceResponse> {
    console.log('[AgentService] Fetching FE intelligence for dataset:', datasetId);
    try {
      return await client.get<LogIntelligenceResponse>(`/features/intelligence/${datasetId}`);
    } catch (error) {
      console.error('[AgentService] Failed to get FE intelligence:', error);
      throw error;
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const agentService = new AgentService();

// Export cache utilities for advanced usage
export { cache };