/**
 * GenAI ML Agent Engine - TypeScript Types
 * Complete type definitions for the AI Agent API integration
 */

// ============================================================================
// CORE ENUMS & TYPES
// ============================================================================

export type ScreenType =
  | 'dashboard'
  | 'data'
  | 'eda'
  | 'mlflow'
  | 'training'
  | 'evaluation'
  | 'registry'
  | 'deployment'
  | 'predictions'
  | 'monitoring';

export type SeverityLevel = 'critical' | 'warning' | 'tip' | 'success' | 'info';

export type LLMUsage = 'auto' | 'always' | 'never';

export type ActionType =
  | 'start_training'
  | 'deploy_model'
  | 'promote_to_prod'
  | 'retrain_model'
  | 'change_threshold';

export type ValidationVerdict = 'ready' | 'not_ready' | 'caution' | 'error';

export type ImpactLevel = 'high' | 'medium' | 'low';

export type AlgorithmTier = 'recommended' | 'baseline' | 'alternative' | 'advanced';

export type ModelCategory = 'linear' | 'tree' | 'boosting' | 'ensemble' | 'bayesian' | 'svm' | 'other';

export type GeneralizationLabel = 'Excellent' | 'Good' | 'Moderate' | 'Poor';

export type ScoreLabel = 'excellent' | 'good' | 'fair' | 'poor';

export type SpreadStatus = 'tight' | 'moderate' | 'wide';

export type OverfitStatus = 'excellent' | 'good' | 'moderate' | 'poor';

// ============================================================================
// SEVERITY CONFIGURATION
// ============================================================================

export const SEVERITY_CONFIG: Record<
  SeverityLevel,
  { icon: string; color: string; label: string }
> = {
  critical: { icon: '🔴', color: '#DC2626', label: 'Critical' },
  warning: { icon: '⚠️', color: '#F59E0B', label: 'Warning' },
  tip: { icon: '💡', color: '#3B82F6', label: 'Tip' },
  success: { icon: '✅', color: '#10B981', label: 'Success' },
  info: { icon: 'ℹ️', color: '#6B7280', label: 'Info' },
};

// ============================================================================
// REQUEST TYPES
// ============================================================================

export interface InsightRequest {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  user_id?: string;
  use_llm?: LLMUsage;
  extra?: Record<string, any>;
}

