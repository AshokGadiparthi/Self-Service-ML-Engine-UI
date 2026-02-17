# ML Flow AI Integration Guide

Complete guide for integrating ML Flow AI features into your React frontend.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Pre-Training: Page Load Insights](#pre-training-page-load-insights)
3. [Smart Configuration](#smart-configuration)
4. [Post-Training Analysis](#post-training-analysis)
5. [Model Comparison](#model-comparison)
6. [Explain Winner](#explain-winner)
7. [Head-to-Head](#head-to-head)
8. [AI Chat](#ai-chat)
9. [Complete Examples](#complete-examples)

---

## Quick Start

### Import the Service

```typescript
import { agentService } from '@/services/agent/agentService';
import type {
  InsightResponse,
  SmartConfigResponse,
  CompareModelsResponse,
  // ... other types
} from '@/services/agent/types';
```

---

## Pre-Training: Page Load Insights

**When**: ML Flow page loads, user selects dataset and target

**Purpose**: Show AI tips about data readiness, algorithm suggestions, config warnings

### Example Usage

```typescript
// In your MLFlowPage or hook
const [insights, setInsights] = useState<Insight[]>([]);
const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
const [loading, setLoading] = useState(false);

const fetchPreTrainingInsights = async () => {
  if (!selectedDataset || !targetColumn) return;

  setLoading(true);
  try {
    const response = await agentService.getInsights({
      screen: 'mlflow',
      dataset_id: selectedDataset.id,
      project_id: currentProject?.id,
      user_id: currentUser?.email,
      extra: {
        target_column: targetColumn,
        problem_type: problemType, // 'classification' or 'regression'
        selected_algorithms: selectedAlgorithms.map(a => a.name),
        scaling_method: scalingMethod,
        test_size: testSize,
        cv_folds: cvFolds,
        stratified: stratified,
        selected_features: selectedFeatures.map(f => f.name),
      },
      use_llm: 'auto', // or 'always' / 'never'
    });

    setInsights(response.insights);
    setSuggestedQuestions(response.suggested_questions);
    
    // Use recommendations to highlight best practices
    if (response.recommendations?.algorithms) {
      setRecommendedAlgorithms(response.recommendations.algorithms);
    }
  } catch (error) {
    console.error('Failed to fetch insights:', error);
    // Handle error gracefully
  } finally {
    setLoading(false);
  }
};

// Call this when config changes
useEffect(() => {
  fetchPreTrainingInsights();
}, [selectedDataset, targetColumn, selectedAlgorithms]);
```

### Display Insights

```tsx
<div className="space-y-4">
  {insights.map((insight, idx) => (
    <InsightCard key={idx} insight={insight} />
  ))}
  
  {/* Suggested Questions */}
  <div className="flex flex-wrap gap-2">
    {suggestedQuestions.map((question, idx) => (
      <Button
        key={idx}
        variant="outline"
        size="sm"
        onClick={() => handleAskQuestion(question)}
      >
        {question}
      </Button>
    ))}
  </div>
</div>
```

---

## Smart Configuration

**When**: User clicks "AI Recommend" or wants auto-configuration

**Purpose**: Get complete training configuration recommendations

### Example Usage

```typescript
const handleSmartConfig = async () => {
  setLoading(true);
  try {
    const config = await agentService.getSmartConfig({
      dataset_id: selectedDataset.id,
      target_column: targetColumn,
      problem_type: problemType,
      project_id: currentProject?.id,
      user_id: currentUser?.email,
    });

    // Auto-apply recommendations
    setSelectedAlgorithms(config.recommended_algorithms.map(rec => ({
      name: rec.algorithm,
      tier: rec.tier,
      reason: rec.reason,
    })));
    
    setScalingMethod(config.scaling_method);
    setCvFolds(config.cv_folds);
    setTestSize(config.test_size);
    setStratified(config.stratified);

    // Show rationale as toast or info panel
    toast.success(config.rationale.join(' '));
    
    // Display suggested questions
    setSuggestedQuestions(config.suggested_questions);
  } catch (error) {
    console.error('Failed to get smart config:', error);
    toast.error('Failed to get AI recommendations');
  } finally {
    setLoading(false);
  }
};
```

### Display Configuration

```tsx
<Card>
  <CardHeader>
    <CardTitle>AI Recommended Configuration</CardTitle>
    <CardDescription>
      Optimized for {problemType} with {selectedDataset.rows} rows
    </CardDescription>
  </CardHeader>
  <CardContent>
    <div className="space-y-4">
      {/* Algorithms */}
      <div>
        <h4 className="font-semibold mb-2">Recommended Algorithms</h4>
        {recommendedAlgorithms.map((algo, idx) => (
          <div key={idx} className="flex items-center gap-2 mb-2">
            <Checkbox
              checked={selectedAlgorithms.includes(algo.algorithm)}
              onCheckedChange={() => toggleAlgorithm(algo.algorithm)}
            />
            <span>{algo.algorithm}</span>
            <Badge variant={
              algo.tier === 'recommended' ? 'default' : 
              algo.tier === 'baseline' ? 'secondary' : 
              'outline'
            }>
              {algo.tier}
            </Badge>
            <span className="text-sm text-gray-500">{algo.reason}</span>
          </div>
        ))}
      </div>
      
      {/* Configuration */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Scaling Method</Label>
          <Select value={scalingMethod} onValueChange={setScalingMethod}>
            <option value="standard">Standard</option>
            <option value="minmax">MinMax</option>
            <option value="robust">Robust</option>
          </Select>
        </div>
        <div>
          <Label>CV Folds</Label>
          <Input type="number" value={cvFolds} onChange={e => setCvFolds(+e.target.value)} />
        </div>
      </div>
    </div>
  </CardContent>
</Card>
```

---

## Post-Training Analysis

**When**: Training completes, results modal opens

**Purpose**: Get comprehensive analysis of all trained models

### Example Usage

```typescript
const fetchPostTrainingInsights = async (jobResult: TrainingJobResult) => {
  setAnalyzing(true);
  try {
    const response = await agentService.getInsights({
      screen: 'mlflow',
      dataset_id: jobResult.datasetId,
      project_id: currentProject?.id,
      user_id: currentUser?.email,
      extra: {
        training_completed: true,
        job_id: jobResult.jobId,
        execution_time: jobResult.executionTime,
        best_algorithm: jobResult.bestModel.algorithm,
        best_score: jobResult.bestModel.testScore,
        total_models_trained: jobResult.results.filter(r => r.status === 'success').length,
        total_models_failed: jobResult.results.filter(r => r.status === 'failed').length,
        problem_type: jobResult.problemType,
        target_column: jobResult.targetColumn,
        // CRITICAL: Pass ALL model results including failed ones
        model_results: jobResult.results.map(r => ({
          algorithm: r.algorithm,
          train_score: r.trainScore,
          test_score: r.testScore,
          roc_auc: r.rocAuc,
          precision: r.precision,
          recall: r.recall,
          status: r.status,
          error_message: r.errorMessage,
        })),
      },
    });

    // Filter insights by severity
    const criticals = response.insights.filter(i => i.severity === 'critical');
    const warnings = response.insights.filter(i => i.severity === 'warning');
    const infos = response.insights.filter(i => i.severity === 'info');
    const tips = response.insights.filter(i => i.severity === 'tip');

    setInsights(response.insights);
    
    // MF-001 is the winner summary
    const winnerInsight = response.insights.find(i => i.rule_id === 'MF-001');
    if (winnerInsight) {
      setWinnerSummary(winnerInsight);
    }

    // ML Flow analysis data
    const mlflowAnalysis = response.recommendations?.mlflow_analysis;
    if (mlflowAnalysis) {
      setWinnerData(mlflowAnalysis.winner);
      setRankings(mlflowAnalysis.rankings);
      setOverfitAnalysis(mlflowAnalysis.overfitting_analysis);
      setSpreadAnalysis(mlflowAnalysis.performance_spread);
      setCategoryAnalysis(mlflowAnalysis.category_analysis);
      setNarrativeInsights(mlflowAnalysis.insights);
    }

    // Training issues
    const issues = response.recommendations?.training_issues || [];
    setTrainingIssues(issues);

    // Suggested questions
    setSuggestedQuestions(response.suggested_questions);
  } catch (error) {
    console.error('Failed to fetch post-training insights:', error);
  } finally {
    setAnalyzing(false);
  }
};

// Call this in training completion handler
useEffect(() => {
  if (trainingComplete && jobResult) {
    fetchPostTrainingInsights(jobResult);
  }
}, [trainingComplete, jobResult]);
```

### Display Analysis

```tsx
<Tabs defaultValue="overview">
  <TabsList>
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="insights">Insights</TabsTrigger>
    <TabsTrigger value="issues">Issues</TabsTrigger>
  </TabsList>

  <TabsContent value="overview">
    {/* Winner Card */}
    {winnerData && (
      <Card className="border-2 border-green-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            {winnerData.algorithm}
          </CardTitle>
          <CardDescription>
            {winnerData.test_score_pct} accuracy • {winnerData.generalization_label} generalization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-xs text-gray-500">Margin</Label>
              <div className="text-lg font-semibold">{winnerData.margin_pct}</div>
            </div>
            <div>
              <Label className="text-xs text-gray-500">Runner-up</Label>
              <div className="text-sm">{winnerData.runner_up}</div>
            </div>
            <div>
              <Label className="text-xs text-gray-500">Category</Label>
              <Badge>{winnerData.category}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    )}

    {/* Rankings Table */}
    <Card>
      <CardHeader>
        <CardTitle>Model Rankings</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rank</TableHead>
              <TableHead>Algorithm</TableHead>
              <TableHead>Test Score</TableHead>
              <TableHead>Gap</TableHead>
              <TableHead>Generalization</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rankings.map((row) => (
              <TableRow key={row.rank}>
                <TableCell>
                  {row.rank === 1 ? <Trophy className="w-4 h-4 text-yellow-500" /> : row.rank}
                </TableCell>
                <TableCell className="font-medium">{row.algorithm}</TableCell>
                <TableCell>{row.test_score_pct}</TableCell>
                <TableCell>
                  <Badge variant={row.gap! < 0.02 ? 'success' : 'warning'}>
                    {(row.gap! * 100).toFixed(2)}%
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{row.generalization}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </TabsContent>

  <TabsContent value="insights">
    <div className="space-y-4">
      {insights.map((insight, idx) => (
        <InsightCard key={idx} insight={insight} />
      ))}
    </div>
  </TabsContent>

  <TabsContent value="issues">
    <div className="space-y-4">
      {trainingIssues.map((issue, idx) => (
        <Alert key={idx} variant={issue.severity === 'critical' ? 'destructive' : 'default'}>
          <AlertTitle>{issue.title}</AlertTitle>
          <AlertDescription>
            <p>{issue.description}</p>
            {issue.action && (
              <p className="mt-2 font-semibold">Action: {issue.action}</p>
            )}
          </AlertDescription>
        </Alert>
      ))}
    </div>
  </TabsContent>
</Tabs>
```

---

## Model Comparison

**When**: Need standalone comparison analysis

**Purpose**: Compare all models with rankings and analysis

### Example Usage

```typescript
const compareModels = async () => {
  try {
    const comparison = await agentService.compareModels({
      model_results: trainingResults.map(r => ({
        algorithm: r.algorithm,
        train_score: r.trainScore,
        test_score: r.testScore,
        roc_auc: r.rocAuc,
        status: r.status,
        error_message: r.errorMessage,
      })),
      dataset_id: selectedDataset.id,
      project_id: currentProject?.id,
      user_id: currentUser?.email,
    });

    setComparisonData(comparison);
  } catch (error) {
    console.error('Failed to compare models:', error);
  }
};
```

---

## Explain Winner

**When**: User asks "Why did this model win?"

**Purpose**: Get clear explanation of winning model

### Example Usage

```typescript
const explainWinner = async () => {
  try {
    const explanation = await agentService.explainWinner({
      model_results: trainingResults.map(r => ({
        algorithm: r.algorithm,
        train_score: r.trainScore,
        test_score: r.testScore,
        status: r.status,
      })),
      dataset_id: selectedDataset.id,
    });

    setExplanation(explanation);
  } catch (error) {
    console.error('Failed to explain winner:', error);
  }
};
```

### Display Explanation

```tsx
<Card>
  <CardHeader>
    <CardTitle>Why {explanation.winner} won?</CardTitle>
    <CardDescription>{explanation.score_pct} accuracy</CardDescription>
  </CardHeader>
  <CardContent>
    <ul className="space-y-2">
      {explanation.reasons.map((reason, idx) => (
        <li key={idx} className="flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-500 mt-1 shrink-0" />
          <span className="text-sm">{reason}</span>
        </li>
      ))}
    </ul>
  </CardContent>
</Card>
```

---

## Head-to-Head

**When**: User selects 2 models to compare

**Purpose**: Detailed comparison of two specific models

### Example Usage

```typescript
const compareHeadToHead = async (modelA: TrainingResult, modelB: TrainingResult) => {
  try {
    const comparison = await agentService.headToHead({
      model_a: {
        algorithm: modelA.algorithm,
        train_score: modelA.trainScore,
        test_score: modelA.testScore,
        roc_auc: modelA.rocAuc,
        precision: modelA.precision,
        recall: modelA.recall,
      },
      model_b: {
        algorithm: modelB.algorithm,
        train_score: modelB.trainScore,
        test_score: modelB.testScore,
        roc_auc: modelB.rocAuc,
        precision: modelB.precision,
        recall: modelB.recall,
      },
    });

    setHeadToHeadData(comparison);
    setShowComparisonModal(true);
  } catch (error) {
    console.error('Failed to compare models:', error);
  }
};
```

### Display Comparison

```tsx
<Dialog open={showComparisonModal} onOpenChange={setShowComparisonModal}>
  <DialogContent className="max-w-4xl">
    <DialogHeader>
      <DialogTitle>
        {headToHeadData.model_a} vs {headToHeadData.model_b}
      </DialogTitle>
      <DialogDescription>
        Winner: <strong>{headToHeadData.winner}</strong> by {headToHeadData.score_difference_pct}
        {headToHeadData.statistically_significant ? '' : ' (not statistically significant)'}
      </DialogDescription>
    </DialogHeader>

    {/* Metrics Comparison Table */}
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Metric</TableHead>
          <TableHead>{headToHeadData.model_a}</TableHead>
          <TableHead>{headToHeadData.model_b}</TableHead>
          <TableHead>Winner</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Object.entries(headToHeadData.metrics_comparison).map(([metric, data]) => (
          <TableRow key={metric}>
            <TableCell className="font-medium capitalize">{metric.replace('_', ' ')}</TableCell>
            <TableCell>{data[headToHeadData.model_a]?.toFixed(4)}</TableCell>
            <TableCell>{data[headToHeadData.model_b]?.toFixed(4)}</TableCell>
            <TableCell>
              <Badge variant={data.winner === headToHeadData.model_a ? 'default' : 'secondary'}>
                {data.winner}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>

    {/* Advantages */}
    <div className="grid grid-cols-2 gap-4 mt-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{headToHeadData.model_a} Advantages</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1">
            {headToHeadData.advantages[headToHeadData.model_a]?.map((adv, idx) => (
              <li key={idx} className="text-sm flex items-start gap-2">
                <Plus className="w-3 h-3 text-green-500 mt-1 shrink-0" />
                {adv}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{headToHeadData.model_b} Advantages</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1">
            {headToHeadData.advantages[headToHeadData.model_b]?.map((adv, idx) => (
              <li key={idx} className="text-sm flex items-start gap-2">
                <Plus className="w-3 h-3 text-green-500 mt-1 shrink-0" />
                {adv}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>

    {/* Recommendation */}
    <Alert>
      <Lightbulb className="h-4 w-4" />
      <AlertTitle>Recommendation</AlertTitle>
      <AlertDescription>{headToHeadData.recommendation}</AlertDescription>
    </Alert>
  </DialogContent>
</Dialog>
```

---

## AI Chat

**When**: User types question or clicks suggested question

**Purpose**: Interactive Q&A about models and results

### Example Usage

```typescript
const [chatHistory, setChatHistory] = useState<ConversationMessage[]>([]);
const [question, setQuestion] = useState('');
const [asking, setAsking] = useState(false);

const askQuestion = async (q: string) => {
  setAsking(true);
  try {
    const response = await agentService.ask({
      screen: 'mlflow',
      question: q,
      dataset_id: selectedDataset?.id,
      project_id: currentProject?.id,
      user_id: currentUser?.email,
      extra: {
        training_completed: trainingComplete,
        best_algorithm: bestModel?.algorithm,
        best_score: bestModel?.testScore,
        model_results: trainingResults,
      },
      conversation_history: chatHistory,
    });

    // Update chat history
    setChatHistory([
      ...chatHistory,
      { role: 'user', content: q },
      { role: 'assistant', content: response.answer },
    ]);

    // Show follow-up questions
    setFollowUpQuestions(response.follow_up_questions);
    
    setQuestion('');
  } catch (error) {
    console.error('Failed to ask question:', error);
    toast.error('Failed to get answer');
  } finally {
    setAsking(false);
  }
};
```

### Display Chat

```tsx
<Card>
  <CardHeader>
    <CardTitle className="flex items-center gap-2">
      <MessageSquare className="w-5 h-5" />
      AI Expert Chat
    </CardTitle>
  </CardHeader>
  <CardContent className="space-y-4">
    {/* Chat Messages */}
    <div className="space-y-4 max-h-96 overflow-y-auto">
      {chatHistory.map((msg, idx) => (
        <div
          key={idx}
          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[80%] rounded-lg p-3 ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-900'
            }`}
          >
            {msg.content}
          </div>
        </div>
      ))}
    </div>

    {/* Follow-up Questions */}
    {followUpQuestions.length > 0 && (
      <div className="space-y-2">
        <Label className="text-xs text-gray-500">Suggested follow-ups:</Label>
        <div className="flex flex-wrap gap-2">
          {followUpQuestions.map((q, idx) => (
            <Button
              key={idx}
              variant="outline"
              size="sm"
              onClick={() => askQuestion(q)}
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
            askQuestion(question);
          }
        }}
      />
      <Button
        onClick={() => askQuestion(question)}
        disabled={!question.trim() || asking}
      >
        {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
      </Button>
    </div>
  </CardContent>
</Card>
```

---

## Complete Examples

### Complete ML Flow Integration

```typescript
// hooks/useMLFlowAI.ts
import { useState, useEffect } from 'react';
import { agentService } from '@/services/agent/agentService';
import type {
  Insight,
  WinnerModel,
  RankingRow,
  TrainingIssue,
  ConversationMessage,
} from '@/services/agent/types';

export function useMLFlowAI(datasetId?: string, targetColumn?: string) {
  const [preTrainingInsights, setPreTrainingInsights] = useState<Insight[]>([]);
  const [postTrainingInsights, setPostTrainingInsights] = useState<Insight[]>([]);
  const [winnerData, setWinnerData] = useState<WinnerModel | null>(null);
  const [rankings, setRankings] = useState<RankingRow[]>([]);
  const [trainingIssues, setTrainingIssues] = useState<TrainingIssue[]>([]);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [chatHistory, setChatHistory] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(false);

  // Pre-training insights
  const fetchPreTrainingInsights = async (config: any) => {
    if (!datasetId || !targetColumn) return;

    setLoading(true);
    try {
      const response = await agentService.getInsights({
        screen: 'mlflow',
        dataset_id: datasetId,
        extra: config,
      });

      setPreTrainingInsights(response.insights);
      setSuggestedQuestions(response.suggested_questions);
    } catch (error) {
      console.error('Failed to fetch pre-training insights:', error);
    } finally {
      setLoading(false);
    }
  };

  // Post-training analysis
  const fetchPostTrainingAnalysis = async (jobResult: any) => {
    setLoading(true);
    try {
      const response = await agentService.getInsights({
        screen: 'mlflow',
        dataset_id: datasetId,
        extra: {
          training_completed: true,
          ...jobResult,
        },
      });

      setPostTrainingInsights(response.insights);
      
      const mlflowAnalysis = response.recommendations?.mlflow_analysis;
      if (mlflowAnalysis) {
        setWinnerData(mlflowAnalysis.winner);
        setRankings(mlflowAnalysis.rankings);
        setTrainingIssues(response.recommendations?.training_issues || []);
      }
      
      setSuggestedQuestions(response.suggested_questions);
    } catch (error) {
      console.error('Failed to fetch post-training analysis:', error);
    } finally {
      setLoading(false);
    }
  };

  // Smart config
  const getSmartConfig = async () => {
    if (!datasetId || !targetColumn) return null;

    try {
      return await agentService.getSmartConfig({
        dataset_id: datasetId,
        target_column: targetColumn,
        problem_type: 'classification', // or 'regression'
      });
    } catch (error) {
      console.error('Failed to get smart config:', error);
      return null;
    }
  };

  // Ask question
  const askQuestion = async (question: string, extra?: any) => {
    try {
      const response = await agentService.ask({
        screen: 'mlflow',
        question,
        dataset_id: datasetId,
        extra,
        conversation_history: chatHistory,
      });

      setChatHistory([
        ...chatHistory,
        { role: 'user', content: question },
        { role: 'assistant', content: response.answer },
      ]);

      return response;
    } catch (error) {
      console.error('Failed to ask question:', error);
      return null;
    }
  };

  return {
    preTrainingInsights,
    postTrainingInsights,
    winnerData,
    rankings,
    trainingIssues,
    suggestedQuestions,
    chatHistory,
    loading,
    fetchPreTrainingInsights,
    fetchPostTrainingAnalysis,
    getSmartConfig,
    askQuestion,
  };
}
```

### Using the Hook

```typescript
// In your MLFlowPage component
function MLFlowPage() {
  const {
    preTrainingInsights,
    postTrainingInsights,
    winnerData,
    rankings,
    suggestedQuestions,
    fetchPreTrainingInsights,
    fetchPostTrainingAnalysis,
    getSmartConfig,
    askQuestion,
  } = useMLFlowAI(selectedDataset?.id, targetColumn);

  // Fetch pre-training insights when config changes
  useEffect(() => {
    if (selectedDataset && targetColumn) {
      fetchPreTrainingInsights({
        target_column: targetColumn,
        problem_type: problemType,
        selected_algorithms: selectedAlgorithms,
        scaling_method: scalingMethod,
      });
    }
  }, [selectedDataset, targetColumn, selectedAlgorithms]);

  // Handle training completion
  const handleTrainingComplete = async (jobResult: any) => {
    await fetchPostTrainingAnalysis({
      job_id: jobResult.jobId,
      best_algorithm: jobResult.bestModel.algorithm,
      best_score: jobResult.bestModel.testScore,
      model_results: jobResult.results,
    });
  };

  // Handle AI recommend
  const handleAIRecommend = async () => {
    const config = await getSmartConfig();
    if (config) {
      // Apply configuration
      setSelectedAlgorithms(config.recommended_algorithms);
      setScalingMethod(config.scaling_method);
      setCvFolds(config.cv_folds);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pre-training insights */}
      {preTrainingInsights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Insights</CardTitle>
          </CardHeader>
          <CardContent>
            {preTrainingInsights.map((insight, idx) => (
              <InsightCard key={idx} insight={insight} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Configuration */}
      <Button onClick={handleAIRecommend}>
        <Sparkles className="w-4 h-4 mr-2" />
        AI Recommend Configuration
      </Button>

      {/* Post-training results */}
      {winnerData && (
        <WinnerCard winner={winnerData} rankings={rankings} />
      )}

      {/* Suggested questions */}
      {suggestedQuestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestedQuestions.map((q, idx) => (
            <Button
              key={idx}
              variant="outline"
              size="sm"
              onClick={() => askQuestion(q)}
            >
              {q}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## Best Practices

1. **Error Handling**: Always wrap API calls in try-catch blocks
2. **Loading States**: Show loading indicators during API calls
3. **Caching**: The service automatically caches insights - invalidate when needed
4. **User Feedback**: Show toasts/alerts for success/error states
5. **Progressive Disclosure**: Start with simple insights, reveal details on demand
6. **Mobile-Friendly**: Make insights collapsible/expandable for small screens
7. **Accessibility**: Use proper ARIA labels and keyboard navigation

---

## API Reference

All types are exported from `@/services/agent/types`.

### Service Methods

- `getInsights(params)` - Get AI insights for any scenario
- `getSmartConfig(params)` - Get recommended configuration
- `compareModels(params)` - Compare multiple models
- `explainWinner(params)` - Explain winning model
- `headToHead(params)` - Compare two specific models
- `ask(params)` - Ask AI questions

For complete type definitions, see `/src/services/agent/types.ts`.
