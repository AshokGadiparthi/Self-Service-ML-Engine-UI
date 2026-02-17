/**
 * ML Flow AI Tab Component
 * Integrates with ML Flow AI APIs for smart configuration and training analysis
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Sparkles,
  Brain,
  Loader2,
  Settings,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Info,
  Trophy,
  Play,
  MessageSquare,
  Send,
  Lightbulb,
  Target,
  Activity,
  Zap,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { agentService } from '@/services/agent/agentService';
import type {
  SmartConfigResponse,
  ModelResult,
  WinnerModel,
  RankingRow,
  TrainingIssue,
  ConversationMessage,
} from '@/services/agent/types';
import { toast } from 'sonner';
import { cn } from './ui/utils';

interface MLFlowAIProps {
  datasets: Array<{ id: string; name: string; rows: number }>;
  currentProjectId?: string;
  currentUserId?: string;
}

export function MLFlowAITab({ datasets, currentProjectId, currentUserId }: MLFlowAIProps) {
  // Pre-Training State
  const [selectedDataset, setSelectedDataset] = useState<string>('');
  const [targetColumn, setTargetColumn] = useState<string>('');
  const [problemType, setProblemType] = useState<'classification' | 'regression'>('classification');
  const [smartConfig, setSmartConfig] = useState<SmartConfigResponse | null>(null);
  const [configLoading, setConfigLoading] = useState(false);

  // Training State
  const [trainingResults, setTrainingResults] = useState<ModelResult[]>([]);
  const [winnerData, setWinnerData] = useState<WinnerModel | null>(null);
  const [rankings, setRankings] = useState<RankingRow[]>([]);
  const [trainingIssues, setTrainingIssues] = useState<TrainingIssue[]>([]);
  const [postTrainingLoading, setPostTrainingLoading] = useState(false);

  // Chat State
  const [chatHistory, setChatHistory] = useState<ConversationMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  // Configuration State
  const [selectedAlgorithms, setSelectedAlgorithms] = useState<Set<string>>(new Set());
  const [scalingMethod, setScalingMethod] = useState('standard');
  const [cvFolds, setCvFolds] = useState(5);
  const [testSize, setTestSize] = useState(0.2);
  const [stratified, setStratified] = useState(true);

  // ============================================================================
  // SCENARIO B: Smart Configuration
  // ============================================================================

  const handleGetSmartConfig = async () => {
    if (!selectedDataset || !targetColumn) {
      toast.error('Please select a dataset and target column');
      return;
    }

    setConfigLoading(true);
    try {
      const config = await agentService.getSmartConfig({
        dataset_id: selectedDataset,
        target_column: targetColumn,
        problem_type: problemType,
        project_id: currentProjectId,
        user_id: currentUserId,
      });

      setSmartConfig(config);

      // Auto-apply recommendations
      const algos = new Set(config.recommended_algorithms.map(a => a.algorithm));
      setSelectedAlgorithms(algos);
      setScalingMethod(config.scaling_method);
      setCvFolds(config.cv_folds);
      setTestSize(config.test_size);
      setStratified(config.stratified);
      setSuggestedQuestions(config.suggested_questions);

      toast.success('Smart configuration generated!');
    } catch (error: any) {
      console.error('Failed to get smart config:', error);
      toast.error(error.message || 'Failed to generate configuration');
    } finally {
      setConfigLoading(false);
    }
  };

  // ============================================================================
  // SCENARIO C: Post-Training Analysis
  // ============================================================================

  const handleAnalyzeTrainingResults = async () => {
    if (!selectedDataset || trainingResults.length === 0) {
      toast.error('No training results available');
      return;
    }

    setPostTrainingLoading(true);
    try {
      const response = await agentService.getInsights({
        screen: 'mlflow',
        dataset_id: selectedDataset,
        project_id: currentProjectId,
        user_id: currentUserId,
        extra: {
          training_completed: true,
          best_algorithm: trainingResults[0]?.algorithm,
          best_score: trainingResults[0]?.test_score,
          total_models_trained: trainingResults.filter(r => r.status === 'success').length,
          total_models_failed: trainingResults.filter(r => r.status === 'failed').length,
          problem_type: problemType,
          target_column: targetColumn,
          model_results: trainingResults,
        },
      });

      // Extract ML Flow analysis
      const mlflowAnalysis = response.recommendations?.mlflow_analysis;
      if (mlflowAnalysis) {
        setWinnerData(mlflowAnalysis.winner);
        setRankings(mlflowAnalysis.rankings);
        setSuggestedQuestions(mlflowAnalysis.suggested_questions || []);
      }

      // Extract training issues
      const issues = response.recommendations?.training_issues || [];
      setTrainingIssues(issues);

      toast.success('Training analysis complete!');
    } catch (error: any) {
      console.error('Failed to analyze training results:', error);
      toast.error(error.message || 'Failed to analyze results');
    } finally {
      setPostTrainingLoading(false);
    }
  };

  // ============================================================================
  // SCENARIO G: AI Chat
  // ============================================================================

  const handleAskQuestion = async (q: string) => {
    if (!q.trim()) return;

    setAsking(true);
    try {
      const response = await agentService.ask({
        screen: 'mlflow',
        question: q,
        dataset_id: selectedDataset,
        project_id: currentProjectId,
        user_id: currentUserId,
        extra: {
          training_completed: trainingResults.length > 0,
          best_algorithm: winnerData?.algorithm,
          best_score: winnerData?.test_score,
          model_results: trainingResults,
        },
        conversation_history: chatHistory,
      });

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
      console.error('Failed to ask question:', error);
      toast.error(error.message || 'Failed to get answer');
    } finally {
      setAsking(false);
    }
  };

  // ============================================================================
  // MOCK TRAINING RESULTS (for demo)
  // ============================================================================

  const simulateTraining = () => {
    const mockResults: ModelResult[] = [
      {
        algorithm: 'GradientBoostingClassifier',
        train_score: 0.8007,
        test_score: 0.7913,
        roc_auc: 0.8326,
        status: 'success',
      },
      {
        algorithm: 'LogisticRegression',
        train_score: 0.7948,
        test_score: 0.7892,
        roc_auc: 0.8291,
        status: 'success',
      },
      {
        algorithm: 'RandomForestClassifier',
        train_score: 0.7693,
        test_score: 0.7260,
        status: 'success',
      },
      {
        algorithm: 'XGBClassifier',
        train_score: 0.8120,
        test_score: 0.7850,
        roc_auc: 0.8310,
        status: 'success',
      },
    ];

    setTrainingResults(mockResults);
    toast.success('Mock training complete! Click "Analyze Results" to see AI insights.');
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">ML Flow AI Assistant</h2>
          <p className="text-sm text-gray-500 mt-1">
            AI-powered configuration, training analysis, and expert advice
          </p>
        </div>
        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
          <Sparkles className="w-3 h-3 mr-1" />
          Powered by Claude
        </Badge>
      </div>

      <Tabs defaultValue="config" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="config">
            <Settings className="w-4 h-4 mr-2" />
            Configuration
          </TabsTrigger>
          <TabsTrigger value="results">
            <Trophy className="w-4 h-4 mr-2" />
            Training Results
          </TabsTrigger>
          <TabsTrigger value="chat">
            <MessageSquare className="w-4 h-4 mr-2" />
            AI Chat
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Configuration */}
        <TabsContent value="config" className="space-y-6 mt-6">
          {/* Dataset Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dataset & Target</CardTitle>
              <CardDescription>
                Select your dataset and target column for ML training
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Dataset</Label>
                  <Select value={selectedDataset} onValueChange={setSelectedDataset}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select dataset..." />
                    </SelectTrigger>
                    <SelectContent>
                      {datasets.map(dataset => (
                        <SelectItem key={dataset.id} value={dataset.id}>
                          {dataset.name} ({dataset.rows} rows)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Target Column</Label>
                  <Input
                    placeholder="e.g., Churn, Price"
                    value={targetColumn}
                    onChange={(e) => setTargetColumn(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Problem Type</Label>
                  <Select value={problemType} onValueChange={(v: any) => setProblemType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="classification">Classification</SelectItem>
                      <SelectItem value="regression">Regression</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleGetSmartConfig}
                disabled={!selectedDataset || !targetColumn || configLoading}
                className="w-full"
              >
                {configLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating Configuration...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate AI Configuration
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Smart Configuration Results */}
          {smartConfig && (
            <>
              {/* Summary */}
              <Card className="border-purple-200 bg-purple-50/30">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Problem Type</p>
                      <p className="text-lg font-bold text-gray-900 capitalize">
                        {smartConfig.problem_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Algorithms</p>
                      <p className="text-lg font-bold text-purple-600">
                        {smartConfig.recommended_algorithms.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">CV Folds</p>
                      <p className="text-lg font-bold text-gray-900">{smartConfig.cv_folds}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Est. Time</p>
                      <p className="text-lg font-bold text-green-600">
                        {smartConfig.estimated_training_time}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Algorithm Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recommended Algorithms</CardTitle>
                  <CardDescription>
                    AI-selected algorithms optimized for your data
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {smartConfig.recommended_algorithms.map((algo) => (
                    <div
                      key={algo.algorithm}
                      className={cn(
                        'flex items-center gap-3 p-4 rounded-lg border-2',
                        algo.tier === 'recommended'
                          ? 'border-green-300 bg-green-50/30'
                          : algo.tier === 'baseline'
                          ? 'border-blue-300 bg-blue-50/30'
                          : 'border-gray-200 bg-gray-50/30'
                      )}
                    >
                      <Checkbox
                        checked={selectedAlgorithms.has(algo.algorithm)}
                        onCheckedChange={(checked) => {
                          const newSet = new Set(selectedAlgorithms);
                          if (checked) {
                            newSet.add(algo.algorithm);
                          } else {
                            newSet.delete(algo.algorithm);
                          }
                          setSelectedAlgorithms(newSet);
                        }}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-gray-900">{algo.algorithm}</span>
                          <Badge
                            variant={
                              algo.tier === 'recommended'
                                ? 'default'
                                : algo.tier === 'baseline'
                                ? 'secondary'
                                : 'outline'
                            }
                          >
                            {algo.tier}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{algo.reason}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Configuration Details */}
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Preprocessing</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <Label className="text-sm">Scaling Method</Label>
                      <p className="text-gray-900 font-medium">{smartConfig.scaling_method}</p>
                      {smartConfig.encoding_strategy?.reason && (
                        <p className="text-xs text-gray-500 mt-1">
                          {smartConfig.encoding_strategy.reason}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm">Encoding</Label>
                      <p className="text-gray-900 font-medium">
                        {smartConfig.encoding_strategy?.method || 'Not specified'}
                      </p>
                      {smartConfig.encoding_strategy?.reason && (
                        <p className="text-xs text-gray-500 mt-1">
                          {smartConfig.encoding_strategy.reason}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Cross-Validation</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <Label className="text-sm">CV Folds</Label>
                      <p className="text-gray-900 font-medium">{smartConfig.cv_folds}</p>
                    </div>
                    <div>
                      <Label className="text-sm">Test Size</Label>
                      <p className="text-gray-900 font-medium">
                        {(smartConfig.test_size * 100).toFixed(0)}%
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm">Stratified</Label>
                      <Badge variant={smartConfig.stratified ? 'default' : 'secondary'}>
                        {smartConfig.stratified ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Rationale */}
              {smartConfig.rationale && smartConfig.rationale.length > 0 && (
                <Alert>
                  <Lightbulb className="h-4 w-4" />
                  <AlertTitle>AI Rationale</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc list-inside space-y-1 mt-2">
                      {smartConfig.rationale.map((reason, idx) => (
                        <li key={idx} className="text-sm">
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Demo: Simulate Training */}
              <Button onClick={simulateTraining} variant="outline" className="w-full">
                <Play className="w-4 h-4 mr-2" />
                Simulate Training (Demo)
              </Button>
            </>
          )}
        </TabsContent>

        {/* TAB 2: Training Results */}
        <TabsContent value="results" className="space-y-6 mt-6">
          {trainingResults.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">No training results yet</p>
                <p className="text-sm text-gray-500">
                  Generate a configuration and run training to see AI analysis
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Training Results</h3>
                  <p className="text-sm text-gray-500">
                    {trainingResults.filter(r => r.status === 'success').length} models trained
                  </p>
                </div>
                <Button
                  onClick={handleAnalyzeTrainingResults}
                  disabled={postTrainingLoading}
                >
                  {postTrainingLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4 mr-2" />
                      Analyze Results
                    </>
                  )}
                </Button>
              </div>

              {/* Winner Card */}
              {winnerData && (
                <Card className="border-2 border-green-500 bg-green-50/30">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Trophy className="w-6 h-6 text-yellow-500" />
                        <div>
                          <CardTitle className="text-xl">{winnerData.algorithm}</CardTitle>
                          <CardDescription className="text-green-700">
                            Winner - {winnerData.test_score_pct} accuracy
                          </CardDescription>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className="bg-green-600 text-white border-green-700"
                      >
                        {winnerData.generalization_label} Generalization
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <Label className="text-xs text-gray-600">Margin</Label>
                        <p className="text-lg font-bold text-gray-900">{winnerData.margin_pct}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-600">Runner-up</Label>
                        <p className="text-sm text-gray-900">{winnerData.runner_up}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-600">Category</Label>
                        <Badge variant="secondary">{winnerData.category}</Badge>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-600">Gap</Label>
                        <p className="text-sm text-gray-900">
                          {(winnerData.generalization_gap * 100).toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Rankings Table */}
              {rankings.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Model Rankings</CardTitle>
                    <CardDescription>All trained models ranked by performance</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {rankings.map((row) => (
                        <div
                          key={row.rank}
                          className={cn(
                            'flex items-center gap-4 p-3 rounded-lg',
                            row.rank === 1 ? 'bg-yellow-50 border border-yellow-300' : 'bg-gray-50'
                          )}
                        >
                          <div className="w-8 text-center font-bold text-gray-900">
                            {row.rank === 1 ? <Trophy className="w-5 h-5 text-yellow-500" /> : row.rank}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900">{row.algorithm}</p>
                            <p className="text-xs text-gray-500">{row.category}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-gray-900">{row.test_score_pct}</p>
                            <p className="text-xs text-gray-500">
                              {row.generalization || 'N/A'}
                            </p>
                          </div>
                          <Badge variant={row.rank <= 3 ? 'default' : 'outline'}>
                            {row.distance_pct}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Training Issues */}
              {trainingIssues.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-500" />
                      Training Insights
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {trainingIssues.map((issue, idx) => (
                      <Alert
                        key={idx}
                        variant={issue.severity === 'critical' ? 'destructive' : 'default'}
                      >
                        <AlertTitle className="flex items-center gap-2">
                          {issue.severity === 'critical' && <AlertTriangle className="w-4 h-4" />}
                          {issue.severity === 'warning' && <AlertTriangle className="w-4 h-4" />}
                          {issue.severity === 'info' && <Info className="w-4 h-4" />}
                          {issue.title}
                        </AlertTitle>
                        <AlertDescription>
                          <p className="text-sm mb-2">{issue.description}</p>
                          {issue.action && (
                            <p className="text-sm font-semibold">Action: {issue.action}</p>
                          )}
                        </AlertDescription>
                      </Alert>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        {/* TAB 3: AI Chat */}
        <TabsContent value="chat" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-purple-600" />
                AI Expert Chat
              </CardTitle>
              <CardDescription>
                Ask questions about your ML configuration and training results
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
                  placeholder="Ask anything about your ML configuration or results..."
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