export interface AskRequest {
  screen: ScreenType;
  question: string;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  user_id?: string;
  use_llm?: LLMUsage;
  conversation_history?: ConversationMessage[];
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ValidateRequest {
  action: ActionType;
  screen: ScreenType;
  project_id?: string;
  dataset_id?: string;
  model_id?: string;
  extra?: Record<string, any>;
}

export interface RecommendRequest {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  extra?: Record<string, any>;
}

export interface FeedbackRequest {
  insight_rule_id: string;
  helpful: boolean;
  user_id?: string;
  screen?: ScreenType;
  comment?: string;
}

// ============================================================================
// RESPONSE TYPES
// ============================================================================

export interface Insight {
  severity: SeverityLevel;
  category: string;
  title: string;
  message: string;
  action?: string | null;
  evidence?: string | null;
  metric_key?: string | null;
  metric_value?: number | null;
  impact?: ImpactLevel;
  confidence?: number;
  tags?: string[];
  rule_id?: string;
}

export interface Pattern {
  pattern: string;
  description: string;
  affected_features: string[];
  severity: SeverityLevel;
  recommendation: string;
}

export interface FeatureSelection {
  total_features: number;
  recommended_max: number;
  to_drop: string[];
  to_keep: string[];
  to_transform: string[];
  to_investigate: string[];
  needs_further_reduction: boolean;
  features_after_dropping: number;
  reduction_method: string;
}

export interface ImputationStrategy {
  column: string;
  missing_pct: number;
  strategy: string;
  reason: string;
}

export interface Imputation {
  overall_mechanism: string;
  total_columns_affected: number;
  columns_to_drop: string[];
  per_column: ImputationStrategy[];
  add_missing_indicators: string[];
  indicator_note: string;
}

export interface KnowledgeBase {
  focus: string;
  key_questions: string[];
  common_mistakes: string[];
}

export interface Recommendations {
  feature_selection?: FeatureSelection;
  imputation?: Imputation;
  knowledge_base?: KnowledgeBase;
}

export interface ContextSummary {
  screen: ScreenType;
  rows: number;
  columns: number;
  numeric_count: number;
  categorical_count: number;
  completeness: number;
  quality_score: number;
  duplicate_pct: number;
  data_readiness_score: number;
  phases_completed: string[];
  last_phase: string | null;
  next_phase: string | null;
}

export interface InsightCounts {
  critical: number;
  warning: number;
  total: number;
  patterns: number;
}

export interface InsightResponse {
  insights: Insight[];
  patterns: Pattern[];
  recommendations: Recommendations;
  business_impact: Record<string, any>;
  advice?: string;
  source: 'rules_only' | 'anthropic' | 'error';
  context_summary: ContextSummary;
  counts: InsightCounts;
  timing: Record<string, number>;
  memory_applied: any[];
}

export interface AlgorithmRecommendation {
  algorithm: string;
  tier: AlgorithmTier;
  priority: number;
  reason: string;
  config: Record<string, any>;
  expected_training_time: string;
  inference_latency?: string;
}

export interface AskResponse {
  answer: string;
  supporting_insights: Insight[];
  related_recommendations: {
    algorithms?: AlgorithmRecommendation[];
  };
  source: string;
  confidence: number;
  follow_up_questions: string[];
  timing: Record<string, number>;
}

export interface ValidationCheck {
  check: string;
  message: string;
  severity?: SeverityLevel;
  fix?: string;
  status?: 'passed' | 'failed' | 'warning';
}

export interface ValidateResponse {
  can_proceed: boolean;
  verdict: ValidationVerdict;
  blockers: ValidationCheck[];
  warnings: ValidationCheck[];
  checks_passed: ValidationCheck[];
  recommendations: string[];
  risk_score: number;
  timing: Record<string, number>;
}

export interface RecommendResponse {
  algorithms: AlgorithmRecommendation[];
  feature_selection: FeatureSelection;
  imputation: Imputation;
}

export interface FeedbackResponse {
  status: string;
  message: string;
  rule_id: string;
}

export interface ReadinessComponent {
  score: number;
  weight: number;
  detail: string;
}

export interface ReadinessResponse {
  overall_score: number;
  components: {
    completeness: ReadinessComponent;
    quality: ReadinessComponent;
    feature_count: ReadinessComponent;
    row_count: ReadinessComponent;
    duplicates: ReadinessComponent;
  };
  verdict: string;
  suggestions: string[];
}

export interface HealthComponent {
  status: 'active' | 'inactive' | 'error';
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  components: {
    context_compiler: string;
    rule_engine: string;
    statistical_analyzer: string;
    pattern_detector: string;
    recommendation_engine: string;
    business_impact: string;
    validation_engine: string;
    qa_engine: string;
    memory_store: string;
    llm_reasoner: string;
  };
  version: string;
  uptime_seconds: number;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export interface AgentError {
  code: string;
  message: string;
  details?: any;
}

export interface CacheKey {
  endpoint: string;
  params: string;
}

export interface CachedResponse<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

// ============================================================================
// ML FLOW SPECIFIC TYPES
// ============================================================================

export interface ModelResult {
  algorithm: string;
  train_score?: number;
  test_score?: number;
  roc_auc?: number;
  precision?: number;
  recall?: number;
  f1_score?: number;
  status: 'success' | 'failed';
  error_message?: string;
}

export interface WinnerModel {
  algorithm: string;
  test_score: number;
  test_score_pct: string;
  train_score: number;
  generalization_gap: number;
  generalization_label: GeneralizationLabel;
  category: ModelCategory;
  margin_over_runner_up: number;
  margin_pct: string;
  runner_up: string;
  score_label: ScoreLabel;
  is_interpretable: boolean;
  is_complex: boolean;
}

export interface RankingRow {
  rank: number;
  algorithm: string;
  test_score: number;
  test_score_pct: string;
  train_score?: number;
  gap?: number;
  generalization?: GeneralizationLabel;
  category: ModelCategory;
  distance_from_best: number;
  distance_pct: string;
}

export interface OverfittingAnalysis {
  average_gap: number;
  average_gap_pct: string;
  status: OverfitStatus;
  message: string;
  worst_offender?: {
    algorithm: string;
    gap: number;
    gap_pct: string;
  };
  best_generalizer?: {
    algorithm: string;
    gap: number;
    gap_pct: string;
  };
  tree_vs_linear?: {
    tree_avg_gap: string;
    linear_avg_gap: string;
    trees_overfit_more: boolean;
  };
}

export interface PerformanceSpread {
  total_spread_pct: string;
  top3_spread: number;
  top3_spread_pct: string;
  status: SpreadStatus;
  message: string;
  recommendation: 'prefer_simpler' | 'try_tuning' | 'significant_difference';
}

export interface CategoryAnalysis {
  [category: string]: {
    count: number;
    best_algorithm: string;
    best_score_pct: string;
  };
}

export interface TrainingIssue {
  type: string;
  severity: SeverityLevel;
  title: string;
  description: string;
  action: string;
}

export interface MLFlowRecommendation {
  type: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
}

export interface MLFlowAnalysis {
  total_models_trained: number;
  total_models_failed: number;
  failed_algorithms: string[];
  winner: WinnerModel;
  rankings: RankingRow[];
  overfitting_analysis: OverfittingAnalysis;
  performance_spread: PerformanceSpread;
  category_analysis: CategoryAnalysis;
  recommendations: MLFlowRecommendation[];
  insights: string[];
  suggested_questions: string[];
}

// ============================================================================
// ML FLOW REQUEST TYPES
// ============================================================================

export interface SmartConfigRequest {
  dataset_id: string;
  target_column: string;
  problem_type: 'classification' | 'regression';
  project_id?: string;
  user_id?: string;
}

export interface CompareModelsRequest {
  model_results: ModelResult[];
  dataset_id?: string;
  project_id?: string;
  user_id?: string;
}

export interface ExplainWinnerRequest {
  model_results: ModelResult[];
  dataset_id?: string;
}

export interface HeadToHeadRequest {
  model_a: ModelResult;
  model_b: ModelResult;
}

// ============================================================================
// ML FLOW RESPONSE TYPES
// ============================================================================

export interface EncodingStrategy {
  method: string;
  reason: string;
}

export interface ScalingConfig {
  method: string;
  reason: string;
}

export interface CVStrategy {
  folds: number;
  test_size: number;
  stratified: boolean;
}

export interface PreprocessingConfig {
  handle_missing: boolean;
  handle_outliers: boolean;
  encode_categoricals: boolean;
}

export interface SmartConfigResponse {
  problem_type: 'classification' | 'regression';
  target_column: string;
  recommended_algorithms: AlgorithmRecommendation[];
  scaling_method: string;
  encoding_strategy: EncodingStrategy;
  cv_folds: number;
  test_size: number;
  stratified: boolean;
  preprocessing: PreprocessingConfig;
  estimated_training_time: string;
  rationale: string[];
  suggested_questions: string[];
  timing: Record<string, number>;
}

export interface CompareModelsResponse {
  total_models_trained: number;
  total_models_failed: number;
  failed_algorithms: string[];
  winner: WinnerModel;
  rankings: RankingRow[];
  overfitting_analysis: OverfittingAnalysis;
  performance_spread: PerformanceSpread;
  category_analysis: CategoryAnalysis;
  recommendations: MLFlowRecommendation[];
  training_issues: TrainingIssue[];
  insights: string[];
  suggested_questions: string[];
  timing: Record<string, number>;
}

export interface ExplainWinnerResponse {
  winner: string;
  score: number;
  score_pct: string;
  category: ModelCategory;
  reasons: string[];
  explanation: string;
  timing: Record<string, number>;
}

export interface MetricComparison {
  [modelName: string]: number;
  winner: string;
  difference: number;
}

export interface HeadToHeadResponse {
  model_a: string;
  model_b: string;
  winner: string;
  score_difference: number;
  score_difference_pct: string;
  statistically_significant: boolean;
  metrics_comparison: {
    [metricName: string]: MetricComparison;
  };
  advantages: {
    [modelName: string]: string[];
  };
  overfitting: {
    [modelName: string]: {
      gap: number;
      label: GeneralizationLabel;
    };
    better_generalizer: string;
  };
  recommendation: string;
  timing: Record<string, number>;
}

// ============================================================================
// NEW ML FLOW API TYPES
// ============================================================================

export interface ProductionReadinessCheck {
  id: string;
  name: string;
  passed: boolean;
  value: string;
  threshold: string;
  detail: string;
  weight: number;
}

export interface ProductionReadinessResponse {
  score: number;
  max_score: number;
  percentage: number;
  verdict: 'ready' | 'warning' | 'not_ready';
  message: string;
  checks: ProductionReadinessCheck[];
  blockers: { name: string; value: string; detail: string }[];
  warnings: { name: string; value: string; detail: string }[];
  unknowns: string[];
  winner_algorithm: string;
  winner_score: string;
}

export interface NextStep {
  step: number;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  effort: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  category: string;
  action_label: string;
}

export interface NextStepsResponse {
  steps: NextStep[];
  total_steps: number;
  high_priority_count: number;
}

export interface ConfusionMatrixPerClass {
  class_name: string;
  precision_pct: string;
  recall_pct: string;
  f1_score: number;
  support: number;
}

export interface BinaryAnalysis {
  true_negatives: number;
  false_positives: number;
  false_negatives: number;
  true_positives: number;
  false_positive_rate_pct: string;
  false_negative_rate_pct: string;
}

export interface ErrorPattern {
  type: string;
  severity: SeverityLevel;
  title: string;
  description: string;
  recommendation: string;
}

export interface ConfusionMatrixAnalysis {
  available: boolean;
  is_binary: boolean;
  total_predictions: number;
  per_class: ConfusionMatrixPerClass[];
  binary_analysis?: BinaryAnalysis;
  error_patterns: ErrorPattern[];
  recommendations: string[];
}

export interface FeatureImportanceItem {
  rank: number;
  feature: string;
  importance_pct: string;
  cumulative_pct: string;
}

export interface FeatureConcentration {
  top1_feature: string;
  top1_pct: string;
  top3_pct: string;
  top5_pct: string;
  status: 'concentrated' | 'balanced' | 'dispersed';
}

export interface FeatureImportanceAnalysis {
  available: boolean;
  total_features: number;
  top_features: FeatureImportanceItem[];
  concentration: FeatureConcentration;
  insights: string[];
  drop_candidates: string[];
  recommendations: string[];
}

export interface TrainingTrend {
  trend: 'improving' | 'plateau' | 'declining';
  avg_accuracy: number;
  message: string;
}

export interface TrainingLearning {
  type: string;
  title: string;
  description: string;
  action: string;
}

export interface TrainingHistoryAnalysis {
  total_runs: number;
  completed_runs: number;
  failed_runs: number;
  avg_training_time: number;
  trend: TrainingTrend;
  insights: string[];
  learnings: TrainingLearning[];
}

export interface RegistryAlert {
  type: string;
  severity: SeverityLevel;
  title: string;
  message: string;
  action?: string;
}

export interface VersionTrend {
  trend: 'improving' | 'stable' | 'declining';
  message: string;
  recent_avg: string;
  total_versions: number;
}

export interface RegistryAnalysisItem {
  total_registered: number;
  total_deployed: number;
  alerts: RegistryAlert[];
  version_trend: VersionTrend;
}

export interface DeepAnalysisResponse {
  production_readiness: ProductionReadinessResponse;
  confusion_matrix_analysis: ConfusionMatrixAnalysis;
  feature_importance_analysis: FeatureImportanceAnalysis;
  training_history_analysis: TrainingHistoryAnalysis;
  registry_analysis: RegistryAnalysisItem;
  next_steps: NextStep[];
}

export interface RegisteredModel {
  id: string;
  name: string;
  best_algorithm: string;
  best_accuracy_pct: string;
  is_deployed: boolean;
  total_versions: number;
  current_version: string;
  status: 'active' | 'archived' | 'deprecated';
  problem_type: 'classification' | 'regression';
}

export interface RegistryAnalysisResponse {
  total_registered: number;
  total_deployed: number;
  total_versions: number;
  models: RegisteredModel[];
  alerts: RegistryAlert[];
  deployment_recommendation: string | null;
  version_trend: VersionTrend;
}

// Request types for new APIs
export interface ProductionReadinessRequest {
  model_results: ModelResult[];
  dataset_id: string;
  project_id: string;
  model_id?: string;
}

export interface NextStepsRequest {
  model_results: ModelResult[];
  dataset_id: string;
  project_id: string;
}

export interface DeepAnalysisRequest {
  model_results: ModelResult[];
  dataset_id: string;
  project_id: string;
  model_id?: string;
  class_names?: string[];
}

export interface RegistryAnalysisRequest {
  project_id: string;
  model_id?: string;
  current_best_score?: number;
}

// ============================================================================
// FEATURE ENGINEERING AI TYPES
// ============================================================================

export interface LogDetectedIssue {
  code: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  evidence: Record<string, any>;
  fix: string;
  impact: string;
}

export interface ExecutiveSummary {
  health: 'excellent' | 'good' | 'warning' | 'critical';
  health_icon: string;
  verdict: string;
  quality_score_pct: number;
  critical_issues: number;
  warnings: number;
  info: number;
  feature_journey: string;
  top_issues: string[];
}

export interface TransformationStep {
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  reason: string;
  score?: number;
  findings?: string[];
}

export interface TransformationAudit {
  overall_grade: string;
  overall_score?: number;
  steps: {
    type_detection: TransformationStep;
    scaling: TransformationStep;
    encoding: TransformationStep;
    variance_filter: TransformationStep;
    selection: TransformationStep;
  };
}

export interface QualityBreakdown {
  criterion: string;
  score: number;
  max: number;
  detail?: string;
}

export interface QualityScorecard {
  score: number;
  max_score: number;
  percentage: number;
  grade: string;
  breakdown: QualityBreakdown[];
}

export interface SmartConfigChange {
  setting: string;
  from?: any;
  to?: any;
  priority: 'critical' | 'high' | 'medium' | 'low';
  reason?: string;
}

export interface SmartConfigRecommendation {
  recommended_config?: Record<string, any>;
  recommended_changes: SmartConfigChange[];
  changes_from_current?: SmartConfigChange[];
  rationale?: string[];
}

export interface FENextStep {
  step: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description?: string;
  action: string;
  icon?: string;
  estimated_effort?: string;
}

export interface FENextStepsResponse {
  steps: FENextStep[];
  total_steps: number;
  critical_count: number;
}

export interface FeatureSelectionExplanation {
  total_input: number;
  total_selected: number;
  retention_pct: number;
  selected_features: Array<{
    feature: string;
    reason: string;
  }>;
  dropped_features: Array<{
    feature: string;
    reason: string;
  }>;
  verdict: string;
}

export interface ErrorPatternItem {
  type: string;
  column?: string;
  columns?: string[];
  severity: 'critical' | 'warning' | 'info';
  detail: string;
}

export interface ErrorPatternsResponse {
  data_leakage: ErrorPatternItem[];
  multicollinearity: ErrorPatternItem[];
  information_loss: ErrorPatternItem[];
  total_issues: number;
}

// ============================================================================
// FEATURE ENGINEERING REQUEST/RESPONSE TYPES
// ============================================================================

export interface LogIntelligenceRequest {
  pipeline_log: string;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
}

export interface LogIntelligenceResponse {
  status: string;
  analysis_time_seconds: number;
  data_sources: {
    log_parsed: boolean;
    eda_enriched: boolean;
    model_versions_available: boolean;
  };
  executive_summary: ExecutiveSummary;
  log_detected_issues: LogDetectedIssue[];
  transformation_audit: TransformationAudit;
  quality_scorecard: QualityScorecard;
  smart_config: SmartConfigRecommendation;
  next_steps: FENextStepsResponse;
  feature_interactions?: any;
  error_patterns?: ErrorPatternsResponse;
  pipeline_intelligence?: any;
  pipeline_quality_score?: any;
  optimal_config?: any;
}

export interface QuickHealthRequest {
  pipeline_log?: string;
  categorical_features?: string[];
  variance_removed?: string[];
  encoding_details?: Record<string, any>;
  original_shape?: number[];
  final_shape?: number[];
}

export interface QuickHealthResponse {
  health: 'excellent' | 'good' | 'warning' | 'critical';
  health_icon: string;
  issues_count: number;
  critical: number;
  warnings: number;
  info: number;
  issues: Array<{
    code: string;
    severity: string;
    title: string;
  }>;
  analysis_time_ms: number;
}

export interface FeatureConfig {
  scaling_method: string;
  handle_missing_values: boolean;
  handle_outliers: boolean;
  encode_categories: boolean;
  create_polynomial_features: boolean;
  create_interactions: boolean;
  variance_threshold: number;
  n_features_to_select: number;
}

export interface FeatureResults {
  original_columns: string[];
  selected_features: string[];
  numeric_features: string[];
  categorical_features: string[];
  variance_removed: string[];
  id_columns_detected: string[];
  original_shape: number[];
  train_shape: number[];
  n_rows: number;
  features_before_variance: number;
  features_after_variance: number;
  encoding_details?: Record<string, any>;
}

export interface DeepFEAnalysisRequest {
  feature_config: FeatureConfig;
  feature_results: FeatureResults;
  dataset_id?: string;
  project_id?: string;
}

export interface DeepFEAnalysisResponse {
  status: string;
  transformation_audit: TransformationAudit;
  selection_explanation: FeatureSelectionExplanation;
  quality_scorecard: QualityScorecard;
  error_patterns: ErrorPatternsResponse;
  smart_config: SmartConfigRecommendation;
  next_steps: FENextStepsResponse;
  feature_interactions?: any;
  timing: Record<string, number>;
}