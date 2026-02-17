/**
 * Feature Engineering Tab Component
 * Complete AI-powered analysis of feature engineering pipelines
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import {
  Sparkles,
  Loader2,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Zap,
  Activity,
  BarChart3,
  MessageSquare,
  Send,
  FileText,
  TrendingUp,
  Target,
  Settings,
  AlertCircle,
  Brain,
} from 'lucide-react';
import { agentService } from '@/services/agent/agentService';
import type {
  LogIntelligenceResponse,
  LogDetectedIssue,
  FENextStep,
  ConversationMessage,
 QuickHealthResponse,
} from '@/services/agent/types';
import { toast } from 'sonner';
import { cn } from './ui/utils';

interface FeatureEngineeringTabProps {
  currentProjectId?: string;
  currentDatasetId?: string;
  datasets?: any; // Dataset list from parent
  datasetsLoading?: boolean;
  collections?: any[]; // Multi-table collections
  collectionsLoading?: boolean;
}

export function FeatureEngineeringTab({ 
  currentProjectId,
  currentDatasetId,
  datasets,
  datasetsLoading,
  collections = [],
  collectionsLoading = false,
}: FeatureEngineeringTabProps) {
  // State
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [analysisData, setAnalysisData] = useState<LogIntelligenceResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  // Chat State
  const [chatHistory, setChatHistory] = useState<ConversationMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  // Debug logging
  useEffect(() => {
    console.log('🔍 [FeatureEngineeringTab] Props:', {
      currentProjectId,
      currentDatasetId,
      datasets,
      datasetsLoading,
      datasetsIsArray: Array.isArray(datasets),
      datasetsLength: datasets?.length,
      datasetNames: datasets?.map((d: any) => d.name),
      datasetIds: datasets?.map((d: any) => d.id),
      fullDatasets: datasets,
    });
  }, [currentProjectId, currentDatasetId, datasets, datasetsLoading]);

  // Auto-load intelligence when dataset changes
  useEffect(() => {
    if (selectedDatasetId) {
      console.log('🎯 [FeatureEngineeringTab] Dataset changed, loading intelligence...', selectedDatasetId);
      loadFEIntelligence();
    } else {
      console.log('⚠️ [FeatureEngineeringTab] No dataset ID selected');
    }
  }, [selectedDatasetId]);

  // ============================================================================
  // API INTEGRATION FUNCTIONS
  // ============================================================================

  const loadFEIntelligence = async () => {
    if (!selectedDatasetId) {
      toast.error('Dataset ID is required');
      return;
    }

    setAnalysisLoading(true);
    console.log('🔍 [API Call] /api/v1/agent/features/intelligence/' + selectedDatasetId);

    try {
      const response = await agentService.getFEIntelligence(selectedDatasetId);

      console.log('✅ [API Response] FE Intelligence:', response);
      console.log('🔍 [API Response Structure]:', {
        hasExecutiveSummary: !!response.executive_summary,
        hasLogDetectedIssues: !!response.log_detected_issues,
        hasQualityScorecard: !!response.quality_scorecard,
        hasPipelineQualityScore: !!response.pipeline_quality_score,
        hasTransformationAudit: !!response.transformation_audit,
        hasOptimalConfig: !!response.optimal_config,
        hasPipelineIntelligence: !!response.pipeline_intelligence,
        hasSmartConfig: !!response.smart_config,
        hasNextSteps: !!response.next_steps,
        fullResponse: response,
      });
      setAnalysisData(response);
      toast.success('Feature engineering analysis loaded!');
    } catch (error: any) {
      console.error('❌ [API Error] FE Intelligence failed:', error);
      toast.error(error.message || 'Failed to load feature engineering analysis');
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleAskQuestion = async (q: string) => {
    if (!q.trim()) return;

    setAsking(true);
    
    const payload = {
      screen: 'eda' as const,
      question: q,
      project_id: currentProjectId,
      dataset_id: selectedDatasetId,
      extra: {
        fe_analysis_completed: !!analysisData,
        health_status: analysisData?.executive_summary?.health,
        critical_issues: analysisData?.executive_summary?.critical_issues || 0,
        quality_score: analysisData?.quality_scorecard?.score,
      },
      conversation_history: chatHistory,
    };
    
    console.log('🔍 [API Call] /api/v1/agent/ask', payload);

    try {
      const response = await agentService.ask(payload);

      console.log('✅ [API Response] Ask:', response);
      setChatHistory([
        ...chatHistory,
        { role: 'user', content: q },
        { role: 'assistant', content: response.answer },
      ]);

      if (response.follow_up_questions) {
        setSuggestedQuestions(response.follow_up_questions);
      }

      setQuestion('');
    } catch (error: any) {
      console.error('❌ [API Error] Ask failed:', error);
      toast.error(error.message || 'Failed to get answer');
    } finally {
      setAsking(false);
    }
  };

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const getSeverityConfig = (severity: string) => {
    const configs = {
      critical: { color: 'border-red-500 bg-red-50/30', icon: AlertCircle, iconColor: 'text-red-600', badge: 'destructive' as const },
      warning: { color: 'border-yellow-500 bg-yellow-50/30', icon: AlertTriangle, iconColor: 'text-yellow-600', badge: 'default' as const },
      info: { color: 'border-blue-500 bg-blue-50/30', icon: Info, iconColor: 'text-blue-600', badge: 'secondary' as const },
    };
    return configs[severity as keyof typeof configs] || configs.info;
  };

  const getHealthColor = (health: string) => {
    const colors = {
      excellent: 'text-green-600 bg-green-50 border-green-200',
      good: 'text-blue-600 bg-blue-50 border-blue-200',
      warning: 'text-yellow-600 bg-yellow-50 border-yellow-200',
      critical: 'text-red-600 bg-red-50 border-red-200',
    };
    return colors[health as keyof typeof colors] || colors.warning;
  };

  const getGradeColor = (grade: string) => {
    const colors = {
      A: 'text-green-600 bg-green-100',
      B: 'text-blue-600 bg-blue-100',
      C: 'text-yellow-600 bg-yellow-100',
      D: 'text-orange-600 bg-orange-100',
      F: 'text-red-600 bg-red-100',
    };
    return colors[grade as keyof typeof colors] || colors.C;
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Dataset Tree */}
      <div className="w-80 border-r bg-white p-4 space-y-4 overflow-y-auto">
        {/* Search Bar */}
        <div className="relative">
          <Input
            placeholder="Search datasets..."
            className="pl-8"
          />
          <svg
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        {/* Datasets Tree */}
        <div className="space-y-4">
          {/* Primary Datasets Section */}
          <div className="space-y-1">
            {/* Datasets Header */}
            <div className="flex items-center justify-between px-2 py-1.5 text-sm font-semibold text-gray-700">
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
                <span>Datasets</span>
              </div>
              {datasets && Array.isArray(datasets) && (
                <Badge variant="secondary" className="text-xs">
                  {datasets.length}
                </Badge>
              )}
            </div>

            {/* Dataset List */}
            {datasetsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
              </div>
            ) : datasets && Array.isArray(datasets) && datasets.length > 0 ? (
              <div className="space-y-0.5">
                {datasets.map((dataset: any) => (
                  <button
                    key={dataset.id}
                    onClick={() => {
                      setSelectedDatasetId(dataset.id);
                      setAnalysisData(null); // Clear old data
                    }}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-md transition-all flex items-start gap-3 group',
                      selectedDatasetId === dataset.id
                        ? 'bg-purple-50 text-purple-900'
                        : 'hover:bg-gray-50 text-gray-700'
                    )}
                  >
                    <FileText className={cn(
                      'w-4 h-4 mt-0.5 flex-shrink-0',
                      selectedDatasetId === dataset.id ? 'text-purple-600' : 'text-gray-400'
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'text-sm font-medium truncate',
                        selectedDatasetId === dataset.id ? 'text-purple-900' : 'text-gray-900'
                      )}>
                        {dataset.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {dataset.rowCount || 0} × {dataset.columnCount || 0}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center">
                <p className="text-xs text-gray-400">No datasets</p>
              </div>
            )}
          </div>

          {/* Collections Section */}
          {collections && collections.length > 0 && (
            <div className="space-y-1">
              {/* Collections Header */}
              <div className="flex items-center justify-between px-2 py-1.5 text-sm font-semibold text-gray-700">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                    />
                  </svg>
                  <span>Collections</span>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {collections.length}
                </Badge>
              </div>

              {/* Collections List */}
              {collectionsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
                </div>
              ) : (
                <div className="space-y-0.5">
                  {collections.map((collection: any) => (
                    <button
                      key={collection.id}
                      onClick={() => {
                        setSelectedDatasetId(collection.id);
                        setAnalysisData(null); // Clear old data
                      }}
                      className={cn(
                        'w-full text-left px-3 py-2.5 rounded-md transition-all flex items-start gap-3 group',
                        selectedDatasetId === collection.id
                          ? 'bg-purple-50 text-purple-900'
                          : 'hover:bg-gray-50 text-gray-700'
                      )}
                    >
                      <svg
                        className={cn(
                          'w-4 h-4 mt-0.5 flex-shrink-0',
                          selectedDatasetId === collection.id ? 'text-purple-600' : 'text-gray-400'
                        )}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'text-sm font-medium truncate',
                          selectedDatasetId === collection.id ? 'text-purple-900' : 'text-gray-900'
                        )}>
                          {collection.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {collection.tables?.length || 0} tables
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-6 p-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Feature Engineering</h2>
              <p className="text-sm text-gray-500 mt-1">
                AI-powered analysis of your feature engineering pipeline
              </p>
            </div>
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              <Sparkles className="w-3 h-3 mr-1" />
              Powered by Claude
            </Badge>
          </div>

      {/* Analysis Results */}
      {analysisData && analysisData.executive_summary && (
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">
              <Activity className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="issues">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Issues
            </TabsTrigger>
            <TabsTrigger value="quality">
              <Target className="w-4 h-4 mr-2" />
              Quality
            </TabsTrigger>
            <TabsTrigger value="audit">
              <BarChart3 className="w-4 h-4 mr-2" />
              Audit
            </TabsTrigger>
            <TabsTrigger value="recommendations">
              <Zap className="w-4 h-4 mr-2" />
              Recommendations
            </TabsTrigger>
            <TabsTrigger value="chat">
              <MessageSquare className="w-4 h-4 mr-2" />
              AI Chat
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Overview */}
          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Executive Summary */}
            <Card className={cn('border-2', getHealthColor(analysisData.executive_summary.health))}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <span className="text-3xl">{analysisData.executive_summary.health_icon}</span>
                      Pipeline Health Summary
                    </CardTitle>
                    <CardDescription className="mt-2">{analysisData.executive_summary.verdict}</CardDescription>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold">{analysisData.executive_summary.quality_score_pct}%</div>
                    <div className="text-xs text-gray-500 mt-1">Quality Score</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <Card className="border-2 border-red-200 bg-red-50/30">
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-red-600">{analysisData.executive_summary.critical_issues}</div>
                        <div className="text-xs text-gray-600 mt-1">Critical Issues</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-2 border-yellow-200 bg-yellow-50/30">
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-yellow-600">{analysisData.executive_summary.warnings}</div>
                        <div className="text-xs text-gray-600 mt-1">Warnings</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-2 border-blue-200 bg-blue-50/30">
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-blue-600">{analysisData.executive_summary.info}</div>
                        <div className="text-xs text-gray-600 mt-1">Info</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Separator />

                <div>
                  <Label className="text-sm font-semibold">Feature Journey</Label>
                  <p className="text-sm text-gray-700 mt-1 font-mono">{analysisData.executive_summary.feature_journey}</p>
                </div>

                {analysisData.executive_summary.top_issues.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <Label className="text-sm font-semibold mb-2 block">Top Issues</Label>
                      <ul className="space-y-1">
                        {analysisData.executive_summary.top_issues.map((issue: any, idx: number) => (
                          <li key={idx} className="text-sm flex items-start gap-2">
                            <span className="text-red-500 mt-0.5">•</span>
                            <span>{typeof issue === 'string' ? issue : issue.title || issue.message || JSON.stringify(issue)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Issues */}
          <TabsContent value="issues" className="space-y-4 mt-6">
            {(() => {
              // Collect all issues from different sources
              const errorPatterns = analysisData.error_patterns?.patterns || [];
              const criticalBlockers = analysisData.pipeline_intelligence?.critical_blockers || [];
              const warnings = analysisData.pipeline_intelligence?.warnings || [];
              const allIssues = [...errorPatterns, ...criticalBlockers, ...warnings];

              if (allIssues.length === 0) {
                return (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
                      <p className="text-lg font-semibold text-gray-900">No Issues Detected!</p>
                      <p className="text-sm text-gray-500 mt-2">Your feature engineering pipeline is running smoothly.</p>
                    </CardContent>
                  </Card>
                );
              }

              return allIssues.map((issue, idx) => {
                const config = getSeverityConfig(issue.severity);
                const IconComponent = config.icon;

                return (
                  <Card key={idx} className={cn('border-l-4', config.color)}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <IconComponent className={cn('w-5 h-5 mt-0.5', config.iconColor)} />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant={config.badge}>{issue.severity.toUpperCase()}</Badge>
                              {issue.code && <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{issue.code}</code>}
                              {issue.rule_id && <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{issue.rule_id}</code>}
                              {issue.pattern && <Badge variant="outline" className="text-xs">{issue.pattern}</Badge>}
                              {issue.type && <Badge variant="outline" className="text-xs">{issue.type}</Badge>}
                              {issue.category && <Badge variant="secondary" className="text-xs">{issue.category}</Badge>}
                            </div>
                            <CardTitle className="text-base">{issue.title}</CardTitle>
                            {issue.message && <p className="text-sm text-gray-600 mt-2">{issue.message}</p>}
                            {issue.what_happened && <p className="text-sm text-gray-600 mt-2">{issue.what_happened}</p>}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Why it's wrong */}
                      {issue.why_its_wrong && (
                        <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                          <Label className="text-xs font-semibold text-red-900 mb-2 block">Why This Is Wrong</Label>
                          <p className="text-xs text-red-900">{issue.why_its_wrong}</p>
                        </div>
                      )}

                      {/* Evidence */}
                      {issue.evidence && Object.keys(issue.evidence).length > 0 && (
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <Label className="text-xs font-semibold text-gray-700 mb-2 block">Evidence</Label>
                          <div className="space-y-1">
                            {Object.entries(issue.evidence).map(([key, value]) => (
                              <div key={key} className="flex items-center gap-2 text-xs">
                                <span className="text-gray-500">{key}:</span>
                                <code className="bg-white px-2 py-0.5 rounded border">{JSON.stringify(value)}</code>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Affected Column */}
                      {issue.affected_column && (
                        <div className="bg-blue-50 p-2 rounded-lg border border-blue-200">
                          <Label className="text-xs font-semibold text-blue-900">Affected Column</Label>
                          <code className="text-sm text-blue-900 font-mono ml-2">{issue.affected_column}</code>
                          {issue.feature && issue.feature !== issue.affected_column && (
                            <span className="text-xs text-blue-700 ml-2">(Feature: {issue.feature})</span>
                          )}
                        </div>
                      )}

                      {/* Fix / How to Fix / Recommendation */}
                      {(issue.fix || issue.how_to_fix || issue.recommendation) && (
                        <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                          <Label className="text-xs font-semibold text-purple-900 mb-2 block flex items-center gap-1">
                            <Settings className="w-3 h-3" />
                            Recommended Fix
                          </Label>
                          <pre className="text-xs text-purple-900 whitespace-pre-wrap font-mono">
                            {issue.fix || issue.how_to_fix || issue.recommendation}
                          </pre>
                        </div>
                      )}

                      {/* Impact / Impact Estimate */}
                      {(issue.impact || issue.impact_estimate) && (
                        <Alert>
                          <TrendingUp className="h-4 w-4" />
                          <AlertTitle className="text-xs">Impact</AlertTitle>
                          <AlertDescription className="text-xs">{issue.impact || issue.impact_estimate}</AlertDescription>
                        </Alert>
                      )}

                      {/* ML Theory */}
                      {issue.ml_theory && (
                        <div className="bg-blue-50 p-2 rounded text-xs text-blue-900">
                          <strong>ML Theory:</strong> {issue.ml_theory}
                        </div>
                      )}

                      {/* Effort */}
                      {issue.effort && (
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            Effort: {issue.effort}
                          </Badge>
                          {issue.impact_level && (
                            <Badge variant="outline" className="text-xs">
                              Impact: {issue.impact_level}
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              });
            })()}
          </TabsContent>

          {/* TAB 3: Quality */}
          <TabsContent value="quality" className="space-y-6 mt-6">
            {(analysisData.pipeline_quality_score || analysisData.quality_scorecard) ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Quality Scorecard</span>
                    <Badge className={cn('text-2xl px-4 py-2', getGradeColor((analysisData.pipeline_quality_score?.grade || analysisData.quality_scorecard?.grade || 'C')))}>
                      {analysisData.pipeline_quality_score?.grade || analysisData.quality_scorecard?.grade}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Score: {analysisData.pipeline_quality_score?.score || analysisData.quality_scorecard?.score} / {analysisData.pipeline_quality_score?.max_score || analysisData.quality_scorecard?.max_score} ({analysisData.pipeline_quality_score?.percentage || analysisData.quality_scorecard?.percentage}%)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress value={analysisData.pipeline_quality_score?.percentage || analysisData.quality_scorecard?.percentage} className="mb-6" />

                  {analysisData.pipeline_quality_score?.verdict && (
                    <Alert className="mb-4">
                      <Info className="h-4 w-4" />
                      <AlertTitle>Verdict</AlertTitle>
                      <AlertDescription>{analysisData.pipeline_quality_score.verdict}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-3">
                    {Object.entries(analysisData.pipeline_quality_score?.breakdown || analysisData.quality_scorecard?.breakdown || {}).map(([criterion, item]: [string, any]) => {
                      const percentage = item.percentage || (item.score / item.max) * 100;
                      const color = percentage >= 80 ? 'bg-green-600' : percentage >= 60 ? 'bg-yellow-600' : 'bg-red-600';
                      const statusColor = item.status === 'pass' ? 'text-green-600' : item.status === 'fail' ? 'text-red-600' : 'text-gray-600';

                      return (
                        <div key={criterion} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">{criterion.replace(/_/g, ' ')}</Label>
                              {item.status && (
                                <Badge variant={item.status === 'pass' ? 'default' : 'destructive'} className="text-xs">
                                  {item.status}
                                </Badge>
                              )}
                            </div>
                            <span className="text-sm font-semibold">{item.score} / {item.max}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className={cn('h-2 rounded-full', color)} style={{ width: `${percentage}%` }} />
                          </div>
                          {item.criticals > 0 && (
                            <p className="text-xs text-red-600">⚠️ {item.criticals} critical issue(s)</p>
                          )}
                          {item.warnings > 0 && (
                            <p className="text-xs text-yellow-600">⚠️ {item.warnings} warning(s)</p>
                          )}
                          {item.detail && <p className="text-xs text-gray-500">{item.detail}</p>}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Info className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                  <p className="text-lg font-semibold text-gray-900">Quality Scorecard Not Available</p>
                  <p className="text-sm text-gray-500 mt-2">
                    The backend did not return quality scorecard data. This feature may still be in development.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* TAB 4: Transformation Audit */}
          <TabsContent value="audit" className="space-y-6 mt-6">
            {analysisData.transformation_audit ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Transformation Pipeline Audit</span>
                    <Badge className={cn('text-xl px-3 py-1', getGradeColor(analysisData.transformation_audit.grade))}>
                      {analysisData.transformation_audit.grade}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Overall Score: {analysisData.transformation_audit.score}/{analysisData.transformation_audit.max_score} ({analysisData.transformation_audit.percentage}%)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {analysisData.transformation_audit.summary && (
                    <p className="text-sm text-gray-600 mb-4">{analysisData.transformation_audit.summary}</p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analysisData.transformation_audit.audits?.map((audit: any) => (
                      <Card key={audit.step} className="border-2">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm capitalize">
                              {audit.title || audit.step.replace(/_/g, ' ')}
                            </CardTitle>
                            <Badge className={audit.status === 'optimal' ? 'bg-green-100 text-green-700' : audit.status === 'acceptable' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}>
                              {audit.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            Score: {audit.score}/{audit.max_score}
                          </div>
                        </CardHeader>
                        <CardContent>
                          {audit.findings && audit.findings.length > 0 && (
                            <ul className="mt-2 space-y-1">
                              {audit.findings.map((finding: any, idx: number) => (
                                <li key={idx} className={cn(
                                  "text-xs flex items-start gap-1",
                                  finding.severity === 'pass' ? 'text-green-600' : 
                                  finding.severity === 'warning' ? 'text-yellow-600' : 
                                  'text-gray-600'
                                )}>
                                  <span className="text-gray-400">•</span>
                                  <span>{finding.message}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {audit.method_used && (
                            <p className="text-xs text-gray-500 mt-2">Method: {audit.method_used}</p>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Info className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                  <p className="text-lg font-semibold text-gray-900">Transformation Audit Not Available</p>
                  <p className="text-sm text-gray-500 mt-2">
                    The backend did not return transformation audit data. This feature may still be in development.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* TAB 5: Recommendations */}
          <TabsContent value="recommendations" className="space-y-6 mt-6">
            {(analysisData.optimal_config || analysisData.pipeline_intelligence || analysisData.smart_config || analysisData.next_steps) ? (
              <>
                {/* Optimal Config */}
                {analysisData.optimal_config && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="w-5 h-5 text-yellow-500" />
                        AI Recommended Configuration Changes
                      </CardTitle>
                      <CardDescription>
                        {analysisData.optimal_config.n_changes} recommended changes to improve your pipeline
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Estimated Improvement */}
                      {analysisData.optimal_config.estimated_improvement && (
                        <Alert className="bg-green-50 border-green-200">
                          <TrendingUp className="h-4 w-4 text-green-600" />
                          <AlertTitle className="text-green-900">Expected Impact</AlertTitle>
                          <AlertDescription className="text-green-800">
                            {analysisData.optimal_config.estimated_improvement}
                          </AlertDescription>
                        </Alert>
                      )}

                      {/* Config Changes */}
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">Configuration Changes</Label>
                        {analysisData.optimal_config.changes?.map((change: string, idx: number) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border-l-4 border-blue-500 bg-blue-50/30 flex items-start gap-3"
                          >
                            <Badge variant="default" className="mt-0.5">
                              {idx + 1}
                            </Badge>
                            <p className="text-sm font-mono flex-1">{change}</p>
                          </div>
                        ))}
                      </div>

                      {/* Recommended Config */}
                      {analysisData.optimal_config.config && (
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <Label className="text-sm font-semibold mb-3 block">Recommended Configuration</Label>
                          <div className="grid grid-cols-2 gap-3">
                            {Object.entries(analysisData.optimal_config.config).map(([key, value]) => (
                              <div key={key} className="bg-white p-2 rounded border">
                                <span className="text-xs text-gray-500">{key.replace(/_/g, ' ')}</span>
                                <p className="text-sm font-semibold font-mono mt-1">{JSON.stringify(value)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Critical Blockers */}
                {analysisData.pipeline_intelligence?.critical_blockers && analysisData.pipeline_intelligence.critical_blockers.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-red-600" />
                        Critical Blockers ({analysisData.pipeline_intelligence.critical_blockers.length})
                      </CardTitle>
                      <CardDescription>High-priority issues that significantly impact model quality</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {analysisData.pipeline_intelligence.critical_blockers.map((blocker: any, idx: number) => (
                        <Card key={idx} className="border-l-4 border-red-500">
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge variant="destructive">{blocker.severity}</Badge>
                                  <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{blocker.rule_id}</code>
                                  {blocker.effort && (
                                    <Badge variant="outline" className="text-xs">
                                      {blocker.effort} effort
                                    </Badge>
                                  )}
                                </div>
                                <CardTitle className="text-base">{blocker.title}</CardTitle>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-2">
                            {blocker.what_happened && (
                              <div>
                                <Label className="text-xs text-gray-500">What Happened</Label>
                                <p className="text-sm text-gray-700 mt-1">{blocker.what_happened}</p>
                              </div>
                            )}
                            {blocker.why_its_wrong && (
                              <div>
                                <Label className="text-xs text-gray-500">Why It's Wrong</Label>
                                <p className="text-sm text-gray-700 mt-1">{blocker.why_its_wrong}</p>
                              </div>
                            )}
                            {blocker.how_to_fix && (
                              <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                                <Label className="text-xs font-semibold text-purple-900 mb-2 block flex items-center gap-1">
                                  <Settings className="w-3 h-3" />
                                  How to Fix
                                </Label>
                                <pre className="text-xs text-purple-900 whitespace-pre-wrap font-mono">{blocker.how_to_fix}</pre>
                              </div>
                            )}
                            {blocker.impact_estimate && (
                              <Alert>
                                <TrendingUp className="h-4 w-4" />
                                <AlertTitle className="text-xs">Impact Estimate</AlertTitle>
                                <AlertDescription className="text-xs">{blocker.impact_estimate}</AlertDescription>
                              </Alert>
                            )}
                            {blocker.ml_theory && (
                              <div className="bg-blue-50 p-2 rounded text-xs text-blue-900">
                                <strong>ML Theory:</strong> {blocker.ml_theory}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Quick Wins */}
                {analysisData.pipeline_intelligence?.quick_wins && analysisData.pipeline_intelligence.quick_wins.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="w-5 h-5 text-green-600" />
                        Quick Wins ({analysisData.pipeline_intelligence.quick_wins.length})
                      </CardTitle>
                      <CardDescription>Easy fixes that can improve your pipeline</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analysisData.pipeline_intelligence.quick_wins.slice(0, 5).map((win: any, idx: number) => (
                          <div
                            key={idx}
                            className={cn(
                              'p-3 rounded-lg border-l-4 flex items-start gap-3',
                              win.severity === 'critical' ? 'border-red-500 bg-red-50/30' :
                              win.severity === 'warning' ? 'border-yellow-500 bg-yellow-50/30' :
                              win.severity === 'tip' ? 'border-green-500 bg-green-50/30' :
                              'border-blue-500 bg-blue-50/30'
                            )}
                          >
                            <Badge 
                              variant={
                                win.severity === 'critical' ? 'destructive' : 
                                win.severity === 'warning' ? 'default' : 
                                'secondary'
                              }
                              className="mt-0.5"
                            >
                              {win.effort || 'easy'}
                            </Badge>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">{win.title}</p>
                              {win.how_to_fix && (
                                <p className="text-xs text-gray-600 mt-1">{win.how_to_fix}</p>
                              )}
                              {win.impact_estimate && (
                                <p className="text-xs text-gray-500 mt-1 italic">Impact: {win.impact_estimate}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Tips */}
                {analysisData.pipeline_intelligence?.tips && analysisData.pipeline_intelligence.tips.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Info className="w-5 h-5 text-blue-600" />
                        Optimization Tips ({analysisData.pipeline_intelligence.tips.length})
                      </CardTitle>
                      <CardDescription>Additional suggestions to enhance your pipeline</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analysisData.pipeline_intelligence.tips.map((tip: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border-l-4 border-blue-500 bg-blue-50/30"
                          >
                            <p className="font-semibold text-sm">{tip.title}</p>
                            {tip.why_its_wrong && (
                              <p className="text-xs text-gray-600 mt-1">{tip.why_its_wrong}</p>
                            )}
                            {tip.how_to_fix && (
                              <div className="bg-white p-2 rounded border border-blue-200 mt-2">
                                <p className="text-xs text-gray-700">{tip.how_to_fix}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Smart Config (legacy support for old API) */}
                {analysisData.smart_config && analysisData.smart_config.changes_from_current && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Settings className="w-5 h-5 text-blue-500" />
                        Smart Configuration Recommendations
                      </CardTitle>
                      <CardDescription>
                        {analysisData.smart_config.summary || `${analysisData.smart_config.n_changes} recommended changes`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Changes from current */}
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">Configuration Changes</Label>
                        {analysisData.smart_config.changes_from_current.map((change: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border-l-4 border-blue-500 bg-blue-50/30 flex items-start gap-3"
                          >
                            <Badge variant="default" className="mt-0.5">
                              {idx + 1}
                            </Badge>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">{change.setting}</p>
                              <p className="text-xs text-gray-600 mt-1">
                                Change from <code className="bg-white px-1 py-0.5 rounded border">{JSON.stringify(change.current)}</code> to <code className="bg-white px-1 py-0.5 rounded border">{JSON.stringify(change.recommended)}</code>
                              </p>
                              {change.reason && <p className="text-xs text-gray-500 mt-1">{change.reason}</p>}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Recommended Config */}
                      {analysisData.smart_config.recommended_config && (
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <Label className="text-sm font-semibold mb-3 block">Recommended Full Configuration</Label>
                          <div className="grid grid-cols-2 gap-3">
                            {Object.entries(analysisData.smart_config.recommended_config).map(([key, value]) => (
                              <div key={key} className="bg-white p-2 rounded border">
                                <span className="text-xs text-gray-500">{key.replace(/_/g, ' ')}</span>
                                <p className="text-sm font-semibold font-mono mt-1">{JSON.stringify(value)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Next Steps */}
                {analysisData.next_steps && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <ArrowRight className="w-5 h-5 text-green-600" />
                        Next Steps ({analysisData.next_steps.critical_count} critical)
                      </CardTitle>
                      <CardDescription>Prioritized action plan to fix your pipeline</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {analysisData.next_steps.steps.map((step: FENextStep, idx: number) => (
                          <Card 
                            key={`next-step-${idx}-${step.id || step.step || ''}`}
                            className={cn(
                              'border-l-4',
                              step.priority === 'critical' ? 'border-l-red-500' :
                              step.priority === 'high' ? 'border-l-yellow-500' :
                              step.priority === 'medium' ? 'border-l-blue-500' :
                              'border-l-gray-500'
                            )}
                          >
                            <CardHeader className="pb-3">
                              <div className="flex items-start justify-between">
                                <div className="flex items-start gap-3">
                                  {step.icon && <span className="text-2xl">{step.icon}</span>}
                                  <div>
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-xs font-semibold text-gray-500">Step {step.step}</span>
                                      <Badge 
                                        variant={
                                          step.priority === 'critical' ? 'destructive' : 
                                          step.priority === 'high' ? 'default' : 
                                          'secondary'
                                        }
                                      >
                                        {step.priority}
                                      </Badge>
                                    </div>
                                    <CardTitle className="text-base">{step.title}</CardTitle>
                                  </div>
                                </div>
                              </div>
                            </CardHeader>
                            {(step.description || step.action) && (
                              <CardContent className="pt-0">
                                {step.description && (
                                  <p className="text-sm text-gray-600 mb-2">{step.description}</p>
                                )}
                                {step.action && (
                                  <div className="bg-purple-50 p-2 rounded border border-purple-200">
                                    <Label className="text-xs font-semibold text-purple-900 mb-1 block">Action</Label>
                                    <p className="text-xs text-purple-900">{step.action}</p>
                                  </div>
                                )}
                                {step.estimated_effort && (
                                  <p className="text-xs text-gray-500 mt-2">Estimated effort: {step.estimated_effort}</p>
                                )}
                              </CardContent>
                            )}
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Info className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                  <p className="text-lg font-semibold text-gray-900">Recommendations Not Available</p>
                  <p className="text-sm text-gray-500 mt-2">
                    The backend did not return recommendation data. This feature may still be in development.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* TAB 6: AI Chat */}
          <TabsContent value="chat" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-purple-600" />
                  AI Expert Chat
                </CardTitle>
                <CardDescription>
                  Ask questions about your feature engineering pipeline and analysis results
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Chat Messages */}
                <div className="space-y-4 max-h-96 overflow-y-auto p-4 bg-gray-50 rounded-lg">
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-8">
                      <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600 text-sm">Start a conversation with the AI expert</p>
                    </div>
                  ) : (
                    chatHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={cn(
                            'max-w-[80%] rounded-lg p-3',
                            msg.role === 'user'
                              ? 'bg-purple-600 text-white'
                              : 'bg-white text-gray-900 border border-gray-200'
                          )}
                        >
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Suggested Questions */}
                {suggestedQuestions.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Suggested questions:</Label>
                    <div className="flex flex-wrap gap-2">
                      {suggestedQuestions.map((q, idx) => (
                        <Button
                          key={idx}
                          variant="outline"
                          size="sm"
                          onClick={() => handleAskQuestion(q)}
                          disabled={asking}
                        >
                          {q}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Ask anything about your feature engineering pipeline..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !asking && question.trim()) {
                        handleAskQuestion(question);
                      }
                    }}
                  />
                  <Button
                    onClick={() => handleAskQuestion(question)}
                    disabled={!question.trim() || asking}
                  >
                    {asking ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Empty State */}
      {!analysisData && !analysisLoading && (
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <Brain className="w-20 h-20 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Feature Engineering Analysis Available</h3>
            <p className="text-gray-600 mb-6">
              {currentDatasetId 
                ? 'Run the feature engineering pipeline first to generate analysis'
                : 'Select a dataset to view feature engineering analysis'
              }
            </p>
            <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Type detection</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Encoding analysis</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Feature selection</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Quality scorecard</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {analysisLoading && (
        <Card>
          <CardContent className="py-16 text-center">
            <Loader2 className="w-20 h-20 text-purple-600 mx-auto mb-4 animate-spin" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading Analysis...</h3>
            <p className="text-gray-600">Fetching feature engineering intelligence from backend</p>
          </CardContent>
        </Card>
      )}
        </div>
      </div>
    </div>
  );
}