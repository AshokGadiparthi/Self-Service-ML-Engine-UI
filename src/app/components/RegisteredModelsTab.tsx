/**
 * Registered Models Tab Component
 * Complete integration with ML Flow APIs for registered model analysis
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from './ui/progress';
import {
  Sparkles,
  Loader2,
  Trophy,
  AlertTriangle,
  Info,
  MessageSquare,
  Send,
  TrendingUp,
  Activity,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Target,
  Zap,
  ListChecks,
  BarChart3,
  Brain,
  RefreshCw,
} from 'lucide-react';
import { agentService } from '@/services/agent/agentService';
import { useModelRegistry } from '@/hooks/useModelRegistry';
import type {
  CompareModelsResponse,
  ProductionReadinessResponse,
  NextStepsResponse,
  DeepAnalysisResponse,
  RegistryAnalysisResponse,
  ConversationMessage,
  ModelResult,
} from '@/services/agent/types';
import { toast } from 'sonner';
import { cn } from './ui/utils';

interface RegisteredModelsTabProps {
  currentProjectId?: string;
  currentUserId?: string;
}

export function RegisteredModelsTab({ currentProjectId, currentUserId }: RegisteredModelsTabProps) {
  // Use real model registry hook
  const { models, loading: modelsLoading, error: modelsError, refresh: refreshModels } = useModelRegistry(currentProjectId);
  
  console.log('🎯 [RegisteredModelsTab] Rendering with models:', models);
  console.log('🎯 [RegisteredModelsTab] Project ID:', currentProjectId);
  console.log('🎯 [RegisteredModelsTab] Models count:', models.length);
  
  // State
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [registryData, setRegistryData] = useState<RegistryAnalysisResponse | null>(null);
  const [registryLoading, setRegistryLoading] = useState(false);
  
  const [compareData, setCompareData] = useState<CompareModelsResponse | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  
  const [readinessData, setReadinessData] = useState<ProductionReadinessResponse | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  
  const [nextStepsData, setNextStepsData] = useState<NextStepsResponse | null>(null);
  const [nextStepsLoading, setNextStepsLoading] = useState(false);
  
  const [deepAnalysisData, setDeepAnalysisData] = useState<DeepAnalysisResponse | null>(null);
  const [deepAnalysisLoading, setDeepAnalysisLoading] = useState(false);

  // Chat State
  const [chatHistory, setChatHistory] = useState<ConversationMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  // ============================================================================
  // HELPER FUNCTIONS - Convert Real Models to ModelResult Format
  // ============================================================================

  /**
   * Get selected model from real models list
   */
  const getSelectedModel = () => {
    return models.find(m => m.id === selectedModelId);
  };

  /**
   * Convert real registered models to ModelResult format for API calls
   * Uses data from the selected model or all models in the project
   */
  const convertModelsToResults = (): ModelResult[] => {
    if (models.length === 0) {
      console.warn('⚠️ No models available to convert');
      return [];
    }

    console.log('🔄 Converting real models to ModelResult format:', models);

    return models.map(model => {
      // Get metrics from the current version or model level
      const currentVersion = model.versions?.find(v => v.is_current);
      
      return {
        algorithm: model.best_algorithm || currentVersion?.algorithm || 'Unknown',
        train_score: currentVersion?.train_score,
        test_score: currentVersion?.test_score || currentVersion?.accuracy || model.best_accuracy,
        precision: currentVersion?.precision,
        recall: currentVersion?.recall,
        f1_score: currentVersion?.f1_score,
        roc_auc: currentVersion?.roc_auc,
        status: 'success' as const,
      };
    });
  };

  /**
   * Get only the selected model as ModelResult (for model-specific analysis)
   */
  const getSelectedModelResult = (): ModelResult[] => {
    const selectedModel = getSelectedModel();
    if (!selectedModel) {
      console.warn('⚠️ No model selected');
      return [];
    }

    const currentVersion = selectedModel.versions?.find(v => v.is_current);
    
    const result: ModelResult = {
      algorithm: selectedModel.best_algorithm || currentVersion?.algorithm || 'Unknown',
      train_score: currentVersion?.train_score,
      test_score: currentVersion?.test_score || currentVersion?.accuracy || selectedModel.best_accuracy,
      precision: currentVersion?.precision,
      recall: currentVersion?.recall,
      f1_score: currentVersion?.f1_score,
      roc_auc: currentVersion?.roc_auc,
      status: 'success' as const,
    };

    console.log('🎯 Selected model result:', result);
    return [result]; // Return as array for API consistency
  };

  /**
   * Get dataset ID from selected model's source
   */
  const getDatasetId = (): string => {
    const model = getSelectedModel();
    return model?.source_dataset_id || selectedDatasetId || '';
  };

  // ============================================================================
  // LOAD REGISTRY ON MOUNT
  // ============================================================================

  useEffect(() => {
    if (currentProjectId) {
      loadRegistry();
    }
  }, [currentProjectId]);

  // Auto-select first model when models are loaded
  useEffect(() => {
    if (models.length > 0 && !selectedModelId) {
      setSelectedModelId(models[0].id);
    }
  }, [models, selectedModelId]);

  // Clear all analysis data when model selection changes
  useEffect(() => {
    if (selectedModelId) {
      console.log('🔄 [Model Changed] Clearing all analysis data for new model:', selectedModelId);
      setDeepAnalysisData(null);
      setCompareData(null);
      setReadinessData(null);
      setNextStepsData(null);
      setChatHistory([]);
      setSuggestedQuestions([]);
    }
  }, [selectedModelId]);

  // ============================================================================
  // API INTEGRATION FUNCTIONS
  // ============================================================================

  const loadRegistry = async () => {
    if (!currentProjectId) return;

    setRegistryLoading(true);
    console.log('🔍 [API Call] /api/v1/agent/mlflow/registry-analysis', { project_id: currentProjectId });
    
    try {
      const response = await agentService.getRegistryAnalysis({
        project_id: currentProjectId,
      });
      
      console.log('✅ [API Response] Registry Analysis:', response);
      setRegistryData(response);
      
      // Auto-select first model if available
      if (response.models.length > 0 && !selectedModelId) {
        setSelectedModelId(response.models[0].id);
      }
    } catch (error: any) {
      console.error('❌ [API Error] Registry Analysis failed:', error);
      toast.error(error.message || 'Failed to load registered models');
    } finally {
      setRegistryLoading(false);
    }
  };

  const handleCompareModels = async () => {
    if (!selectedModelId || !currentProjectId) {
      toast.error('Please select a registered model');
      return;
    }

    setCompareLoading(true);
    console.log('🔍 [API Call] /api/v1/agent/mlflow/compare', {
      model_results: convertModelsToResults(), // Send ALL models for comparison
      project_id: currentProjectId,
      model_id: selectedModelId,
    });

    try {
      const response = await agentService.compareModels({
        model_results: convertModelsToResults(), // Send ALL models
        dataset_id: getDatasetId(),
        project_id: currentProjectId,
      });

      console.log('✅ [API Response] Compare Models:', response);
      setCompareData(response);
      setSuggestedQuestions(response.suggested_questions || []);
      toast.success('Model comparison complete!');
    } catch (error: any) {
      console.error('❌ [API Error] Compare Models failed:', error);
      toast.error(error.message || 'Failed to compare models');
    } finally {
      setCompareLoading(false);
    }
  };

  const handleCheckReadiness = async () => {
    if (!selectedModelId || !currentProjectId) {
      toast.error('Please select a registered model');
      return;
    }

    setReadinessLoading(true);
    console.log('🔍 [API Call] /api/v1/agent/mlflow/production-readiness', {
      model_results: getSelectedModelResult(),
      project_id: currentProjectId,
      model_id: selectedModelId,
    });

    try {
      const response = await agentService.getProductionReadiness({
        model_results: getSelectedModelResult(),
        dataset_id: getDatasetId(),
        project_id: currentProjectId,
        model_id: selectedModelId,
      });

      console.log('✅ [API Response] Production Readiness:', response);
      setReadinessData(response);
      toast.success('Production readiness check complete!');
    } catch (error: any) {
      console.error('❌ [API Error] Production Readiness failed:', error);
      toast.error(error.message || 'Failed to check readiness');
    } finally {
      setReadinessLoading(false);
    }
  };

  const handleGetNextSteps = async () => {
    if (!selectedModelId || !currentProjectId) {
      toast.error('Please select a registered model');
      return;
    }

    setNextStepsLoading(true);
    console.log('🔍 [API Call] /api/v1/agent/mlflow/next-steps', {
      model_results: getSelectedModelResult(),
      project_id: currentProjectId,
      model_id: selectedModelId,
    });

    try {
      const response = await agentService.getNextSteps({
        model_results: getSelectedModelResult(),
        dataset_id: getDatasetId(),
        project_id: currentProjectId,
      });

      console.log('✅ [API Response] Next Steps:', response);
      setNextStepsData(response);
      toast.success('Next steps generated!');
    } catch (error: any) {
      console.error('❌ [API Error] Next Steps failed:', error);
      toast.error(error.message || 'Failed to get next steps');
    } finally {
      setNextStepsLoading(false);
    }
  };

  const handleDeepAnalysis = async () => {
    if (!selectedModelId || !currentProjectId) {
      toast.error('Please select a registered model');
      return;
    }

    setDeepAnalysisLoading(true);
    console.log('🔍 [API Call] /api/v1/agent/mlflow/deep-analysis', {
      model_results: getSelectedModelResult(),
      project_id: currentProjectId,
      model_id: selectedModelId,
      class_names: ['No Churn', 'Churn'],
    });

    try {
      const response = await agentService.getDeepAnalysis({
        model_results: getSelectedModelResult(),
        dataset_id: getDatasetId(),
        project_id: currentProjectId,
        model_id: selectedModelId,
        class_names: ['No Churn', 'Churn'],
      });

      console.log('✅ [API Response] Deep Analysis:', response);
      setDeepAnalysisData(response);
      toast.success('Deep analysis complete!');
    } catch (error: any) {
      console.error('❌ [API Error] Deep Analysis failed:', error);
      toast.error(error.message || 'Failed to perform deep analysis');
    } finally {
      setDeepAnalysisLoading(false);
    }
  };

  const handleAskQuestion = async (q: string) => {
    if (!q.trim()) return;

    setAsking(true);
    
    const payload = {
      screen: 'mlflow',
      question: q,
      project_id: currentProjectId,
      dataset_id: getDatasetId(),
      extra: {
        training_completed: true,
        model_results: convertModelsToResults(),
        best_algorithm: compareData?.winner?.algorithm,
        best_score: compareData?.winner?.test_score,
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
  // RENDER
  // ============================================================================

  const selectedModel = registryData?.models.find(m => m.id === selectedModelId);

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Registered Models</h2>
          <p className="text-sm text-gray-500 mt-1">
            AI-powered analysis of your registered ML models
          </p>
        </div>
        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
          <Sparkles className="w-3 h-3 mr-1" />
          Powered by Claude
        </Badge>
      </div>

      {/* Model Selection Card */}
      <Card>
        <CardHeader>
          <CardTitle>Select Model</CardTitle>
          <CardDescription>Choose a registered model to analyze</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Registered Model</Label>
              <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                <SelectTrigger>
                  <SelectValue placeholder={modelsLoading ? "Loading models..." : models.length === 0 ? "No models available" : "Select a model..."} />
                </SelectTrigger>
                <SelectContent>
                  {models.map(model => {
                    const currentVersion = model.versions?.find(v => v.is_current);
                    const displayName = `${model.name} - ${model.best_algorithm || currentVersion?.algorithm || 'Unknown'} (v${model.current_version})`;
                    
                    return (
                      <SelectItem key={model.id} value={model.id}>
                        {displayName}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {modelsError && (
                <p className="text-xs text-red-600 mt-1">{modelsError}</p>
              )}
            </div>
            <div>
              <Label>Project</Label>
              <div className="flex gap-2">
                <Input value={currentProjectId || 'No project selected'} disabled className="flex-1" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    refreshModels();
                    loadRegistry();
                  }}
                  disabled={modelsLoading || registryLoading}
                  title="Refresh models"
                >
                  <RefreshCw className={cn("w-4 h-4", (modelsLoading || registryLoading) && "animate-spin")} />
                </Button>
              </div>
            </div>
          </div>

          {selectedModel && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Model Info</AlertTitle>
              <AlertDescription>
                <div className="grid grid-cols-4 gap-4 mt-2">
                  <div>
                    <p className="text-xs text-gray-500">Algorithm</p>
                    <p className="font-semibold text-sm">{selectedModel.best_algorithm}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Accuracy</p>
                    <p className="font-semibold text-sm">{selectedModel.best_accuracy_pct}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Status</p>
                    <Badge variant={selectedModel.is_deployed ? 'default' : 'secondary'}>
                      {selectedModel.is_deployed ? 'Deployed' : 'Not Deployed'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Version</p>
                    <p className="font-semibold text-sm">{selectedModel.current_version}</p>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">
            <Activity className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="compare">
            <BarChart3 className="w-4 h-4 mr-2" />
            Compare
          </TabsTrigger>
          <TabsTrigger value="readiness">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Readiness
          </TabsTrigger>
          <TabsTrigger value="next-steps">
            <ArrowRight className="w-4 h-4 mr-2" />
            Next Steps
          </TabsTrigger>
          <TabsTrigger value="chat">
            <MessageSquare className="w-4 h-4 mr-2" />
            AI Chat
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Overview */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Total Models</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-purple-600">{registryData?.total_registered || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Deployed</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-green-600">{registryData?.total_deployed || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Total Versions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-blue-600">{registryData?.total_versions || 0}</p>
              </CardContent>
            </Card>
          </div>

          <Button onClick={handleDeepAnalysis} disabled={!selectedModelId || deepAnalysisLoading} className="w-full">
            {deepAnalysisLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                Run Deep Analysis
              </>
            )}
          </Button>

          {deepAnalysisData && (
            <div className="space-y-4">
              {/* Production Readiness */}
              <Card className={cn(
                "border-2",
                deepAnalysisData.production_readiness.verdict === 'ready' ? 'border-green-500 bg-green-50/30' :
                deepAnalysisData.production_readiness.verdict === 'warning' ? 'border-yellow-500 bg-yellow-50/30' :
                'border-red-500 bg-red-50/30'
              )}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {deepAnalysisData.production_readiness.verdict === 'ready' ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <XCircle className="w-5 h-5 text-red-600" />}
                    {deepAnalysisData.production_readiness.message}
                  </CardTitle>
                  <CardDescription>Score: {deepAnalysisData.production_readiness.score}/{deepAnalysisData.production_readiness.max_score}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress value={deepAnalysisData.production_readiness.percentage} className="mb-4" />
                  <div className="space-y-2">
                    {deepAnalysisData.production_readiness.checks.slice(0, 3).map((check, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          {check.passed ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-red-600" />}
                          {check.name}
                        </span>
                        <Badge variant={check.passed ? 'default' : 'destructive'}>{check.value}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Feature Importance */}
              {deepAnalysisData.feature_importance_analysis.available && (
                <Card>
                  <CardHeader>
                    <CardTitle>Top Features</CardTitle>
                    <CardDescription>{deepAnalysisData.feature_importance_analysis.total_features} total features</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {deepAnalysisData.feature_importance_analysis.top_features.map((feature, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="text-sm">{feature.rank}. {feature.feature}</span>
                          <span className="text-sm font-semibold text-purple-600">{feature.importance_pct}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: Compare Models */}
        <TabsContent value="compare" className="space-y-6 mt-6">
          <Button onClick={handleCompareModels} disabled={!selectedModelId || compareLoading} className="w-full">
            {compareLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Comparing...
              </>
            ) : (
              <>
                <BarChart3 className="w-4 h-4 mr-2" />
                Compare Models
              </>
            )}
          </Button>

          {compareData && (
            <>
              {/* Winner Card */}
              <Card className="border-2 border-green-500 bg-green-50/30">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Trophy className="w-6 h-6 text-yellow-500" />
                      <div>
                        <CardTitle className="text-xl">{compareData.winner.algorithm}</CardTitle>
                        <CardDescription className="text-green-700">
                          Winner - {compareData.winner.test_score_pct} accuracy
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-green-600 text-white border-green-700">
                      {compareData.winner.generalization_label} Generalization
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <Label className="text-xs text-gray-600">Margin</Label>
                      <p className="text-lg font-bold text-gray-900">{compareData.winner.margin_pct}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-gray-600">Runner-up</Label>
                      <p className="text-sm text-gray-900">{compareData.winner.runner_up}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-gray-600">Category</Label>
                      <Badge variant="secondary">{compareData.winner.category}</Badge>
                    </div>
                    <div>
                      <Label className="text-xs text-gray-600">Gap</Label>
                      <p className="text-sm text-gray-900">{(compareData.winner.generalization_gap * 100).toFixed(2)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Rankings */}
              <Card>
                <CardHeader>
                  <CardTitle>Model Rankings</CardTitle>
                  <CardDescription>All trained models ranked by performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {compareData.rankings.map((row) => (
                      <div
                        key={row.rank}
                        className={cn(
                          'flex items-center gap-4 p-3 rounded-lg',
                          row.rank === 1 ? 'bg-yellow-50 border border-yellow-300' : 'bg-gray-50'
                        )}
                      >
                        <div className="w-8 text-center font-bold text-gray-900">
                          {row.rank === 1 ? <Trophy className="w-5 h-5 text-yellow-500 mx-auto" /> : row.rank}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">{row.algorithm}</p>
                          <p className="text-xs text-gray-500">{row.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900">{row.test_score_pct}</p>
                          <p className="text-xs text-gray-500">{row.generalization || 'N/A'}</p>
                        </div>
                        <Badge variant={row.rank <= 3 ? 'default' : 'outline'}>{row.distance_pct}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Insights */}
              {compareData.insights && compareData.insights.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>AI Insights</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc list-inside space-y-1">
                      {compareData.insights.map((insight, idx) => (
                        <li key={idx} className="text-sm">{insight}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        {/* TAB 3: Production Readiness */}
        <TabsContent value="readiness" className="space-y-6 mt-6">
          <Button onClick={handleCheckReadiness} disabled={!selectedModelId || readinessLoading} className="w-full">
            {readinessLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Check Production Readiness
              </>
            )}
          </Button>

          {readinessData && (
            <>
              <Card className={cn(
                "border-2",
                readinessData.verdict === 'ready' ? 'border-green-500 bg-green-50/30' :
                readinessData.verdict === 'warning' ? 'border-yellow-500 bg-yellow-50/30' :
                'border-red-500 bg-red-50/30'
              )}>
                <CardHeader>
                  <CardTitle>{readinessData.message}</CardTitle>
                  <CardDescription>
                    Winner: {readinessData.winner_algorithm} ({readinessData.winner_score})
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress value={readinessData.percentage} className="mb-6" />
                  <div className="space-y-3">
                    {readinessData.checks.map((check, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 bg-white rounded-lg border">
                        {check.passed ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{check.name}</p>
                          <p className="text-xs text-gray-600 mt-1">{check.detail}</p>
                        </div>
                        <Badge variant={check.passed ? 'default' : 'destructive'}>{check.value}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {readinessData.warnings.length > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Warnings</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc list-inside space-y-1 mt-2">
                      {readinessData.warnings.map((warning, idx) => (
                        <li key={idx} className="text-sm">{warning.detail}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}
        </TabsContent>

        {/* TAB 4: Next Steps */}
        <TabsContent value="next-steps" className="space-y-6 mt-6">
          <Button onClick={handleGetNextSteps} disabled={!selectedModelId || nextStepsLoading} className="w-full">
            {nextStepsLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <ListChecks className="w-4 h-4 mr-2" />
                Get AI Recommendations
              </>
            )}
          </Button>

          {nextStepsData && (
            <div className="space-y-4">
              <Alert>
                <Target className="h-4 w-4" />
                <AlertTitle>Recommended Actions</AlertTitle>
                <AlertDescription>
                  {nextStepsData.total_steps} steps identified ({nextStepsData.high_priority_count} high priority)
                </AlertDescription>
              </Alert>

              {nextStepsData.steps.map((step, idx) => (
                <Card key={idx} className={cn(
                  step.priority === 'high' ? 'border-l-4 border-l-red-500' :
                  step.priority === 'medium' ? 'border-l-4 border-l-yellow-500' :
                  'border-l-4 border-l-blue-500'
                )}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">
                          Step {step.step}: {step.title}
                        </CardTitle>
                        <CardDescription className="mt-2">{step.description}</CardDescription>
                      </div>
                      <Badge variant={
                        step.priority === 'high' ? 'destructive' :
                        step.priority === 'medium' ? 'default' :
                        'secondary'
                      }>
                        {step.priority}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>Effort: <strong>{step.effort}</strong></span>
                      <span>•</span>
                      <span>Impact: <strong>{step.impact}</strong></span>
                      <span>•</span>
                      <span>Category: <strong>{step.category}</strong></span>
                    </div>
                    <Button variant="outline" size="sm" className="mt-3">
                      {step.action_label}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 5: AI Chat */}
        <TabsContent value="chat" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-purple-600" />
                AI Expert Chat
              </CardTitle>
              <CardDescription>
                Ask questions about your registered models and training results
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
                  placeholder="Ask anything about your models..."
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
    </div>
  );
}